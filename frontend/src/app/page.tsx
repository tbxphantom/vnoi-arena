"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { Trophy, Clock, ChevronUp, ChevronDown, Activity } from "lucide-react";

export default function HomePage() {
  const [tab, setTab] = useState<"newsfeed" | "ai" | "cp">("newsfeed");
  const [contests, setContests] = useState<any[]>([]);
  const [cpProblems, setCpProblems] = useState<any[]>([]);
  const [aiProblems, setAiProblems] = useState<any[]>([]);
  const [cpLb, setCpLb] = useState<any[]>([]);
  const [recentSubs, setRecentSubs] = useState<any[]>([]);
  const [votes, setVotes] = useState<Record<string, number>>({ post1: 24, post2: 18 });

  useEffect(() => {
    Promise.all([
      apiFetch("/api/contests").catch(() => []),
      apiFetch("/api/cp/problems").catch(() => []),
      apiFetch("/api/ai/problems").catch(() => []),
      apiFetch("/api/cp/leaderboard").catch(() => ({ entries: [] })),
      apiFetch("/api/cp/submissions?limit=8").catch(() => []),
    ]).then(([c, cp, ai, lb, subs]) => {
      setContests(c);
      setCpProblems(cp);
      setAiProblems(ai);
      setCpLb(lb.entries || []);
      setRecentSubs(subs);
    });
  }, []);

  const verdictStyle = (v: string) => {
    if (v === "AC") return "bg-[#53f23f] text-[#005a00] font-bold";
    if (v === "WA") return "bg-[#cccccc] text-[#ef1b53] font-bold";
    if (v === "TLE" || v === "CE" || v === "MLE") return "bg-[#cccccc] text-black font-bold";
    if (v === "RE") return "bg-[#fab623] text-black font-bold";
    return "bg-gray-200 text-gray-700";
  };

  const vote = (id: string, delta: number) =>
    setVotes((prev) => ({ ...prev, [id]: (prev[id] || 0) + delta }));

  return (
    <div className="vnoi-container px-5 py-5 space-y-5">
      {/* Classic VNOJ Top Announcement Box */}
      <section className="vnoi-box">
        <div className="vnoi-box-header">
          <span>Chào mừng bạn đến với VNOJ Online Judge &amp; AI Arena!</span>
          <span className="text-[11px] font-normal text-[#cccccc]">oj.vnoi.info style</span>
        </div>
        <div className="p-3.5 text-[13.5px] space-y-1.5">
          <p>
            Hệ thống chấm bài tự động hỗ trợ song song hai phân hệ:{" "}
            <Link href="/cp" className="vnoi-link font-semibold">
              Competitive Programming (C++17 / Python 3)
            </Link>{" "}
            và{" "}
            <Link href="/ai" className="vnoi-link font-semibold">
              AI Arena (Nộp CSV, Public/Private Leaderboard, Chuẩn hóa điểm 0–100)
            </Link>
            .
          </p>
          <p className="text-[12.5px] text-[var(--text-muted)]">
            Tham gia ngay các kỳ thi tại mục{" "}
            <Link href="/contests" className="vnoi-link">
              Contests
            </Link>
            , theo dõi kết quả chấm trực tiếp tại{" "}
            <Link href="/submissions" className="vnoi-link">
              Submissions
            </Link>{" "}
            hoặc xem xếp hạng tại{" "}
            <Link href="/users" className="vnoi-link">
              Users
            </Link>
            .
          </p>
        </div>
      </section>

      {/* Authentic VNOJ 2-column split (~70% left, ~30% right) */}
      <div className="grid lg:grid-cols-12 gap-5">
        {/* Left 8 cols */}
        <div className="lg:col-span-8 space-y-5">
          {/* VNOJ Tab Strip */}
          <div>
            <div className="vnoi-tabs">
              <button
                onClick={() => setTab("newsfeed")}
                className={`vnoi-tab ${tab === "newsfeed" ? "vnoi-tab-active" : ""}`}
              >
                Newsfeed
              </button>
              <button
                onClick={() => setTab("cp")}
                className={`vnoi-tab ${tab === "cp" ? "vnoi-tab-active" : ""}`}
              >
                CP Problems ({cpProblems.length})
              </button>
              <button
                onClick={() => setTab("ai")}
                className={`vnoi-tab ${tab === "ai" ? "vnoi-tab-active" : ""}`}
              >
                AI Arena ({aiProblems.length})
              </button>
            </div>

            <div className="border border-t-0 border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
              {tab === "newsfeed" && (
                <div className="divide-y divide-[var(--border-color)]">
                  {/* Post 1 */}
                  <article className="pb-4 flex gap-3">
                    <div className="flex flex-col items-center w-8 shrink-0 text-[var(--text-muted)] select-none">
                      <button onClick={() => vote("post1", 1)} className="hover:text-[#1ba94c]">
                        <ChevronUp className="w-5 h-5" />
                      </button>
                      <span className="text-xs font-bold text-[var(--text-main)]">{votes.post1}</span>
                      <button onClick={() => vote("post1", -1)} className="hover:text-[#ef1b53]">
                        <ChevronDown className="w-5 h-5" />
                      </button>
                    </div>
                    <div className="space-y-1.5 flex-1">
                      <h2 className="text-[17px] font-bold leading-snug">
                        <Link href="/contests" className="vnoi-link">
                          [Thông báo] Khai mạc VNOI Arena Season 1 (Track CP &amp; AI Arena)
                        </Link>
                      </h2>
                      <div className="text-[12px] text-[var(--text-muted)]">
                        Posted by{" "}
                        <Link href="/users" className="font-bold text-[#ff0000] hover:underline">
                          admin
                        </Link>{" "}
                        • Hôm nay •{" "}
                        <Link href="/contests" className="vnoi-link">
                          Xem kỳ thi
                        </Link>
                      </div>
                      <p className="text-[13.5px]">
                        Kỳ thi mở đồng thời 2 bảng: bảng <strong>CP</strong> chấm tự động C++17/Python
                        và bảng <strong>AI Arena</strong> nộp file CSV dự đoán (tách Public/Private
                        Leaderboard, tự động chuẩn hóa điểm <code>BASELINE_TO_BEST</code> về thang 100).
                      </p>
                      <div className="pt-1 flex gap-2">
                        <Link href="/cp/aplusb" className="vnoi-btn inline-block">
                          Làm bài CP mẫu
                        </Link>
                        <Link href="/ai/tabular-churn-demo" className="vnoi-btn-dark inline-block">
                          Thử nộp AI Arena
                        </Link>
                      </div>
                    </div>
                  </article>

                  {/* Post 2 */}
                  <article className="pt-4 flex gap-3">
                    <div className="flex flex-col items-center w-8 shrink-0 text-[var(--text-muted)] select-none">
                      <button onClick={() => vote("post2", 1)} className="hover:text-[#1ba94c]">
                        <ChevronUp className="w-5 h-5" />
                      </button>
                      <span className="text-xs font-bold text-[var(--text-main)]">{votes.post2}</span>
                      <button onClick={() => vote("post2", -1)} className="hover:text-[#ef1b53]">
                        <ChevronDown className="w-5 h-5" />
                      </button>
                    </div>
                    <div className="space-y-1.5 flex-1">
                      <h2 className="text-[17px] font-bold leading-snug">
                        <Link href="/ai" className="vnoi-link">
                          Hướng dẫn tham gia AI Arena: Nộp CSV, chọn bài Private &amp; công thức Norm điểm
                        </Link>
                      </h2>
                      <div className="text-[12px] text-[var(--text-muted)]">
                        Posted by{" "}
                        <Link href="/users" className="font-bold text-[#ff0000] hover:underline">
                          admin
                        </Link>{" "}
                        • Hướng dẫn hệ thống
                      </div>
                      <ul className="list-disc pl-5 text-[13.5px] space-y-1">
                        <li>
                          Tải tập <code>test.csv</code> và <code>sample_submission.csv</code> trực tiếp trên trang bài AI.
                        </li>
                        <li>
                          Mỗi lần nộp, hệ thống chấm ngay cả <strong>Public</strong> lẫn{" "}
                          <strong>Private</strong> nhưng chỉ hiển thị Public cho đến khi kết thúc giải.
                        </li>
                        <li>
                          Thí sinh tick chọn tối đa <strong>2 bài nộp</strong> mang vào Private Leaderboard để tính hạng cuối cùng và độ biến động (<strong>Shake-up</strong>).
                        </li>
                      </ul>
                    </div>
                  </article>
                </div>
              )}

              {tab === "cp" && (
                <table className="vnoi-table">
                  <thead>
                    <tr>
                      <th className="w-24">ID</th>
                      <th>Problem</th>
                      <th className="w-20">Mode</th>
                      <th className="w-16">Pts</th>
                      <th className="w-28">Limits</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cpProblems.map((p) => (
                      <tr key={p.id}>
                        <td className="font-mono text-xs text-[var(--text-muted)]">{p.slug}</td>
                        <td>
                          <Link href={`/cp/${p.slug}`} className="vnoi-link font-semibold">
                            {p.title}
                          </Link>
                        </td>
                        <td>
                          <span className="px-1.5 py-0.5 text-[11px] bg-[#e3f2fd] text-[#1565c0] font-semibold">
                            {p.scoring_mode}
                          </span>
                        </td>
                        <td className="font-semibold">{p.max_score}</td>
                        <td className="text-xs text-[var(--text-muted)]">
                          {p.time_limit_ms / 1000}s / {p.memory_limit_mb}M
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {tab === "ai" && (
                <table className="vnoi-table">
                  <thead>
                    <tr>
                      <th className="w-28">Slug</th>
                      <th>AI Benchmark</th>
                      <th className="w-28">Metric</th>
                      <th className="w-28">Phase</th>
                    </tr>
                  </thead>
                  <tbody>
                    {aiProblems.map((p) => (
                      <tr key={p.id}>
                        <td className="font-mono text-xs text-[var(--text-muted)]">{p.slug}</td>
                        <td>
                          <Link href={`/ai/${p.slug}`} className="vnoi-link font-semibold">
                            {p.title}
                          </Link>
                          <div className="text-[11px] text-[var(--text-muted)]">
                            Norm: {p.norm_method} (Base {p.baseline_score}) • Limit {p.daily_limit}/day
                          </div>
                        </td>
                        <td className="text-xs font-mono font-semibold">
                          {p.metric} ({p.direction})
                        </td>
                        <td>
                          <span
                            className={`px-1.5 py-0.5 text-[11px] font-bold ${
                              p.phase === "PRIVATE_REVEALED"
                                ? "bg-[#53f23f] text-[#005a00]"
                                : "bg-[#fff3cd] text-[#856404]"
                            }`}
                          >
                            {p.phase}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Quick Combined Problems Table right below Newsfeed (classic VNOJ density) */}
          {tab === "newsfeed" && (
            <div className="space-y-2">
              <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-1">
                <h3 className="font-bold text-[15px]">Bài tập &amp; Thử thách mới nhất</h3>
                <div className="flex gap-3 text-xs">
                  <Link href="/cp" className="vnoi-link">Tất cả CP &raquo;</Link>
                  <Link href="/ai" className="vnoi-link">Tất cả AI Arena &raquo;</Link>
                </div>
              </div>
              <table className="vnoi-table">
                <thead>
                  <tr>
                    <th className="w-20">Track</th>
                    <th>Title</th>
                    <th className="w-32">Scoring / Metric</th>
                    <th className="w-24">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {cpProblems.map((p) => (
                    <tr key={`cp-${p.id}`}>
                      <td>
                        <span className="px-1.5 py-0.5 text-[11px] font-bold bg-[#e8f5e9] text-[#1b5e20] border border-[#a5d6a7]">
                          CP
                        </span>
                      </td>
                      <td>
                        <Link href={`/cp/${p.slug}`} className="vnoi-link font-semibold">
                          {p.title}
                        </Link>
                      </td>
                      <td className="text-xs font-mono">
                        {p.scoring_mode} ({p.max_score} pts)
                      </td>
                      <td>
                        <Link href={`/cp/${p.slug}`} className="vnoi-link text-xs font-semibold">
                          Solve &raquo;
                        </Link>
                      </td>
                    </tr>
                  ))}
                  {aiProblems.map((p) => (
                    <tr key={`ai-${p.id}`}>
                      <td>
                        <span className="px-1.5 py-0.5 text-[11px] font-bold bg-[#e3f2fd] text-[#0d47a1] border border-[#90caf9]">
                          AI
                        </span>
                      </td>
                      <td>
                        <Link href={`/ai/${p.slug}`} className="vnoi-link font-semibold">
                          {p.title}
                        </Link>
                      </td>
                      <td className="text-xs font-mono">
                        {p.metric} / {p.norm_method}
                      </td>
                      <td>
                        <Link href={`/ai/${p.slug}`} className="vnoi-link text-xs font-semibold">
                          Submit CSV &raquo;
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right 4 cols — Classic VNOJ Sidebar Panels */}
        <aside className="lg:col-span-4 space-y-4">
          {/* Ongoing Contests */}
          <div className="vnoi-box">
            <div className="vnoi-box-header">
              <Link href="/contests" className="hover:underline">Ongoing contests</Link>
              <Clock className="w-3.5 h-3.5 text-[#cccccc]" />
            </div>
            <div className="divide-y divide-[var(--border-color)] text-[13px]">
              {contests.length === 0 ? (
                <div className="p-3 text-xs text-[var(--text-muted)]">No ongoing contests.</div>
              ) : (
                contests.map((c) => (
                  <div key={c.id} className="p-2.5 space-y-1">
                    <Link href="/contests" className="vnoi-link font-semibold block">
                      {c.title}
                    </Link>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="px-1.5 py-0.5 bg-[#ffe0b2] text-[#e65100] font-semibold">
                        {c.contest_type}
                      </span>
                      <span className="text-[var(--text-muted)] font-mono">{c.phase}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Top Users */}
          <div className="vnoi-box">
            <div className="vnoi-box-header">
              <Link href="/users" className="hover:underline">Top users</Link>
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <table className="w-full text-[12.5px]">
              <thead>
                <tr className="bg-[var(--bg-subtle)] border-b border-[var(--border-color)] text-[var(--text-muted)]">
                  <th className="py-1.5 px-2 text-left w-8">#</th>
                  <th className="py-1.5 px-2 text-left">Username</th>
                  <th className="py-1.5 px-2 text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {cpLb.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="p-3 text-center text-[var(--text-muted)]">
                      Chưa có dữ liệu.
                    </td>
                  </tr>
                ) : (
                  cpLb.slice(0, 10).map((u) => (
                    <tr key={u.user_id} className="hover:bg-[var(--bg-subtle)]">
                      <td className="py-1.5 px-2 text-[var(--text-muted)]">{u.rank}</td>
                      <td className="py-1.5 px-2">
                        <Link
                          href="/users"
                          className="font-bold text-[#ff0000] hover:underline inline-flex items-center gap-1.5"
                        >
                          <span className="w-2.5 h-2.5 rounded-full bg-[#ff0000] inline-block" />
                          {u.username}
                        </Link>
                      </td>
                      <td className="py-1.5 px-2 text-right font-mono font-semibold">
                        {u.total_score}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Recent Submissions */}
          <div className="vnoi-box">
            <div className="vnoi-box-header">
              <Link href="/submissions" className="hover:underline">Recent submissions</Link>
              <Activity className="w-3.5 h-3.5 text-[#1ba94c]" />
            </div>
            <div className="divide-y divide-[var(--border-color)] text-[12px]">
              {recentSubs.slice(0, 8).map((s) => (
                <div key={s.id} className="px-2.5 py-1.5 flex items-center justify-between gap-2">
                  <div className="truncate">
                    <Link href={`/submissions/${s.id}`} className="text-[var(--text-muted)] font-mono mr-1 hover:underline">
                      #{s.id}
                    </Link>
                    <Link href={`/cp/${s.problem_slug}`} className="vnoi-link font-semibold">
                      {s.problem_slug}
                    </Link>
                    <span className="text-[var(--text-muted)]"> ({s.username})</span>
                  </div>
                  <Link
                    href={`/submissions/${s.id}`}
                    className={`px-1.5 py-0.5 text-[11px] shrink-0 ${verdictStyle(s.verdict)}`}
                  >
                    {s.verdict}
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
