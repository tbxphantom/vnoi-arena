"use client";

import { useParams } from "next/navigation";
import { useEffect, useState, useCallback } from "react";
import { apiFetch } from "@/lib/api";
import { Upload, Download, Trophy, CheckSquare, Square, RefreshCw } from "lucide-react";

export default function AIProblemPage() {
  const { slug } = useParams<{ slug: string }>();
  const [problem, setProblem] = useState<any>(null);
  const [tab, setTab] = useState<"overview" | "submit" | "leaderboard">("overview");
  const [lbView, setLbView] = useState<"PUBLIC" | "PRIVATE">("PUBLIC");
  const [leaderboard, setLeaderboard] = useState<any>(null);
  const [mySubs, setMySubs] = useState<any[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [note, setNote] = useState("");
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const loadProblem = useCallback(() => {
    apiFetch(`/api/ai/problems/${slug}`).then(setProblem).catch((e) => setError(e.message));
  }, [slug]);

  const loadLeaderboard = useCallback(
    (v: "PUBLIC" | "PRIVATE") => {
      apiFetch(`/api/ai/problems/${slug}/leaderboard?view=${v}`)
        .then(setLeaderboard)
        .catch(() => {});
    },
    [slug]
  );

  const loadMySubs = useCallback(() => {
    apiFetch(`/api/ai/problems/${slug}/my-submissions`).then(setMySubs).catch(() => {});
  }, [slug]);

  useEffect(() => {
    loadProblem();
    loadLeaderboard(lbView);
    loadMySubs();
  }, [loadProblem, loadLeaderboard, loadMySubs, lbView]);

  // Poll pending submissions
  useEffect(() => {
    const hasPending = mySubs.some((s) => s.status === "PENDING" || s.status === "UPLOADING");
    if (!hasPending) return;
    const t = setInterval(() => {
      loadMySubs();
      loadLeaderboard(lbView);
    }, 2500);
    return () => clearInterval(t);
  }, [mySubs, loadMySubs, loadLeaderboard, lbView]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    setError("");
    setMsg("");
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("note", note);
      await apiFetch(`/api/ai/problems/${slug}/upload`, {
        method: "POST",
        body: form,
      });
      setMsg("Đã nộp file! AI Worker đang chấm cả Public & Private...");
      setFile(null);
      setNote("");
      loadMySubs();
    } catch (err: any) {
      setError(err.message || "Lỗi upload (hãy đảm bảo bạn đã đăng nhập)");
    } finally {
      setUploading(false);
    }
  };

  const toggleSelect = async (subId: number, nextVal: boolean) => {
    setError("");
    try {
      await apiFetch(`/api/ai/submissions/${subId}/select`, {
        method: "PATCH",
        body: JSON.stringify({ is_selected: nextVal }),
      });
      loadMySubs();
      loadLeaderboard(lbView);
    } catch (err: any) {
      setError(err.message);
    }
  };

  if (!problem) return <div className="text-slate-400">{error || "Đang tải..."}</div>;

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300">
                {problem.metric} ({problem.direction})
              </span>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300">
                Norm: {problem.norm_method}
              </span>
              <span
                className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                  problem.phase === "PRIVATE_REVEALED"
                    ? "bg-emerald-500/20 text-emerald-300"
                    : "bg-amber-500/20 text-amber-300"
                }`}
              >
                Phase: {problem.phase}
              </span>
            </div>
            <h1 className="text-2xl font-extrabold text-white">{problem.title}</h1>
          </div>

          <div className="flex flex-wrap gap-2">
            {problem.dataset_url && (
              <a
                href={problem.dataset_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white"
              >
                <Download className="w-3.5 h-3.5 text-cyan-400" /> Tải Dataset
              </a>
            )}
            {problem.sample_sub_url && (
              <a
                href={problem.sample_sub_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white"
              >
                <Download className="w-3.5 h-3.5 text-emerald-400" /> Sample CSV
              </a>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mt-5 border-t border-slate-800 pt-4">
          {(["overview", "submit", "leaderboard"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition ${
                tab === t
                  ? "bg-cyan-600 text-white"
                  : "bg-slate-950 text-slate-400 hover:text-white border border-slate-800"
              }`}
            >
              {t === "overview"
                ? "Mô tả & Quy tắc"
                : t === "submit"
                ? `Nộp bài & Lịch sử (${mySubs.length})`
                : "Bảng xếp hạng (Norm)"}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
          {error}
        </div>
      )}
      {msg && (
        <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm">
          {msg}
        </div>
      )}

      {tab === "overview" && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-6 space-y-4">
          <div className="whitespace-pre-wrap text-slate-200 text-sm leading-relaxed">
            {problem.description_md}
          </div>
          <div className="grid sm:grid-cols-3 gap-3 pt-4 border-t border-slate-800 text-xs">
            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
              <div className="text-slate-400">Cột yêu cầu</div>
              <div className="font-mono text-white mt-1">
                {problem.id_column}, {problem.target_column}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
              <div className="text-slate-400">Chuẩn hóa điểm</div>
              <div className="font-mono text-cyan-300 mt-1">
                {problem.norm_method} (Baseline={problem.baseline_score})
              </div>
            </div>
            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
              <div className="text-slate-400">Hạn mức &amp; Private</div>
              <div className="text-white mt-1">
                {problem.daily_limit} lần/ngày • Chọn tối đa {problem.max_selected} bài
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "submit" && (
        <div className="space-y-6">
          <form
            onSubmit={handleUpload}
            className="rounded-xl border border-slate-800 bg-slate-900/70 p-6 space-y-4"
          >
            <h2 className="font-bold text-white flex items-center gap-2">
              <Upload className="w-4 h-4 text-cyan-400" /> Nộp file dự đoán (.csv)
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <input
                type="file"
                accept=".csv"
                required
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="block w-full text-sm text-slate-300 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-cyan-600 file:text-white file:font-semibold hover:file:bg-cyan-500"
              />
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ghi chú mô hình (vd: LightGBM v2, ensemble...)"
                className="px-3.5 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
              />
            </div>
            <button
              disabled={uploading || !file}
              type="submit"
              className="px-5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-sm font-semibold transition"
            >
              {uploading ? "Đang tải lên..." : "Gửi chấm bài"}
            </button>
          </form>

          <div className="rounded-xl border border-slate-800 bg-slate-900/70 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
              <span className="font-semibold text-white">
                Bài nộp của bạn (Tick chọn tối đa {problem.max_selected} bài cho Private LB)
              </span>
              <button
                onClick={loadMySubs}
                className="text-xs text-slate-400 hover:text-white inline-flex items-center gap-1"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Làm mới
              </button>
            </div>
            <table className="w-full text-sm">
              <thead className="bg-slate-950/60 text-slate-400 text-left">
                <tr>
                  <th className="px-4 py-2">Private</th>
                  <th className="px-4 py-2">File &amp; Ghi chú</th>
                  <th className="px-4 py-2">Trạng thái</th>
                  <th className="px-4 py-2">Public Raw</th>
                  <th className="px-4 py-2">Private Raw</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {mySubs.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-3">
                      <button
                        disabled={s.status !== "SCORED"}
                        onClick={() => toggleSelect(s.id, !s.is_selected)}
                        className="text-cyan-400 disabled:opacity-30"
                        title="Chọn chấm Private LB"
                      >
                        {s.is_selected ? (
                          <CheckSquare className="w-5 h-5" />
                        ) : (
                          <Square className="w-5 h-5 text-slate-500" />
                        )}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-white">{s.filename}</div>
                      {s.note && <div className="text-xs text-slate-400">{s.note}</div>}
                      {s.error_message && (
                        <div className="text-xs text-red-400 mt-0.5">{s.error_message}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold">
                      <span
                        className={`px-2 py-0.5 rounded ${
                          s.status === "SCORED"
                            ? "bg-emerald-500/20 text-emerald-300"
                            : s.status === "ERROR"
                            ? "bg-red-500/20 text-red-300"
                            : "bg-amber-500/20 text-amber-300"
                        }`}
                      >
                        {s.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-cyan-300">
                      {s.public_raw_score !== null ? s.public_raw_score : "—"}
                    </td>
                    <td className="px-4 py-3 font-mono text-emerald-300">
                      {s.private_raw_score !== null ? s.private_raw_score : "Ẩn"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "leaderboard" && leaderboard && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-semibold text-white">
              <Trophy className="w-4 h-4 text-amber-400" />
              Bảng xếp hạng ({leaderboard.view}) — Best Raw:{" "}
              <span className="font-mono text-cyan-300">
                {leaderboard.best_raw_score ?? "—"}
              </span>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setLbView("PUBLIC")}
                className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                  lbView === "PUBLIC" ? "bg-cyan-600 text-white" : "bg-slate-800 text-slate-300"
                }`}
              >
                Public LB
              </button>
              <button
                disabled={!leaderboard.private_unlocked}
                onClick={() => setLbView("PRIVATE")}
                className={`px-3 py-1 rounded-lg text-xs font-semibold disabled:opacity-40 ${
                  lbView === "PRIVATE"
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-800 text-slate-300"
                }`}
              >
                Private LB {!leaderboard.private_unlocked && "(Chưa mở)"}
              </button>
            </div>
          </div>

          <table className="w-full text-sm">
            <thead className="bg-slate-950/60 text-slate-400 text-left">
              <tr>
                <th className="px-4 py-2.5">Hạng</th>
                {leaderboard.view === "PRIVATE" && <th className="px-4 py-2.5">Shake-up</th>}
                <th className="px-4 py-2.5">Thí sinh</th>
                <th className="px-4 py-2.5">Raw ({leaderboard.metric})</th>
                <th className="px-4 py-2.5">Norm Score (0–100)</th>
                <th className="px-4 py-2.5">Số lần nộp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {leaderboard.entries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                    Chưa có bài nộp nào được chấm điểm.
                  </td>
                </tr>
              ) : (
                leaderboard.entries.map((e: any) => (
                  <tr key={e.user_id} className="hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-bold text-white">#{e.rank}</td>
                    {leaderboard.view === "PRIVATE" && (
                      <td className="px-4 py-3 font-mono text-xs font-bold">
                        {e.shakeup > 0 ? (
                          <span className="text-emerald-400">▲ +{e.shakeup}</span>
                        ) : e.shakeup < 0 ? (
                          <span className="text-red-400">▼ {e.shakeup}</span>
                        ) : (
                          <span className="text-slate-500">—</span>
                        )}
                      </td>
                    )}
                    <td className="px-4 py-3 font-semibold text-white">{e.username}</td>
                    <td className="px-4 py-3 font-mono text-slate-300">{e.raw_score}</td>
                    <td className="px-4 py-3 font-mono font-bold text-cyan-300">
                      {e.normalized_score}
                    </td>
                    <td className="px-4 py-3 text-slate-400">{e.submissions_count}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
