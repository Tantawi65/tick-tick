"use client";

import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Sparkle, Trophy, X } from "@phosphor-icons/react";
import type { LiveLeaguePayload } from "@/lib/types";

interface CelebrationBannerProps {
  event: LiveLeaguePayload["celebrationEvent"];
  dismissedId: string | null;
  onDismiss: (id: string) => void;
}

const BURST_SHARDS = [
  { x: -95, y: -28, rot: -45, color: "#B58105" },
  { x: -60, y: 24, rot: 35, color: "#C84B24" },
  { x: -24, y: -32, rot: 70, color: "#15803D" },
  { x: 35, y: -30, rot: -60, color: "#B58105" },
  { x: 75, y: 22, rot: 50, color: "#C84B24" },
  { x: 110, y: -22, rot: -30, color: "#15803D" },
];

export function CelebrationBanner({
  event,
  dismissedId,
  onDismiss,
}: CelebrationBannerProps) {
  const visible = Boolean(event && event.id !== dismissedId);
  const reduced = useReducedMotion();

  return (
    <AnimatePresence>
      {visible && event && (
        <motion.div
          initial={{ opacity: 0, y: -14, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.98 }}
          transition={{ type: "spring", stiffness: 180, damping: 20 }}
          className="relative overflow-hidden rounded-2xl border border-[#b58105]/50 bg-[#fef7e0] p-4 shadow-sm sm:p-5"
        >
          {!reduced && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-12"
            >
              {BURST_SHARDS.map((shard, idx) => (
                <motion.span
                  key={idx}
                  initial={{ opacity: 1, x: 0, y: 0, scale: 0.4, rotate: 0 }}
                  animate={{
                    opacity: [1, 1, 0],
                    x: shard.x,
                    y: shard.y,
                    scale: [0.6, 1.15, 0.3],
                    rotate: shard.rot,
                  }}
                  transition={{ duration: 1.35, ease: "easeOut" }}
                  className="absolute h-2 w-2 rounded-xs"
                  style={{ backgroundColor: shard.color }}
                />
              ))}
            </div>
          )}

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#b58105]/40 bg-[#181715] text-[#f3d87c]">
                <Trophy size={22} weight="fill" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <Sparkle size={14} weight="fill" className="text-[#c84b24]" />
                  <span className="font-mono text-[11px] font-bold tracking-widest text-[#9c6f00] uppercase">
                    Week {event.weekNumber} Champion Crowned
                  </span>
                </div>
                <p className="mt-0.5 text-sm font-semibold text-[#181715]">
                  {event.championName} won Week {event.weekNumber} with{" "}
                  <span className="font-mono font-bold text-[#c84b24]">
                    {event.winningPoints} pts
                  </span>{" "}
                  and earned +1 All-Time League Title.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onDismiss(event.id)}
              aria-label="Dismiss championship announcement"
              className="rounded-lg border border-[#d8d1c4] bg-[#faf8f3] p-1.5 text-[#5c574f] transition-colors hover:text-[#181715]"
            >
              <X size={16} />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
