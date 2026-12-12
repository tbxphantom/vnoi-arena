import hmac
import io
import logging
from typing import Optional

import boto3
import httpx
import numpy as np
import polars as pl
from botocore.config import Config
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel
from pydantic_settings import BaseSettings, SettingsConfigDict

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("ai-worker")


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    S3_ENDPOINT: str = ""
    S3_ACCESS_KEY_ID: str = ""
    S3_SECRET_ACCESS_KEY: str = ""
    S3_BUCKET: str = "vnoi"
    INTERNAL_API_SECRET: str = "change-me-internal-worker-secret-2026"


settings = Settings()
app = FastAPI(title="VNOI AI Eval Worker", version="1.0.0")


def _s3():
    return boto3.client(
        "s3",
        endpoint_url=settings.S3_ENDPOINT,
        aws_access_key_id=settings.S3_ACCESS_KEY_ID,
        aws_secret_access_key=settings.S3_SECRET_ACCESS_KEY,
        region_name="auto",
        config=Config(signature_version="s3v4"),
    )


def _download_bytes(key: str) -> bytes:
    resp = _s3().get_object(Bucket=settings.S3_BUCKET, Key=key)
    return resp["Body"].read()


def compute_metric(y_true: np.ndarray, y_pred: np.ndarray, metric: str) -> float:
    m = metric.upper()
    if len(y_true) == 0:
        raise ValueError("Empty split encountered during evaluation")

    if m == "ACCURACY":
        return float(np.mean(y_true == y_pred))

    if m == "F1":
        # Binary or macro F1
        classes = np.unique(np.concatenate([y_true, y_pred]))
        if len(classes) <= 2 and set(classes).issubset({0, 1}):
            tp = np.sum((y_true == 1) & (y_pred == 1))
            fp = np.sum((y_true == 0) & (y_pred == 1))
            fn = np.sum((y_true == 1) & (y_pred == 0))
            denom = 2 * tp + fp + fn
            return float((2 * tp) / denom) if denom > 0 else 0.0
        f1s = []
        for c in classes:
            tp = np.sum((y_true == c) & (y_pred == c))
            fp = np.sum((y_true != c) & (y_pred == c))
            fn = np.sum((y_true == c) & (y_pred != c))
            denom = 2 * tp + fp + fn
            f1s.append((2 * tp) / denom if denom > 0 else 0.0)
        return float(np.mean(f1s))

    y_true_f = y_true.astype(np.float64)
    y_pred_f = y_pred.astype(np.float64)

    if m == "RMSE":
        return float(np.sqrt(np.mean((y_true_f - y_pred_f) ** 2)))

    if m == "MAE":
        return float(np.mean(np.abs(y_true_f - y_pred_f)))

    if m == "LOGLOSS":
        eps = 1e-15
        p = np.clip(y_pred_f, eps, 1.0 - eps)
        return float(-np.mean(y_true_f * np.log(p) + (1.0 - y_true_f) * np.log(1.0 - p)))

    if m == "ROC_AUC":
        # Exact Mann-Whitney U / rank-based binary ROC-AUC
        pos = y_true_f == 1
        n_pos = int(np.sum(pos))
        n_neg = len(y_true_f) - n_pos
        if n_pos == 0 or n_neg == 0:
            return 0.5
        order = np.argsort(y_pred_f)
        ranks = np.empty_like(order, dtype=np.float64)
        sorted_scores = y_pred_f[order]
        # Handle ties with average rank
        i = 0
        n = len(sorted_scores)
        while i < n:
            j = i
            while j + 1 < n and sorted_scores[j + 1] == sorted_scores[i]:
                j += 1
            avg_rank = 0.5 * (i + j) + 1.0
            ranks[order[i : j + 1]] = avg_rank
            i = j + 1
        sum_pos_ranks = np.sum(ranks[pos])
        return float((sum_pos_ranks - n_pos * (n_pos + 1) / 2.0) / (n_pos * n_neg))

    raise ValueError(f"Unsupported metric: {metric}")


class EvalJob(BaseModel):
    submission_id: int
    submission_key: str
    ground_truth_key: str
    metric: str
    id_column: str = "id"
    target_column: str = "target"
    callback_url: str


