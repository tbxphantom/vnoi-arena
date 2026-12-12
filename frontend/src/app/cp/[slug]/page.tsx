"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { Play, Clock, Cpu } from "lucide-react";

const TEMPLATES: Record<string, string> = {
  cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    long long a, b;\n    if (cin >> a >> b) {\n        cout << a + b << "\\n";\n    }\n    return 0;\n}\n`,
  python: `import sys\n\ndata = sys.stdin.read().split()\nif len(data) >= 2:\n    print(int(data[0]) + int(data[1]))\n`,
};

export default function CPProblemPage() {
  const { slug } = useParams<{ slug: string }>();
  const [problem, setProblem] = useState<any>(null);
  const [language, setLanguage] = useState<"cpp" | "python">("cpp");
  const [code, setCode] = useState(TEMPLATES.cpp);
  const [submitting, setSubmitting] = useState(false);
  const [currentSub, setCurrentSub] = useState<any>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch(`/api/cp/problems/${slug}`).then(setProblem).catch((e) => setError(e.message));
  }, [slug]);

  useEffect(() => {
    if (!currentSub || (currentSub.status !== "PENDING" && currentSub.status !== "RUNNING")) return;
    const t = setInterval(async () => {
      try {
        const updated = await apiFetch(`/api/cp/submissions/${currentSub.id}`);
        setCurrentSub(updated);
      } catch {}
    }, 2000);
    return () => clearInterval(t);
  }, [currentSub]);

  const handleSubmit = async () => {
    setError("");
    setSubmitting(true);
    try {
      const res = await apiFetch(`/api/cp/problems/${slug}/submit`, {
        method: "POST",
        body: JSON.stringify({ language, source_code: code }),
      });
      setCurrentSub(res);
    } catch (e: any) {
      setError(e.message || "Cần đăng nhập để nộp bài");
    } finally {
      setSubmitting(false);
    }
  };

  if (!problem) {
    return <div className="text-slate-400">{error || "Đang tải đề bài..."}</div>;
  }

  return (
    <div className="grid lg:grid-cols-2 gap-6">
      {/* Problem Statement */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-6 space-y-5">
        <div>
          <h1 className="text-2xl font-extrabold text-white">{problem.title}</h1>
          <div className="flex flex-wrap gap-3 mt-2 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1 bg-slate-950 px-2.5 py-1 rounded border border-slate-800">
              <Clock className="w-3.5 h-3.5 text-blue-400" /> Time Limit: {problem.time_limit_ms}ms
            </span>
            <span className="inline-flex items-center gap-1 bg-slate-950 px-2.5 py-1 rounded border border-slate-800">
              <Cpu className="w-3.5 h-3.5 text-cyan-400" /> Memory: {problem.memory_limit_mb}MB
            </span>
            <span className="bg-slate-950 px-2.5 py-1 rounded border border-slate-800">
              Mode: {problem.scoring_mode} ({problem.max_score} pts)
            </span>
          </div>
        </div>

        <div className="whitespace-pre-wrap text-slate-200 text-sm leading-relaxed border-t border-slate-800 pt-4">
          {problem.statement_md}
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2">
          <div>
            <div className="text-xs font-semibold text-slate-400 mb-1">Sample Input</div>
            <pre className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-slate-200">
              {problem.sample_input}
            </pre>
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-400 mb-1">Sample Output</div>
            <pre className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-slate-200">
              {problem.sample_output}
            </pre>
          </div>
        </div>
      </div>

      {/* Code Editor & Verdict */}
      <div className="space-y-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <select
              value={language}
              onChange={(e) => {
                const next = e.target.value as "cpp" | "python";
                setLanguage(next);
                setCode(TEMPLATES[next]);
              }}
              className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-sm text-white"
            >
              <option value="cpp">C++ 17 (g++ -O2)</option>
              <option value="python">Python 3.12</option>
            </select>

            <button
              disabled={submitting}
              onClick={handleSubmit}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-semibold transition"
            >
              <Play className="w-4 h-4" /> {submitting ? "Đang gửi..." : "Nộp bài"}
            </button>
          </div>

          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            rows={16}
            spellCheck={false}
            className="w-full p-3.5 rounded-lg bg-slate-950 border border-slate-800 font-mono text-sm text-emerald-300 focus:outline-none focus:border-blue-500"
          />

          {error && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
              {error}
            </div>
          )}
        </div>

        {currentSub && (
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="font-semibold text-white">Kết quả bài nộp #{currentSub.id}</div>
              <span
                className={`px-2.5 py-0.5 rounded font-bold text-xs ${
                  currentSub.verdict === "AC"
                    ? "bg-emerald-500/20 text-emerald-300"
                    : currentSub.verdict === "PENDING"
                    ? "bg-amber-500/20 text-amber-300"
                    : "bg-red-500/20 text-red-300"
                }`}
              >
                {currentSub.verdict} — {currentSub.score ?? 0} điểm
              </span>
            </div>

            {currentSub.compile_output && (
              <pre className="p-3 rounded-lg bg-red-950/40 border border-red-900/60 text-xs font-mono text-red-200 overflow-x-auto">
                {currentSub.compile_output}
              </pre>
            )}

            {Array.isArray(currentSub.details) && currentSub.details.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {currentSub.details.map((tc: any) => (
                  <div
                    key={tc.test}
                    className={`p-2 rounded-lg border text-xs flex items-center justify-between ${
                      tc.verdict === "AC"
                        ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                        : "bg-red-500/10 border-red-500/30 text-red-300"
                    }`}
                  >
                    <span>Test #{tc.test}</span>
                    <span className="font-bold">
                      {tc.verdict} ({tc.time_ms}ms)
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
