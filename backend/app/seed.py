import json
import logging
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import hash_password
from app.config import settings
from app.models import AIProblem, CPProblem, Contest, User
from app.services.storage import upload_bytes

logger = logging.getLogger(__name__)


async def seed_initial_data(db: AsyncSession):
    # 1. Seed Admin User
    res = await db.execute(select(User).where(User.username == settings.ADMIN_USERNAME))
    if not res.scalar_one_or_none():
        admin = User(
            username=settings.ADMIN_USERNAME,
            email=settings.ADMIN_EMAIL,
            password_hash=hash_password(settings.ADMIN_PASSWORD),
            role="ADMIN",
            rating=2400,
        )
        db.add(admin)
        await db.commit()
        logger.info("Seeded default admin user: %s", settings.ADMIN_USERNAME)

    # 2. Seed Default Contest
    c_res = await db.execute(select(Contest).where(Contest.slug == "vnoi-arena-season-1"))
    contest = c_res.scalar_one_or_none()
    if not contest:
        contest = Contest(
            slug="vnoi-arena-season-1",
            title="VNOI Arena Season 1 (CP + AI Track)",
            description_md="Kỳ thi kết hợp **Competitive Programming** (chấm test tự động) và **AI Arena** (nộp file CSV, chia pha Public/Private, chuẩn hóa điểm 0-100).",
            contest_type="MIXED",
            phase="PUBLIC",
        )
        db.add(contest)
        await db.commit()
        await db.refresh(contest)

    # 3. Seed Sample CP Problem
    cp_res = await db.execute(select(CPProblem).where(CPProblem.slug == "aplusb"))
    if not cp_res.scalar_one_or_none():
        test_cases = [
            {"input": "1 2\n", "output": "3\n", "score": 25.0},
            {"input": "100 250\n", "output": "350\n", "score": 25.0},
            {"input": "-15 15\n", "output": "0\n", "score": 25.0},
            {"input": "1000000000 1000000000\n", "output": "2000000000\n", "score": 25.0},
        ]
        bundle_key = "private/cp_tests/aplusb_v1.json"
        try:
            upload_bytes(bundle_key, json.dumps(test_cases).encode("utf-8"), "application/json")
        except Exception as e:
            logger.warning("Could not upload sample CP tests to R2 during seed: %s", e)

        prob = CPProblem(
            contest_id=contest.id,
            slug="aplusb",
            title="A + B Problem",
            statement_md=(
                "Cho hai số nguyên $A$ và $B$ ($|A|, |B| \\le 10^9$).\n\n"
                "Hãy tính và in ra tổng $A + B$.\n\n"
                "### Input\nGồm một dòng chứa hai số nguyên $A$ và $B$ cách nhau bởi dấu cách.\n\n"
                "### Output\nMột số nguyên duy nhất là $A + B$."
            ),
            sample_input="1 2",
            sample_output="3",
            time_limit_ms=1000,
            memory_limit_mb=256,
            scoring_mode="IOI",
            max_score=100.0,
            test_bundle_key=bundle_key,
            test_version=1,
        )
        db.add(prob)
        await db.commit()

    # 4. Seed Sample AI Arena Problem
    ai_res = await db.execute(select(AIProblem).where(AIProblem.slug == "tabular-churn-demo"))
    if not ai_res.scalar_one_or_none():
        # Ground truth with 10 rows: 4 Public, 6 Private
        gt_csv = (
            "id,target,usage\n"
            "1,1,Public\n"
            "2,0,Public\n"
            "3,1,Public\n"
            "4,0,Public\n"
            "5,1,Private\n"
            "6,0,Private\n"
            "7,1,Private\n"
            "8,0,Private\n"
            "9,1,Private\n"
            "10,0,Private\n"
        )
        sample_csv = (
            "id,target\n"
            "1,1\n2,0\n3,0\n4,0\n5,1\n6,0\n7,1\n8,1\n9,1\n10,0\n"
        )
        dataset_csv = (
            "id,feature_1,feature_2\n"
            "1,0.92,1.1\n2,0.12,-0.5\n3,0.81,0.7\n4,0.20,-0.9\n5,0.88,0.9\n"
            "6,0.15,-0.3\n7,0.77,0.8\n8,0.05,-1.2\n9,0.95,1.4\n10,0.18,-0.6\n"
        )
        gt_key = "private/ai_ground_truth/tabular-churn-demo/solution.csv"
        ds_key = "public/ai_datasets/tabular-churn-demo/test.csv"
        ss_key = "public/ai_datasets/tabular-churn-demo/sample_submission.csv"
        try:
            upload_bytes(gt_key, gt_csv.encode("utf-8"), "text/csv")
            upload_bytes(ds_key, dataset_csv.encode("utf-8"), "text/csv")
            upload_bytes(ss_key, sample_csv.encode("utf-8"), "text/csv")
        except Exception as e:
            logger.warning("Could not upload sample AI files to R2 during seed: %s", e)

        ai_prob = AIProblem(
            contest_id=contest.id,
            slug="tabular-churn-demo",
            title="Customer Churn Prediction (Public/Private Demo)",
            description_md=(
                "Dự đoán nhãn nhị phân `target` (`0` hoặc `1`) cho 10 mẫu dữ liệu `test.csv`.\n\n"
                "- **Metric:** Accuracy (`MAX`)\n"
                "- **Tách tập:** 40% Public Leaderboard / 60% Private Leaderboard\n"
                "- **Chuẩn hóa điểm:** `BASELINE_TO_BEST` với điểm Baseline = `0.50` -> quy đổi thang `0 - 100`.\n"
                "- Hãy tải `sample_submission.csv` để xem đúng định dạng file nộp!"
            ),
            metric="ACCURACY",
            direction="MAX",
            norm_method="BASELINE_TO_BEST",
            baseline_score=0.5,
            max_norm_score=100.0,
            daily_limit=20,
            max_selected=2,
            id_column="id",
            target_column="target",
            dataset_key=ds_key,
            sample_sub_key=ss_key,
            ground_truth_key=gt_key,
        )
        db.add(ai_prob)
        await db.commit()
