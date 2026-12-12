"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { ArrowLeft, Code2, CheckCircle2, XCircle, Clock } from "lucide-react";

export default function SubmissionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [sub, setSub] = useState<any>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    apiFetch(`/api/cp/submissions/${id}`).then(setSub).catch((e) => setErr(e.message));
  }, [id]);

  if (err) {
    return <div className="vnoi-container px-6 py-8 text-red-600">{err}</div>;
  }
  if (!sub) {
    return <div className="vnoi-container px-6 py-8 text-slate-500">Đang tải chi tiết bài nộp...</div>;
  }

  return (
    <div className="vnoi-container px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#1ba94c] pb-3">
        <div>
          <Link
            href="/submissions"
            className="text-xs text-[#1958c1] dark:text-blue-400 hover:underline inline-flex items-center gap-1 mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Quay lại danh sách Submissions
          </Link>
          <h1 className="text-2xl font-bold">
            Submission #{sub.id} —{" "}
            <Link
              href={`/cp/${sub.problem_slug}`}
              className="text-[#1958c1] dark:text-blue-400 hover:underline"
            >
              {sub.problem_slug}
            </Link>
          </h1>
        </div>
        <Link
          href={`/cp/${sub.problem_slug}`}
          className="px-4 py-2 rounded bg-[#2366a8] hover:bg-[#1a528a] text-white text-xs font-bold inline-flex items-center gap-1.5"
        >
          <Code2 className="w-4 h-4" /> Mở đề &amp; Nộp lại
        </Link>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-sm">
        <div className="p-3 rounded border border-[var(--border-color)] bg-[var(--bg-subtle)]">
          <div className="text-xs text-slate-500">Thí sinh</div>
          <div className="font-bold text-[#d91e18] dark:text-red-400 mt-0.5">{sub.username}</div>
        </div>
        <div className="p-3 rounded border border-[var(--border-color)] bg-[var(--bg-subtle)]">
          <div className="text-xs text-slate-500">Verdict</div>
          <div
            className={`font-extrabold mt-0.5 ${
              sub.verdict === "AC" ? "text-[#1ba94c]" : "text-[#ef1b53]"
            }`}
          >
            {sub.verdict}
          </div>
        </div>
        <div className="p-3 rounded border border-[var(--border-color)] bg-[var(--bg-subtle)]">
          <div className="text-xs text-slate-500">Điểm số</div>
          <div className="font-mono font-bold mt-0.5">{sub.score}</div>
        </div>
        <div className="p-3 rounded border border-[var(--border-color)] bg-[var(--bg-subtle)]">
          <div className="text-xs text-slate-500">Max Time</div>
          <div className="font-mono font-bold mt-0.5">{sub.max_time_ms} ms</div>
        </div>
        <div className="p-3 rounded border border-[var(--border-color)] bg-[var(--bg-subtle)]">
          <div className="text-xs text-slate-500">Ngôn ngữ</div>
          <div className="uppercase font-mono font-bold mt-0.5">{sub.language}</div>
        </div>
      </div>

      {sub.compile_output && (
        <div className="vnoi-box">
          <div className="vnoi-box-header">Compiler / Error Output</div>
          <pre className="p-4 text-xs font-mono text-red-600 dark:text-red-300 overflow-x-auto bg-red-50/50 dark:bg-red-950/30">
            {sub.compile_output}
          </pre>
        </div>
      )}

      {/* Testcase Table */}
      {Array.isArray(sub.details) && sub.details.length > 0 && (
        <div className="vnoi-box">
          <div className="vnoi-box-header">Test Case Results ({sub.details.length} tests)</div>
          <table className="vnoi-table">
            <thead>
              <tr>
                <th className="w-24">Test #</th>
                <th className="w-36">Verdict</th>
                <th>Execution Time</th>
              </tr>
            </thead>
            <tbody>
              {sub.details.map((tc: any) => (
                <tr key={tc.test}>
                  <td className="font-mono font-bold">Test #{tc.test}</td>
                  <td>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold ${
                        tc.verdict === "AC"
                          ? "bg-[#53f23f] text-[#005a00]"
                          : "bg-[#cccccc] text-[#ef1b53]"
                      }`}
                    >
                      {tc.verdict === "AC" ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5" />
                      )}
                      {tc.verdict}
                    </span>
                  </td>
                  <td className="font-mono text-xs inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" /> {tc.time_ms} ms
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Source Code */}
      <div className="vnoi-box">
        <div className="vnoi-box-header">
          <span>Source Code ({sub.language.toUpperCase()})</span>
        </div>
        <pre className="p-4 text-xs font-mono overflow-x-auto bg-[#1e1e1e] text-[#d4d4d4] leading-relaxed">
          {sub.source_code}
        </pre>
      </div>
    </div>
  );
}
