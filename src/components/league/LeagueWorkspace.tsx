"use client";

import React, { useEffect, useState } from "react";
import useSWR from "swr";
import type { LiveLeaguePayload } from "@/lib/types";
import { LandingNavbar } from "@/components/landing/LandingNavbar";
import { LandingHero } from "@/components/landing/LandingHero";
import { StandingsSection } from "@/components/landing/StandingsSection";
import { DailyLogSection } from "@/components/landing/DailyLogSection";
import { ChampionsSection } from "@/components/landing/ChampionsSection";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { LeagueManagerModal } from "./LeagueManagerModal";
import { JoinLeagueModal } from "./JoinLeagueModal";

const fetcher = async (url: string): Promise<LiveLeaguePayload> => {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `Request failed (${res.status})`);
  }
  return res.json();
};

export function LeagueWorkspace() {
  const [managerOpen, setManagerOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [oauthError, setOauthError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const err = params.get("oauth_error");
    const joined = params.get("joined");
    if (err) {
      setOauthError(err);
      setJoinOpen(true);
      window.history.replaceState({}, "", window.location.pathname);
    } else if (joined) {
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, []);

  const { data, error, isValidating, mutate } = useSWR<LiveLeaguePayload>(
    "/api/league/live",
    fetcher,
    {
      refreshInterval: (latest) =>
        latest?.settings.demoMode ? 15_000 : 60_000,
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
      dedupingInterval: 4000,
    }
  );

  useEffect(() => {
    if (data?.settings.leagueName) {
      document.title = `${data.settings.leagueName} — Focus & Study Tracker`;
    }
  }, [data?.settings.leagueName]);

  if (error && !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#09090f] p-6 text-center text-white">
        <div className="max-w-md rounded-2xl border border-white/10 bg-white/[0.03] p-8 backdrop-blur-md">
          <h2 className="text-xl font-bold text-white">
            Unable to connect to League
          </h2>
          <p className="mt-2 text-sm text-white/55">{error.message}</p>
          <button
            type="button"
            onClick={() => mutate()}
            className="mt-6 rounded-lg bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-700"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-screen flex-col bg-[#09090f]">
        <div className="h-14 border-b border-white/5" />
        <div className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/15 border-t-blue-400" />
            <span className="text-xs font-medium text-white/50">
              Loading Study League...
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#09090f] text-white">
      {/* Top Navbar */}
      <LandingNavbar
        leagueName={data.settings.leagueName}
        onOpenSettings={() => setManagerOpen(true)}
        onJoinLeague={() => {
          setOauthError(null);
          setJoinOpen(true);
        }}
        isSyncing={isValidating}
        lastSyncedAt={data.lastSyncedAt}
      />

      {/* Main Landing Flow */}
      <main>
        {/* Hero Section with 3D Award Sculpture */}
        <LandingHero
          payload={data}
          onOpenSettings={() => setManagerOpen(true)}
          onJoinLeague={() => {
            setOauthError(null);
            setJoinOpen(true);
          }}
        />

        {/* Current Standings Table */}
        <StandingsSection
          standings={data.standings}
          weekNumber={data.currentSeason.weekNumber}
          onJoinLeague={() => {
            setOauthError(null);
            setJoinOpen(true);
          }}
        />

        {/* Daily Focus Log */}
        <DailyLogSection payload={data} />

        {/* Hall of Fame & Past Champions */}
        <ChampionsSection
          champions={data.allTimeChampions}
          pastSeasons={data.pastSeasons}
          reigningChampion={data.reigningChampion}
        />
      </main>

      {/* Clean Footer */}
      <LandingFooter leagueName={data.settings.leagueName} />

      {/* Self-Registration OAuth2 Modal */}
      <JoinLeagueModal
        open={joinOpen}
        onClose={() => setJoinOpen(false)}
        onSuccess={(next) => mutate(next, { revalidate: false })}
        leagueName={data.settings.leagueName}
        initialError={oauthError}
      />

      {/* Settings & Players Modal */}
      <LeagueManagerModal
        open={managerOpen}
        onClose={() => setManagerOpen(false)}
        payload={data}
        onMutated={(next) => mutate(next, { revalidate: false })}
      />
    </div>
  );
}
