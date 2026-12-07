import { useEffect, useRef, useState } from "react";
import {
  QrCode,
  LayoutDashboard,
  CalendarDays,
  Headphones,
  Mic,
  BookOpen,
  Palette,
  RefreshCw,
  Check,
  Flame,
} from "lucide-react";
import { THEME_OPTIONS } from "../data/starterContent";
import type { AppSection, ThemeId } from "../types";

interface TopBarProps {
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  onOpenShare: () => void;
  theme: ThemeId;
  onSelectTheme: (theme: ThemeId) => void;
  version: string;
  checkingUpdate: boolean;
  onOpenVersionModal: () => void;
  onCheckUpdate: () => void;
  userName: string;
  streakDays: number;
  todayMinutes: number;
  dailyGoalMinutes: number;
}

const NAV_ITEMS: Array<{
  id: AppSection;
  desktopLabel: string;
  mobileLabel: string;
  Icon: typeof LayoutDashboard;
}> = [
  { id: "dashboard", desktopLabel: "Accueil", mobileLabel: "Accueil", Icon: LayoutDashboard },
  { id: "planning", desktopLabel: "Planning", mobileLabel: "Planning", Icon: CalendarDays },
  { id: "listening", desktopLabel: "Écoute", mobileLabel: "Écoute", Icon: Headphones },
  { id: "speaking", desktopLabel: "Oral", mobileLabel: "Oral", Icon: Mic },
  { id: "reading", desktopLabel: "Reading", mobileLabel: "Reading", Icon: BookOpen },
];

export function TopBar({
  activeSection,
  onNavigate,
  onOpenShare,
  theme,
  onSelectTheme,
  version,
  checkingUpdate,
  onOpenVersionModal,
  onCheckUpdate,
  userName,
  streakDays,
  todayMinutes,
  dailyGoalMinutes,
}: TopBarProps) {
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!themeMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setThemeMenuOpen(false);
      }
    };
    window.addEventListener("mousedown", onPointerDown);
    return () => window.removeEventListener("mousedown", onPointerDown);
  }, [themeMenuOpen]);

  const activeThemeMeta = THEME_OPTIONS.find((t) => t.id === theme) ?? THEME_OPTIONS[0];
  const greetingName = userName.trim();

  return (
    <>
      {/* Sticky Top Bar: strict 3-zone contract */}
      <header className="sticky top-0 z-30 bg-[var(--bg-topbar)] backdrop-blur-md border-b border-[var(--border-subtle)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-[52px] md:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => onNavigate("dashboard")}
            className="font-display text-xl font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded"
          >
            Cadence
          </button>

          {/* Zone 2: 5 concise single-line text nav links (desktop) */}
          <nav className="hidden md:flex items-center gap-7" aria-label="Navigation principale">
            {NAV_ITEMS.map((item) => {
              const isActive =
                activeSection === item.id ||
                (activeSection === "diagnostic" && item.id === "dashboard");
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded ${
                    isActive
                      ? "text-[var(--accent-text)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {item.desktopLabel}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[20px] h-[2px] bg-[var(--accent)]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action (QR Share) */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onOpenShare}
              className="inline-flex items-center justify-center gap-2 min-h-[40px] px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-medium text-[var(--cta-dark-text)] bg-[var(--cta-dark)] hover:bg-[var(--cta-dark-hover)] rounded-xl transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2"
            >
              <QrCode className="w-4 h-4" />
              <span>Partager</span>
            </button>
          </div>
        </div>
      </header>

      {/* Non-sticky Studio Utility Bar: Themes, Version, MàJ & Daily Habit Summary */}
      <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3 text-[var(--text-secondary)] min-w-0">
            <span className="font-medium text-[var(--text-primary)] truncate">
              {greetingName ? `Bonjour ${greetingName}` : "Session du jour"}
            </span>
            <span className="text-[var(--border-subtle)]" aria-hidden="true">
              ·
            </span>
            <button
              type="button"
              onClick={() => onNavigate("planning")}
              className="inline-flex items-center gap-1 hover:text-[var(--accent-text)] transition-colors whitespace-nowrap tabular-nums"
            >
              <Flame className="w-3.5 h-3.5 text-amber-500" />
              <span>
                {streakDays} j · {todayMinutes}/{dailyGoalMinutes} min
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Multi-Theme Switcher */}
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setThemeMenuOpen((prev) => !prev)}
                aria-expanded={themeMenuOpen}
                aria-haspopup="menu"
                className="min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] hover:bg-[var(--bg-muted)] text-[var(--text-primary)] font-medium transition-colors whitespace-nowrap shrink-0"
              >
                <Palette className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                <span>Thèmes</span>
                <span
                  aria-hidden="true"
                  className="w-2.5 h-2.5 rounded-full border border-black/15"
                  style={{ backgroundColor: activeThemeMeta.accentSwatch }}
                />
              </button>

              {themeMenuOpen && (
                <div
                  role="menu"
                  aria-label="Choisir un thème visuel"
                  className="absolute right-0 mt-2 w-64 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl shadow-lg p-2 z-40 space-y-1"
                >
                  {THEME_OPTIONS.map((t) => {
                    const selected = t.id === theme;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        role="menuitemradio"
                        aria-checked={selected}
                        onClick={() => {
                          onSelectTheme(t.id);
                          setThemeMenuOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-xl flex items-center justify-between gap-2.5 transition-colors ${
                          selected
                            ? "bg-[var(--accent-soft)] text-[var(--text-primary)]"
                            : "hover:bg-[var(--bg-surface-alt)] text-[var(--text-primary)]"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-5 h-5 rounded-md border border-black/15 shrink-0 flex items-center justify-center"
                            style={{ backgroundColor: t.canvasSwatch }}
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-full"
                              style={{ backgroundColor: t.accentSwatch }}
                            />
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold truncate">{t.label}</p>
                            <p className="text-[11px] text-[var(--text-muted)] truncate">
                              {t.desc}
                            </p>
                          </div>
                        </div>
                        {selected && <Check className="w-4 h-4 text-[var(--accent-text)] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Version display */}
            <button
              type="button"
              onClick={onOpenVersionModal}
              title="Voir les détails de version"
              className="min-h-[34px] px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] hover:bg-[var(--bg-muted)] font-mono text-[11px] text-[var(--text-secondary)] tabular-nums transition-colors whitespace-nowrap shrink-0"
            >
              v{version}
            </button>

            {/* Bouton MàJ */}
            <button
              type="button"
              disabled={checkingUpdate}
              onClick={onCheckUpdate}
              className="min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] hover:opacity-90 text-[var(--accent-text)] font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checkingUpdate ? "animate-spin" : ""}`} />
              <span>MàJ</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Fixed Bottom Thumb-Zone Tab Bar (< md) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--bg-topbar)] backdrop-blur-md border-t border-[var(--border-subtle)] grid grid-cols-5 items-center h-16 px-1"
        aria-label="Navigation mobile"
      >
        {NAV_ITEMS.map((item) => {
          const isActive =
            activeSection === item.id ||
            (activeSection === "diagnostic" && item.id === "dashboard");
          const Icon = item.Icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`min-h-[44px] flex flex-col items-center justify-center rounded-xl transition-colors ${
                isActive
                  ? "text-[var(--accent-text)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Icon className="w-5 h-5" strokeWidth={isActive ? 2.25 : 1.75} />
              <span className="text-[11px] font-medium tracking-tight mt-0.5 whitespace-nowrap">
                {item.mobileLabel}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
