"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState, useCallback } from "react";
import { apiFetch } from "@/lib/api";
import MarkdownMath from "@/components/MarkdownMath";
import {
  Download,
  FileSpreadsheet,
  CheckSquare,
  Square,
  RefreshCw,
  Lock,
  Unlock,
  TrendingUp,
  Trophy,
  Upload,
  Database,
} from "lucide-react";

export default function AIProblemPage() {
  const { slug } = useParams<{ slug: string }>();
  const [problem, setProblem] = useState<any>(null);
  const [tab, setTab] = useState<"overview" | "data" | "submit" | "leaderboard">("overview");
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
      setMsg("Đã nộp file CSV! Hệ thống đang chấm điểm tự động...");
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
    return <div className="vnoi-container px-5 py-6 text-[var(--text-muted)]">{error || "Đang tải..."}</div>;
  }

  const scoredSubs = [...mySubs]
    .filter((s) => s.status === "SCORED" && s.public_raw_score !== null)
    .reverse();

  return (
    <div className="min-h-[calc(100vh-96px)] pb-10">
      {/* PTIT AI Arena Competition Header */}
      <div
        className="text-white py-7"
        style={{
          backgroundColor: "#133046",
          backgroundImage:
            "radial-gradient(circle at 20% 35%, rgba(33,133,208,0.3) 0%, transparent 45%), linear-gradient(135deg, #133046 0%, #1c4463 100%)",
        }}
      >
        <div className="max-w-[1140px] mx-auto px-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <Link href="/ai" className="text-blue-200 hover:text-white hover:underline">
                &laquo; AI Arena
              </Link>
              <span>•</span>
              <span className="px-2.5 py-0.5 rounded-full bg-white/15 font-semibold">
                {problem.metric} ({problem.direction})
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-white/15 font-semibold">
                Norm: {problem.norm_method}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full font-bold ${
                  problem.private_unlocked ? "bg-[#1ba94c]" : "bg-[#f2711c]"
                }`}
              >
                Phase: {problem.phase}
              </span>
            </div>
            <button
              onClick={() => setTab("data")}
              className="px-3.5 py-1.5 rounded-full bg-white text-[#133046] hover:bg-blue-50 font-bold text-xs inline-flex items-center gap-1.5"
            >
              <Database className="w-3.5 h-3.5 text-[#2185d0]" /> Tải dữ liệu Train / Test
            </button>
          </div>

          <h1 className="text-2xl md:text-3xl font-extrabold">{problem.title}</h1>

          {/* Phase Stepper */}
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
            <span className="px-3 py-1 rounded bg-[#1ba94c] text-white font-bold">
              1. Public Phase (Mở test_public.csv)
            </span>
            <span className="text-blue-300">&rarr;</span>
            <span
              className={`px-3 py-1 rounded font-bold ${
                problem.phase === "FROZEN" || problem.private_unlocked
                  ? "bg-[#2185d0] text-white"
                  : "bg-white/10 text-blue-200"
              }`}
            >
              2. Freeze &amp; Chọn bài
            </span>
            <span className="text-blue-300">&rarr;</span>
            <span
              className={`px-3 py-1 rounded font-bold inline-flex items-center gap-1 ${
                problem.private_unlocked
                  ? "bg-[#1ba94c] text-white"
                  : "bg-white/10 text-blue-200"
              }`}
            >
              {problem.private_unlocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
              3. Private Phase (Mở test_private.csv &amp; Private LB)
            </span>
          </div>
        </div>
      </div>

      {/* Main VNOJ-aligned Tab Container */}
      <div className="vnoi-container px-5 py-5 space-y-5">
        <div className="vnoi-tabs">
          <button onClick={() => setTab("overview")} className={`vnoi-tab ${tab === "overview" ? "vnoi-tab-active" : ""}`}>
            Đề bài &amp; Quy tắc
          </button>
          <button onClick={() => setTab("data")} className={`vnoi-tab ${tab === "data" ? "vnoi-tab-active" : ""}`}>
            Dữ liệu (Train / Public / Private)
          </button>
          <button onClick={() => setTab("submit")} className={`vnoi-tab ${tab === "submit" ? "vnoi-tab-active" : ""}`}>
            Nộp bài &amp; Biểu đồ ({mySubs.length})
          </button>
          <button onClick={() => setTab("leaderboard")} className={`vnoi-tab ${tab === "leaderboard" ? "vnoi-tab-active" : ""}`}>
            Bảng xếp hạng (Norm 0–100)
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
          <div className="grid lg:grid-cols-12 gap-5">
            <div className="lg:col-span-8 border border-[var(--border-color)] p-5">
              <MarkdownMath content={problem.description_md} />
            </div>
            <aside className="lg:col-span-4 space-y-4 text-xs">
              <div className="vnoi-box">
                <div className="vnoi-box-header">Thông số đánh giá</div>
                <div className="p-3.5 space-y-2.5">
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">Metric:</span>
                    <strong>{problem.metric} ({problem.direction})</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">Normalization:</span>
                    <strong className="text-[#2185d0]">{problem.norm_method}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">Baseline Score:</span>
                    <strong className="font-mono">{problem.baseline_score}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">Cột nộp bài:</span>
                    <strong className="font-mono">{problem.id_column}, {problem.target_column}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">Giới hạn nộp:</span>
                    <strong>{problem.daily_limit} lần / ngày</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">Chọn Private LB:</span>
                    <strong>tối đa {problem.max_selected} bài</strong>
                  </div>
                </div>
              </div>
              <button onClick={() => setTab("data")} className="vnoi-btn w-full py-2.5">
                Tải Train / Public Test ngay &rarr;
              </button>
            </aside>
          </div>
        )}

        {tab === "data" && (
          <div className="grid sm:grid-cols-2 gap-4">
            {/* Train */}
            <div className="vnoi-box">
              <div className="vnoi-box-header">
                <span>1. Tập huấn luyện (train.csv)</span>
                <span className="text-[11px] text-[#53f23f]">Mở luôn</span>
              </div>
              <div className="p-4 space-y-3 text-xs">
                <p className="text-[var(--text-muted)]">
                  Chứa đầy đủ đặc trưng đầu vào và cột nhãn thật <code>{problem.target_column}</code> để bạn huấn luyện và cross-validation mô hình.
                </p>
                {problem.train_url ? (
                  <a href={problem.train_url} target="_blank" rel="noreferrer" className="vnoi-btn inline-flex items-center gap-1.5">
                    <Download className="w-3.5 h-3.5" /> Tải train.csv
                  </a>
                ) : (
                  <span className="text-[var(--text-muted)] italic">Bài này không có file train riêng.</span>
                )}
              </div>
            </div>

            {/* Public Test */}
            <div className="vnoi-box">
              <div className="vnoi-box-header">
                <span>2. Tập kiểm thử Public (test_public.csv)</span>
                <span className="text-[11px] text-[#53f23f]">Giai đoạn Public</span>
              </div>
              <div className="p-4 space-y-3 text-xs">
                <p className="text-[var(--text-muted)]">
                  Dùng để dự đoán và đánh giá trên <strong>Public Leaderboard</strong> trong suốt giai đoạn Public.
                </p>
                {problem.public_test_url ? (
                  <a href={problem.public_test_url} target="_blank" rel="noreferrer" className="vnoi-btn inline-flex items-center gap-1.5">
                    <Download className="w-3.5 h-3.5" /> Tải test_public.csv
                  </a>
                ) : (
                  <span className="text-[var(--text-muted)] italic">Chưa có file Public Test.</span>
                )}
              </div>
            </div>

            {/* Private Test — Phase Gated! */}
            <div className="vnoi-box">
              <div className="vnoi-box-header">
                <span>3. Tập kiểm thử Private (test_private.csv)</span>
                <span className={`text-[11px] ${problem.private_unlocked ? "text-[#53f23f]" : "text-amber-300"}`}>
                  {problem.private_unlocked ? "Đã mở khóa" : "Đang khóa 🔒"}
                </span>
              </div>
              <div className="p-4 space-y-3 text-xs">
                <p className="text-[var(--text-muted)]">
                  Tập dữ liệu đánh giá cuối cùng cho <strong>Private Leaderboard</strong>. Link tải chỉ tự động mở khóa khi BTC chuyển kỳ thi sang pha <code>PRIVATE_REVEALED</code>!
                </p>
                {problem.private_test_url ? (
                  <a href={problem.private_test_url} target="_blank" rel="noreferrer" className="px-4 py-2 rounded bg-[#1ba94c] hover:bg-[#158c3e] text-white font-bold inline-flex items-center gap-1.5">
                    <Unlock className="w-3.5 h-3.5" /> Tải test_private.csv
                  </a>
                ) : (
                  <button disabled className="px-4 py-2 rounded bg-gray-200 dark:bg-gray-800 text-gray-500 font-semibold inline-flex items-center gap-1.5 cursor-not-allowed">
                    <Lock className="w-3.5 h-3.5" /> Chỉ mở ở giai đoạn Private
                  </button>
                )}
              </div>
            </div>

            {/* Sample Submission */}
            <div className="vnoi-box">
              <div className="vnoi-box-header">
                <span>4. File mẫu nộp bài (sample_submission.csv)</span>
                <span className="text-[11px] text-[#53f23f]">Chuẩn format</span>
              </div>
              <div className="p-4 space-y-3 text-xs">
                <p className="text-[var(--text-muted)]">
                  Đúng tên cột <code>{problem.id_column},{problem.target_column}</code> và thứ tự ID chuẩn. Bạn có thể nộp thử file này ngay để kiểm tra luồng chấm!
                </p>
                {problem.sample_sub_url ? (
                  <a href={problem.sample_sub_url} target="_blank" rel="noreferrer" className="vnoi-btn-dark inline-flex items-center gap-1.5">
                    <FileSpreadsheet className="w-3.5 h-3.5" /> Tải sample_submission.csv
                  </a>
                ) : (
                  <span className="text-[var(--text-muted)] italic">Chưa có file mẫu.</span>
                )}
              </div>
            </div>
          </div>
        )}

        {tab === "submit" && (
          <div className="space-y-4">
            <form onSubmit={handleUpload} className="vnoi-box">
              <div className="vnoi-box-header">
                <span className="inline-flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5" /> Nộp file dự đoán (.csv)
                </span>
              </div>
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
                    placeholder="Ghi chú mô hình (vd: RandomForest 300 trees, CNN)..."
                    className="px-3 py-1.5 border border-[var(--border-color)] bg-[var(--bg-surface)] text-xs"
                  />
                </div>
                <button disabled={uploading || !file} type="submit" className="vnoi-btn disabled:opacity-50">
                  {uploading ? "Đang tải lên..." : "Gửi chấm bài CSV"}
                </button>
              </div>
            </form>

            {scoredSubs.length >= 2 && (
              <div className="vnoi-box p-4 space-y-2">
                <div className="text-xs font-bold flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-[#1ba94c]" /> Biểu đồ tiến trình điểm Public ({problem.metric})
                </div>
                <div className="w-full h-32">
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
                          <polyline fill="none" stroke="#2366a8" strokeWidth="2.5" points={pts.map((p) => `${p.x},${p.y}`).join(" ")} />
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
                <span className="font-bold">Lịch sử nộp bài của bạn</span>
                <button onClick={loadMySubs} className="vnoi-link inline-flex items-center gap-1">
                  <RefreshCw className="w-3 h-3" /> Làm mới
                </button>
              </div>
              <table className="vnoi-table">
                <thead>
                  <tr>
                    <th className="w-16">Private</th>
                    <th>File &amp; Ghi chú</th>
                    <th className="w-24">Trạng thái</th>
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
                              <Lock className="w-3 h-3" /> Ẩn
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
              <div className="inline-flex items-center gap-2">
                <Trophy className="w-4 h-4 text-[#f2711c]" />
                <span>
                  Best Raw ({leaderboard.metric}):{" "}
                  <strong className="font-mono">{leaderboard.best_raw_score ?? "—"}</strong> • Norm:{" "}
                  <strong>{leaderboard.norm_method}</strong>
                </span>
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
                  Private LB {!leaderboard.private_unlocked && "(Chưa mở)"}
                </button>
              </div>
            </div>

            <table className="vnoi-table">
              <thead>
                <tr>
                  <th className="w-14">Rank</th>
                  {leaderboard.view === "PRIVATE" && <th className="w-20">Shake</th>}
                  <th>Thí sinh</th>
                  <th className="w-28">Raw Score</th>
                  <th className="w-48">Norm Score (0–100)</th>
                  <th className="w-16">Lượt</th>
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
                            <span className="text-[#1ba94c]">▲ +{e.shakeup}</span>
                          ) : e.shakeup < 0 ? (
                            <span className="text-[#ef1b53]">▼ {e.shakeup}</span>
                          ) : (
                            "—"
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
    </div>
  );
}
