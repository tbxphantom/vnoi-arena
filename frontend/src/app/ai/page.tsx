"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { Search } from "lucide-react";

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
    <div className="vnoi-container px-5 py-5 space-y-4">
      <div className="vnoi-h1 flex flex-wrap items-center justify-between gap-2">
        <span>AI Arena — Benchmarks &amp; Competitions</span>
        <span className="text-xs font-normal text-[var(--text-muted)]">
          Public/Private Leaderboard • Dynamic Score Normalization (0–100)
        </span>
      </div>

      {/* VNOJ 2-column layout: 9 cols table + 3 cols Search/Filter sidebar */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-9">
          <table className="vnoi-table">
            <thead>
              <tr>
                <th className="w-32">Slug</th>
                <th>Competition / Benchmark</th>
                <th className="w-28">Metric</th>
                <th className="w-32">Normalization</th>
                <th className="w-28">Phase</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-6 text-[var(--text-muted)]">
                    Không tìm thấy bài AI Arena nào.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p.id}>
                    <td className="font-mono text-xs text-[var(--text-muted)]">{p.slug}</td>
                    <td>
                      <Link href={`/ai/${p.slug}`} className="vnoi-link font-semibold">
                        {p.title}
                      </Link>
                      <div className="text-[11.5px] text-[var(--text-muted)] mt-0.5">
                        Daily limit: {p.daily_limit}/day • Private select: max {p.max_selected} • Baseline: {p.baseline_score}
                      </div>
                    </td>
                    <td className="font-mono text-xs font-semibold">
                      {p.metric} ({p.direction})
                    </td>
                    <td className="font-mono text-xs">{p.norm_method}</td>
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
                ))
              )}
            </tbody>
          </table>
        </div>

        <aside className="lg:col-span-3 space-y-4">
          <div className="vnoi-box">
            <div className="vnoi-box-header">
              <span>Benchmark search</span>
              <Search className="w-3.5 h-3.5 text-[#cccccc]" />
            </div>
            <div className="p-3 space-y-3 text-xs">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by title or slug..."
                className="w-full px-2.5 py-1.5 border border-[var(--border-color)] bg-[var(--bg-surface)] text-sm"
              />
              <div>
                <label className="block font-semibold mb-1 text-[var(--text-muted)]">Phase</label>
                <select
                  value={phaseFilter}
                  onChange={(e) => setPhaseFilter(e.target.value)}
                  className="w-full px-2 py-1.5 border border-[var(--border-color)] bg-[var(--bg-surface)] text-xs"
                >
                  <option value="ALL">All Phases</option>
                  <option value="PUBLIC">PUBLIC</option>
                  <option value="FROZEN">FROZEN</option>
                  <option value="PRIVATE_REVEALED">PRIVATE_REVEALED</option>
                </select>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
