"use client";

import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/api";
import { Clock, Cpu, Award, Code2, Copy, Check, Send } from "lucide-react";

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
  const [copied, setCopied] = useState<string>("");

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
    return (
      <div className="max-w-[1200px] mx-auto bg-white border-x border-[#cccccc] px-6 py-8 text-gray-600">
        {error || "Đang tải đề bài..."}
      </div>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto bg-white border-x border-[#cccccc] min-h-[calc(100vh-110px)] px-6 py-6">
      {/* VNOJ 2-column problem layout (wide statement left + narrow metadata rail right) */}
      <div className="grid lg:grid-cols-4 gap-8">
        {/* Left 3/4 Statement + Editor */}
        <div className="lg:col-span-3 space-y-6">
          <div className="border-b-2 border-[#1ba94c] pb-2">
            <h1 className="text-2xl font-bold text-[#231f20]">{problem.title}</h1>
            <div className="text-xs text-gray-500 font-mono mt-0.5">Problem ID: {problem.slug}</div>
          </div>

          {/* Statement body */}
          <div className="whitespace-pre-wrap text-[15px] text-[#222222] leading-relaxed">
            {problem.statement_md}
          </div>

          {/* Sample I/O boxes with VNOJ Copy button */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="border border-gray-300 rounded overflow-hidden">
              <div className="bg-gray-100 border-b border-gray-300 px-3 py-1.5 flex items-center justify-between text-xs font-bold text-gray-700">
                <span>Sample Input</span>
                <button
                  onClick={() => copyText(problem.sample_input, "in")}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-gray-300 hover:bg-gray-50 text-[11px]"
                >
                  {copied === "in" ? <Check className="w-3 h-3 text-green-600" /> : <Copy className="w-3 h-3" />}
                  {copied === "in" ? "Copied" : "Copy"}
                </button>
              </div>
              <pre className="p-3 bg-white text-xs font-mono text-gray-900 overflow-x-auto">
                {problem.sample_input}
              </pre>
            </div>

            <div className="border border-gray-300 rounded overflow-hidden">
              <div className="bg-gray-100 border-b border-gray-300 px-3 py-1.5 flex items-center justify-between text-xs font-bold text-gray-700">
                <span>Sample Output</span>
                <button
                  onClick={() => copyText(problem.sample_output, "out")}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-gray-300 hover:bg-gray-50 text-[11px]"
                >
                  {copied === "out" ? <Check className="w-3 h-3 text-green-600" /> : <Copy className="w-3 h-3" />}
                  {copied === "out" ? "Copied" : "Copy"}
                </button>
              </div>
              <pre className="p-3 bg-white text-xs font-mono text-gray-900 overflow-x-auto">
                {problem.sample_output}
              </pre>
            </div>
          </div>

          {/* Inline Submit Solution Panel */}
          <div ref={editorRef} className="vnoi-box">
            <div className="vnoi-box-header">
              <span>Submit solution</span>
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
            <div className="p-4 space-y-3 bg-[#fafafa]">
              <textarea
                value={code}
                onChange={(e) => setCode(e.target.value)}
                rows={14}
                spellCheck={false}
                className="w-full p-3 border border-gray-300 rounded bg-white font-mono text-sm text-gray-900 focus:outline-none focus:border-[#2366a8]"
              />
              {error && (
                <div className="p-2.5 rounded bg-red-50 border border-red-300 text-red-700 text-xs font-medium">
                  {error}
                </div>
              )}
              <div className="flex justify-end">
                <button
                  disabled={submitting}
                  onClick={handleSubmit}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded bg-[#2366a8] hover:bg-[#1a528a] disabled:opacity-50 text-white text-sm font-semibold transition"
                >
                  <Send className="w-4 h-4" /> {submitting ? "Đang gửi chấm..." : "Submit solution"}
                </button>
              </div>
            </div>
          </div>

          {/* Live Verdict Box */}
          {currentSub && (
            <div className="vnoi-box">
              <div className="vnoi-box-header">
                <span>Submission #{currentSub.id}</span>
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
                  <pre className="p-3 rounded bg-red-50 border border-red-200 text-xs font-mono text-red-800 overflow-x-auto">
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
                            ? "bg-[#e8fce6] border-[#53f23f] text-[#005a00]"
                            : "bg-red-50 border-red-300 text-red-700"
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

          <div className="vnoi-box text-xs">
            <div className="vnoi-box-header">
              <span>Problem specs</span>
            </div>
            <div className="p-3 space-y-2.5 text-gray-700">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-gray-500">
                  <Award className="w-3.5 h-3.5 text-[#1ba94c]" /> Points
                </span>
                <span className="font-bold text-gray-900">{problem.max_score}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-gray-500">
                  <Clock className="w-3.5 h-3.5 text-[#2366a8]" /> Time limit
                </span>
                <span className="font-bold text-gray-900">{problem.time_limit_ms / 1000}s</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-gray-500">
                  <Cpu className="w-3.5 h-3.5 text-[#f2711c]" /> Memory limit
                </span>
                <span className="font-bold text-gray-900">{problem.memory_limit_mb} MB</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-gray-500">
                  <Code2 className="w-3.5 h-3.5 text-gray-500" /> Scoring
                </span>
                <span className="font-bold text-gray-900">{problem.scoring_mode}</span>
              </div>
              <div className="pt-2 border-t border-gray-200">
                <div className="text-gray-500 mb-1">Allowed languages:</div>
                <div className="flex flex-wrap gap-1">
                  <span className="px-2 py-0.5 rounded bg-gray-100 border border-gray-300 font-mono">
                    C++17
                  </span>
                  <span className="px-2 py-0.5 rounded bg-gray-100 border border-gray-300 font-mono">
                    Python 3
                  </span>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
