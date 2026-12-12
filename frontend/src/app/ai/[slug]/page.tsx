"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState, useCallback } from "react";
import { apiFetch } from "@/lib/api";
import MarkdownMath from "@/components/MarkdownMath";
import {
  Upload,
  Download,
  Trophy,
  CheckSquare,
  Square,
  RefreshCw,
  FileSpreadsheet,
  Lock,
  TrendingUp,
} from "lucide-react";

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

  useEffect(() => {
    const hasPending = mySubs.some((s) => s.status === "PENDING" || s.status === "UPLOADING");
    if (!hasPending) return;
    const t = setInterval(() => {
      loadMySubs();
      loadLeaderboard(lbView);
    }, 2000);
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
      setMsg("Đã nộp file! Hệ thống đang chấm song song Public & Private...");
      setFile(null);
      setNote("");
      loadMySubs();
    } catch (err: any) {
      setError(err.message || "Lỗi upload (vui lòng đăng nhập trước khi nộp bài)");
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

  if (!problem) {
    return <div className="vnoi-container px-5 py-8 text-slate-500">{error || "Đang tải..."}</div>;
  }

  // Build score progression points for inline SVG chart
  const scoredSubs = [...mySubs]
    .filter((s) => s.status === "SCORED" && s.public_raw_score !== null)
    .reverse();

  return (
    <div className="min-h-[calc(100vh-110px)] pb-12">
      {/* Deep Navy Competition Header */}
      <div className="arena-hero-bg text-white py-8">
        <div className="max-w-[1200px] mx-auto px-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <Link href="/ai" className="text-blue-200 hover:text-white hover:underline">
                &laquo; All Benchmarks
              </Link>
              <span>•</span>
              <Link href="/contests" className="text-blue-200 hover:text-white hover:underline">
                Contest Track
              </Link>
              <span className="px-2.5 py-0.5 rounded-full bg-white/15">
                {problem.metric} ({problem.direction})
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full ${
                  problem.phase === "PRIVATE_REVEALED" ? "bg-[#1ba94c]" : "bg-[#f2711c]"
                }`}
              >
                Phase: {problem.phase}
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold">{problem.title}</h1>
          </div>

          <div className="flex flex-wrap gap-2">
            {problem.dataset_url && (
              <a
                href={problem.dataset_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-[#133046] hover:bg-blue-50 text-xs font-bold shadow-sm transition"
              >
                <Download className="w-3.5 h-3.5 text-[#2185d0]" /> Download Dataset
              </a>
            )}
            {problem.sample_sub_url && (
              <a
                href={problem.sample_sub_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1ba94c] hover:bg-[#169140] text-white text-xs font-bold shadow-sm transition"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" /> Sample CSV
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Tab Bar */}
      <div className="bg-[var(--bg-surface)] border-b border-[var(--border-color)]">
        <div className="max-w-[1200px] mx-auto px-5 flex gap-1">
          {(["overview", "submit", "leaderboard"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-5 py-3 text-sm font-bold border-b-[3px] transition ${
                tab === t
                  ? "border-[#2185d0] text-[#2185d0] bg-[var(--bg-subtle)]"
                  : "border-transparent text-slate-500 hover:text-[var(--text-main)]"
              }`}
            >
              {t === "overview"
                ? "Overview & Rules"
                : t === "submit"
                ? `My Submissions (${mySubs.length})`
                : "Results / Leaderboard"}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-[1200px] mx-auto px-5 pt-6 space-y-5">
        {error && (
          <div className="p-3.5 rounded-md bg-red-50 dark:bg-red-950/30 border border-red-300 text-red-700 dark:text-red-300 text-sm font-medium">
            {error}
          </div>
        )}
        {msg && (
          <div className="p-3.5 rounded-md bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 text-emerald-800 dark:text-emerald-300 text-sm font-medium">
            {msg}
          </div>
        )}

        {tab === "overview" && (
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 arena-card">
              <div className="arena-card-header">Problem Description</div>
              <div className="p-6">
                <MarkdownMath content={problem.description_md} />
              </div>
            </div>
            <div className="arena-card h-fit">
              <div className="arena-card-header">Evaluation &amp; Normalization</div>
              <div className="p-5 space-y-3 text-sm">
                <div className="flex justify-between border-b border-[var(--border-color)] pb-2">
                  <span className="text-slate-500">Metric</span>
                  <span className="font-bold">
                    {problem.metric} ({problem.direction})
                  </span>
                </div>
                <div className="flex justify-between border-b border-[var(--border-color)] pb-2">
                  <span className="text-slate-500">Normalization</span>
                  <span className="font-bold text-[#2185d0]">{problem.norm_method}</span>
                </div>
                <div className="flex justify-between border-b border-[var(--border-color)] pb-2">
                  <span className="text-slate-500">Baseline Score</span>
                  <span className="font-mono font-bold">{problem.baseline_score}</span>
                </div>
                <div className="flex justify-between border-b border-[var(--border-color)] pb-2">
                  <span className="text-slate-500">Required Columns</span>
                  <span className="font-mono text-xs bg-[var(--bg-subtle)] px-2 py-0.5 rounded">
                    {problem.id_column}, {problem.target_column}
                  </span>
                </div>
                <div className="flex justify-between border-b border-[var(--border-color)] pb-2">
                  <span className="text-slate-500">Daily Limit</span>
                  <span className="font-bold">{problem.daily_limit} / day</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Private Select</span>
                  <span className="font-bold">Max {problem.max_selected} subs</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === "submit" && (
          <div className="space-y-6">
            <form onSubmit={handleUpload} className="arena-card">
              <div className="arena-card-header flex items-center gap-2">
                <Upload className="w-4 h-4 text-[#2185d0]" /> Upload Prediction File (.csv)
              </div>
              <div className="p-6 space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="border-2 border-dashed border-[var(--border-color)] rounded-md p-4 bg-[var(--bg-subtle)]">
                    <input
                      type="file"
                      accept=".csv"
                      required
                      onChange={(e) => setFile(e.target.files?.[0] || null)}
                      className="block w-full text-sm file:mr-4 file:py-1.5 file:px-4 file:rounded file:border-0 file:bg-[#42637c] file:text-white file:font-semibold hover:file:bg-[#2185d0]"
                    />
                  </div>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Ghi chú mô hình (vd: LightGBM fold 5, ensemble...)"
                    className="px-3.5 py-2 border border-[var(--border-color)] rounded-md text-sm bg-[var(--bg-surface)]"
                  />
                </div>
                <button
                  disabled={uploading || !file}
                  type="submit"
                  className="px-6 py-2 rounded bg-[#2185d0] hover:bg-[#1678c2] disabled:opacity-50 text-white text-sm font-bold transition"
                >
                  {uploading ? "Đang tải lên..." : "Submit CSV"}
                </button>
              </div>
            </form>

            {/* Score Progression Chart */}
            {scoredSubs.length >= 2 && (
              <div className="arena-card p-5 space-y-3">
                <div className="text-sm font-bold flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-[#1ba94c]" /> Biểu đồ tiến trình điểm Public ({problem.metric})
                </div>
                <div className="w-full h-36">
                  <svg viewBox="0 0 600 120" className="w-full h-full overflow-visible">
                    {(() => {
                      const vals = scoredSubs.map((s) => s.public_raw_score as number);
                      const minV = Math.min(...vals);
                      const maxV = Math.max(...vals);
                      const span = maxV - minV || 1;
                      const pts = vals.map((v, i) => {
                        const x = 30 + (i / (vals.length - 1)) * 540;
                        const y = 100 - ((v - minV) / span) * 80;
                        return { x, y, v, id: scoredSubs[i].id };
                      });
                      const poly = pts.map((p) => `${p.x},${p.y}`).join(" ");
                      return (
                        <>
                          <polyline
                            fill="none"
                            stroke="#2185d0"
                            strokeWidth="2.5"
                            points={poly}
                          />
                          {pts.map((p) => (
                            <g key={p.id}>
                              <circle cx={p.x} cy={p.y} r="4.5" fill="#1ba94c" />
                              <text
                                x={p.x}
                                y={p.y - 8}
                                textAnchor="middle"
                                fontSize="10"
                                fill="currentColor"
                              >
                                {p.v}
                              </text>
                            </g>
                          ))}
                        </>
                      );
                    })()}
                  </svg>
                </div>
              </div>
            )}

            <div className="arena-card">
              <div className="arena-card-header flex items-center justify-between">
                <span>
                  My Submissions (Tick chọn tối đa {problem.max_selected} bài cho Private LB)
                </span>
                <button
                  onClick={loadMySubs}
                  className="text-xs text-[#2185d0] hover:underline inline-flex items-center gap-1"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Refresh
                </button>
              </div>
              <table className="vnoi-table">
                <thead>
                  <tr>
                    <th className="w-20">Private</th>
                    <th>Filename &amp; Note</th>
                    <th className="w-28">Status</th>
                    <th className="w-32">Public Raw</th>
                    <th className="w-32">Private Raw</th>
                  </tr>
                </thead>
                <tbody>
                  {mySubs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center text-slate-500 py-6">
                        Bạn chưa nộp bài nào.
                      </td>
                    </tr>
                  ) : (
                    mySubs.map((s) => (
                      <tr key={s.id}>
                        <td className="text-center">
                          <button
                            disabled={s.status !== "SCORED"}
                            onClick={() => toggleSelect(s.id, !s.is_selected)}
                            className="text-[#2185d0] disabled:opacity-30"
                          >
                            {s.is_selected ? (
                              <CheckSquare className="w-5 h-5" />
                            ) : (
                              <Square className="w-5 h-5 text-slate-400" />
                            )}
                          </button>
                        </td>
                        <td>
                          <div className="font-semibold">{s.filename}</div>
                          {s.note && <div className="text-xs text-slate-500">{s.note}</div>}
                          {s.error_message && (
                            <div className="text-xs text-red-500 font-medium mt-0.5">
                              {s.error_message}
                            </div>
                          )}
                        </td>
                        <td>
                          <span
                            className={`px-2 py-0.5 rounded text-xs font-bold ${
                              s.status === "SCORED"
                                ? "bg-emerald-100 text-emerald-800"
                                : s.status === "ERROR"
                                ? "bg-red-100 text-red-700"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {s.status}
                          </span>
                        </td>
                        <td className="font-mono font-bold">
                          {s.public_raw_score !== null ? s.public_raw_score : "—"}
                        </td>
                        <td className="font-mono font-bold text-[#1ba94c]">
                          {s.private_raw_score !== null ? (
                            s.private_raw_score
                          ) : (
                            <span className="inline-flex items-center gap-1 text-slate-400 font-normal text-xs">
                              <Lock className="w-3 h-3" /> Hidden
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "leaderboard" && leaderboard && (
          <div className="arena-card">
            <div className="arena-card-header flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-[#f2711c]" />
                <span>
                  {leaderboard.view} Leaderboard — Best Raw:{" "}
                  <strong className="font-mono text-[#2185d0]">
                    {leaderboard.best_raw_score ?? "—"}
                  </strong>
                </span>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setLbView("PUBLIC")}
                  className={`px-3.5 py-1 rounded-full text-xs font-bold transition ${
                    lbView === "PUBLIC"
                      ? "bg-[#2185d0] text-white"
                      : "bg-[var(--bg-surface)] border border-[var(--border-color)]"
                  }`}
                >
                  Public Leaderboard
                </button>
                <button
                  disabled={!leaderboard.private_unlocked}
                  onClick={() => setLbView("PRIVATE")}
                  className={`px-3.5 py-1 rounded-full text-xs font-bold transition disabled:opacity-40 ${
                    lbView === "PRIVATE"
                      ? "bg-[#1ba94c] text-white"
                      : "bg-[var(--bg-surface)] border border-[var(--border-color)]"
                  }`}
                >
                  Private Leaderboard {!leaderboard.private_unlocked && "(Locked)"}
                </button>
              </div>
            </div>

            <table className="vnoi-table">
              <thead>
                <tr>
                  <th className="w-16">Rank</th>
                  {leaderboard.view === "PRIVATE" && <th className="w-24">Shake-up</th>}
                  <th>Participant</th>
                  <th className="w-36">Raw ({leaderboard.metric})</th>
                  <th className="w-52">Normalized Score (0–100)</th>
                  <th className="w-24">Entries</th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.entries.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center text-slate-500 py-6">
                      Chưa có bài nộp nào trên bảng xếp hạng.
                    </td>
                  </tr>
                ) : (
                  leaderboard.entries.map((e: any) => (
                    <tr key={e.user_id}>
                      <td className="font-extrabold">#{e.rank}</td>
                      {leaderboard.view === "PRIVATE" && (
                        <td className="font-mono text-xs font-bold">
                          {e.shakeup > 0 ? (
                            <span className="text-[#1ba94c]">▲ +{e.shakeup}</span>
                          ) : e.shakeup < 0 ? (
                            <span className="text-[#db2828]">▼ {e.shakeup}</span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                      )}
                      <td>
                        <Link
                          href="/users"
                          className="font-bold text-[#1958c1] dark:text-blue-400 hover:underline"
                        >
                          {e.username}
                        </Link>
                      </td>
                      <td className="font-mono">{e.raw_score}</td>
                      <td>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#1ba94c]"
                              style={{ width: `${Math.min(100, Math.max(0, e.normalized_score))}%` }}
                            />
                          </div>
                          <span className="font-mono font-bold w-14 text-right">
                            {e.normalized_score}
                          </span>
                        </div>
                      </td>
                      <td>{e.submissions_count}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
