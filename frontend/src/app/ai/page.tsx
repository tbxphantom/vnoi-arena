"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { Search, Trophy, Database, Upload, ArrowRight, Sparkles } from "lucide-react";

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
    <div className="min-h-[calc(100vh-96px)]">
      {/* PTIT AI Arena Constellation Hero Banner */}
      <div
        className="text-white py-9 border-b border-black/20"
        style={{
          backgroundColor: "#133046",
          backgroundImage:
            "radial-gradient(circle at 18% 30%, rgba(33,133,208,0.32) 0%, transparent 45%), radial-gradient(circle at 82% 70%, rgba(27,169,76,0.22) 0%, transparent 45%), linear-gradient(135deg, #133046 0%, #1c4463 100%)",
        }}
      >
        <div className="max-w-[1140px] mx-auto px-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-semibold tracking-wide uppercase">
              <Sparkles className="w-3.5 h-3.5 text-[#f2711c]" /> Olympic AI Arena • Codabench Style
            </div>
            <Link
              href="/contests"
              className="text-xs text-blue-200 hover:text-white underline"
            >
              Xem lịch kỳ thi &raquo;
            </Link>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
            Public Benchmarks &amp; AI Competitions
          </h1>
          <p className="text-blue-100 text-sm max-w-2xl">
            Tải bộ dữ liệu đầy đủ <strong>Train / Public Test / Private Test</strong>, huấn luyện mô hình
            AI/ML và nộp file CSV dự đoán. Hệ thống tự động chấm điểm, chuẩn hóa thang <strong>0–100</strong> và
            công bố <strong>Shake-up</strong> khi mở pha Private.
          </p>

          <div className="max-w-lg pt-1 relative">
            <Search className="w-4 h-4 text-blue-200 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm cuộc thi AI (vd: MNIST, Churn)..."
              className="w-full pl-10 pr-4 py-2 rounded-full bg-white/15 border border-white/25 text-white placeholder-blue-200 text-sm focus:outline-none focus:bg-white/20"
            />
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-[1140px] mx-auto px-5 py-6 space-y-6">
        {/* PTIT 3-column KPI Statistics Strip */}
        <div className="bg-[var(--bg-surface)] border border-[var(--border-color)] rounded grid grid-cols-3 divide-x divide-[var(--border-color)] py-4 text-center shadow-sm">
          <div className="px-2 flex flex-col items-center">
            <Trophy className="w-7 h-7 text-[#f2711c] mb-1" />
            <div className="text-xl font-extrabold">{problems.length}</div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Active Benchmarks
            </div>
          </div>
          <div className="px-2 flex flex-col items-center">
            <Database className="w-7 h-7 text-[#2185d0] mb-1" />
            <div className="text-xl font-extrabold">Train + Pub/Priv</div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Phase-Gated Datasets
            </div>
          </div>
          <div className="px-2 flex flex-col items-center">
            <Upload className="w-7 h-7 text-[#1ba94c] mb-1" />
            <div className="text-xl font-extrabold">0 – 100</div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Normalized Scoring
            </div>
          </div>
        </div>

        {/* Phase Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Danh sách thử thách AI ({filtered.length})</h2>
          <div className="flex flex-wrap gap-1.5 text-xs">
            {["ALL", "PUBLIC", "FROZEN", "PRIVATE_REVEALED"].map((ph) => (
              <button
                key={ph}
                onClick={() => setPhaseFilter(ph)}
                className={`px-3 py-1 rounded-full font-semibold transition ${
                  phaseFilter === ph
                    ? "bg-[#133046] text-white"
                    : "bg-[var(--bg-surface)] border border-[var(--border-color)]"
                }`}
              >
                {ph === "ALL" ? "Tất cả pha" : ph}
              </button>
            ))}
          </div>
        </div>

        {/* Competition Cards */}
        <div className="grid md:grid-cols-2 gap-5">
          {filtered.map((p) => (
            <Link
              key={p.id}
              href={`/ai/${p.slug}`}
              className="bg-[var(--bg-surface)] border border-[var(--border-color)] hover:border-[#2185d0] rounded shadow-sm flex flex-col justify-between overflow-hidden group transition"
            >
              <div>
                <div className="px-4 py-2.5 bg-[var(--bg-subtle)] border-b border-[var(--border-color)] flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-[#42637c] dark:text-blue-300 font-semibold">
                    {p.slug}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                      p.phase === "PRIVATE_REVEALED"
                        ? "bg-[#53f23f] text-[#005a00]"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {p.phase === "PRIVATE_REVEALED" ? "PRIVATE PHASE OPEN" : `PHASE: ${p.phase}`}
                  </span>
                </div>
                <div className="p-5 space-y-3">
                  <h3 className="text-lg font-bold group-hover:text-[#2185d0] transition">
                    {p.title}
                  </h3>
                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className="px-2.5 py-0.5 rounded bg-blue-500/10 text-[#2185d0] border border-blue-500/25 font-semibold">
                      Metric: {p.metric} ({p.direction})
                    </span>
                    <span className="px-2.5 py-0.5 rounded bg-emerald-500/10 text-[#1ba94c] border border-emerald-500/25 font-semibold">
                      Norm: {p.norm_method}
                    </span>
                  </div>
                  <div className="text-xs text-[var(--text-muted)] flex flex-wrap gap-4">
                    <span>Baseline: <strong>{p.baseline_score}</strong></span>
                    <span>Limit: <strong>{p.daily_limit}</strong> lượt/ngày</span>
                    <span>Chọn Private: <strong>tối đa {p.max_selected}</strong></span>
                  </div>
                </div>
              </div>
              <div className="px-5 py-3 bg-[var(--bg-subtle)] border-t border-[var(--border-color)] flex items-center justify-between">
                <span className="text-xs text-[var(--text-muted)]">
                  Train.csv • Public Test • Private Test
                </span>
                <span className="inline-flex items-center gap-1 px-3.5 py-1 rounded-full bg-[#42637c] group-hover:bg-[#2185d0] text-white text-xs font-bold transition">
                  Tham gia <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
