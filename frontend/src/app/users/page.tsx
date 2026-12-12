"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { Trophy, Search } from "lucide-react";

export default function UsersLeaderboardPage() {
  const [entries, setEntries] = useState<any[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch("/api/cp/leaderboard")
      .then((d) => setEntries(d.entries || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = entries.filter((e) =>
    e.username.toLowerCase().includes(query.toLowerCase())
  );

  const rankColor = (rank: number) => {
    if (rank === 1) return "text-[#ff0000]";
    if (rank <= 3) return "text-[#f2711c]";
    if (rank <= 10) return "text-[#7c3aed]";
    return "text-[#1958c1] dark:text-blue-400";
  };

  return (
    <div className="vnoi-container px-5 py-6 space-y-5">
      <div className="border-b-2 border-[#1ba94c] pb-2 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Trophy className="w-6 h-6 text-[#f2711c]" /> Users Leaderboard
        </h1>
        <div className="relative w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by handle..."
            className="w-full pl-9 pr-3 py-1.5 rounded border border-[var(--border-color)] bg-[var(--bg-surface)] text-sm"
          />
        </div>
      </div>

      <table className="vnoi-table">
        <thead>
          <tr>
            <th className="w-20">Rank</th>
            <th>Username</th>
            <th className="w-32">Points</th>
            <th className="w-36">Problems AC</th>
            <th className="w-36">Activity</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan={5} className="text-center py-6 text-slate-500">
                Đang tải bảng xếp hạng...
              </td>
            </tr>
          ) : filtered.length === 0 ? (
            <tr>
              <td colSpan={5} className="text-center py-6 text-slate-500">
                Chưa có người dùng nào được xếp hạng.
              </td>
            </tr>
          ) : (
            filtered.map((e) => (
              <tr key={e.user_id}>
                <td className="font-extrabold">#{e.rank}</td>
                <td>
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-3 h-3 rounded-full inline-block ${
                        e.rank === 1
                          ? "bg-[#ff0000]"
                          : e.rank <= 3
                          ? "bg-[#f2711c]"
                          : "bg-[#1ba94c]"
                      }`}
                    />
                    <span className={`font-bold ${rankColor(e.rank)}`}>{e.username}</span>
                  </div>
                </td>
                <td className="font-mono font-bold text-[#1ba94c]">{e.total_score}</td>
                <td className="font-mono font-semibold">{e.solved_count}</td>
                <td>
                  <Link
                    href="/submissions"
                    className="text-xs font-semibold text-[#1958c1] dark:text-blue-400 hover:underline"
                  >
                    Xem bài nộp &raquo;
                  </Link>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
