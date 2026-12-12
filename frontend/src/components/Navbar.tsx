"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { clearAuth, getStoredUser, UserInfo } from "@/lib/api";
import { Code2, BrainCircuit, Shield, LogOut, Trophy } from "lucide-react";

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<UserInfo | null>(null);

  useEffect(() => {
    const sync = () => setUser(getStoredUser());
    sync();
    window.addEventListener("vnoi-auth-change", sync);
    return () => window.removeEventListener("vnoi-auth-change", sync);
  }, []);

  const navItem = (href: string, label: string, icon: React.ReactNode) => {
    const active = pathname === href || (href !== "/" && pathname.startsWith(href));
    return (
      <Link
        href={href}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition ${
          active
            ? "bg-blue-600/20 text-blue-300 border border-blue-500/40"
            : "text-slate-300 hover:text-white hover:bg-slate-800"
        }`}
      >
        {icon}
        {label}
      </Link>
    );
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-950/90 backdrop-blur">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2 font-bold text-lg text-white">
            <span className="bg-gradient-to-r from-blue-500 to-cyan-400 text-slate-950 px-2 py-0.5 rounded font-black text-sm">
              VNOI
            </span>
            <span>Arena</span>
          </Link>
          <nav className="hidden md:flex items-center gap-1">
            {navItem("/cp", "CP Judge", <Code2 className="w-4 h-4" />)}
            {navItem("/ai", "AI Arena", <BrainCircuit className="w-4 h-4" />)}
            {user?.role === "ADMIN" && navItem("/admin", "Admin", <Shield className="w-4 h-4" />)}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <div className="flex items-center gap-2 text-sm bg-slate-900 border border-slate-800 px-3 py-1 rounded-full">
                <Trophy className="w-3.5 h-3.5 text-amber-400" />
                <span className="font-semibold text-white">{user.username}</span>
                <span className="text-xs text-slate-400">({user.role})</span>
              </div>
              <button
                onClick={() => {
                  clearAuth();
                  router.push("/");
                }}
                className="p-2 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition"
                title="Đăng xuất"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition"
            >
              Đăng nhập
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
