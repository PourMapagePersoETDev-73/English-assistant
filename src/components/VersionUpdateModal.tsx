import { X, RefreshCw, CheckCircle2, Sparkles } from "lucide-react";
import type { AppVersionInfo } from "../types";

interface VersionUpdateModalProps {
  open: boolean;
  onClose: () => void;
  versionInfo: AppVersionInfo;
  checking: boolean;
  updateStatusMsg: string | null;
  lastCheckedAt: number | null;
  onCheckUpdate: () => void;
  onSoftRefresh: () => void;
}

export function VersionUpdateModal({
  open,
  onClose,
  versionInfo,
  checking,
  updateStatusMsg,
  lastCheckedAt,
  onCheckUpdate,
  onSoftRefresh,
}: VersionUpdateModalProps) {
  if (!open) return null;

  const formattedTime = lastCheckedAt
    ? new Date(lastCheckedAt).toLocaleTimeString("fr-FR", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/55 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="version-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-[var(--bg-surface)] text-[var(--text-primary)] rounded-t-3xl sm:rounded-2xl shadow-xl border border-[var(--border-subtle)] p-5 sm:p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="sm:hidden w-10 h-1.5 bg-[var(--bg-muted)] rounded-full mx-auto -mt-1 mb-1"
          aria-hidden="true"
        />

        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-[var(--accent-text)]">
              <span>Version {versionInfo.version}</span>
              <span aria-hidden="true">·</span>
              <span>{versionInfo.releaseDate}</span>
            </div>
            <h2
              id="version-modal-title"
              className="mt-1 font-display text-lg font-bold text-[var(--text-primary)]"
            >
              Mises à jour &amp; contenu disponible
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-muted)] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] rounded-xl p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="w-4 h-4" />
              <span>{updateStatusMsg || "Application à jour"}</span>
            </span>
            {formattedTime && (
              <span className="text-[var(--text-muted)] font-mono tabular-nums">
                Vérifié à {formattedTime}
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-[var(--border-subtle)] text-xs tabular-nums">
            <div>
              <span className="text-[var(--text-muted)] block">Pièges Reading</span>
              <span className="font-mono font-semibold text-[var(--text-primary)]">
                {versionInfo.packsCount.grammarItems} cartes
              </span>
            </div>
            <div>
              <span className="text-[var(--text-muted)] block">Sujets Oral</span>
              <span className="font-mono font-semibold text-[var(--text-primary)]">
                {versionInfo.packsCount.speakingPrompts} + IA
              </span>
            </div>
            <div>
              <span className="text-[var(--text-muted)] block">Thèmes Écoute</span>
              <span className="font-mono font-semibold text-[var(--text-primary)]">
                {versionInfo.packsCount.listeningTopics} contextes
              </span>
            </div>
            <div>
              <span className="text-[var(--text-muted)] block">Accents</span>
              <span className="font-mono font-semibold text-[var(--text-primary)]">
                {versionInfo.packsCount.accents} profils
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-[var(--text-primary)]">
            Nouveautés de la version {versionInfo.version} ({versionInfo.codename})
          </p>
          <ul className="space-y-1.5 text-xs text-[var(--text-secondary)] list-disc pl-4">
            {versionInfo.highlights.map((item, idx) => (
              <li key={idx} className="leading-relaxed">
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            disabled={checking}
            onClick={onCheckUpdate}
            className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-60 rounded-xl transition-colors whitespace-nowrap"
          >
            <RefreshCw className={`w-4 h-4 ${checking ? "animate-spin" : ""}`} />
            <span>{checking ? "Vérification..." : "Vérifier les MàJ"}</span>
          </button>

          <button
            type="button"
            onClick={onSoftRefresh}
            className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-[var(--text-primary)] bg-[var(--bg-muted)] hover:opacity-90 rounded-xl transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" />
            <span>Actualiser l&apos;interface</span>
          </button>
        </div>
      </div>
    </div>
  );
}
