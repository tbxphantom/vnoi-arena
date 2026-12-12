"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { Trophy, Users, Upload, Code2, BrainCircuit, Clock, ArrowRight } from "lucide-react";

export default function HomePage() {
  const [contests, setContests] = useState<any[]>([]);
  const [cpProblems, setCpProblems] = useState<any[]>([]);
  const [aiProblems, setAiProblems] = useState<any[]>([]);
  const [cpLb, setCpLb] = useState<any[]>([]);
  const [recentSubs, setRecentSubs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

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
      setLoading(false);
    });
  }, []);

  const verdictStyle = (v: string) => {
    if (v === "AC") return "bg-[#53f23f] text-[#005a00] font-bold";
    if (v === "WA") return "bg-[#cccccc] text-[#ef1b53] font-bold";
    if (v === "TLE" || v === "CE" || v === "MLE") return "bg-[#cccccc] text-black font-bold";
    if (v === "RE") return "bg-[#fab623] text-black font-bold";
    return "bg-gray-200 text-gray-700";
  };

  return (
    <div className="vnoi-container px-5 py-6 space-y-6">
      {/* VNOJ Welcome Announcement Box */}
      <section className="vnoi-box">
        <div className="vnoi-box-header">
          <span>Chào mừng đến với VNOI Online Judge &amp; AI Arena!</span>
          <span className="text-xs font-normal text-gray-300">Unified CP + AI Platform</span>
        </div>
        <div className="p-4 text-[14px] flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <p>
              Hệ thống luyện tập và thi đấu kết hợp{" "}
              <strong className="text-[#1ba94c]">Competitive Programming (VNOJ)</strong> và{" "}
              <strong className="text-[#2185d0]">AI Arena (Benchmark &amp; Public/Private Leaderboard)</strong>.
            </p>
            <p className="text-xs text-slate-500">
              Chấm bài tốc độ cao trên Binary VPS (0ms cold start) — hỗ trợ Monaco Editor, LaTeX/KaTeX, Polars CSV Scoring &amp; chuẩn hóa điểm động 0–100.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/cp"
              className="px-4 py-2 rounded bg-[#2366a8] hover:bg-[#1a528a] text-white text-sm font-semibold transition inline-flex items-center gap-1.5"
            >
              <Code2 className="w-4 h-4" /> Luyện tập CP
            </Link>
            <Link
              href="/ai"
              className="px-4 py-2 rounded bg-[#42637c] hover:bg-[#2f4b61] text-white text-sm font-semibold transition inline-flex items-center gap-1.5"
            >
              <BrainCircuit className="w-4 h-4" /> Vào AI Arena
            </Link>
            <Link
              href="/contests"
              className="px-4 py-2 rounded bg-[#1ba94c] hover:bg-[#158c3e] text-white text-sm font-semibold transition inline-flex items-center gap-1.5"
            >
              <Trophy className="w-4 h-4" /> Kỳ thi
            </Link>
          </div>
        </div>
      </section>

      {/* Main 2-column VNOJ layout */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* AI Arena Featured Benchmarks */}
          <section className="arena-card">
            <div className="arena-hero-bg px-5 py-4 text-white flex items-center justify-between">
              <div>
                <div className="text-xs uppercase tracking-wider text-blue-200 font-semibold">
                  AI Arena Benchmarks
                </div>
                <h2 className="text-lg font-bold">Các thử thách AI đang mở nộp bài</h2>
              </div>
              <Link
                href="/ai"
                className="px-3.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-semibold transition inline-flex items-center gap-1"
              >
                Browse all benchmarks <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="p-4 bg-[var(--bg-subtle)] space-y-3">
              {loading ? (
                <div className="text-sm text-slate-500">Đang tải dữ liệu...</div>
              ) : aiProblems.length === 0 ? (
                <div className="p-3 rounded bg-amber-50 border border-amber-300 text-amber-900 text-sm">
                  Chưa có bài AI Arena nào.
                </div>
              ) : (
                aiProblems.map((p) => (
                  <Link
                    key={p.id}
                    href={`/ai/${p.slug}`}
                    className="block bg-[var(--bg-surface)] border border-[var(--border-color)] hover:border-[#2185d0] rounded-md p-4 transition"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-[#2185d0] text-[15px]">{p.title}</span>
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                        <span className="px-2 py-0.5 rounded bg-blue-500/15 text-[#2185d0] border border-blue-500/30">
                          {p.metric} ({p.direction})
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded ${
                            p.phase === "PRIVATE_REVEALED"
                              ? "bg-emerald-500/15 text-[#1ba94c]"
                              : "bg-amber-500/15 text-amber-600"
                          }`}
                        >
                          {p.phase}
                        </span>
                      </div>
                    </div>
                    <div className="mt-1.5 text-xs text-slate-500 flex flex-wrap gap-4">
                      <span>Norm: <strong>{p.norm_method}</strong> (Baseline: {p.baseline_score})</span>
                      <span>Limit: {p.daily_limit}/ngày</span>
                      <span>Private select: tối đa {p.max_selected}</span>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </section>

          {/* Latest CP Problems */}
          <section className="space-y-2">
            <div className="flex items-center justify-between border-b-2 border-[#1ba94c] pb-1.5">
              <h2 className="font-bold text-base">Danh sách bài tập CP mới nhất</h2>
              <Link href="/cp" className="text-xs font-semibold text-[#1958c1] dark:text-blue-400 hover:underline">
                Xem tất cả bài tập &raquo;
              </Link>
            </div>
            <table className="vnoi-table">
              <thead>
                <tr>
                  <th className="w-28">ID</th>
                  <th>Problem</th>
                  <th className="w-20">Mode</th>
                  <th className="w-20">Points</th>
                  <th className="w-32">Limits</th>
                </tr>
              </thead>
              <tbody>
                {cpProblems.map((p) => (
                  <tr key={p.id}>
                    <td className="font-mono text-xs text-slate-500">{p.slug}</td>
                    <td>
                      <Link
                        href={`/cp/${p.slug}`}
                        className="font-semibold text-[#1958c1] dark:text-blue-400 hover:underline"
                      >
                        {p.title}
                      </Link>
                    </td>
                    <td>
                      <span className="px-2 py-0.5 text-[11px] rounded-full bg-sky-500/15 text-sky-600 dark:text-sky-300 font-semibold">
                        {p.scoring_mode}
                      </span>
                    </td>
                    <td className="font-semibold">{p.max_score}</td>
                    <td className="text-xs text-slate-500">
                      {p.time_limit_ms}ms / {p.memory_limit_mb}MB
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {/* PTIT AI Arena Style Statistics Card */}
          <section className="arena-card">
            <div className="arena-card-header">Statistics</div>
            <div className="grid grid-cols-3 divide-x divide-[var(--border-color)] py-5 text-center">
              <Link href="/contests" className="px-2 flex flex-col items-center hover:opacity-80 transition">
                <Trophy className="w-8 h-8 text-[#f2711c] mb-1.5" />
                <div className="text-2xl font-extrabold">{contests.length}</div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mt-0.5">
                  Contests
                </div>
              </Link>
              <Link href="/cp" className="px-2 flex flex-col items-center hover:opacity-80 transition">
                <Users className="w-8 h-8 text-[#2185d0] mb-1.5" />
                <div className="text-2xl font-extrabold">
                  {cpProblems.length + aiProblems.length}
                </div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mt-0.5">
                  CP &amp; AI Problems
                </div>
              </Link>
              <Link href="/submissions" className="px-2 flex flex-col items-center hover:opacity-80 transition">
                <Upload className="w-8 h-8 text-[#1ba94c] mb-1.5" />
                <div className="text-2xl font-extrabold">{recentSubs.length}+</div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mt-0.5">
                  Submissions
                </div>
              </Link>
            </div>
          </section>
        </div>

        {/* Right 1/3 VNOJ Sidebar (every item linked!) */}
        <aside className="space-y-5">
          <div className="vnoi-box">
            <div className="vnoi-box-header">
              <Link href="/contests" className="hover:underline">Ongoing contests</Link>
              <Clock className="w-4 h-4 text-gray-300" />
            </div>
            <div className="divide-y divide-[var(--border-color)] text-sm">
              {contests.map((c) => (
                <Link key={c.id} href="/contests" className="block p-3 space-y-1 hover:bg-[var(--bg-subtle)] transition">
                  <div className="font-semibold text-[#1958c1] dark:text-blue-400">{c.title}</div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="px-2 py-0.5 rounded-full bg-orange-500/15 text-orange-600 font-semibold">
                      {c.contest_type}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-[#1ba94c] font-semibold">
                      {c.phase}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div className="vnoi-box">
            <div className="vnoi-box-header">
              <Link href="/users" className="hover:underline">Top users (CP)</Link>
              <Trophy className="w-4 h-4 text-amber-400" />
            </div>
            <div className="divide-y divide-[var(--border-color)] text-xs">
              {cpLb.slice(0, 8).map((u) => (
                <Link
                  key={u.user_id}
                  href="/users"
                  className="px-3 py-2 flex items-center justify-between hover:bg-[var(--bg-subtle)] transition"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-500 w-5">#{u.rank}</span>
                    <span className="font-bold text-[#d91e18] dark:text-red-400">{u.username}</span>
                  </div>
                  <span className="font-mono font-semibold">{u.total_score}</span>
                </Link>
              ))}
            </div>
          </div>

          <div className="vnoi-box">
            <div className="vnoi-box-header">
              <Link href="/submissions" className="hover:underline">Recent submissions</Link>
            </div>
            <div className="divide-y divide-[var(--border-color)] text-xs">
              {recentSubs.slice(0, 6).map((s) => (
                <div key={s.id} className="px-3 py-2 flex items-center justify-between gap-2">
                  <div className="truncate">
                    <Link href={`/submissions/${s.id}`} className="font-mono text-slate-500 hover:underline mr-1">
                      #{s.id}
                    </Link>
                    <Link href="/users" className="font-bold text-[#1958c1] dark:text-blue-400 hover:underline">
                      {s.username}
                    </Link>{" "}
                    &rarr;{" "}
                    <Link href={`/cp/${s.problem_slug}`} className="hover:underline font-medium">
                      {s.problem_slug}
                    </Link>
                  </div>
                  <Link
                    href={`/submissions/${s.id}`}
                    className={`px-1.5 py-0.5 rounded text-[11px] ${verdictStyle(s.verdict)}`}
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
