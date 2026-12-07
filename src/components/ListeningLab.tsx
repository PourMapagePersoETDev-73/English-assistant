import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  Loader2,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import { ACCENT_OPTIONS, LISTENING_PROPOSALS, TOPIC_OPTIONS } from "../data/starterContent";
import type { AccentKey, CefrLevel, ListeningExercise, MistakeEntry, TopicKey } from "../types";

interface ListeningLabProps {
  activeLevel: CefrLevel;
  initialAccent?: AccentKey;
  initialTopic?: TopicKey;
  autoTriggerSignal?: number;
  onRecordListening: (
    accent: AccentKey,
    correctCount: number,
    totalCount: number,
    newMistakes: MistakeEntry[]
  ) => void;
}

function base64ToBlobUrl(base64: string, mimeType: string): string {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  return URL.createObjectURL(blob);
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function ListeningLab({
  activeLevel,
  initialAccent = "mixed_in_us",
  initialTopic = "software",
  autoTriggerSignal = 0,
  onRecordListening,
}: ListeningLabProps) {
  const [accent, setAccent] = useState<AccentKey>(initialAccent);
  const [topic, setTopic] = useState<TopicKey>(initialTopic);
  const [difficulty, setDifficulty] = useState<CefrLevel>(activeLevel);

  useEffect(() => {
    setDifficulty(activeLevel);
  }, [activeLevel]);

  const [exercise, setExercise] = useState<ListeningExercise | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState<0.85 | 1 | 1.15>(1);
  const [showTranscript, setShowTranscript] = useState(false);

  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lineAudioRef = useRef<HTMLAudioElement | null>(null);
  const [playingLineIdx, setPlayingLineIdx] = useState<number | null>(null);

  const selectedAccentMeta = useMemo(
    () => ACCENT_OPTIONS.find((a) => a.key === accent) ?? ACCENT_OPTIONS[0],
    [accent]
  );

  useEffect(() => {
    setAccent(initialAccent);
  }, [initialAccent]);

  useEffect(() => {
    setTopic(initialTopic);
  }, [initialTopic]);

  useEffect(() => {
    return () => {
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, [audioUrl]);

  const handleGenerate = useCallback(
    async (overrideAccent?: AccentKey, overrideTopic?: TopicKey) => {
      const targetAccent = overrideAccent ?? accent;
      const targetTopic = overrideTopic ?? topic;
      if (overrideAccent) setAccent(overrideAccent);
      if (overrideTopic) setTopic(overrideTopic);

      setLoading(true);
      setError(null);
      setIsPlaying(false);
      setCurrentTime(0);
      setDuration(0);
      setSelectedAnswers({});
      setSubmitted(false);
      setShowTranscript(false);

      if (audioRef.current) {
        audioRef.current.pause();
      }

      try {
        const resp = await fetch("/api/listening/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            accent: targetAccent,
            topic: targetTopic,
            difficulty,
          }),
        });
        const data = await resp.json();
        if (!resp.ok) {
          throw new Error(data.error || "Impossible de générer la conversation.");
        }

        const nextUrl = base64ToBlobUrl(data.audioBase64, "audio/wav");
        setAudioUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return nextUrl;
        });
        setExercise(data as ListeningExercise);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erreur lors de la génération audio.");
      } finally {
        setLoading(false);
      }
    },
    [accent, topic, difficulty]
  );

  const lastSignalRef = useRef(0);
  useEffect(() => {
    if (autoTriggerSignal > 0 && autoTriggerSignal !== lastSignalRef.current) {
      lastSignalRef.current = autoTriggerSignal;
      void handleGenerate(initialAccent, initialTopic);
    }
  }, [autoTriggerSignal, initialAccent, initialTopic, handleGenerate]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate, audioUrl]);

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      void el.play();
    } else {
      el.pause();
    }
  };

  const rewind5 = () => {
    const el = audioRef.current;
    if (!el) return;
    el.currentTime = Math.max(0, el.currentTime - 5);
  };

  const handleSeek = (val: number) => {
    const el = audioRef.current;
    if (!el) return;
    el.currentTime = val;
    setCurrentTime(val);
  };

  const handleReplayLine = async (lineIdx: number, text: string) => {
    setPlayingLineIdx(lineIdx);
    try {
      const ttsAccent =
        accent === "in" || accent === "au" || accent === "uk" || accent === "us"
          ? accent
          : accent === "mixed_in_us"
          ? lineIdx % 2 === 0
            ? "us"
            : "in"
          : lineIdx % 2 === 0
          ? "uk"
          : "au";

      const resp = await fetch("/api/tts/speak", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, accent: ttsAccent }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || "Erreur audio");

      const url = base64ToBlobUrl(data.audioBase64, "audio/wav");
      if (lineAudioRef.current) {
        lineAudioRef.current.pause();
      }
      const audio = new Audio(url);
      lineAudioRef.current = audio;
      audio.onended = () => {
        setPlayingLineIdx(null);
        URL.revokeObjectURL(url);
      };
      audio.onerror = () => {
        setPlayingLineIdx(null);
        URL.revokeObjectURL(url);
      };
      await audio.play();
    } catch {
      setPlayingLineIdx(null);
    }
  };

  const handleSubmitAnswers = () => {
    if (!exercise) return;
    setSubmitted(true);
    setShowTranscript(true);

    let correctCount = 0;
    const newMistakes: MistakeEntry[] = [];

    exercise.questions.forEach((q, idx) => {
      const chosen = selectedAnswers[idx];
      if (chosen === q.correctIndex) {
        correctCount += 1;
      } else {
        newMistakes.push({
          id: `err-lst-${Date.now()}-${idx}`,
          source: "listening",
          category: `${exercise.accentLabel} · ${q.trapType}`,
          promptExcerpt: q.question,
          noteFr: q.explanationFr,
          grammarRuleFr: q.grammarRuleFr,
          timestamp: Date.now(),
        });
      }
    });

    onRecordListening(exercise.accentKey, correctCount, exercise.questions.length, newMistakes);
  };

  const allAnswered =
    exercise !== null &&
    exercise.questions.every((_, idx) => typeof selectedAnswers[idx] === "number");

  const bars = useMemo(() => {
    const out: number[] = [];
    for (let i = 0; i < 48; i++) {
      const val = 28 + Math.round(Math.abs(Math.sin(i * 0.55) * 48 + Math.cos(i * 0.25) * 20));
      out.push(Math.min(95, Math.max(20, val)));
    }
    return out;
  }, []);

  const progressRatio = duration > 0 ? Math.min(1, currentTime / duration) : 0;

  return (
    <div className="space-y-8">
      {/* Header & Controls Deck */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-5 sm:p-6 shadow-xs space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-[var(--text-muted)]">
              TOEIC Part 3 &amp; Linguaskill Listening · 6 profils d&apos;accents · 10 thèmes pro
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
              Studio d&apos;écoute multi-accents
            </h1>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[var(--bg-muted)] rounded-xl self-start">
            {(["B1", "B2", "C1"] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setDifficulty(lvl)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  difficulty === lvl
                    ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                Niveau {lvl}
              </button>
            ))}
          </div>
        </div>

        {/* Accent & Topic Configurator */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-4 border-t border-[var(--border-soft)]">
          <div className="lg:col-span-6 space-y-2.5">
            <label className="block text-xs font-medium text-[var(--text-secondary)]">
              Accent ou duo d&apos;accents cible
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {ACCENT_OPTIONS.map((opt) => {
                const active = accent === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setAccent(opt.key)}
                    className={`min-h-[42px] px-3 py-2 text-left text-xs font-medium rounded-xl border transition-colors whitespace-nowrap truncate ${
                      active
                        ? "bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-text)]"
                        : "bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--text-muted)]"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              Point de vigilance : {selectedAccentMeta.watchpointFr}
            </p>
          </div>

          <div className="lg:col-span-6 flex flex-col justify-between space-y-4">
            <div className="space-y-2.5">
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                Contexte professionnel (10 thèmes)
              </label>
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
                {TOPIC_OPTIONS.map((t) => {
                  const active = topic === t.key;
                  return (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => setTopic(t.key)}
                      className={`min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-xl border transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? "bg-[var(--cta-dark)] border-[var(--cta-dark)] text-[var(--cta-dark-text)]"
                          : "bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--text-muted)]"
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={() => void handleGenerate()}
              className="min-h-[48px] w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-60 rounded-xl transition-colors whitespace-nowrap active:scale-[0.99]"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Génération du dialogue audio...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Générer &amp; écouter la conversation</span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-xl p-4 flex items-start gap-3 text-sm text-red-800 dark:text-red-200"
        >
          <XCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-medium">Impossible de générer l&apos;audio</p>
            <p className="mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* Two-Zone Sandbox Stage when an exercise is loaded */}
      {exercise ? (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Zone: Audio Player + Optional Transcript */}
          <div className="lg:col-span-6 space-y-6">
            <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl shadow-xs p-5 sm:p-6 space-y-5">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                  <span>{exercise.accentLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>Palier {exercise.difficulty}</span>
                  <span aria-hidden="true">·</span>
                  <span>{exercise.speakers.map((s) => s.name).join(" & ")}</span>
                </div>
                <h2 className="font-display text-xl font-semibold text-[var(--text-primary)]">
                  {exercise.title}
                </h2>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  {exercise.contextFr}
                </p>
              </div>

              {audioUrl && (
                <audio
                  ref={audioRef}
                  src={audioUrl}
                  onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                  onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                  onEnded={() => setIsPlaying(false)}
                />
              )}

              {/* Sleek Dark Acoustic Studio Player */}
              <div className="bg-[var(--bg-studio)] text-white rounded-2xl p-4 sm:p-5 space-y-4 border border-[var(--border-hero)]">
                <div className="flex items-end gap-[3px] h-14" aria-hidden="true">
                  {bars.map((heightPct, i) => {
                    const barRatio = i / bars.length;
                    const played = barRatio <= progressRatio;
                    return (
                      <button
                        key={i}
                        type="button"
                        tabIndex={-1}
                        onClick={() => handleSeek(barRatio * duration)}
                        className="flex-1 h-full flex items-end cursor-pointer focus:outline-none"
                      >
                        <span
                          className={`w-full rounded-xs transition-colors ${
                            played ? "bg-[var(--accent-ring)]" : "bg-slate-700 hover:bg-slate-600"
                          }`}
                          style={{ height: `${heightPct}%` }}
                        />
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={togglePlay}
                      aria-label={isPlaying ? "Mettre en pause" : "Lire la conversation"}
                      className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white transition-colors"
                    >
                      {isPlaying ? (
                        <Pause className="w-4 h-4" />
                      ) : (
                        <Play className="w-4 h-4 ml-0.5" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={rewind5}
                      title="Reculer de 5 secondes"
                      className="min-h-[44px] inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-slate-200 bg-slate-800 border border-slate-700 hover:bg-slate-700 rounded-xl transition-colors tabular-nums"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>-5s</span>
                    </button>

                    <span className="ml-1 text-xs font-mono text-slate-300 tabular-nums">
                      {formatTime(currentTime)} / {formatTime(duration)}
                    </span>
                  </div>

                  {/* Speed Segmented Control */}
                  <div className="flex items-center gap-0.5 p-1 bg-slate-800 border border-slate-700 rounded-xl">
                    {([0.85, 1, 1.15] as const).map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        onClick={() => setPlaybackRate(rate)}
                        className={`min-h-[34px] px-2.5 py-1 text-xs font-mono rounded-lg transition-colors tabular-nums ${
                          playbackRate === rate
                            ? "bg-[var(--accent)] text-white"
                            : "text-slate-300 hover:text-white"
                        }`}
                      >
                        {rate === 1 ? "1.0×" : `${rate}×`}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs text-[var(--text-muted)]">
                  {showTranscript
                    ? "Mode entraînement : script affiché"
                    : "Mode examen : écoutez avant de lire le script"}
                </span>
                <button
                  type="button"
                  onClick={() => setShowTranscript((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-text)] hover:underline"
                >
                  {showTranscript ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>Masquer le script</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      <span>Afficher le script</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {showTranscript && (
              <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-6 space-y-5">
                <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
                  Script &amp; notes d&apos;accent
                </h3>

                <div className="space-y-3 divide-y divide-[var(--border-soft)]">
                  {exercise.turns.map((turn, idx) => (
                    <div
                      key={idx}
                      className="pt-3 first:pt-0 flex items-start justify-between gap-3"
                    >
                      <div className="space-y-0.5">
                        <span className="text-xs font-semibold text-[var(--text-primary)]">
                          {turn.speaker}
                        </span>
                        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                          {turn.text}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleReplayLine(idx, turn.text)}
                        disabled={playingLineIdx !== null}
                        title="Réécouter cette réplique"
                        className="shrink-0 p-2 text-[var(--text-muted)] hover:text-[var(--accent-text)] hover:bg-[var(--accent-soft)] rounded-lg transition-colors"
                      >
                        {playingLineIdx === idx ? (
                          <Loader2 className="w-4 h-4 animate-spin text-[var(--accent-text)]" />
                        ) : (
                          <Volume2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  ))}
                </div>

                {exercise.accentNotesFr.length > 0 && (
                  <div className="pt-4 border-t border-[var(--border-soft)] space-y-2">
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      Repères d&apos;écoute &amp; vocabulaire
                    </p>
                    <ul className="space-y-1.5 text-xs text-[var(--text-secondary)] list-disc pl-4">
                      {exercise.accentNotesFr.map((note, i) => (
                        <li key={i} className="leading-relaxed">
                          {note}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Zone: Comprehension Questions */}
          <div className="lg:col-span-6 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-6 space-y-6">
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                Questions de compréhension (3)
              </h3>
              {submitted && (
                <span className="text-xs font-semibold text-[var(--text-secondary)] tabular-nums">
                  Score :{" "}
                  {
                    exercise.questions.filter(
                      (q, idx) => selectedAnswers[idx] === q.correctIndex
                    ).length
                  }
                  /{exercise.questions.length}
                </span>
              )}
            </div>

            <div className="space-y-6 divide-y divide-[var(--border-soft)]">
              {exercise.questions.map((q, qIdx) => {
                const chosen = selectedAnswers[qIdx];
                return (
                  <div key={qIdx} className="pt-6 first:pt-0 space-y-3">
                    <div className="space-y-1">
                      <p className="text-xs text-[var(--text-muted)]">
                        Question {qIdx + 1} · {q.trapType}
                      </p>
                      <p className="text-sm font-medium text-[var(--text-primary)] leading-relaxed">
                        {q.question}
                      </p>
                    </div>

                    <div className="space-y-2">
                      {q.options.map((opt, optIdx) => {
                        const isSelected = chosen === optIdx;
                        const isCorrectOpt = optIdx === q.correctIndex;

                        let btnClass =
                          "bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--text-muted)]";
                        if (!submitted && isSelected) {
                          btnClass =
                            "bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-text)]";
                        } else if (submitted && isCorrectOpt) {
                          btnClass =
                            "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-900 dark:text-emerald-200";
                        } else if (submitted && isSelected && !isCorrectOpt) {
                          btnClass =
                            "bg-red-50 dark:bg-red-950/50 border-red-400 text-red-900 dark:text-red-200";
                        }

                        return (
                          <button
                            key={optIdx}
                            type="button"
                            disabled={submitted}
                            onClick={() =>
                              setSelectedAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))
                            }
                            className={`w-full text-left px-3.5 py-2.5 text-sm rounded-xl border transition-colors flex items-center justify-between gap-3 ${btnClass}`}
                          >
                            <span>
                              <span className="font-mono text-xs mr-2 opacity-75">
                                {String.fromCharCode(65 + optIdx)}.
                              </span>
                              {opt}
                            </span>
                            {submitted && isCorrectOpt && (
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-300 shrink-0">
                                <CheckCircle2 className="w-4 h-4" />
                                <span>Correct</span>
                              </span>
                            )}
                            {submitted && isSelected && !isCorrectOpt && (
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-red-700 dark:text-red-300 shrink-0">
                                <XCircle className="w-4 h-4" />
                                <span>Piège</span>
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {submitted && (
                      <div className="text-xs bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] rounded-xl p-3.5 space-y-2 leading-relaxed">
                        <p className="text-[var(--text-primary)]">
                          <span className="font-semibold text-[var(--accent-text)]">En clair : </span>
                          {q.explanationFr}
                        </p>
                        {q.grammarRuleFr && (
                          <p className="pt-2 border-t border-[var(--border-subtle)] text-[var(--text-secondary)]">
                            <span className="font-semibold text-[var(--text-primary)]">
                              Règle grammaticale :{" "}
                            </span>
                            {q.grammarRuleFr}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="pt-4 border-t border-[var(--border-soft)] flex items-center justify-between gap-4">
              {!submitted ? (
                <button
                  type="button"
                  disabled={!allAnswered}
                  onClick={handleSubmitAnswers}
                  className="min-h-[44px] px-4 py-2.5 text-sm font-medium text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-40 rounded-xl transition-colors"
                >
                  Valider mes 3 réponses
                </button>
              ) : (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void handleGenerate()}
                  className="min-h-[44px] px-4 py-2.5 text-sm font-medium text-[var(--cta-dark-text)] bg-[var(--cta-dark)] hover:bg-[var(--cta-dark-hover)] rounded-xl transition-colors"
                >
                  Nouvelle conversation
                </button>
              )}
              {!submitted && (
                <span className="text-xs text-[var(--text-muted)]">
                  Répondez aux 3 questions pour voir l&apos;analyse des pièges.
                </span>
              )}
            </div>
          </div>
        </section>
      ) : (
        <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                8 propositions prêtes à lancer en 1 clic
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Choisissez un scénario calibré ou configurez votre propre duo d&apos;accents ci-dessus.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {LISTENING_PROPOSALS.map((prop) => {
              const accentLabel =
                ACCENT_OPTIONS.find((a) => a.key === prop.accent)?.shortLabel ?? prop.accent;
              return (
                <button
                  key={prop.id}
                  type="button"
                  disabled={loading}
                  onClick={() => void handleGenerate(prop.accent, prop.topic)}
                  className="text-left bg-[var(--bg-surface-alt)] hover:bg-[var(--accent-soft)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] rounded-xl p-4 transition-colors flex flex-col justify-between space-y-3 disabled:opacity-60"
                >
                  <div className="space-y-1">
                    <p className="text-[11px] font-mono text-[var(--accent-text)]">
                      {accentLabel} · {difficulty}
                    </p>
                    <p className="text-sm font-semibold text-[var(--text-primary)] leading-snug">
                      {prop.title}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">{prop.subtitleFr}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-text)]">
                    <span>Écouter</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
