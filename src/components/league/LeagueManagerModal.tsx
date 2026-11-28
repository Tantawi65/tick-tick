"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle,
  Key,
  PencilSimple,
  Trash,
  UsersThree,
  Warning,
  X,
} from "@phosphor-icons/react";
import type { LiveLeaguePayload, PublicPlayer, ScoringMode } from "@/lib/types";
import { getAutoScaleTable } from "@/lib/scoring";

interface LeagueManagerModalProps {
  open: boolean;
  onClose: () => void;
  payload: LiveLeaguePayload;
  onMutated: (nextPayload: LiveLeaguePayload) => void;
}

const COLOR_SWATCHES = [
  "#2563eb",
  "#059669",
  "#d97706",
  "#dc2626",
  "#7c3aed",
  "#0891b2",
  "#475569",
  "#e11d48",
];

const WEEKDAYS = [
  { value: 6, label: "Saturday" },
  { value: 0, label: "Sunday" },
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
];

const TIMEZONE_OPTIONS = [
  "Africa/Cairo",
  "UTC",
  "Europe/London",
  "Europe/Berlin",
  "Asia/Riyadh",
  "Asia/Dubai",
  "Asia/Tokyo",
  "America/New_York",
  "America/Los_Angeles",
];

export function LeagueManagerModal({
  open,
  onClose,
  payload,
  onMutated,
}: LeagueManagerModalProps) {
  const [leagueName, setLeagueName] = useState(payload.settings.leagueName);
  const [weekStartDay, setWeekStartDay] = useState(payload.settings.weekStartDay);
  const [timezone, setTimezone] = useState(payload.settings.timezone);
  const [scoringMode, setScoringMode] = useState<ScoringMode>(
    payload.settings.scoringMode
  );
  const [customPoints, setCustomPoints] = useState<number[]>(
    payload.settings.customPoints
  );

  const [editingPlayerId, setEditingPlayerId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editColor, setEditColor] = useState("");
  const [editToken, setEditToken] = useState("");

  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const activeCount = payload.players.filter((p) => p.active).length;
  const previewPoints =
    scoringMode === "auto"
      ? getAutoScaleTable(Math.max(2, activeCount))
      : customPoints;

  const runApi = async (
    actionKey: string,
    url: string,
    options: RequestInit,
    successMessage: string
  ) => {
    setBusyAction(actionKey);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await fetch(url, options);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error ?? `Request failed (${res.status})`);
      }
      setStatusMsg(successMessage);
      const refreshRes = await fetch("/api/league/live", { cache: "no-store" });
      if (refreshRes.ok) {
        const nextPayload = await refreshRes.json();
        onMutated(nextPayload);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await runApi(
      "save-settings",
      "/api/settings",
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leagueName,
          weekStartDay,
          timezone,
          scoringMode,
          customPoints,
        }),
      },
      "Settings saved successfully."
    );
  };

  const startEditing = (p: PublicPlayer) => {
    setEditingPlayerId(p.id);
    setEditName(p.name);
    setEditColor(p.color);
    setEditToken("");
    setErrorMsg(null);
  };

  const handleSavePlayerEdit = async (playerId: string) => {
    await runApi(
      `edit-${playerId}`,
      `/api/players/${playerId}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName,
          color: editColor,
          ticktickToken: editToken.trim() ? editToken.trim() : undefined,
        }),
      },
      "Player updated."
    );
    setEditingPlayerId(null);
  };

  const handleRemovePlayer = async (playerId: string) => {
    await runApi(
      `delete-${playerId}`,
      `/api/players/${playerId}`,
      { method: "DELETE" },
      "Player removed."
    );
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 10 }}
            className="relative z-10 flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/80 px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
                  <UsersThree size={18} weight="bold" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    League Settings &amp; Players
                  </h2>
                  <p className="text-xs text-slate-500">
                    Manage squad roster, TickTick API tokens, and scoring rules.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X size={18} />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 space-y-6 overflow-y-auto p-6">
              {/* Feedback messages */}
              {errorMsg && (
                <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800">
                  <Warning size={16} className="shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}
              {statusMsg && (
                <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
                  <CheckCircle size={16} className="shrink-0" />
                  <span>{statusMsg}</span>
                </div>
              )}

              {/* Players Section */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                  Registered Players ({payload.players.length})
                </h3>

                {/* Player List */}
                {payload.players.length === 0 ? (
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-6 text-center text-xs text-slate-500">
                    No players registered yet. Users can join anytime via{" "}
                    <span className="font-semibold text-slate-700">Join League</span>.
                  </div>
                ) : (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                  {payload.players.map((player) => {
                    const isEditing = editingPlayerId === player.id;
                    return (
                      <div
                        key={player.id}
                        className="flex flex-wrap items-center justify-between gap-3 p-3.5 transition hover:bg-slate-50/50"
                      >
                        {isEditing ? (
                          <div className="w-full space-y-3">
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                              <input
                                type="text"
                                value={editName}
                                onChange={(e) => setEditName(e.target.value)}
                                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                              />
                              <input
                                type="password"
                                placeholder="New TickTick Token (leave blank to keep)"
                                value={editToken}
                                onChange={(e) => setEditToken(e.target.value)}
                                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                              />
                            </div>
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingPlayerId(null)}
                                className="rounded-lg px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSavePlayerEdit(player.id)}
                                className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                              >
                                Save
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center gap-3">
                              <div
                                className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white"
                                style={{ backgroundColor: player.color }}
                              >
                                {player.name.slice(0, 2).toUpperCase()}
                              </div>
                              <div>
                                <p className="text-sm font-semibold text-slate-900">
                                  {player.name}
                                </p>
                                <div className="flex items-center gap-2 text-xs text-slate-500">
                                  <span>{player.hasToken ? "Token Active" : "No Token"}</span>
                                  <span>•</span>
                                  <span>🏆 {player.allTimeTrophies} titles</span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => startEditing(player)}
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                              >
                                <PencilSimple size={16} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemovePlayer(player.id)}
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                              >
                                <Trash size={16} />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
                )}
              </div>

              {/* League Settings Form */}
              <form onSubmit={handleSaveSettings} className="space-y-4 border-t border-slate-200 pt-6">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                  League Rules
                </h3>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      League Name
                    </label>
                    <input
                      type="text"
                      value={leagueName}
                      onChange={(e) => setLeagueName(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Week Start Day
                    </label>
                    <select
                      value={weekStartDay}
                      onChange={(e) => setWeekStartDay(Number(e.target.value))}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                    >
                      {WEEKDAYS.map((w) => (
                        <option key={w.value} value={w.value}>
                          {w.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex justify-end pt-3">
                  <button
                    type="submit"
                    disabled={busyAction === "save-settings"}
                    className="rounded-lg bg-blue-600 px-5 py-2 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
                  >
                    Save Rules
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
