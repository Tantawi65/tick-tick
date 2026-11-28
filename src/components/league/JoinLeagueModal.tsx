"use client";

import React, { useState } from "react";
import { X, ArrowRight, Key, CheckCircle } from "@phosphor-icons/react";
import type { LiveLeaguePayload } from "@/lib/types";

interface JoinLeagueModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (payload: LiveLeaguePayload) => void;
  leagueName?: string;
  initialError?: string | null;
}

const POD_COLORS = [
  { name: "Gold", value: "#e5b84c" },
  { name: "Electric Blue", value: "#2563eb" },
  { name: "Emerald", value: "#10b981" },
  { name: "Violet", value: "#8b5cf6" },
  { name: "Rose", value: "#f43f5e" },
  { name: "Cyan", value: "#06b6d4" },
];

export function JoinLeagueModal({
  open,
  onClose,
  onSuccess,
  leagueName,
  initialError = null,
}: JoinLeagueModalProps) {
  const [name, setName] = useState("");
  const [color, setColor] = useState("#2563eb");
  const [showManualToken, setShowManualToken] = useState(false);
  const [manualToken, setManualToken] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(initialError);

  if (!open) return null;

  const displayError =
    error === "missing_config"
      ? "TickTick OAuth2 is not configured yet. Add TICKTICK_CLIENT_ID and TICKTICK_CLIENT_SECRET to .env.local (or Vercel), or use a direct API token below."
      : error === "access_denied" || error === "denied"
      ? "TickTick authorization was cancelled."
      : error === "token_exchange_failed"
      ? "Could not exchange the TickTick authorization code for a token. Check your Client Secret and Redirect URI."
      : error;

  const handleOAuthConnect = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Please enter your display name first.");
      return;
    }
    setError(null);
    const params = new URLSearchParams({
      name: name.trim(),
      color,
    });
    window.location.href = `/api/auth/ticktick/authorize?${params.toString()}`;
  };

  const handleManualRegister = async () => {
    if (!name.trim()) {
      setError("Please enter your display name.");
      return;
    }
    if (!manualToken.trim()) {
      setError("Please paste your TickTick API token.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/players", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          color,
          ticktickToken: manualToken.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error ?? "Failed to register player.");
      }
      onSuccess(json as LiveLeaguePayload);
      setName("");
      setManualToken("");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-white/10 bg-[#0d111d] p-6 text-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-blue-400">
              Self-Registration
            </p>
            <h2 className="mt-1 text-2xl font-black tracking-tight text-white">
              Join {leagueName || "Study League"}
            </h2>
            <p className="mt-1 text-xs text-white/50">
              Connect your TickTick account to sync daily focus hours automatically.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-white/40 transition hover:bg-white/10 hover:text-white"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Error / Setup Notice */}
        {displayError && (
          <div className="mt-4 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-xs leading-relaxed text-amber-200">
            {displayError}
          </div>
        )}

        <form onSubmit={handleOAuthConnect} className="mt-5 space-y-4">
          {/* Display Name */}
          <div>
            <label className="block text-xs font-semibold text-white/75 mb-1.5">
              Your Display Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Ziad Farouk"
              maxLength={32}
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-white/25 focus:border-blue-500 focus:outline-none"
            />
          </div>

          {/* Pod Color */}
          <div>
            <label className="block text-xs font-semibold text-white/75 mb-2">
              Choose Your 3D Pod Color
            </label>
            <div className="flex items-center gap-2.5">
              {POD_COLORS.map((c) => {
                const selected = color === c.value;
                return (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setColor(c.value)}
                    title={c.name}
                    className={`h-8 w-8 rounded-full transition-transform ${
                      selected
                        ? "scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#0d111d]"
                        : "opacity-75 hover:opacity-100"
                    }`}
                    style={{ backgroundColor: c.value }}
                  />
                );
              })}
            </div>
          </div>

          {/* Primary OAuth2 CTA */}
          <button
            type="submit"
            disabled={submitting}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-500 disabled:opacity-50"
          >
            <span>Connect with TickTick (OAuth2)</span>
            <ArrowRight size={15} />
          </button>
        </form>

        {/* Manual Token Fallback */}
        <div className="mt-5 border-t border-white/10 pt-4">
          <button
            type="button"
            onClick={() => setShowManualToken((v) => !v)}
            className="flex items-center gap-1.5 text-xs font-medium text-white/45 transition hover:text-white/80"
          >
            <Key size={13} />
            <span>
              {showManualToken
                ? "Hide direct token option"
                : "Or register with a TickTick API token directly"}
            </span>
          </button>

          {showManualToken && (
            <div className="mt-3 space-y-3">
              <input
                type="password"
                value={manualToken}
                onChange={(e) => setManualToken(e.target.value)}
                placeholder="Paste your TickTick Bearer token..."
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs text-white placeholder:text-white/25 focus:border-blue-500 focus:outline-none"
              />
              <button
                type="button"
                disabled={submitting}
                onClick={handleManualRegister}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/15 disabled:opacity-50"
              >
                <CheckCircle size={14} />
                <span>{submitting ? "Verifying & Syncing..." : "Verify Token & Join"}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
