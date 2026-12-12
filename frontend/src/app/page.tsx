"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { Code2, BrainCircuit, ArrowRight, Trophy, Layers } from "lucide-react";

export default function HomePage() {
  const [contests, setContests] = useState<any[]>([]);
  const [cpProblems, setCpProblems] = useState<any[]>([]);
  const [aiProblems, setAiProblems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiFetch("/api/contests").catch(() => []),
      apiFetch("/api/cp/problems").catch(() => []),
      apiFetch("/api/ai/problems").catch(() => []),
    ]).then(([c, cp, ai]) => {
      setContests(c);
      setCpProblems(cp);
      setAiProblems(ai);
      setLoading(false);
    });
  }, []);

  return (
    <div className="space-y-10">
      {/* Hero */}
      <section className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950/40 p-8 md:p-10">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-300 text-xs font-medium mb-4">
          <Layers className="w-3.5 h-3.5" /> Unified CP + AI Arena Platform
        </div>
        <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight">
          Chấm bài thuật toán <span className="text-blue-400">CP</span> &amp; Đấu trường{" "}
          <span className="text-cyan-400">AI Arena</span>
        </h1>
        <p className="mt-3 text-slate-300 max-w-2xl leading-relaxed">
          Hệ thống kết hợp Online Judge chuẩn ICPC/IOI (C++, Python) và nền tảng thi AI nộp file CSV
          với chấm song song Public/Private Leaderboard, chuẩn hóa điểm tự động (0–100) và theo dõi Shake-up.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/cp"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold transition"
          >
            <Code2 className="w-4 h-4" /> Vào CP Judge <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/ai"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold transition"
          >
            <BrainCircuit className="w-4 h-4" /> Vào AI Arena <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Active Contests */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <Trophy className="w-5 h-5 text-amber-400" /> Kỳ thi đang mở
        </h2>
        {loading ? (
          <div className="text-slate-400 text-sm">Đang tải dữ liệu từ server...</div>
        ) : contests.length === 0 ? (
          <div className="text-slate-400 text-sm">Chưa có kỳ thi nào.</div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {contests.map((c) => (
              <div
                key={c.id}
                className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                      {c.contest_type}
                    </span>
                    <span
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                        c.phase === "PRIVATE_REVEALED"
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                          : "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                      }`}
                    >
                      Phase: {c.phase}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-white">{c.title}</h3>
                  <p className="text-sm text-slate-400 mt-1">{c.description_md}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Quick Lists */}
      <div className="grid md:grid-cols-2 gap-6">
        <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-white flex items-center gap-2">
              <Code2 className="w-4 h-4 text-blue-400" /> Bài tập CP mới nhất
            </h3>
            <Link href="/cp" className="text-xs text-blue-400 hover:underline">
              Xem tất cả
            </Link>
          </div>
          {cpProblems.map((p) => (
            <Link
              key={p.id}
              href={`/cp/${p.slug}`}
              className="block p-3 rounded-lg bg-slate-950/60 hover:bg-slate-800/70 border border-slate-800/80 transition"
            >
              <div className="font-semibold text-white">{p.title}</div>
              <div className="text-xs text-slate-400 mt-0.5">
                {p.scoring_mode} • TL: {p.time_limit_ms}ms • ML: {p.memory_limit_mb}MB
              </div>
            </Link>
          ))}
        </section>

        <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-white flex items-center gap-2">
              <BrainCircuit className="w-4 h-4 text-cyan-400" /> Thử thách AI Arena
            </h3>
            <Link href="/ai" className="text-xs text-cyan-400 hover:underline">
              Xem tất cả
            </Link>
          </div>
          {aiProblems.map((p) => (
            <Link
              key={p.id}
              href={`/ai/${p.slug}`}
              className="block p-3 rounded-lg bg-slate-950/60 hover:bg-slate-800/70 border border-slate-800/80 transition"
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-white">{p.title}</span>
                <span className="text-[11px] px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300">
                  {p.metric}
                </span>
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                Norm: {p.norm_method} • Phase: {p.phase} • Limit: {p.daily_limit}/ngày
              </div>
            </Link>
          ))}
        </section>
      </div>
    </div>
  );
}