@app.get("/health")
async def health():
    return {"status": "ok", "service": "ai-eval-worker"}


@app.post("/evaluate")
async def evaluate(
    job: EvalJob,
    x_internal_secret: Optional[str] = Header(default=None),
):
    if not x_internal_secret or not hmac.compare_digest(x_internal_secret, settings.INTERNAL_API_SECRET):
        raise HTTPException(status_code=401, detail="Unauthorized worker call")

    result_payload = {
        "submission_id": job.submission_id,
        "status": "ERROR",
        "public_raw_score": None,
        "private_raw_score": None,
        "error_message": "",
    }

    try:
        gt_bytes = _download_bytes(job.ground_truth_key)
        sub_bytes = _download_bytes(job.submission_key)

        gt_df = pl.read_csv(io.BytesIO(gt_bytes))
        sub_df = pl.read_csv(io.BytesIO(sub_bytes))

        # 1. Validate required columns
        for col in (job.id_column, job.target_column):
            if col not in sub_df.columns:
                raise ValueError(f"Missing required column '{col}'. Found: {sub_df.columns}")

        if gt_df.height != sub_df.height:
            raise ValueError(f"Row count mismatch: expected {gt_df.height}, got {sub_df.height}")

        # 2. Check nulls / NaN / Inf in submission target
        if sub_df[job.target_column].null_count() > 0:
            raise ValueError(f"Column '{job.target_column}' contains null/empty values")

        # Align by ID
        gt_cast = gt_df.with_columns(pl.col(job.id_column).cast(pl.Utf8))
        sub_cast = sub_df.select([
            pl.col(job.id_column).cast(pl.Utf8),
            pl.col(job.target_column).alias("__pred__"),
        ])

        if sub_cast[job.id_column].n_unique() != sub_cast.height:
            raise ValueError(f"Duplicate IDs found in column '{job.id_column}'")

        joined = gt_cast.join(sub_cast, on=job.id_column, how="inner")
        if joined.height != gt_df.height:
            raise ValueError(f"ID mismatch: only {joined.height}/{gt_df.height} IDs matched ground truth")

        # Validate numeric finite values if float
        preds_all = joined["__pred__"].to_numpy()
        if np.issubdtype(preds_all.dtype, np.floating):
            if not np.all(np.isfinite(preds_all)):
                raise ValueError("Submission contains NaN or Inf values")

        # 3. Split Public / Private
        usage_col = "usage" if "usage" in joined.columns else None
        if usage_col:
            pub_df = joined.filter(pl.col(usage_col).str.to_lowercase() == "public")
            priv_df = joined.filter(pl.col(usage_col).str.to_lowercase() == "private")
            if pub_df.height == 0:
                pub_df = joined
            if priv_df.height == 0:
                priv_df = joined
        else:
            pub_df = joined
            priv_df = joined

        pub_score = compute_metric(
            pub_df[job.target_column].to_numpy(),
            pub_df["__pred__"].to_numpy(),
            job.metric,
        )
        priv_score = compute_metric(
            priv_df[job.target_column].to_numpy(),
            priv_df["__pred__"].to_numpy(),
            job.metric,
        )

        result_payload = {
            "submission_id": job.submission_id,
            "status": "SCORED",
            "public_raw_score": round(pub_score, 6),
            "private_raw_score": round(priv_score, 6),
            "error_message": "",
        }
    except Exception as e:
        logger.exception("Evaluation failed for submission %s", job.submission_id)
        result_payload["status"] = "ERROR"
        result_payload["error_message"] = str(e)[:500]

    # Callback to Backend Core
    async with httpx.AsyncClient(timeout=30.0) as client:
        resp = await client.post(
            job.callback_url,
            json=result_payload,
            headers={"X-Internal-Secret": settings.INTERNAL_API_SECRET},
        )
        if resp.status_code >= 400:
            logger.error("Callback failed (%s): %s", resp.status_code, resp.text)
            raise HTTPException(status_code=502, detail="Backend callback failed")

    return {"ok": True, "result": result_payload}
