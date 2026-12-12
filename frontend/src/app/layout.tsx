import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import AiChatbot from "@/components/AiChatbot";

export const metadata: Metadata = {
  title: "VNOI Online Judge & AI Arena",
  description:
    "Hệ thống thi đấu Competitive Programming (VNOJ) và AI Arena (Public/Private Leaderboard & Normalization)",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 w-full">{children}</main>
        <AiChatbot />
        <footer className="bg-[#1b1c1d] text-gray-400 text-xs py-5 mt-10 border-t border-gray-800">
          <div className="max-w-[1200px] mx-auto px-4 flex flex-wrap items-center justify-between gap-2">
            <div>© 2026 VNOI Online Judge &amp; AI Arena — Powered by Stateless Binary Engine</div>
            <div className="flex gap-4">
              <a href="/cp" className="hover:text-white">CP Problems</a>
              <a href="/submissions" className="hover:text-white">Submissions</a>
              <a href="/contests" className="hover:text-white">Contests</a>
              <a href="/ai" className="hover:text-white">AI Arena</a>
              <a href="/users" className="hover:text-white">Users</a>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
