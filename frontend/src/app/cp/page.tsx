"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { Search, Shuffle, Trophy } from "lucide-react";

export default function CPListPage() {
  const router = useRouter();
  const [problems, setProblems] = useState<any[]>([]);
  const [lb, setLb] = useState<any[]>([]);
  const [subs, setSubs] = useState<any[]>([]);
  const [query, setQuery] = useState("");
  const [modeFilter, setModeFilter] = useState("ALL");

  useEffect(() => {
    apiFetch("/api/cp/problems").then(setProblems).catch(() => {});
    apiFetch("/api/cp/leaderboard").then((d) => setLb(d.entries || [])).catch(() => {});
    apiFetch("/api/cp/submissions?limit=20").then(setSubs).catch(() => {});
  }, []);

  const filtered = problems.filter((p) => {
    const matchText =
      p.title.toLowerCase().includes(query.toLowerCase()) ||
      p.slug.toLowerCase().includes(query.toLowerCase());
    const matchMode = modeFilter === "ALL" || p.scoring_mode === modeFilter;
    return matchText && matchMode;
  });

  const verdictStyle = (v: string) => {
    if (v === "AC") return "bg-[#53f23f] text-[#005a00]";
    if (v === "WA") return "bg-[#cccccc] text-[#ef1b53]";
    if (v === "TLE" || v === "MLE" || v === "CE") return "bg-[#cccccc] text-black";
    if (v === "RE") return "bg-[#fab623] text-black";
    return "bg-gray-200 text-gray-700";
  };

  return (
    <div className="vnoi-container px-5 py-6 space-y-6">
      <div className="border-b-2 border-[#1ba94c] pb-2 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Problems</h1>
        <Link href="/submissions" className="text-xs font-semibold text-[#1958c1] dark:text-blue-400 hover:underline">
          All Submissions ({filtered.length} bài tập) &raquo;
        </Link>
      </div>

      {/* VNOJ 2-column layout: 3/4 table + 1/4 right search/leaderboard sidebar */}
      <div className="grid lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3 space-y-8">
          <table className="vnoi-table">
            <thead>
              <tr>
                <th className="w-28">ID</th>
                <th>Problem</th>
                <th className="w-24">Category</th>
                <th className="w-20">Points</th>
                <th className="w-36">Limits</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center text-gray-500 py-6">
                    Không tìm thấy bài tập phù hợp.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => (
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
                      <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 text-[11px] font-semibold">
                        {p.scoring_mode}
                      </span>
                    </td>
                    <td className="font-semibold">{p.max_score}</td>
                    <td className="text-xs text-gray-600">
                      {p.time_limit_ms}ms / {p.memory_limit_mb}MB
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          {/* Recent Submissions */}
          <div className="space-y-2">
            <h2 className="text-lg font-bold text-[#231f20] border-b border-gray-300 pb-1">
              Recent Submissions
            </h2>
            <table className="vnoi-table">
              <thead>
                <tr>
                  <th className="w-16">#</th>
                  <th>User</th>
                  <th>Problem</th>
                  <th className="w-20">Lang</th>
                  <th className="w-24">Result</th>
                  <th className="w-20">Score</th>
                  <th className="w-20">Time</th>
                </tr>
              </thead>
              <tbody>
                {subs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center text-gray-500 py-4">
                      Chưa có bài nộp nào.
                    </td>
                  </tr>
                ) : (
                  subs.map((s) => (
                    <tr key={s.id}>
                      <td className="font-mono text-xs font-bold">
                        <Link href={`/submissions/${s.id}`} className="text-[#1958c1] dark:text-blue-400 hover:underline">
                          #{s.id}
                        </Link>
                      </td>
                      <td className="font-bold">
                        <Link href="/users" className="text-[#d91e18] dark:text-red-400 hover:underline">
                          {s.username}
                        </Link>
                      </td>
                      <td>
                        <Link
                          href={`/cp/${s.problem_slug}`}
                          className="text-[#1958c1] hover:underline font-medium"
                        >
                          {s.problem_title || s.problem_slug}
                        </Link>
                      </td>
                      <td className="uppercase text-xs font-mono text-gray-700">{s.language}</td>
                      <td>
                        <span
                          className={`px-2 py-0.5 rounded text-xs font-bold ${verdictStyle(
                            s.verdict
                          )}`}
                        >
                          {s.verdict}
                        </span>
                      </td>
                      <td className="font-mono font-semibold">{s.score}</td>
                      <td className="font-mono text-xs text-gray-600">{s.max_time_ms}ms</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right VNOJ Sidebar */}
        <aside className="space-y-5">
          {/* Problem Search Widget */}
          <div className="vnoi-box">
            <div className="vnoi-box-header">
              <span>Problem search</span>
              <Search className="w-4 h-4 text-gray-300" />
            </div>
            <div className="p-3 space-y-3 text-sm">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by title or ID..."
                className="w-full px-2.5 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:border-[#2366a8]"
              />
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  Scoring mode
                </label>
                <select
                  value={modeFilter}
                  onChange={(e) => setModeFilter(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-gray-300 rounded text-sm bg-white"
                >
                  <option value="ALL">All modes</option>
                  <option value="IOI">IOI (Subtasks/Partial)</option>
                  <option value="ICPC">ICPC (All or nothing)</option>
                </select>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => {}}
                  className="flex-1 py-1.5 rounded bg-[#2366a8] hover:bg-[#1a528a] text-white text-xs font-semibold"
                >
                  Go
                </button>
                <button
                  onClick={() => {
                    if (problems.length > 0) {
                      const pick = problems[Math.floor(Math.random() * problems.length)];
                      router.push(`/cp/${pick.slug}`);
                    }
                  }}
                  className="flex-1 py-1.5 rounded bg-[#202123] hover:bg-[#3f4147] text-white text-xs font-semibold inline-flex items-center justify-center gap-1"
                >
                  <Shuffle className="w-3 h-3" /> Random
                </button>
              </div>
            </div>
          </div>

          {/* Top Users */}
          <div className="vnoi-box">
            <div className="vnoi-box-header">
              <span>Top users</span>
              <Trophy className="w-4 h-4 text-amber-400" />
            </div>
            <div className="divide-y divide-gray-200 text-xs">
              {lb.length === 0 ? (
                <div className="p-3 text-gray-500">Chưa có xếp hạng.</div>
              ) : (
                lb.map((e) => (
                  <div key={e.user_id} className="px-3 py-2 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-gray-500 w-5">#{e.rank}</span>
                      <span className="font-bold text-[#d91e18]">{e.username}</span>
                    </div>
                    <span className="font-mono font-semibold text-gray-800">{e.total_score}</span>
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
