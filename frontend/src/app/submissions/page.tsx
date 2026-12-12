"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { RefreshCw, Filter } from "lucide-react";

export default function SubmissionsPage() {
  const [subs, setSubs] = useState<any[]>([]);
  const [verdictFilter, setVerdictFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    apiFetch("/api/cp/submissions?limit=100")
      .then(setSubs)
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = subs.filter((s) => {
    const okV = verdictFilter === "ALL" || s.verdict === verdictFilter;
    const q = search.toLowerCase();
    const okQ =
      !q ||
      s.username.toLowerCase().includes(q) ||
      s.problem_slug.toLowerCase().includes(q) ||
      (s.problem_title || "").toLowerCase().includes(q);
    return okV && okQ;
  });

  const verdictStyle = (v: string) => {
    if (v === "AC") return "bg-[#53f23f] text-[#005a00]";
    if (v === "WA") return "bg-[#cccccc] text-[#ef1b53]";
    if (v === "TLE" || v === "MLE" || v === "CE") return "bg-[#cccccc] text-black";
    if (v === "RE") return "bg-[#fab623] text-black";
    return "bg-amber-200 text-amber-900";
  };

  return (
    <div className="vnoi-container px-5 py-6 space-y-5">
      <div className="border-b-2 border-[#1ba94c] pb-2 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">All Submissions</h1>
          <p className="text-xs text-slate-500">
            Bấm vào mã bài nộp (#ID) để xem chi tiết từng test case và mã nguồn.
          </p>
        </div>
        <button
          onClick={load}
          className="px-3 py-1.5 rounded bg-[#2366a8] hover:bg-[#1a528a] text-white text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Làm mới
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 p-3 rounded border border-[var(--border-color)] bg-[var(--bg-subtle)] text-sm">
        <Filter className="w-4 h-4 text-slate-500" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Lọc theo username hoặc mã bài..."
          className="px-3 py-1.5 rounded border border-[var(--border-color)] bg-[var(--bg-surface)] text-sm flex-1 min-w-[200px]"
        />
        <select
          value={verdictFilter}
          onChange={(e) => setVerdictFilter(e.target.value)}
          className="px-3 py-1.5 rounded border border-[var(--border-color)] bg-[var(--bg-surface)] text-sm"
        >
          <option value="ALL">Tất cả Verdict</option>
          {["AC", "WA", "TLE", "MLE", "RE", "CE", "PENDING"].map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-x-auto">
        <table className="vnoi-table">
          <thead>
            <tr>
              <th className="w-20">ID</th>
              <th>User</th>
              <th>Problem</th>
              <th className="w-24">Language</th>
              <th className="w-24">Result</th>
              <th className="w-24">Score</th>
              <th className="w-24">Time</th>
              <th className="w-40">Submitted</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8} className="text-center py-6 text-slate-500">
                  Đang tải danh sách bài nộp...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="text-center py-6 text-slate-500">
                  Không có bài nộp nào phù hợp.
                </td>
              </tr>
            ) : (
              filtered.map((s) => (
                <tr key={s.id}>
                  <td className="font-mono font-bold">
                    <Link
                      href={`/submissions/${s.id}`}
                      className="text-[#1958c1] dark:text-blue-400 hover:underline"
                    >
                      #{s.id}
                    </Link>
                  </td>
                  <td>
                    <Link
                      href="/users"
                      className="font-bold text-[#d91e18] dark:text-red-400 hover:underline"
                    >
                      {s.username}
                    </Link>
                  </td>
                  <td>
                    <Link
                      href={`/cp/${s.problem_slug}`}
                      className="font-semibold text-[#1958c1] dark:text-blue-400 hover:underline"
                    >
                      {s.problem_title || s.problem_slug}
                    </Link>
                  </td>
                  <td className="uppercase text-xs font-mono">{s.language}</td>
                  <td>
                    <Link
                      href={`/submissions/${s.id}`}
                      className={`inline-block px-2 py-0.5 rounded text-xs font-bold ${verdictStyle(
                        s.verdict
                      )}`}
                    >
                      {s.verdict}
                    </Link>
                  </td>
                  <td className="font-mono font-bold">{s.score}</td>
                  <td className="font-mono text-xs">{s.max_time_ms}ms</td>
                  <td className="text-xs text-slate-500">
                    {new Date(s.created_at).toLocaleString("vi-VN")}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
