"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { apiFetch } from "@/lib/api";
import MarkdownMath from "@/components/MarkdownMath";
import { Clock, Cpu, Award, Code2, Copy, Check, Send, List, ExternalLink } from "lucide-react";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), { ssr: false });

const TEMPLATES: Record<string, string> = {
  cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    long long a, b;\n    if (cin >> a >> b) {\n        cout << a + b << "\\n";\n    }\n    return 0;\n}\n`,
  python: `import sys\n\ndata = sys.stdin.read().split()\nif len(data) >= 2:\n    print(int(data[0]) + int(data[1]))\n`,
};

export default function CPProblemPage() {
  const { slug } = useParams<{ slug: string }>();
  const editorRef = useRef<HTMLDivElement>(null);
  const [problem, setProblem] = useState<any>(null);
  const [language, setLanguage] = useState<"cpp" | "python">("cpp");
  const [code, setCode] = useState(TEMPLATES.cpp);
  const [submitting, setSubmitting] = useState(false);
  const [currentSub, setCurrentSub] = useState<any>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    apiFetch(`/api/cp/problems/${slug}`).then(setProblem).catch((e) => setError(e.message));
    const syncTheme = () => setIsDark(document.documentElement.classList.contains("dark"));
    syncTheme();
    window.addEventListener("vnoi-theme-change", syncTheme);
    return () => window.removeEventListener("vnoi-theme-change", syncTheme);
  }, [slug]);

  useEffect(() => {
    if (!currentSub || (currentSub.status !== "PENDING" && currentSub.status !== "RUNNING")) return;
    const t = setInterval(async () => {
      try {
        const updated = await apiFetch(`/api/cp/submissions/${currentSub.id}`);
        setCurrentSub(updated);
      } catch {}
    }, 1500);
    return () => clearInterval(t);
  }, [currentSub]);

  const copyText = (text: string, label: string) => {
    navigator.clipboard?.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(""), 1500);
  };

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
      setError(e.message || "Vui lòng đăng nhập để nộp bài");
    } finally {
      setSubmitting(false);
    }
  };

  if (!problem) {
    return <div className="vnoi-container px-6 py-8 text-slate-500">{error || "Đang tải đề bài..."}</div>;
  }

  return (
    <div className="vnoi-container px-6 py-6">
      <div className="grid lg:grid-cols-4 gap-8">
        {/* Left 3/4 Statement + Monaco Editor */}
        <div className="lg:col-span-3 space-y-6">
          <div className="border-b-2 border-[#1ba94c] pb-2 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="text-2xl font-bold">{problem.title}</h1>
              <div className="text-xs text-slate-500 font-mono mt-0.5">
                Problem ID: {problem.slug}
              </div>
            </div>
            <Link href="/cp" className="text-xs text-[#1958c1] dark:text-blue-400 hover:underline">
              &laquo; Danh sách bài tập
            </Link>
          </div>

          {/* KaTeX + Markdown Problem Statement */}
          <MarkdownMath content={problem.statement_md} />

          {/* Sample I/O boxes with Copy */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="border border-[var(--border-color)] rounded overflow-hidden">
              <div className="bg-[var(--bg-subtle)] border-b border-[var(--border-color)] px-3 py-1.5 flex items-center justify-between text-xs font-bold">
                <span>Sample Input</span>
                <button
                  onClick={() => copyText(problem.sample_input, "in")}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[var(--border-color)] bg-[var(--bg-surface)] text-[11px]"
                >
                  {copied === "in" ? <Check className="w-3 h-3 text-green-600" /> : <Copy className="w-3 h-3" />}
                  {copied === "in" ? "Copied" : "Copy"}
                </button>
              </div>
              <pre className="p-3 text-xs font-mono overflow-x-auto">{problem.sample_input}</pre>
            </div>

            <div className="border border-[var(--border-color)] rounded overflow-hidden">
              <div className="bg-[var(--bg-subtle)] border-b border-[var(--border-color)] px-3 py-1.5 flex items-center justify-between text-xs font-bold">
                <span>Sample Output</span>
                <button
                  onClick={() => copyText(problem.sample_output, "out")}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[var(--border-color)] bg-[var(--bg-surface)] text-[11px]"
                >
                  {copied === "out" ? <Check className="w-3 h-3 text-green-600" /> : <Copy className="w-3 h-3" />}
                  {copied === "out" ? "Copied" : "Copy"}
                </button>
              </div>
              <pre className="p-3 text-xs font-mono overflow-x-auto">{problem.sample_output}</pre>
            </div>
          </div>

          {/* Monaco Code Editor */}
          <div ref={editorRef} className="vnoi-box">
            <div className="vnoi-box-header">
              <span>Submit solution (Monaco Editor)</span>
              <select
                value={language}
                onChange={(e) => {
                  const next = e.target.value as "cpp" | "python";
                  setLanguage(next);
                  setCode(TEMPLATES[next]);
                }}
                className="px-2.5 py-1 rounded bg-white text-[#231f20] text-xs font-semibold"
              >
                <option value="cpp">C++ 17 (g++ -O2)</option>
                <option value="python">Python 3.12</option>
              </select>
            </div>
            <div className="border-b border-[var(--border-color)]">
              <MonacoEditor
                height="340px"
                language={language === "cpp" ? "cpp" : "python"}
                theme={isDark ? "vs-dark" : "vs"}
                value={code}
                onChange={(v) => setCode(v ?? "")}
                options={{
                  minimap: { enabled: false },
                  fontSize: 14,
                  scrollBeyondLastLine: false,
                  automaticLayout: true,
                }}
              />
            </div>
            <div className="p-3 flex flex-wrap items-center justify-between gap-3 bg-[var(--bg-subtle)]">
              <div className="text-xs text-red-500 font-medium">{error}</div>
              <button
                disabled={submitting}
                onClick={handleSubmit}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded bg-[#2366a8] hover:bg-[#1a528a] disabled:opacity-50 text-white text-sm font-semibold transition"
              >
                <Send className="w-4 h-4" /> {submitting ? "Đang chấm..." : "Submit solution"}
              </button>
            </div>
          </div>

          {/* Live Verdict */}
          {currentSub && (
            <div className="vnoi-box">
              <div className="vnoi-box-header">
                <Link
                  href={`/submissions/${currentSub.id}`}
                  className="hover:underline inline-flex items-center gap-1.5"
                >
                  Submission #{currentSub.id} <ExternalLink className="w-3.5 h-3.5" />
                </Link>
                <span
                  className={`px-2 py-0.5 rounded text-xs font-bold ${
                    currentSub.verdict === "AC"
                      ? "bg-[#53f23f] text-[#005a00]"
                      : currentSub.verdict === "PENDING"
                      ? "bg-amber-300 text-black"
                      : "bg-[#cccccc] text-[#ef1b53]"
                  }`}
                >
                  {currentSub.verdict} ({currentSub.score ?? 0} / {problem.max_score})
                </span>
              </div>
              <div className="p-4 space-y-3">
                {currentSub.compile_output && (
                  <pre className="p-3 rounded bg-red-50 dark:bg-red-950/30 border border-red-300 text-xs font-mono text-red-700 dark:text-red-300 overflow-x-auto">
                    {currentSub.compile_output}
                  </pre>
                )}
                {Array.isArray(currentSub.details) && currentSub.details.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {currentSub.details.map((tc: any) => (
                      <div
                        key={tc.test}
                        className={`px-3 py-2 rounded border text-xs flex items-center justify-between font-mono ${
                          tc.verdict === "AC"
                            ? "bg-[#e8fce6] dark:bg-emerald-950/40 border-[#53f23f] text-[#005a00] dark:text-emerald-300"
                            : "bg-red-50 dark:bg-red-950/40 border-red-300 text-red-700 dark:text-red-300"
                        }`}
                      >
                        <span>Test #{tc.test}</span>
                        <span className="font-bold">
                          {tc.verdict} {tc.time_ms}ms
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right 1/4 VNOJ Action & Metadata Rail */}
        <aside className="space-y-4">
          <button
            onClick={() => editorRef.current?.scrollIntoView({ behavior: "smooth" })}
            className="w-full py-2.5 rounded bg-[#2366a8] hover:bg-[#1a528a] text-white font-semibold text-sm transition shadow-sm"
          >
            Submit solution
          </button>

          <div className="vnoi-box text-xs divide-y divide-[var(--border-color)]">
            <Link
              href="/submissions"
              className="px-3 py-2.5 flex items-center gap-2 text-[#1958c1] dark:text-blue-400 hover:bg-[var(--bg-subtle)] font-semibold"
            >
              <List className="w-3.5 h-3.5" /> All submissions
            </Link>
            <Link
              href="/contests"
              className="px-3 py-2.5 flex items-center gap-2 text-[#1958c1] dark:text-blue-400 hover:bg-[var(--bg-subtle)] font-semibold"
            >
              <Award className="w-3.5 h-3.5" /> View contest track
            </Link>
            <Link
              href="/users"
              className="px-3 py-2.5 flex items-center gap-2 text-[#1958c1] dark:text-blue-400 hover:bg-[var(--bg-subtle)] font-semibold"
            >
              <Code2 className="w-3.5 h-3.5" /> Leaderboard
            </Link>
          </div>

          <div className="vnoi-box text-xs">
            <div className="vnoi-box-header">
              <span>Problem specs</span>
            </div>
            <div className="p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-slate-500">
                  <Award className="w-3.5 h-3.5 text-[#1ba94c]" /> Points
                </span>
                <span className="font-bold">{problem.max_score}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-slate-500">
                  <Clock className="w-3.5 h-3.5 text-[#2366a8]" /> Time limit
                </span>
                <span className="font-bold">{problem.time_limit_ms / 1000}s</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-slate-500">
                  <Cpu className="w-3.5 h-3.5 text-[#f2711c]" /> Memory limit
                </span>
                <span className="font-bold">{problem.memory_limit_mb} MB</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-slate-500">
                  <Code2 className="w-3.5 h-3.5" /> Scoring
                </span>
                <span className="font-bold">{problem.scoring_mode}</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
