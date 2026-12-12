"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { BrainCircuit, ArrowRight } from "lucide-react";

export default function AIListPage() {
  const [problems, setProblems] = useState<any[]>([]);

  useEffect(() => {
    apiFetch("/api/ai/problems").then(setProblems).catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white flex items-center gap-2">
          <BrainCircuit className="w-6 h-6 text-cyan-400" /> AI Arena (Kaggle-style)
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Tải Dataset, nộp file kết quả CSV, theo dõi bảng xếp hạng Public/Private và điểm chuẩn hóa động (0–100).
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {problems.map((p) => (
          <Link
            key={p.id}
            href={`/ai/${p.slug}`}
            className="group rounded-xl border border-slate-800 bg-slate-900/70 hover:border-cyan-500/50 p-5 flex flex-col justify-between transition"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                  {p.metric} ({p.direction})
                </span>
                <span
                  className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                    p.phase === "PRIVATE_REVEALED"
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "bg-amber-500/20 text-amber-300"
                  }`}
                >
                  {p.phase}
                </span>
              </div>
              <h2 className="text-lg font-bold text-white group-hover:text-cyan-300 transition">
                {p.title}
              </h2>
              <div className="mt-2 text-xs text-slate-400 space-y-1">
                <div>Chuẩn hóa: {p.norm_method} (Baseline: {p.baseline_score})</div>
                <div>Giới hạn: {p.daily_limit} lần/ngày • Chọn tối đa {p.max_selected} bài cho Private LB</div>
              </div>
            </div>
            <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-cyan-400">
              Tham gia ngay <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
