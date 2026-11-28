"use client";

import React, { useEffect, useState } from "react";
import { Clock } from "@phosphor-icons/react";

interface SeasonCountdownProps {
  weekNumber: number;
  currentDayNumber: number;
  endsAt: string;
  startsDate: string;
  endsDate: string;
}

function computeRemaining(endsAtIso: string, nowMs: number) {
  const diffMs = Math.max(0, new Date(endsAtIso).getTime() - nowMs);
  const totalSec = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSec / 86_400);
  const hours = Math.floor((totalSec % 86_400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return { days, hours, mins, secs };
}

export function SeasonCountdown({
  weekNumber,
  currentDayNumber,
  endsAt,
  startsDate,
  endsDate,
}: SeasonCountdownProps) {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const remaining = computeRemaining(endsAt, nowMs);

  return (
    <div className="inline-flex flex-wrap items-center gap-2.5 rounded-full border border-[#d8d1c4] bg-[#faf8f3] px-4 py-1.5 shadow-xs">
      <Clock size={14} weight="duotone" className="text-[#c84b24]" />
      <span className="font-mono text-[11px] font-semibold tracking-wider text-[#181715] uppercase">
        WEEK {weekNumber} • DAY {currentDayNumber}/7
      </span>
      <span className="h-3 w-px bg-[#d8d1c4]" aria-hidden="true" />
      <span className="font-mono text-[11px] font-bold tracking-wide text-[#c84b24] tabular-nums">
        ENDS IN {remaining.days}D {String(remaining.hours).padStart(2, "0")}H{" "}
        {String(remaining.mins).padStart(2, "0")}M{" "}
        {String(remaining.secs).padStart(2, "0")}S
      </span>
      <span className="hidden font-mono text-[10px] text-[#8a8377] sm:inline">
        [{startsDate} → {endsDate}]
      </span>
    </div>
  );
}
