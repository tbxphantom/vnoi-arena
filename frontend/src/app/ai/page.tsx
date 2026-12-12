"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { Search, Trophy, ArrowRight, Filter } from "lucide-react";

export default function AIListPage() {
  const [problems, setProblems] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [phaseFilter, setPhaseFilter] = useState("ALL");

  useEffect(() => {
    apiFetch("/api/ai/problems").then(setProblems).catch(() => {});
  }, []);

  const filtered = problems.filter((p) => {
    const matchText =
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.slug.toLowerCase().includes(search.toLowerCase());
    const matchPhase = phaseFilter === "ALL" || p.phase === phaseFilter;
    return matchText && matchPhase;
  });

  return (
    <div className="bg-[#f6f8fa] min-h-[calc(100vh-110px)]">
      {/* PTIT AI Arena Deep Slate-Navy Constellation Hero Band */}
      <div className="arena-hero-bg text-white py-10">
        <div className="max-w-[1200px] mx-auto px-5 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-semibold tracking-wide uppercase">
            <Trophy className="w-3.5 h-3.5 text-[#f2711c]" /> Public Benchmarks &amp; AI Competitions
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight">
            Public Benchmarks and Competitions
          </h1>
          <p className="text-blue-100 text-sm max-w-2xl">
            Nền tảng đánh giá mô hình AI/ML theo chuẩn Codabench &amp; Kaggle: nộp file CSV,
            tách tập Public / Private tự động, chuẩn hóa điểm thang 0–100 và công bố Shake-up.
          </p>

          {/* Pill Search Bar */}
          <div className="max-w-lg pt-2">
            <div className="relative">
              <Search className="w-4 h-4 text-blue-200 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search Competitions by title or slug..."
                className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white/15 border border-white/25 text-white placeholder-blue-200 text-sm focus:outline-none focus:bg-white/20"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Container */}
      <div className="max-w-[1200px] mx-auto px-5 py-8 space-y-6">
        {/* Filters Card (Fomantic UI style) */}
        <div className="arena-card p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm font-bold text-[#133046]">
            <Filter className="w-4 h-4 text-[#42637c]" /> Filters
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {["ALL", "PUBLIC", "FROZEN", "PRIVATE_REVEALED"].map((ph) => (
              <button
                key={ph}
                onClick={() => setPhaseFilter(ph)}
                className={`px-3 py-1.5 rounded-full font-semibold transition ${
                  phaseFilter === ph
                    ? "bg-[#42637c] text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                {ph === "ALL" ? "All Status" : ph}
              </button>
            ))}
          </div>
        </div>

        {/* Benchmarks Grid */}
        {filtered.length === 0 ? (
          <div className="p-5 rounded-md bg-[#fffaf3] border border-[#c9ba9b] text-[#573a08] text-sm font-medium">
            No competitions found matching your filter.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-5">
            {filtered.map((p) => (
              <Link
                key={p.id}
                href={`/ai/${p.slug}`}
                className="arena-card hover:border-[#2185d0] transition flex flex-col justify-between overflow-hidden group"
              >
                <div>
                  <div className="arena-card-header flex items-center justify-between gap-2">
                    <span className="text-xs font-mono text-[#42637c]">{p.slug}</span>
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                        p.phase === "PRIVATE_REVEALED"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {p.phase}
                    </span>
                  </div>
                  <div className="p-5 space-y-3">
                    <h2 className="text-lg font-bold text-[#133046] group-hover:text-[#2185d0] transition">
                      {p.title}
                    </h2>
                    <div className="flex flex-wrap gap-2 text-xs">
                      <span className="px-2.5 py-1 rounded bg-blue-50 text-[#2185d0] font-semibold border border-blue-200">
                        Metric: {p.metric} ({p.direction})
                      </span>
                      <span className="px-2.5 py-1 rounded bg-slate-100 text-slate-700 font-semibold border border-slate-200">
                        Norm: {p.norm_method}
                      </span>
                    </div>
                    <div className="text-xs text-gray-600">
                      Baseline: <strong>{p.baseline_score}</strong> • Limit:{" "}
                      <strong>{p.daily_limit}</strong> submissions/day • Private select:{" "}
                      <strong>{p.max_selected}</strong>
                    </div>
                  </div>
                </div>
                <div className="px-5 py-3 bg-[#fafafa] border-t border-gray-200 flex items-center justify-between">
                  <span className="text-xs text-gray-500">Click to open benchmark</span>
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#42637c] group-hover:bg-[#2185d0] text-white text-xs font-semibold transition">
                    Participate <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
