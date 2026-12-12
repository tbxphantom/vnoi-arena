"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { clearAuth, getStoredUser, UserInfo } from "@/lib/api";
import { LogOut, Moon, Sun } from "lucide-react";

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<UserInfo | null>(null);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const sync = () => setUser(getStoredUser());
    sync();
    window.addEventListener("vnoi-auth-change", sync);
    const savedTheme = localStorage.getItem("vnoi_theme");
    if (savedTheme === "dark") {
      document.documentElement.classList.add("dark");
      setDark(true);
    }
    return () => window.removeEventListener("vnoi-auth-change", sync);
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("vnoi_theme", next ? "dark" : "light");
    window.dispatchEvent(new Event("vnoi-theme-change"));
  };

  const navItem = (href: string, label: string) => {
    const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
    return (
      <Link
        href={href}
        style={active ? { borderBottom: "5px solid #1ba94c" } : undefined}
        className={`h-[52px] px-3 flex items-center text-[12.5px] font-semibold uppercase tracking-wide whitespace-nowrap transition ${
          active
            ? "text-white bg-[#151314]"
            : "text-[#cccccc] hover:text-white hover:bg-[#2f2a2c] border-b-[5px] border-transparent"
        }`}
      >
        {label}
      </Link>
    );
  };

  return (
    <header className="sticky top-0 z-50 h-[52px] bg-[#231f20] border-b border-black">
      <div className="max-w-[1140px] mx-auto px-3 h-full flex items-center justify-between gap-2">
        <div className="flex items-center h-full gap-2 overflow-x-auto">
          {/* Authentic VNOJ Logo */}
          <Link href="/" className="flex items-center gap-2 pr-3 shrink-0">
            <div className="grid grid-cols-2 gap-[2px] w-6 h-6">
              <span className="bg-[#1ba94c]" />
              <span className="bg-[#2366a8]" />
              <span className="bg-[#f2711c]" />
              <span className="bg-[#db2828]" />
            </div>
            <div className="leading-none">
              <div className="text-white font-bold text-[15px] tracking-tight">VNOJ</div>
              <div className="text-[9.5px] text-[#aaaaaa] tracking-wider uppercase">
                online judge
              </div>
            </div>
          </Link>

          <nav className="flex items-center h-full">
            {navItem("/cp", "Problems")}
            {navItem("/submissions", "Submissions")}
            {navItem("/users", "Users")}
            {navItem("/contests", "Contests")}
            {navItem("/ai", "AI Arena")}
            {user?.role === "ADMIN" && navItem("/admin", "Admin")}
          </nav>
        </div>

        <div className="flex items-center gap-2 shrink-0 text-[13px]">
          <button
            onClick={toggleTheme}
            className="p-1.5 text-[#cccccc] hover:text-white transition"
            title={dark ? "Light Mode" : "Dark Mode"}
          >
            {dark ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4" />}
          </button>

          {user ? (
            <div className="flex items-center gap-2 text-[#cccccc]">
              <Link href="/users" className="hover:text-white font-bold text-white flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#ff3b30] inline-block" />
                <span>{user.username}</span>
              </Link>
              <button
                onClick={() => {
                  clearAuth();
                  router.push("/");
                }}
                className="p-1 text-[#aaaaaa] hover:text-white"
                title="Log out"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="text-[#cccccc] flex items-center gap-1">
              <Link href="/login" className="text-white font-semibold hover:underline">
                Log in
              </Link>
              <span>or</span>
              <Link href="/login" className="text-white font-semibold hover:underline">
                Sign up
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
