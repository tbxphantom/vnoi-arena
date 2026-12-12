"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { Shield } from "lucide-react";

export default function AdminPage() {
  const [contests, setContests] = useState<any[]>([]);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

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
      setMsg(`Đã chuyển pha kỳ thi '${slug}' sang ${phase}!`);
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
    <div className="max-w-[1200px] mx-auto bg-white border-x border-[#cccccc] min-h-[calc(100vh-110px)] px-6 py-6 space-y-6">
      <div className="border-b-2 border-[#f2711c] pb-2 flex items-center gap-2">
        <Shield className="w-6 h-6 text-[#f2711c]" />
        <h1 className="text-2xl font-bold text-[#231f20]">Admin Control Panel</h1>
      </div>

      {msg && (
        <div className="p-3 rounded bg-emerald-50 border border-emerald-300 text-emerald-800 text-sm font-medium">
          {msg}
        </div>
      )}
      {err && (
        <div className="p-3 rounded bg-red-50 border border-red-300 text-red-800 text-sm font-medium">
          {err}
        </div>
      )}

      <section className="vnoi-box">
        <div className="vnoi-box-header">
          <span>Điều khiển pha kỳ thi (Public / Frozen / Private Reveal)</span>
        </div>
        <div className="p-4 space-y-3">
          {contests.map((c) => (
            <div
              key={c.id}
              className="p-4 rounded border border-gray-200 bg-[#fafafa] flex flex-wrap items-center justify-between gap-4"
            >
              <div>
                <div className="font-bold text-[#133046]">{c.title}</div>
                <div className="text-xs text-gray-600 mt-0.5">
                  Slug: <span className="font-mono">{c.slug}</span> • Pha hiện tại:{" "}
                  <strong className="text-[#1ba94c]">{c.phase}</strong>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {["PUBLIC", "FROZEN", "PRIVATE_REVEALED"].map((ph) => (
                  <button
                    key={ph}
                    onClick={() => changePhase(c.slug, ph)}
                    className={`px-3 py-1.5 rounded text-xs font-bold transition ${
                      c.phase === ph
                        ? "bg-[#1ba94c] text-white"
                        : "bg-white border border-gray-300 hover:bg-gray-100 text-gray-700"
                    }`}
                  >
                    {ph}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="arena-card overflow-hidden">
        <div className="arena-card-header">Tạo bài AI Arena mới (Upload Ground Truth CSV)</div>
        <form onSubmit={handleCreateAI} className="p-5 grid sm:grid-cols-2 gap-4 text-sm">
          <input
            required
            placeholder="Slug (vd: house-price-2026)"
            value={aiSlug}
            onChange={(e) => setAiSlug(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded bg-white"
          />
          <input
            required
            placeholder="Tiêu đề bài"
            value={aiTitle}
            onChange={(e) => setAiTitle(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded bg-white"
          />
          <select
            value={aiMetric}
            onChange={(e) => setAiMetric(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded bg-white"
          >
            {["ACCURACY", "F1", "ROC_AUC", "RMSE", "MAE", "LOGLOSS"].map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <select
            value={aiDir}
            onChange={(e) => setAiDir(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded bg-white"
          >
            <option value="MAX">MAX (Càng cao càng tốt)</option>
            <option value="MIN">MIN (Càng thấp càng tốt)</option>
          </select>
          <select
            value={aiNorm}
            onChange={(e) => setAiNorm(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded bg-white"
          >
            <option value="BASELINE_TO_BEST">BASELINE_TO_BEST (0-100)</option>
            <option value="MIN_MAX">MIN_MAX (0-100)</option>
            <option value="NONE">NONE (Giữ Raw Score)</option>
          </select>
          <input
            type="number"
            step="any"
            placeholder="Baseline score"
            value={aiBaseline}
            onChange={(e) => setAiBaseline(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded bg-white"
          />
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Ground Truth CSV (id,target,usage) *
            </label>
            <input
              required
              type="file"
              accept=".csv"
              onChange={(e) => setGtFile(e.target.files?.[0] || null)}
              className="text-xs text-gray-700"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Dataset file (optional)
            </label>
            <input
              type="file"
              onChange={(e) => setDsFile(e.target.files?.[0] || null)}
              className="text-xs text-gray-700"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              className="px-5 py-2 rounded bg-[#2185d0] hover:bg-[#1678c2] text-white font-bold"
            >
              Tạo bài AI Arena
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
