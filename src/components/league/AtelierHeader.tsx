"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  CalendarBlank,
  Compass,
  Flask,
  SlidersHorizontal,
  Trophy,
} from "@phosphor-icons/react";
import { cn, MagneticButton } from "@/components/ui/MotionPrimitives";

export type LeagueTab = "arena" | "matchday" | "hall-of-fame";

interface AtelierHeaderProps {
  leagueName: string;
  weekNumber: number;
  activeTab: LeagueTab;
  onSelectTab: (tab: LeagueTab) => void;
  onOpenSettings: () => void;
  isSyncing: boolean;
  lastSyncedAt: string;
  demoMode: boolean;
}

const TABS: { id: LeagueTab; label: string; icon: React.ReactNode }[] = [
  {
    id: "arena",
    label: "Arena",
    icon: <Compass size={15} weight="duotone" />,
  },
  {
    id: "matchday",
    label: "Matchdays",
    icon: <CalendarBlank size={15} weight="duotone" />,
  },
  {
    id: "hall-of-fame",
    label: "Hall of Fame",
    icon: <Trophy size={15} weight="duotone" />,
  },
];

export function AtelierHeader({
  leagueName,
  weekNumber,
  activeTab,
  onSelectTab,
  onOpenSettings,
  isSyncing,
  lastSyncedAt,
  demoMode,
}: AtelierHeaderProps) {
  const [secondsAgo, setSecondsAgo] = useState(0);

  useEffect(() => {
    const update = () => {
      const diff = Math.max(
        0,
        Math.floor((Date.now() - new Date(lastSyncedAt).getTime()) / 1000)
      );
      setSecondsAgo(diff);
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [lastSyncedAt]);

  const relativeLabel = isSyncing
    ? "Auto-updating"
    : secondsAgo < 5
    ? "Updated just now"
    : secondsAgo < 60
    ? `Updated ${secondsAgo}s ago`
    : `Updated ${Math.floor(secondsAgo / 60)}m ago`;

  return (
    <header className="sticky top-0 z-40 border-b border-[#d8d1c4] bg-[#f6f3ec]/92 backdrop-blur-md sm:rounded-t-[28px]">
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:px-6 md:flex-nowrap lg:px-8">
        {/* Technical Atelier Brand */}
        <div className="flex shrink-0 items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#181715]/15 bg-[#181715] text-[#faf8f3]">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M12 2L15.2 7.2L21 5.5L18.5 14H5.5L3 5.5L8.8 7.2L12 2Z"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <path
                d="M6 18H18M8 21H16"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="whitespace-nowrap font-sans text-sm font-bold tracking-tight text-[#181715]">
                {leagueName}
              </span>
              <span className="whitespace-nowrap rounded-md border border-[#d8d1c4] bg-[#ece7dc] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#5c574f]">
                WK {weekNumber}
              </span>
              {demoMode && (
                <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-[#c84b24]/30 bg-[#fff0eb] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#c84b24] uppercase">
                  <Flask size={10} weight="fill" />
                  Demo
                </span>
              )}
            </div>
            <p className="hidden font-mono text-[10px] tracking-wider text-[#8a8377] uppercase xl:block">
              Paper-Technical League Index
            </p>
          </div>
        </div>

        {/* Navigation Pill Switcher */}
        <nav
          aria-label="Primary navigation"
          className="order-3 flex w-full items-center justify-center gap-1 rounded-xl border border-[#d8d1c4] bg-[#ece7dc] p-1 md:order-2 md:w-auto"
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={cn(
                  "relative flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors md:flex-initial",
                  active
                    ? "text-[#181715]"
                    : "text-[#5c574f] hover:text-[#181715]"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="paper-nav-pill"
                    transition={{ type: "spring", stiffness: 280, damping: 26 }}
                    className="absolute inset-0 rounded-lg border border-[#d8d1c4] bg-[#faf8f3] shadow-xs"
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  {tab.icon}
                  <span>{tab.label}</span>
                </span>
              </button>
            );
          })}
        </nav>

        {/* Live Broadcast Indicator (Zero Manual Refresh Button) + Settings */}
        <div className="order-2 flex shrink-0 items-center gap-2 md:order-3">
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-2 whitespace-nowrap rounded-full border border-[#15803d]/25 bg-[#ecfdf3] px-3 py-1.5"
          >
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#16a34a] opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#15803d]" />
            </span>
            <span className="font-mono text-[11px] font-bold tracking-wider text-[#15803d] uppercase">
              LIVE
            </span>
            <span className="hidden font-mono text-[11px] text-[#3f5243] sm:inline">
              {relativeLabel}
            </span>
          </div>

          <MagneticButton
            onClick={onOpenSettings}
            pullStrength={5}
            aria-label="Open League and Players Manager"
            className="whitespace-nowrap border border-[#d8d1c4] bg-[#faf8f3] px-3 py-1.5 text-xs text-[#181715] hover:border-[#c84b24]/60 hover:text-[#c84b24]"
          >
            <SlidersHorizontal size={15} weight="duotone" />
            <span className="hidden sm:inline">League &amp; Players</span>
          </MagneticButton>
        </div>
      </div>
    </header>
  );
}
