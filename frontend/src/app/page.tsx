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
    <div className="max-w-[1200px] mx-auto bg-white border-x border-[#cccccc] min-h-[calc(100vh-110px)] px-5 py-6 space-y-6">
      {/* VNOJ Welcome Announcement Box */}
      <section className="vnoi-box">
        <div className="vnoi-box-header">
          <span>Chào mừng đến với VNOI Online Judge &amp; AI Arena!</span>
          <span className="text-xs font-normal text-gray-300">CP + AI Competition Platform</span>
        </div>
        <div className="p-4 text-[14px] text-[#2e2e2e] flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <p>
              Hệ thống luyện tập và thi đấu kết hợp{" "}
              <strong className="text-[#1ba94c]">Competitive Programming (VNOJ)</strong> và{" "}
              <strong className="text-[#133046]">AI Arena (Benchmark &amp; Public/Private Leaderboard)</strong>.
            </p>
            <p className="text-xs text-gray-500">
              Chấm tự động C++17 / Python 3 và chấm file dự đoán CSV bằng Polars với chuẩn hóa điểm động 0–100.
            </p>
          </div>
          <div className="flex gap-2">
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
          </div>
        </div>
      </section>

      {/* Main 2-column VNOJ layout (2/3 left + 1/3 right sidebar) */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left 2/3 Column */}
        <div className="lg:col-span-2 space-y-6">
          {/* AI Arena Featured Benchmarks (PTIT AI Arena Style) */}
          <section className="arena-card overflow-hidden">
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
            <div className="p-4 bg-[#f6f8fa] space-y-3">
              {loading ? (
                <div className="text-sm text-gray-500">Đang tải dữ liệu...</div>
              ) : aiProblems.length === 0 ? (
                <div className="p-3 rounded bg-[#fffaf3] border border-[#e0b4b4] text-[#573a08] text-sm">
                  Chưa có bài AI Arena nào.
                </div>
              ) : (
                aiProblems.map((p) => (
                  <Link
                    key={p.id}
                    href={`/ai/${p.slug}`}
                    className="block bg-white border border-[#d4d4d5] hover:border-[#2185d0] rounded-md p-4 transition"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-[#133046] hover:text-[#2185d0] text-[15px]">
                        {p.title}
                      </span>
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                        <span className="px-2 py-0.5 rounded bg-blue-50 text-[#2185d0] border border-blue-200">
                          {p.metric} ({p.direction})
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded border ${
                            p.phase === "PRIVATE_REVEALED"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-amber-50 text-amber-800 border-amber-200"
                          }`}
                        >
                          {p.phase}
                        </span>
                      </div>
                    </div>
                    <div className="mt-1.5 text-xs text-gray-600 flex flex-wrap gap-4">
                      <span>Norm: <strong>{p.norm_method}</strong> (Baseline: {p.baseline_score})</span>
                      <span>Limit: {p.daily_limit} lần/ngày</span>
                      <span>Private select: tối đa {p.max_selected} bài</span>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </section>

          {/* Latest CP Problems (VNOJ crisp table) */}
          <section className="space-y-2">
            <div className="flex items-center justify-between border-b-2 border-[#1ba94c] pb-1.5">
              <h2 className="font-bold text-[#231f20] text-base">Danh sách bài tập CP mới nhất</h2>
              <Link href="/cp" className="text-xs font-semibold text-[#1958c1] hover:underline">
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
                    <td className="font-mono text-xs text-gray-600">{p.slug}</td>
                    <td>
                      <Link
                        href={`/cp/${p.slug}`}
                        className="font-semibold text-[#1958c1] hover:text-[#0645ad] hover:underline"
                      >
                        {p.title}
                      </Link>
                    </td>
                    <td>
                      <span className="px-2 py-0.5 text-[11px] rounded-full bg-sky-100 text-sky-800 font-semibold">
                        {p.scoring_mode}
                      </span>
                    </td>
                    <td className="font-semibold text-gray-800">{p.max_score}</td>
                    <td className="text-xs text-gray-600">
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
            <div className="grid grid-cols-3 divide-x divide-gray-200 py-5 text-center">
              <div className="px-2 flex flex-col items-center">
                <Trophy className="w-8 h-8 text-[#f2711c] mb-1.5" />
                <div className="text-2xl font-extrabold text-[#133046]">{contests.length}</div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-gray-500 mt-0.5">
                  Active Contests
                </div>
              </div>
              <div className="px-2 flex flex-col items-center">
                <Users className="w-8 h-8 text-[#2185d0] mb-1.5" />
                <div className="text-2xl font-extrabold text-[#133046]">
                  {cpProblems.length + aiProblems.length}
                </div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-gray-500 mt-0.5">
                  CP &amp; AI Problems
                </div>
              </div>
              <div className="px-2 flex flex-col items-center">
                <Upload className="w-8 h-8 text-[#1ba94c] mb-1.5" />
                <div className="text-2xl font-extrabold text-[#133046]">{recentSubs.length}+</div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-gray-500 mt-0.5">
                  Recent Submissions
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Right 1/3 VNOJ Sidebar */}
        <aside className="space-y-5">
          {/* Ongoing Contests */}
          <div className="vnoi-box">
            <div className="vnoi-box-header">
              <span>Ongoing contests</span>
              <Clock className="w-4 h-4 text-gray-300" />
            </div>
            <div className="divide-y divide-gray-200 text-sm">
              {contests.length === 0 ? (
                <div className="p-3 text-gray-500 text-xs">Không có kỳ thi nào.</div>
              ) : (
                contests.map((c) => (
                  <div key={c.id} className="p-3 space-y-1">
                    <div className="font-semibold text-[#1958c1]">{c.title}</div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="px-2 py-0.5 rounded-full bg-orange-100 text-orange-800 font-semibold">
                        {c.contest_type}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold">
                        {c.phase}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Top Users Mini-Leaderboard */}
          <div className="vnoi-box">
            <div className="vnoi-box-header">
              <span>Top users (CP)</span>
              <Trophy className="w-4 h-4 text-amber-400" />
            </div>
            <table className="w-full text-xs">
              <thead className="bg-gray-100 text-gray-600 border-b border-gray-300">
                <tr>
                  <th className="py-1.5 px-2.5 text-left w-8">#</th>
                  <th className="py-1.5 px-2.5 text-left">User</th>
                  <th className="py-1.5 px-2.5 text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {cpLb.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="p-3 text-center text-gray-500">
                      Chưa có dữ liệu xếp hạng.
                    </td>
                  </tr>
                ) : (
                  cpLb.slice(0, 8).map((u) => (
                    <tr key={u.user_id} className="hover:bg-blue-50/50">
                      <td className="py-2 px-2.5 font-semibold text-gray-500">{u.rank}</td>
                      <td className="py-2 px-2.5 font-bold text-[#d91e18] flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#d91e18] inline-block" />
                        {u.username}
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono font-semibold text-gray-800">
                        {u.total_score}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Recent Submissions Compact */}
          <div className="vnoi-box">
            <div className="vnoi-box-header">
              <span>Recent submissions</span>
            </div>
            <div className="divide-y divide-gray-200 text-xs">
              {recentSubs.length === 0 ? (
                <div className="p-3 text-gray-500">Chưa có bài nộp nào.</div>
              ) : (
                recentSubs.slice(0, 6).map((s) => (
                  <div key={s.id} className="px-3 py-2 flex items-center justify-between gap-2">
                    <div className="truncate">
                      <span className="font-bold text-[#1958c1]">{s.username}</span>{" "}
                      <span className="text-gray-400">&rarr;</span>{" "}
                      <Link href={`/cp/${s.problem_slug}`} className="hover:underline font-medium">
                        {s.problem_slug}
                      </Link>
                    </div>
                    <span className={`px-1.5 py-0.5 rounded text-[11px] ${verdictStyle(s.verdict)}`}>
                      {s.verdict}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
