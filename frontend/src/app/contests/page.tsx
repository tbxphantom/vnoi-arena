"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { Trophy, Code2, BrainCircuit, ArrowRight, Calendar } from "lucide-react";

export default function ContestsPage() {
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
    <div className="vnoi-container px-5 py-6 space-y-6">
      <div className="border-b-2 border-[#1ba94c] pb-2 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Trophy className="w-6 h-6 text-[#f2711c]" /> Contests
          </h1>
          <p className="text-xs text-slate-500">
            Mỗi kỳ thi kết nối trực tiếp tới các bài tập CP Judge và thử thách AI Arena thuộc kỳ thi đó.
          </p>
        </div>
        <Link
          href="/users"
          className="px-3.5 py-1.5 rounded bg-[#2366a8] hover:bg-[#1a528a] text-white text-xs font-bold"
        >
          Xem BXH tổng
        </Link>
      </div>

      {loading ? (
        <div className="text-sm text-slate-500">Đang tải danh sách kỳ thi...</div>
      ) : contests.length === 0 ? (
        <div className="p-4 rounded border border-[var(--border-color)] text-sm text-slate-500">
          Chưa có kỳ thi nào.
        </div>
      ) : (
        <div className="space-y-6">
          {contests.map((c) => {
            const cCp = cpProblems.filter((p) => p.contest_id === c.id);
            const cAi = aiProblems.filter((p) => p.contest_id === c.id);
            return (
              <div key={c.id} className="vnoi-box">
                <div className="vnoi-box-header">
                  <div className="flex items-center gap-2">
                    <span>{c.title}</span>
                    <span className="px-2 py-0.5 rounded-full bg-white/15 text-[11px]">
                      {c.contest_type}
                    </span>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      c.phase === "PRIVATE_REVEALED"
                        ? "bg-[#1ba94c] text-white"
                        : "bg-[#f2711c] text-white"
                    }`}
                  >
                    Phase: {c.phase}
                  </span>
                </div>

                <div className="p-5 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600 dark:text-slate-300">
                    <p>{c.description_md}</p>
                    <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                      <Calendar className="w-3.5 h-3.5" />
                      Bắt đầu: {c.start_time ? new Date(c.start_time).toLocaleDateString("vi-VN") : "Đang mở"}
                    </span>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    {/* Linked CP Problems */}
                    <div className="rounded border border-[var(--border-color)] p-4 bg-[var(--bg-subtle)] space-y-2.5">
                      <div className="font-bold text-sm flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5">
                          <Code2 className="w-4 h-4 text-[#1ba94c]" /> CP Track ({cCp.length} bài)
                        </span>
                        <Link href="/cp" className="text-xs text-[#1958c1] dark:text-blue-400 hover:underline">
                          Tất cả CP &raquo;
                        </Link>
                      </div>
                      {cCp.length === 0 ? (
                        <div className="text-xs text-slate-500">Chưa có bài CP trong kỳ thi này.</div>
                      ) : (
                        cCp.map((p) => (
                          <Link
                            key={p.id}
                            href={`/cp/${p.slug}`}
                            className="flex items-center justify-between p-2.5 rounded border border-[var(--border-color)] bg-[var(--bg-surface)] hover:border-[#1ba94c] transition text-sm"
                          >
                            <div>
                              <div className="font-semibold text-[#1958c1] dark:text-blue-400">
                                {p.title}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {p.scoring_mode} • {p.max_score} pts • {p.time_limit_ms}ms
                              </div>
                            </div>
                            <ArrowRight className="w-4 h-4 text-slate-400" />
                          </Link>
                        ))
                      )}
                    </div>

                    {/* Linked AI Benchmarks */}
                    <div className="rounded border border-[var(--border-color)] p-4 bg-[var(--bg-subtle)] space-y-2.5">
                      <div className="font-bold text-sm flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5">
                          <BrainCircuit className="w-4 h-4 text-[#2185d0]" /> AI Arena Track ({cAi.length} bài)
                        </span>
                        <Link href="/ai" className="text-xs text-[#2185d0] hover:underline">
                          Tất cả AI &raquo;
                        </Link>
                      </div>
                      {cAi.length === 0 ? (
                        <div className="text-xs text-slate-500">Chưa có bài AI trong kỳ thi này.</div>
                      ) : (
                        cAi.map((p) => (
                          <Link
                            key={p.id}
                            href={`/ai/${p.slug}`}
                            className="flex items-center justify-between p-2.5 rounded border border-[var(--border-color)] bg-[var(--bg-surface)] hover:border-[#2185d0] transition text-sm"
                          >
                            <div>
                              <div className="font-semibold text-[#2185d0]">{p.title}</div>
                              <div className="text-[11px] text-slate-500">
                                {p.metric} ({p.direction}) • Norm: {p.norm_method}
                              </div>
                            </div>
                            <ArrowRight className="w-4 h-4 text-slate-400" />
                          </Link>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
