"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState, useCallback } from "react";
import { apiFetch } from "@/lib/api";
import MarkdownMath from "@/components/MarkdownMath";
import { Download, FileSpreadsheet, CheckSquare, Square, RefreshCw, Lock, TrendingUp } from "lucide-react";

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
      apiFetch(`/api/ai/problems/${slug}/leaderboard?view=${v}`).then(setLeaderboard).catch(() => {});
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
      await apiFetch(`/api/ai/problems/${slug}/upload`, { method: "POST", body: form });
      setMsg("Đã nộp file CSV! Hệ thống đang chấm song song Public & Private...");
      setFile(null);
      setNote("");
      loadMySubs();
    } catch (err: any) {
      setError(err.message || "Lỗi upload (vui lòng đăng nhập)");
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
    return <div className="vnoi-container px-5 py-6 text-[var(--text-muted)]">{error || "Loading..."}</div>;
  }

  const scoredSubs = [...mySubs]
    .filter((s) => s.status === "SCORED" && s.public_raw_score !== null)
    .reverse();

  return (
    <div className="vnoi-container px-5 py-5 space-y-5">
      {/* Classic VNOJ Problem Header */}
      <div className="vnoi-h1 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span>{problem.title}</span>
          <div className="text-xs font-normal text-[var(--text-muted)] mt-0.5 flex flex-wrap gap-2">
            <span className="font-mono">ID: {problem.slug}</span>
            <span>•</span>
            <span>Metric: <strong>{problem.metric} ({problem.direction})</strong></span>
            <span>•</span>
            <span>Phase: <strong className="text-[#1ba94c]">{problem.phase}</strong></span>
          </div>
        </div>
        <Link href="/ai" className="vnoi-link text-xs font-semibold">
          &laquo; AI Arena list
        </Link>
      </div>

      {/* 2-column VNOJ layout: Left 9 cols tabs + content, Right 3 cols specs & downloads */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-9 space-y-4">
          <div className="vnoi-tabs">
            <button onClick={() => setTab("overview")} className={`vnoi-tab ${tab === "overview" ? "vnoi-tab-active" : ""}`}>
              Description
            </button>
            <button onClick={() => setTab("submit")} className={`vnoi-tab ${tab === "submit" ? "vnoi-tab-active" : ""}`}>
              Submit &amp; History ({mySubs.length})
            </button>
            <button onClick={() => setTab("leaderboard")} className={`vnoi-tab ${tab === "leaderboard" ? "vnoi-tab-active" : ""}`}>
              Leaderboard
            </button>
          </div>

          {error && (
            <div className="p-2.5 border border-red-400 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300 text-xs font-semibold">
              {error}
            </div>
          )}
          {msg && (
            <div className="p-2.5 border border-[#1ba94c] bg-emerald-50 dark:bg-emerald-950/30 text-[#005a00] dark:text-emerald-300 text-xs font-semibold">
              {msg}
            </div>
          )}

          {tab === "overview" && (
            <div className="border border-t-0 border-[var(--border-color)] p-4">
              <MarkdownMath content={problem.description_md} />
            </div>
          )}

          {tab === "submit" && (
            <div className="space-y-4">
              <form onSubmit={handleUpload} className="vnoi-box">
                <div className="vnoi-box-header">Upload CSV Submission</div>
                <div className="p-4 space-y-3 text-sm">
                  <div className="grid sm:grid-cols-2 gap-3">
                    <input
                      type="file"
                      accept=".csv"
                      required
                      onChange={(e) => setFile(e.target.files?.[0] || null)}
                      className="text-xs border border-[var(--border-color)] p-2 bg-[var(--bg-subtle)]"
                    />
                    <input
                      type="text"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Model note (e.g. LightGBM v2)..."
                      className="px-3 py-1.5 border border-[var(--border-color)] bg-[var(--bg-surface)] text-xs"
                    />
                  </div>
                  <button disabled={uploading || !file} type="submit" className="vnoi-btn disabled:opacity-50">
                    {uploading ? "Uploading..." : "Submit CSV"}
                  </button>
                </div>
              </form>

              {scoredSubs.length >= 2 && (
                <div className="vnoi-box p-3 space-y-2">
                  <div className="text-xs font-bold flex items-center gap-1.5">
                    <TrendingUp className="w-3.5 h-3.5 text-[#1ba94c]" /> Public Score Progression ({problem.metric})
                  </div>
                  <div className="w-full h-28">
                    <svg viewBox="0 0 600 110" className="w-full h-full overflow-visible">
                      {(() => {
                        const vals = scoredSubs.map((s) => s.public_raw_score as number);
                        const minV = Math.min(...vals);
                        const maxV = Math.max(...vals);
                        const span = maxV - minV || 1;
                        const pts = vals.map((v, i) => ({
                          x: 25 + (i / (vals.length - 1)) * 550,
                          y: 90 - ((v - minV) / span) * 70,
                          v,
                          id: scoredSubs[i].id,
                        }));
                        return (
                          <>
                            <polyline fill="none" stroke="#2366a8" strokeWidth="2" points={pts.map((p) => `${p.x},${p.y}`).join(" ")} />
                            {pts.map((p) => (
                              <g key={p.id}>
                                <circle cx={p.x} cy={p.y} r="4" fill="#1ba94c" />
                                <text x={p.x} y={p.y - 7} textAnchor="middle" fontSize="10" fill="currentColor">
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

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold">
                    My Submissions (Tick tối đa {problem.max_selected} bài cho Private LB)
                  </span>
                  <button onClick={loadMySubs} className="vnoi-link inline-flex items-center gap-1">
                    <RefreshCw className="w-3 h-3" /> Refresh
                  </button>
                </div>
                <table className="vnoi-table">
                  <thead>
                    <tr>
                      <th className="w-16">Private</th>
                      <th>File &amp; Note</th>
                      <th className="w-24">Status</th>
                      <th className="w-28">Public Raw</th>
                      <th className="w-28">Private Raw</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mySubs.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="text-center py-5 text-[var(--text-muted)]">
                          Chưa có bài nộp nào.
                        </td>
                      </tr>
                    ) : (
                      mySubs.map((s) => (
                        <tr key={s.id}>
                          <td className="text-center">
                            <button
                              disabled={s.status !== "SCORED"}
                              onClick={() => toggleSelect(s.id, !s.is_selected)}
                              className="text-[#2366a8] disabled:opacity-30"
                            >
                              {s.is_selected ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4 text-gray-400" />}
                            </button>
                          </td>
                          <td>
                            <div className="font-semibold">{s.filename}</div>
                            {s.note && <div className="text-[11px] text-[var(--text-muted)]">{s.note}</div>}
                            {s.error_message && <div className="text-[11px] text-[#ef1b53]">{s.error_message}</div>}
                          </td>
                          <td>
                            <span
                              className={`px-1.5 py-0.5 text-[11px] font-bold ${
                                s.status === "SCORED"
                                  ? "bg-[#53f23f] text-[#005a00]"
                                  : s.status === "ERROR"
                                  ? "bg-[#cccccc] text-[#ef1b53]"
                                  : "bg-[#fff3cd] text-[#856404]"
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
                              <span className="inline-flex items-center gap-1 text-[var(--text-muted)] font-normal text-xs">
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
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  Best Raw ({leaderboard.metric}):{" "}
                  <strong className="font-mono">{leaderboard.best_raw_score ?? "—"}</strong> • Norm:{" "}
                  <strong>{leaderboard.norm_method}</strong>
                </div>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => setLbView("PUBLIC")}
                    className={lbView === "PUBLIC" ? "vnoi-btn" : "vnoi-btn-dark opacity-70"}
                  >
                    Public LB
                  </button>
                  <button
                    disabled={!leaderboard.private_unlocked}
                    onClick={() => setLbView("PRIVATE")}
                    className={`disabled:opacity-40 ${lbView === "PRIVATE" ? "vnoi-btn" : "vnoi-btn-dark"}`}
                  >
                    Private LB {!leaderboard.private_unlocked && "(Locked)"}
                  </button>
                </div>
              </div>

              <table className="vnoi-table">
                <thead>
                  <tr>
                    <th className="w-14">Rank</th>
                    {leaderboard.view === "PRIVATE" && <th className="w-20">Shake</th>}
                    <th>User</th>
                    <th className="w-28">Raw Score</th>
                    <th className="w-44">Norm Score (0–100)</th>
                    <th className="w-16">Subs</th>
                  </tr>
                </thead>
                <tbody>
                  {leaderboard.entries.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-5 text-[var(--text-muted)]">
                        Chưa có kết quả trên bảng xếp hạng.
                      </td>
                    </tr>
                  ) : (
                    leaderboard.entries.map((e: any) => (
                      <tr key={e.user_id}>
                        <td className="font-bold">#{e.rank}</td>
                        {leaderboard.view === "PRIVATE" && (
                          <td className="font-mono text-xs font-bold">
                            {e.shakeup > 0 ? (
                              <span className="text-[#1ba94c]">+{e.shakeup}</span>
                            ) : e.shakeup < 0 ? (
                              <span className="text-[#ef1b53]">{e.shakeup}</span>
                            ) : (
                              "0"
                            )}
                          </td>
                        )}
                        <td>
                          <Link href="/users" className="vnoi-link font-bold">
                            {e.username}
                          </Link>
                        </td>
                        <td className="font-mono">{e.raw_score}</td>
                        <td>
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-2 bg-gray-200 dark:bg-gray-700 overflow-hidden">
                              <div
                                className="h-full bg-[#1ba94c]"
                                style={{ width: `${Math.min(100, Math.max(0, e.normalized_score))}%` }}
                              />
                            </div>
                            <span className="font-mono font-bold w-12 text-right">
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

        {/* Right 3 cols — Classic VNOJ Action & Metadata Rail */}
        <aside className="lg:col-span-3 space-y-3 text-xs">
          <button onClick={() => setTab("submit")} className="vnoi-btn w-full py-2">
            Submit CSV Solution
          </button>

          {problem.dataset_url && (
            <a
              href={problem.dataset_url}
              target="_blank"
              rel="noreferrer"
              className="vnoi-btn-dark w-full py-2 flex items-center justify-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> Download Dataset
            </a>
          )}
          {problem.sample_sub_url && (
            <a
              href={problem.sample_sub_url}
              target="_blank"
              rel="noreferrer"
              className="block w-full py-2 text-center font-semibold border border-[var(--border-color)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-outer)]"
            >
              <span className="inline-flex items-center gap-1">
                <FileSpreadsheet className="w-3.5 h-3.5 text-[#1ba94c]" /> Sample CSV
              </span>
            </a>
          )}

          <div className="vnoi-box">
            <div className="vnoi-box-header">Benchmark specs</div>
            <div className="p-3 space-y-2">
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Metric:</span>
                <strong>{problem.metric} ({problem.direction})</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Norm:</span>
                <strong>{problem.norm_method}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Baseline:</span>
                <strong className="font-mono">{problem.baseline_score}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Columns:</span>
                <strong className="font-mono">{problem.id_column}, {problem.target_column}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Daily limit:</span>
                <strong>{problem.daily_limit}/day</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Private select:</span>
                <strong>max {problem.max_selected}</strong>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
