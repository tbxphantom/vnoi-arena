"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { Code2, Trophy } from "lucide-react";

export default function CPListPage() {
  const [problems, setProblems] = useState<any[]>([]);
  const [lb, setLb] = useState<any[]>([]);
  const [subs, setSubs] = useState<any[]>([]);

  useEffect(() => {
    apiFetch("/api/cp/problems").then(setProblems).catch(() => {});
    apiFetch("/api/cp/leaderboard").then((d) => setLb(d.entries || [])).catch(() => {});
    apiFetch("/api/cp/submissions?limit=15").then(setSubs).catch(() => {});
  }, []);

  const badge = (v: string) => {
    if (v === "AC") return "bg-emerald-500/20 text-emerald-300 border-emerald-500/40";
    if (v === "WA") return "bg-red-500/20 text-red-300 border-red-500/40";
    if (v === "TLE") return "bg-amber-500/20 text-amber-300 border-amber-500/40";
    if (v === "CE" || v === "RE") return "bg-orange-500/20 text-orange-300 border-orange-500/40";
    return "bg-slate-700/40 text-slate-300 border-slate-600";
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-white flex items-center gap-2">
          <Code2 className="w-6 h-6 text-blue-400" /> Competitive Programming (Online Judge)
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Chọn bài tập, viết code C++ / Python và nhận kết quả chấm tự động từng test case.
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-800 font-semibold text-white">
              Danh sách bài tập
            </div>
            <table className="w-full text-sm">
              <thead className="bg-slate-950/60 text-slate-400 text-left">
                <tr>
                  <th className="px-4 py-2.5">Mã bài</th>
                  <th className="px-4 py-2.5">Tên bài</th>
                  <th className="px-4 py-2.5">Luật</th>
                  <th className="px-4 py-2.5">Giới hạn</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {problems.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-mono text-blue-400">
                      <Link href={`/cp/${p.slug}`} className="hover:underline">
                        {p.slug}
                      </Link>
                    </td>
                    <td className="px-4 py-3 font-medium text-white">
                      <Link href={`/cp/${p.slug}`} className="hover:text-blue-300">
                        {p.title}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-slate-300">{p.scoring_mode}</td>
                    <td className="px-4 py-3 text-slate-400 text-xs">
                      {p.time_limit_ms}ms / {p.memory_limit_mb}MB
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/70 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-800 font-semibold text-white">
              Bài nộp gần đây
            </div>
            <table className="w-full text-sm">
              <thead className="bg-slate-950/60 text-slate-400 text-left">
                <tr>
                  <th className="px-4 py-2">#</th>
                  <th className="px-4 py-2">Thí sinh</th>
                  <th className="px-4 py-2">Bài</th>
                  <th className="px-4 py-2">Ngôn ngữ</th>
                  <th className="px-4 py-2">Kết quả</th>
                  <th className="px-4 py-2">Điểm</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {subs.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-2.5 text-slate-500">#{s.id}</td>
                    <td className="px-4 py-2.5 text-white font-medium">{s.username}</td>
                    <td className="px-4 py-2.5 text-blue-400">
                      <Link href={`/cp/${s.problem_slug}`}>{s.problem_slug}</Link>
                    </td>
                    <td className="px-4 py-2.5 uppercase text-xs text-slate-400">{s.language}</td>
                    <td className="px-4 py-2.5">
                      <span className={`px-2 py-0.5 rounded border text-xs font-bold ${badge(s.verdict)}`}>
                        {s.verdict}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-200">{s.score}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/70 h-fit overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-800 font-semibold text-white flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-400" /> Bảng xếp hạng CP
          </div>
          <div className="divide-y divide-slate-800">
            {lb.length === 0 ? (
              <div className="p-4 text-sm text-slate-500">Chưa có bài chấm nào.</div>
            ) : (
              lb.map((e) => (
                <div key={e.user_id} className="px-4 py-3 flex items-center justify-between text-sm">
                  <div className="flex items-center gap-3">
                    <span className="w-6 text-center font-bold text-slate-400">#{e.rank}</span>
                    <div>
                      <div className="font-semibold text-white">{e.username}</div>
                      <div className="text-xs text-slate-400">AC: {e.solved_count} bài</div>
                    </div>
                  </div>
                  <div className="font-mono font-bold text-blue-400">{e.total_score}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
