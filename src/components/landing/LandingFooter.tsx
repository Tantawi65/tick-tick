import React from "react";

function getLeagueInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "SL";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

export function LandingFooter({ leagueName }: { leagueName: string }) {
  const displayName = leagueName || "Study League";
  return (
    <footer className="bg-[#09090f] border-t border-white/8 py-14">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-3">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-2.5 mb-4">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 font-black text-sm text-white">
                {getLeagueInitials(displayName)}
              </div>
              <span className="font-bold text-white tracking-tight">
                {displayName}
              </span>
            </div>
            <p className="text-xs text-white/40 leading-relaxed max-w-xs">
              A weekly focus-time competition. Track study sessions, earn points,
              and compete with your squad every 7 days.
            </p>
          </div>

          {/* Links */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-white/30 mb-4">
              Navigate
            </p>
            <ul className="space-y-2.5">
              {[
                { label: "Standings", href: "#standings" },
                { label: "Daily Log", href: "#daily-log" },
                { label: "Hall of Fame", href: "#champions" },
              ].map(({ label, href }) => (
                <li key={label}>
                  <a
                    href={href}
                    className="text-sm text-white/50 hover:text-white transition-colors duration-200"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Attribution */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-white/30 mb-4">
              Built With
            </p>
            <ul className="space-y-2.5 text-sm text-white/50">
              <li className="font-semibold text-white/80">Else7r JR.</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-white/8 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/25">
          <span>{displayName} — Weekly Focus Competition</span>
          <span>Syncs automatically every 60 seconds</span>
        </div>
      </div>
    </footer>
  );
}
