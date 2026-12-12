"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { Shield } from "lucide-react";

export default function AdminPage() {
  const [contests, setContests] = useState<any[]>([]);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  // Create AI Problem form
  const [aiSlug, setAiSlug] = useState("");
  const [aiTitle, setAiTitle] = useState("");
  const [aiMetric, setAiMetric] = useState("ACCURACY");
  const [aiDir, setAiDir] = useState("MAX");
  const [aiNorm, setAiNorm] = useState("BASELINE_TO_BEST");
  const [aiBaseline, setAiBaseline] = useState("0.5");
  const [gtFile, setGtFile] = useState<File | null>(null);
  const [dsFile, setDsFile] = useState<File | null>(null);

  const loadContests = () => {
    apiFetch("/api/contests").then(setContests).catch(() => {});
  };

  useEffect(() => {
    loadContests();
  }, []);

  const changePhase = async (slug: string, phase: string) => {
    setMsg("");
    setErr("");
    try {
      await apiFetch(`/api/contests/${slug}/phase`, {
        method: "PATCH",
        body: JSON.stringify({ phase }),
      });
      setMsg(`Đã chuyển pha kỳ thi ${slug} sang ${phase}!`);
      loadContests();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  const handleCreateAI = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gtFile) return;
    setMsg("");
    setErr("");
    try {
      const form = new FormData();
      form.append("slug", aiSlug);
      form.append("title", aiTitle);
      form.append("metric", aiMetric);
      form.append("direction", aiDir);
      form.append("norm_method", aiNorm);
      form.append("baseline_score", aiBaseline);
      if (contests[0]?.id) form.append("contest_id", String(contests[0].id));
      form.append("ground_truth_file", gtFile);
      if (dsFile) form.append("dataset_file", dsFile);

      await apiFetch("/api/ai/problems", { method: "POST", body: form });
      setMsg(`Đã tạo bài AI Arena '${aiSlug}' thành công!`);
      setAiSlug("");
      setAiTitle("");
    } catch (e: any) {
      setErr(e.message);
    }
  };

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-extrabold text-white flex items-center gap-2">
        <Shield className="w-6 h-6 text-amber-400" /> Admin Control Panel
      </h1>

      {msg && <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm">{msg}</div>}
      {err && <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-sm">{err}</div>}

      {/* Contest Phase Control */}
      <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-6 space-y-4">
        <h2 className="font-bold text-white">Điều khiển pha cuộc thi (Public / Freeze / Private Reveal)</h2>
        {contests.map((c) => (
          <div key={c.id} className="p-4 rounded-lg bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="font-semibold text-white">{c.title}</div>
              <div className="text-xs text-slate-400">Slug: {c.slug} • Pha hiện tại: <strong className="text-amber-300">{c.phase}</strong></div>
            </div>
            <div className="flex flex-wrap gap-2">
              {["PUBLIC", "FROZEN", "PRIVATE_REVEALED"].map((ph) => (
                <button
                  key={ph}
                  onClick={() => changePhase(c.slug, ph)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    c.phase === ph
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-800 hover:bg-slate-700 text-slate-300"
                  }`}
                >
                  {ph}
                </button>
              ))}
            </div>
          </div>
        ))}
      </section>

      {/* Create AI Problem */}
      <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-6 space-y-4">
        <h2 className="font-bold text-white">Tạo bài AI Arena mới (Upload Ground Truth Public/Private)</h2>
        <form onSubmit={handleCreateAI} className="grid sm:grid-cols-2 gap-4 text-sm">
          <input required placeholder="Slug (vd: house-price-2026)" value={aiSlug} onChange={(e) => setAiSlug(e.target.value)} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white" />
          <input required placeholder="Tiêu đề bài" value={aiTitle} onChange={(e) => setAiTitle(e.target.value)} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white" />
          <select value={aiMetric} onChange={(e) => setAiMetric(e.target.value)} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white">
            {["ACCURACY", "F1", "ROC_AUC", "RMSE", "MAE", "LOGLOSS"].map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
          <select value={aiDir} onChange={(e) => setAiDir(e.target.value)} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white">
            <option value="MAX">MAX (Càng cao càng tốt)</option>
            <option value="MIN">MIN (Càng thấp càng tốt)</option>
          </select>
          <select value={aiNorm} onChange={(e) => setAiNorm(e.target.value)} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white">
            <option value="BASELINE_TO_BEST">BASELINE_TO_BEST (0-100)</option>
            <option value="MIN_MAX">MIN_MAX (0-100)</option>
            <option value="NONE">NONE (Giữ Raw Score)</option>
          </select>
          <input type="number" step="any" placeholder="Baseline score" value={aiBaseline} onChange={(e) => setAiBaseline(e.target.value)} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white" />
          <div>
            <label className="block text-xs text-slate-400 mb-1">Ground Truth CSV (id,target,usage) *</label>
            <input required type="file" accept=".csv" onChange={(e) => setGtFile(e.target.files?.[0] || null)} className="text-xs text-slate-300" />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Dataset file (optional)</label>
            <input type="file" onChange={(e) => setDsFile(e.target.files?.[0] || null)} className="text-xs text-slate-300" />
          </div>
          <div className="sm:col-span-2">
            <button type="submit" className="px-5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold">
              Tạo bài AI Arena
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
