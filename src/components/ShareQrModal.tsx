import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { X, Copy, Check, Download, Share2 } from "lucide-react";

interface ShareQrModalProps {
  open: boolean;
  onClose: () => void;
}

export function ShareQrModal({ open, onClose }: ShareQrModalProps) {
  const [shareUrl, setShareUrl] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (open && typeof window !== "undefined") {
      const current = window.location.href.split("#")[0];
      setShareUrl(current);
      setCopied(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open || !shareUrl.trim()) return;
    let cancelled = false;

    void QRCode.toDataURL(shareUrl.trim(), {
      width: 260,
      margin: 2,
      color: {
        dark: "#0F172A",
        light: "#FFFFFF",
      },
      errorCorrectionLevel: "M",
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl("");
      });

    return () => {
      cancelled = true;
    };
  }, [open, shareUrl]);

  if (!open) return null;

  const handleCopy = async () => {
    if (!shareUrl.trim()) return;
    try {
      await navigator.clipboard.writeText(shareUrl.trim());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement("a");
    link.href = qrDataUrl;
    link.download = "cadence-partage-qr.png";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== "undefined" && navigator.share && shareUrl.trim()) {
      try {
        await navigator.share({
          title: "Cadence — Préparation TOEIC & Linguaskill",
          text: "Teste ton niveau d'anglais (B1/B2/C1) et entraîne-toi au TOEIC / Linguaskill :",
          url: shareUrl.trim(),
        });
      } catch {
        // User cancelled share sheet
      }
    }
  };

  const canNativeShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/55 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-qr-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-[var(--bg-surface)] text-[var(--text-primary)] rounded-t-3xl sm:rounded-2xl shadow-xl border border-[var(--border-subtle)] p-5 sm:p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="sm:hidden w-10 h-1.5 bg-[var(--bg-muted)] rounded-full mx-auto -mt-1 mb-1"
          aria-hidden="true"
        />

        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="share-qr-title" className="font-display text-lg font-bold text-[var(--text-primary)]">
              Partager Cadence par QR code
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)] leading-relaxed">
              Votre ami peut scanner ce QR code avec son téléphone pour passer son propre test de niveau (sa progression restera séparée de la vôtre).
            </p>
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

        {/* Crisp Scannable QR Display (light frame for reliable camera scanning in dark mode too) */}
        <div className="flex flex-col items-center justify-center bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] rounded-2xl p-5">
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt="QR code pour ouvrir Cadence sur smartphone"
              className="w-52 h-52 rounded-xl bg-white p-2 shadow-xs border border-slate-200"
            />
          ) : (
            <div className="w-52 h-52 flex items-center justify-center text-xs text-[var(--text-muted)]">
              Génération du QR code...
            </div>
          )}
        </div>

        <div className="space-y-2">
          <label htmlFor="share-url-input" className="block text-xs font-medium text-[var(--text-secondary)]">
            Lien encodé dans le QR code
          </label>
          <div className="flex items-center gap-2">
            <input
              id="share-url-input"
              type="url"
              value={shareUrl}
              onChange={(e) => setShareUrl(e.target.value)}
              className="flex-1 min-h-[44px] text-xs font-mono text-[var(--text-primary)] bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] rounded-xl px-3 focus:outline-none focus:border-[var(--accent)]"
            />
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="min-h-[44px] px-3.5 inline-flex items-center gap-1.5 text-xs font-medium text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? "Copié" : "Copier"}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleDownloadQr}
            disabled={!qrDataUrl}
            className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-[var(--text-primary)] bg-[var(--bg-muted)] hover:opacity-90 rounded-xl transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Télécharger le QR (PNG)</span>
          </button>

          {canNativeShare && (
            <button
              type="button"
              onClick={() => void handleNativeShare()}
              className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-[var(--cta-dark-text)] bg-[var(--cta-dark)] hover:bg-[var(--cta-dark-hover)] rounded-xl transition-colors whitespace-nowrap"
            >
              <Share2 className="w-4 h-4" />
              <span>Envoyer le lien</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
