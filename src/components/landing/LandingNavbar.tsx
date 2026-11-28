"use client";
import React, { useEffect, useState } from "react";
import { SlidersHorizontal } from "@phosphor-icons/react";

interface LandingNavbarProps {
  leagueName: string;
  onOpenSettings: () => void;
  onJoinLeague: () => void;
  isSyncing: boolean;
  lastSyncedAt: string;
}

function getLeagueInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "SL";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

export function LandingNavbar({
  leagueName,
  onOpenSettings,
  onJoinLeague,
  isSyncing,
}: LandingNavbarProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", fn, { passive: true });
    fn();
    return () => window.removeEventListener("scroll", fn);
  }, []);

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 h-14 transition-all duration-300 ${
        scrolled
          ? "bg-[#09090f]/80 backdrop-blur-xl border-b border-white/10 shadow-lg shadow-black/25"
          : "bg-transparent border-b border-white/5"
      }`}
    >
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between px-4 sm:px-6">
        {/* Brand */}
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600/90 font-black text-sm text-white shadow-sm shadow-blue-500/30">
            {getLeagueInitials(leagueName)}
          </div>
          <span className="font-bold tracking-tight text-white">
            {leagueName || "Study League"}
          </span>
        </div>

        {/* Nav links */}
        <nav className="hidden md:flex items-center gap-7">
          {(["Standings", "Daily Log", "Hall of Fame"] as const).map((label, i) => (
            <a
              key={label}
              href={["#standings", "#daily-log", "#champions"][i]}
              className="text-sm font-medium text-white/65 transition-colors duration-200 hover:text-white"
            >
              {label}
            </a>
          ))}
        </nav>

        {/* Right side */}
        <div className="flex items-center gap-2.5">
          <div className="hidden sm:flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-white/80">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isSyncing ? "bg-amber-400 animate-pulse" : "bg-emerald-400"
              }`}
            />
            {isSyncing ? "Syncing" : "Live"}
          </div>
          <button
            type="button"
            onClick={onJoinLeague}
            className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm shadow-blue-600/30 transition-all duration-200 hover:bg-blue-500"
          >
            Join League
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition-all duration-200 hover:bg-white/20"
          >
            <SlidersHorizontal size={12} />
            Settings
          </button>
        </div>
      </div>
    </header>
  );
}
