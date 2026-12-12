"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { Shield, Plus, Trash2, ExternalLink } from "lucide-react";

export default function AdminPage() {
  const [tab, setTab] = useState<"contests" | "cp" | "ai">("contests");
  const [contests, setContests] = useState<any[]>([]);
  const [msg, setMsg] = useState("");
  const [createdLink, setCreatedLink] = useState("");
  const [err, setErr] = useState("");

  // Contest form
  const [cSlug, setCSlug] = useState("");
  const [cTitle, setCTitle] = useState("");
  const [cDesc, setCDesc] = useState("");
  const [cType, setCType] = useState("MIXED");

  // CP Problem form
  const [cpSlug, setCpSlug] = useState("");
  const [cpTitle, setCpTitle] = useState("");
  const [cpContestId, setCpContestId] = useState("");
  const [cpStatement, setCpStatement] = useState("Cho hai số nguyên $A, B$. In ra $A + B$.");
  const [cpSampleIn, setCpSampleIn] = useState("1 2");
  const [cpSampleOut, setCpSampleOut] = useState("3");
  const [cpTL, setCpTL] = useState("1000");
  const [cpML, setCpML] = useState("256");
  const [cpMode, setCpMode] = useState("IOI");
  const [tests, setTests] = useState([
    { input: "1 2\n", output: "3\n", score: 50 },
    { input: "10 20\n", output: "30\n", score: 50 },
  ]);

  // AI Problem form
  const [aiSlug, setAiSlug] = useState("");
  const [aiTitle, setAiTitle] = useState("");
  const [aiContestId, setAiContestId] = useState("");
  const [aiDesc, setAiDesc] = useState("Dự đoán cột `target` cho tập test.");
  const [aiMetric, setAiMetric] = useState("ACCURACY");
  const [aiDir, setAiDir] = useState("MAX");
  const [aiNorm, setAiNorm] = useState("BASELINE_TO_BEST");
  const [aiBaseline, setAiBaseline] = useState("0.5");
  const [gtFile, setGtFile] = useState<File | null>(null);
  const [dsFile, setDsFile] = useState<File | null>(null);
  const [sampleFile, setSampleFile] = useState<File | null>(null);

  const loadContests = () => {
    apiFetch("/api/contests")
      .then((list) => {
        setContests(list);
        if (list.length > 0 && !cpContestId) {
          setCpContestId(String(list[0].id));
          setAiContestId(String(list[0].id));
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadContests();
  }, []);

  const changePhase = async (slug: string, phase: string) => {
    setMsg("");
    setErr("");
    setCreatedLink("");
    try {
      await apiFetch(`/api/contests/${slug}/phase`, {
        method: "PATCH",
        body: JSON.stringify({ phase }),
      });
      setMsg(`Đã chuyển pha kỳ thi '${slug}' sang ${phase}!`);
      setCreatedLink("/contests");
      loadContests();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  const handleCreateContest = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    setErr("");
    setCreatedLink("");
    try {
      await apiFetch("/api/contests", {
        method: "POST",
        body: JSON.stringify({
          slug: cSlug,
          title: cTitle,
          description_md: cDesc,
          contest_type: cType,
          phase: "PUBLIC",
        }),
      });
      setMsg(`Đã tạo kỳ thi '${cTitle}'!`);
      setCreatedLink("/contests");
      setCSlug("");
      setCTitle("");
      setCDesc("");
      loadContests();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  const handleCreateCP = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    setErr("");
    setCreatedLink("");
    try {
      await apiFetch("/api/cp/problems", {
        method: "POST",
        body: JSON.stringify({
          contest_id: cpContestId ? Number(cpContestId) : null,
          slug: cpSlug,
          title: cpTitle,
          statement_md: cpStatement,
          sample_input: cpSampleIn,
          sample_output: cpSampleOut,
          time_limit_ms: Number(cpTL),
          memory_limit_mb: Number(cpML),
          scoring_mode: cpMode,
          max_score: 100.0,
          test_cases: tests,
        }),
      });
      setMsg(`Đã tạo bài CP '${cpTitle}' và upload test lên Cloudflare R2!`);
      setCreatedLink(`/cp/${cpSlug}`);
      setCpSlug("");
      setCpTitle("");
    } catch (e: any) {
      setErr(e.message);
    }
  };

  const handleCreateAI = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gtFile) return;
    setMsg("");
    setErr("");
    setCreatedLink("");
    try {
      const form = new FormData();
      form.append("slug", aiSlug);
      form.append("title", aiTitle);
      form.append("description_md", aiDesc);
      form.append("metric", aiMetric);
      form.append("direction", aiDir);
      form.append("norm_method", aiNorm);
      form.append("baseline_score", aiBaseline);
      if (aiContestId) form.append("contest_id", aiContestId);
      form.append("ground_truth_file", gtFile);
      if (dsFile) form.append("dataset_file", dsFile);
      if (sampleFile) form.append("sample_sub_file", sampleFile);

      await apiFetch("/api/ai/problems", { method: "POST", body: form });
      setMsg(`Đã tạo bài AI Arena '${aiTitle}' thành công!`);
      setCreatedLink(`/ai/${aiSlug}`);
      setAiSlug("");
      setAiTitle("");
    } catch (e: any) {
      setErr(e.message);
    }
  };

  return (
    <div className="vnoi-container px-6 py-6 space-y-6">
      <div className="border-b-2 border-[#f2711c] pb-2 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Shield className="w-6 h-6 text-[#f2711c]" /> Admin Control Panel
        </h1>
        <div className="flex gap-2">
          {(["contests", "cp", "ai"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-3.5 py-1.5 rounded text-xs font-bold transition ${
                tab === t
                  ? "bg-[#231f20] text-white"
                  : "border border-[var(--border-color)] bg-[var(--bg-subtle)]"
              }`}
            >
              {t === "contests"
                ? "Kỳ thi & Pha Private"
                : t === "cp"
                ? "+ Tạo bài CP"
                : "+ Tạo bài AI Arena"}
            </button>
          ))}
        </div>
      </div>

      {msg && (
        <div className="p-3 rounded bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 text-emerald-800 dark:text-emerald-300 text-sm font-medium flex items-center justify-between">
          <span>{msg}</span>
          {createdLink && (
            <Link
              href={createdLink}
              className="inline-flex items-center gap-1 font-bold underline"
            >
              Mở xem ngay <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      )}
      {err && (
        <div className="p-3 rounded bg-red-50 dark:bg-red-950/30 border border-red-300 text-red-700 dark:text-red-300 text-sm font-medium">
          {err}
        </div>
      )}

      {tab === "contests" && (
        <div className="space-y-6">
          <section className="vnoi-box">
            <div className="vnoi-box-header">
              <span>Điều khiển pha kỳ thi (Public / Frozen / Private Reveal)</span>
            </div>
            <div className="p-4 space-y-3">
              {contests.map((c) => (
                <div
                  key={c.id}
                  className="p-4 rounded border border-[var(--border-color)] bg-[var(--bg-subtle)] flex flex-wrap items-center justify-between gap-4"
                >
                  <div>
                    <Link
                      href="/contests"
                      className="font-bold text-[#1958c1] dark:text-blue-400 hover:underline"
                    >
                      {c.title}
                    </Link>
                    <div className="text-xs text-slate-500 mt-0.5">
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
                            : "bg-[var(--bg-surface)] border border-[var(--border-color)]"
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

          <section className="arena-card">
            <div className="arena-card-header">+ Tạo kỳ thi mới</div>
            <form onSubmit={handleCreateContest} className="p-5 grid sm:grid-cols-2 gap-4 text-sm">
              <input required placeholder="Slug (vd: vnoi-cup-2026)" value={cSlug} onChange={(e) => setCSlug(e.target.value)} className="px-3 py-2 border border-[var(--border-color)] rounded bg-[var(--bg-surface)]" />
              <input required placeholder="Tên kỳ thi" value={cTitle} onChange={(e) => setCTitle(e.target.value)} className="px-3 py-2 border border-[var(--border-color)] rounded bg-[var(--bg-surface)]" />
              <select value={cType} onChange={(e) => setCType(e.target.value)} className="px-3 py-2 border border-[var(--border-color)] rounded bg-[var(--bg-surface)]">
                <option value="MIXED">MIXED (CP + AI)</option>
                <option value="CP">CP Only</option>
                <option value="AI">AI Arena Only</option>
              </select>
              <input placeholder="Mô tả ngắn" value={cDesc} onChange={(e) => setCDesc(e.target.value)} className="px-3 py-2 border border-[var(--border-color)] rounded bg-[var(--bg-surface)]" />
              <div className="sm:col-span-2">
                <button type="submit" className="px-5 py-2 rounded bg-[#2366a8] hover:bg-[#1a528a] text-white font-bold">
                  Tạo kỳ thi
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {tab === "cp" && (
        <section className="arena-card">
          <div className="arena-card-header">+ Tạo bài tập CP mới (Hỗ trợ Markdown + LaTeX)</div>
          <form onSubmit={handleCreateCP} className="p-5 space-y-4 text-sm">
            <div className="grid sm:grid-cols-3 gap-4">
              <input required placeholder="Slug (vd: sum-array)" value={cpSlug} onChange={(e) => setCpSlug(e.target.value)} className="px-3 py-2 border border-[var(--border-color)] rounded bg-[var(--bg-surface)]" />
              <input required placeholder="Tên bài tập" value={cpTitle} onChange={(e) => setCpTitle(e.target.value)} className="px-3 py-2 border border-[var(--border-color)] rounded bg-[var(--bg-surface)]" />
              <select value={cpContestId} onChange={(e) => setCpContestId(e.target.value)} className="px-3 py-2 border border-[var(--border-color)] rounded bg-[var(--bg-surface)]">
                <option value="">Không gắn kỳ thi</option>
                {contests.map((c) => (
                  <option key={c.id} value={c.id}>{c.title}</option>
                ))}
              </select>
              <input type="number" placeholder="Time Limit (ms)" value={cpTL} onChange={(e) => setCpTL(e.target.value)} className="px-3 py-2 border border-[var(--border-color)] rounded bg-[var(--bg-surface)]" />
              <input type="number" placeholder="Memory Limit (MB)" value={cpML} onChange={(e) => setCpML(e.target.value)} className="px-3 py-2 border border-[var(--border-color)] rounded bg-[var(--bg-surface)]" />
              <select value={cpMode} onChange={(e) => setCpMode(e.target.value)} className="px-3 py-2 border border-[var(--border-color)] rounded bg-[var(--bg-surface)]">
                <option value="IOI">IOI (Chấm từng phần)</option>
                <option value="ICPC">ICPC (Đúng hết mới có điểm)</option>
              </select>
            </div>
            <textarea rows={4} value={cpStatement} onChange={(e) => setCpStatement(e.target.value)} placeholder="Đề bài (hỗ trợ Markdown & $LaTeX$)" className="w-full p-3 border border-[var(--border-color)] rounded bg-[var(--bg-surface)] font-mono text-xs" />
            <div className="grid sm:grid-cols-2 gap-4">
              <textarea rows={2} value={cpSampleIn} onChange={(e) => setCpSampleIn(e.target.value)} placeholder="Sample Input" className="p-2.5 border border-[var(--border-color)] rounded bg-[var(--bg-surface)] font-mono text-xs" />
              <textarea rows={2} value={cpSampleOut} onChange={(e) => setCpSampleOut(e.target.value)} placeholder="Sample Output" className="p-2.5 border border-[var(--border-color)] rounded bg-[var(--bg-surface)] font-mono text-xs" />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between font-bold text-xs">
                <span>Test Cases ({tests.length})</span>
                <button
                  type="button"
                  onClick={() => setTests([...tests, { input: "", output: "", score: 25 }])}
                  className="px-2.5 py-1 rounded bg-[#1ba94c] text-white inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Thêm test
                </button>
              </div>
              {tests.map((tc, i) => (
                <div key={i} className="grid grid-cols-12 gap-2 items-start">
                  <textarea rows={2} placeholder={`Input #${i + 1}`} value={tc.input} onChange={(e) => { const n = [...tests]; n[i].input = e.target.value; setTests(n); }} className="col-span-5 p-2 border border-[var(--border-color)] rounded bg-[var(--bg-surface)] font-mono text-xs" />
                  <textarea rows={2} placeholder={`Output #${i + 1}`} value={tc.output} onChange={(e) => { const n = [...tests]; n[i].output = e.target.value; setTests(n); }} className="col-span-5 p-2 border border-[var(--border-color)] rounded bg-[var(--bg-surface)] font-mono text-xs" />
                  <input type="number" value={tc.score} onChange={(e) => { const n = [...tests]; n[i].score = Number(e.target.value); setTests(n); }} className="col-span-1 p-2 border border-[var(--border-color)] rounded bg-[var(--bg-surface)] text-xs" />
                  <button type="button" onClick={() => setTests(tests.filter((_, idx) => idx !== i))} className="col-span-1 p-2 text-red-500 hover:bg-red-50 rounded">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <button type="submit" className="px-5 py-2 rounded bg-[#2366a8] hover:bg-[#1a528a] text-white font-bold">
              Tạo bài tập CP
            </button>
          </form>
        </section>
      )}

      {tab === "ai" && (
        <section className="arena-card">
          <div className="arena-card-header">+ Tạo bài AI Arena mới (Upload Ground Truth Public/Private)</div>
          <form onSubmit={handleCreateAI} className="p-5 grid sm:grid-cols-2 gap-4 text-sm">
            <input required placeholder="Slug (vd: house-price-2026)" value={aiSlug} onChange={(e) => setAiSlug(e.target.value)} className="px-3 py-2 border border-[var(--border-color)] rounded bg-[var(--bg-surface)]" />
            <input required placeholder="Tiêu đề bài" value={aiTitle} onChange={(e) => setAiTitle(e.target.value)} className="px-3 py-2 border border-[var(--border-color)] rounded bg-[var(--bg-surface)]" />
            <select value={aiContestId} onChange={(e) => setAiContestId(e.target.value)} className="px-3 py-2 border border-[var(--border-color)] rounded bg-[var(--bg-surface)]">
              <option value="">Không gắn kỳ thi</option>
              {contests.map((c) => (
                <option key={c.id} value={c.id}>{c.title}</option>
              ))}
            </select>
            <select value={aiMetric} onChange={(e) => setAiMetric(e.target.value)} className="px-3 py-2 border border-[var(--border-color)] rounded bg-[var(--bg-surface)]">
              {["ACCURACY", "F1", "ROC_AUC", "RMSE", "MAE", "LOGLOSS"].map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
            <select value={aiDir} onChange={(e) => setAiDir(e.target.value)} className="px-3 py-2 border border-[var(--border-color)] rounded bg-[var(--bg-surface)]">
              <option value="MAX">MAX (Càng cao càng tốt)</option>
              <option value="MIN">MIN (Càng thấp càng tốt)</option>
            </select>
            <select value={aiNorm} onChange={(e) => setAiNorm(e.target.value)} className="px-3 py-2 border border-[var(--border-color)] rounded bg-[var(--bg-surface)]">
              <option value="BASELINE_TO_BEST">BASELINE_TO_BEST (0-100)</option>
              <option value="MIN_MAX">MIN_MAX (0-100)</option>
              <option value="NONE">NONE (Giữ Raw Score)</option>
            </select>
            <input type="number" step="any" placeholder="Baseline score" value={aiBaseline} onChange={(e) => setAiBaseline(e.target.value)} className="px-3 py-2 border border-[var(--border-color)] rounded bg-[var(--bg-surface)]" />
            <textarea rows={2} value={aiDesc} onChange={(e) => setAiDesc(e.target.value)} placeholder="Mô tả bài (hỗ trợ Markdown & $LaTeX$)" className="sm:col-span-2 p-2.5 border border-[var(--border-color)] rounded bg-[var(--bg-surface)]" />
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Ground Truth CSV (id,target,usage) *</label>
              <input required type="file" accept=".csv" onChange={(e) => setGtFile(e.target.files?.[0] || null)} className="text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Dataset file (optional)</label>
              <input type="file" onChange={(e) => setDsFile(e.target.files?.[0] || null)} className="text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Sample Submission CSV (optional)</label>
              <input type="file" accept=".csv" onChange={(e) => setSampleFile(e.target.files?.[0] || null)} className="text-xs" />
            </div>
            <div className="sm:col-span-2">
              <button type="submit" className="px-5 py-2 rounded bg-[#2185d0] hover:bg-[#1678c2] text-white font-bold">
                Tạo bài AI Arena
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
