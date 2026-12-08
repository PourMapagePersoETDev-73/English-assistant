import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "15mb" }));

const getApiKey = (): string => {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    throw new Error("GEMINI_API_KEY is missing in environment variables.");
  }
  return key;
};

// Standard Gemini client for text, structured JSON, and audio transcription
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// Dedicated v1beta client for Gemini 3.8 TTS (speechMetadata / speechConfig)
const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function isTransientApiError(err: unknown): boolean {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const upper = rawMessage.toUpperCase();
  return (
    upper.includes("503") ||
    upper.includes("UNAVAILABLE") ||
    upper.includes("HIGH DEMAND") ||
    upper.includes("OVERLOADED") ||
    upper.includes("500") ||
    upper.includes("502") ||
    upper.includes("504") ||
    upper.includes("DEADLINE_EXCEEDED") ||
    upper.includes("ECONNRESET") ||
    upper.includes("ETIMEDOUT") ||
    upper.includes("FETCH FAILED")
  );
}

async function withRetry<T>(
  operation: () => Promise<T>,
  maxAttempts = 3,
  baseDelayMs = 650
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (err) {
      lastError = err;
      if (attempt === maxAttempts || !isTransientApiError(err)) {
        throw err;
      }
      const jitter = Math.floor(Math.random() * 200);
      await sleep(baseDelayMs * Math.pow(2, attempt - 1) + jitter);
    }
  }
  throw lastError;
}

async function generateWithFallback(params: {
  contents: unknown;
  config?: Record<string, unknown>;
}) {
  try {
    return await withRetry(
      () =>
        ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents: params.contents as never,
          config: params.config as never,
        }),
      3,
      600
    );
  } catch (primaryErr) {
    if (!isTransientApiError(primaryErr)) {
      throw primaryErr;
    }
    console.warn("Primary model unavailable, retrying with gemini-3.1-flash-lite...");
    const fallbackConfig = params.config ? { ...params.config } : undefined;
    if (fallbackConfig && "thinkingConfig" in fallbackConfig) {
      delete fallbackConfig.thinkingConfig;
    }
    return await withRetry(
      () =>
        ai.models.generateContent({
          model: "gemini-3.1-flash-lite",
          contents: params.contents as never,
          config: fallbackConfig as never,
        }),
      2,
      700
    );
  }
}

function formatApiError(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const upper = rawMessage.toUpperCase();

  if (rawMessage.includes("GEMINI_API_KEY is missing")) {
    return {
      status: 500,
      message: "Clé API Gemini non configurée dans les secrets de l'environnement.",
    };
  }
  if (
    upper.includes("403") ||
    upper.includes("PERMISSION_DENIED") ||
    upper.includes("API_KEY_INVALID") ||
    upper.includes("API KEY NOT VALID")
  ) {
    return {
      status: 403,
      message: "Clé API Gemini invalide ou refusée. Vérifiez la clé dans Settings > Secrets.",
    };
  }
  if (upper.includes("429") || upper.includes("RESOURCE_EXHAUSTED")) {
    return {
      status: 429,
      message: "Quota Gemini temporairement atteint. Patientez quelques instants avant de réessayer.",
    };
  }
  if (
    upper.includes("503") ||
    upper.includes("UNAVAILABLE") ||
    upper.includes("HIGH DEMAND") ||
    upper.includes("OVERLOADED")
  ) {
    return {
      status: 503,
      message:
        "Le service d'analyse est momentanément très sollicité. Patientez 2 à 3 secondes puis réessayez — vos réponses restent enregistrées.",
    };
  }
  if (isTransientApiError(err)) {
    return {
      status: 503,
      message:
        "La connexion au service d'analyse est temporairement instable. Veuillez réessayer dans un instant.",
    };
  }
  if (err instanceof SyntaxError) {
    return {
      status: 502,
      message: "Réponse incomplète reçue lors de l'analyse. Veuillez relancer la tentative.",
    };
  }
  if (rawMessage.trim().startsWith("{")) {
    return {
      status: 500,
      message: "Une erreur temporaire est survenue lors de la requête. Veuillez réessayer.",
    };
  }
  return {
    status: 500,
    message: rawMessage || "Erreur serveur lors de l'appel à Gemini.",
  };
}

interface AccentProfile {
  label: string;
  speaker1Name: string;
  speaker1Voice: string;
  speaker1Style: string;
  speaker2Name: string;
  speaker2Voice: string;
  speaker2Style: string;
}

const ACCENT_PROFILES: Record<string, AccentProfile> = {
  us: {
    label: "Américain (US)",
    speaker1Name: "Jordan",
    speaker1Voice: "Puck",
    speaker1Style: "Natural American English accent (West Coast tech engineer), crisp articulation, conversational pace",
    speaker2Name: "Claire",
    speaker2Voice: "Kore",
    speaker2Style: "Natural American English accent (Midwest project manager), warm, pragmatic corporate tone",
  },
  uk: {
    label: "Britannique (UK)",
    speaker1Name: "Oliver",
    speaker1Voice: "Charon",
    speaker1Style: "Natural British English Received Pronunciation / London corporate accent, measured and precise",
    speaker2Name: "Hannah",
    speaker2Voice: "Zephyr",
    speaker2Style: "Natural Southern British English accent, polite, articulate engineering lead",
  },
  in: {
    label: "Indien (IN)",
    speaker1Name: "Arjun",
    speaker1Voice: "Fenrir",
    speaker1Style: "Authentic educated Indian English accent (Bengaluru senior systems architect), rhythmic cadence, clear consonants",
    speaker2Name: "Priya",
    speaker2Voice: "Kore",
    speaker2Style: "Authentic educated Indian English accent (Mumbai product lead), brisk, polite, professional tone",
  },
  au: {
    label: "Australien (AU)",
    speaker1Name: "Liam",
    speaker1Voice: "Puck",
    speaker1Style: "Authentic Australian English accent (Melbourne infrastructure engineer), relaxed vowels, rising inflection",
    speaker2Name: "Chloe",
    speaker2Voice: "Zephyr",
    speaker2Style: "Authentic Australian English accent (Sydney operations coordinator), friendly, direct, natural cadence",
  },
  mixed_in_us: {
    label: "Duo Mixte (US + Indien)",
    speaker1Name: "Jordan",
    speaker1Voice: "Puck",
    speaker1Style: "Natural American English accent, engineering team lead in San Francisco",
    speaker2Name: "Priya",
    speaker2Voice: "Kore",
    speaker2Style: "Authentic Indian English accent, senior QA and release engineer in Bengaluru",
  },
  mixed_uk_au: {
    label: "Duo Mixte (Britannique + Australien)",
    speaker1Name: "Oliver",
    speaker1Voice: "Charon",
    speaker1Style: "Natural British English accent, London compliance director",
    speaker2Name: "Chloe",
    speaker2Voice: "Zephyr",
    speaker2Style: "Authentic Australian English accent, Melbourne field engineering specialist",
  },
};

const TOPIC_MAP: Record<string, string> = {
  software: "Software engineering, cloud deployment incident, API latency, or sprint deadline trade-off",
  industry: "Manufacturing, supply chain delay, component tolerance defect, or factory automation",
  energy: "Renewable energy grid, battery thermal management, field inspection, or sustainability audit",
  client: "Client escalation, scope change, contract SLA negotiation, or technical onboarding",
  office: "Classic TOEIC business logistics: budget reallocation, travel disruption, equipment order, or schedule conflict",
  ai_data: "Machine learning pipeline drift, dataset labeling quality, model inference cost, or AI compliance",
  mobility: "Aerospace/automotive embedded testing, wind-tunnel telemetry, EV charging validation, or flight certification",
  cyber: "Zero-trust access audit, vulnerability disclosure, SOC incident response, or IAM migration",
  product: "Cross-functional roadmap review, hardware-software integration milestone, user feedback triage, or launch readiness",
  procurement: "International supplier quotation, customs delay, lead-time renegotiation, or backup vendor qualification",
};

// 1. Generate Listening Exercise (Dialogue + Tricky Questions + Multi-Speaker WAV Audio)
app.post("/api/listening/generate", async (req, res) => {
  try {
    getApiKey();
    const accentKey = typeof req.body?.accent === "string" && ACCENT_PROFILES[req.body.accent]
      ? req.body.accent
      : "mixed_in_us";
    const topicKey = typeof req.body?.topic === "string" && TOPIC_MAP[req.body.topic]
      ? req.body.topic
      : "software";
    const rawDiff = typeof req.body?.difficulty === "string" ? req.body.difficulty : "B2";
    const difficulty = rawDiff === "B1" ? "B1" : rawDiff === "C1" ? "C1" : "B2";

    const profile = ACCENT_PROFILES[accentKey];
    const topicDesc = TOPIC_MAP[topicKey];

    const levelDirective =
      difficulty === "B1"
        ? "B1 (Intermediate — clear sentence structures, moderate speed, high-frequency engineering/office vocabulary, 1 straightforward correction trap instead of obscure idioms)"
        : difficulty === "C1"
        ? "C1 (Advanced — fast natural ellipses, subtle indirect refusals, advanced phrasal verbs, dense technical trade-offs)"
        : "B2 (Upper-Intermediate — realistic TOEIC Part 3 / Linguaskill pace, mid-sentence plan revisions, paraphrase traps, and professional idioms)";

    const scriptPrompt = `You are designing an authentic TOEIC Part 3 / Linguaskill Listening exercise for a French engineering student targeting level ${difficulty}.

Create a realistic workplace conversation between two speakers:
- Speaker 1: ${profile.speaker1Name} (${profile.speaker1Style})
- Speaker 2: ${profile.speaker2Name} (${profile.speaker2Style})
- Topic: ${topicDesc}
- Level: ${levelDirective}

Requirements for the dialogue:
1. Write 6 to 8 natural, compact turns (total ~140-185 words). Include realistic spoken hesitations or quick backchannels like "|yeah|" or "|mhm|" sparingly so it sounds genuine, NOT robotic.
2. Include authentic TOEIC/Linguaskill traps:
   - A speaker initially suggests one plan/time/number, then revises or qualifies it ("Actually, hold on...", "Rather than Friday...").
   - Indirect answers / implied meaning ("My badge isn't working for the cleanroom yet" instead of "No, I can't go").
   - Vocabulary or idioms that can trick French speakers (false friends, phrasal verbs, subtle modal nuances).
3. Write 3 sharp multiple-choice comprehension questions in English (just like TOEIC Part 3 / Linguaskill):
   - Q1: Purpose, main problem, or speaker role (with synonym paraphrase in correct answer).
   - Q2: Specific detail or revised constraint (testing whether the listener caught the correction/distractor!).
   - Q3: Implied meaning ("What does the speaker imply when saying...?" or "What will happen next?").
4. For each question, provide 4 options (A, B, C, D) where distractors look tempting (e.g., repeating an exact keyword heard in the audio before a correction).
5. For each question, provide TWO complementary explanations IN FRENCH:
   - "explanationFr": simple, everyday French explaining why the right answer works and why distractors are traps (no grammar jargon).
   - "grammarRuleFr": concise formal grammar or lexical rule in French (e.g., modal nuance, tense shift, connector rule, or phrasal verb structure).
6. Provide 2-3 accent & vocabulary notes IN FRENCH highlighting specific pronunciation traps or expressions used in the dialogue.`;

    const scriptResp = await generateWithFallback({
      contents: scriptPrompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING, description: "Short English title for the workplace scenario." },
            contextFr: { type: Type.STRING, description: "1-sentence French context briefing before listening." },
            turns: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  speaker: { type: Type.STRING, description: "Exact speaker name." },
                  text: { type: Type.STRING, description: "Spoken line for that turn." },
                },
                required: ["speaker", "text"],
              },
            },
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING },
                  options: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  correctIndex: { type: Type.INTEGER },
                  trapType: { type: Type.STRING, description: "Short French label e.g. 'Reformulation', 'Correction en cours de phrase', 'Implicite'" },
                  explanationFr: { type: Type.STRING, description: "Plain everyday French explanation of correct answer and traps (no grammar jargon)." },
                  grammarRuleFr: { type: Type.STRING, description: "Concise formal grammatical or lexical rule in French." },
                },
                required: ["question", "options", "correctIndex", "trapType", "explanationFr", "grammarRuleFr"],
              },
            },
            accentNotesFr: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "2-3 practical French notes on accent cues, phrasal verbs, or false friends in this dialogue.",
            },
          },
          required: ["title", "contextFr", "turns", "questions", "accentNotesFr"],
        },
      },
    });

    const parsed = JSON.parse((scriptResp.text ?? "{}").trim());
    const turns: Array<{ speaker: string; text: string }> = Array.isArray(parsed.turns) ? parsed.turns : [];

    if (turns.length === 0) {
      throw new Error("La génération du dialogue a échoué.");
    }

    // Build parts mapped cleanly to speaker1Name / speaker2Name
    const ttsParts = turns.map((turn, idx) => {
      const isSpeaker1 =
        turn.speaker.toLowerCase().includes(profile.speaker1Name.toLowerCase()) ||
        (idx % 2 === 0 && !turn.speaker.toLowerCase().includes(profile.speaker2Name.toLowerCase()));
      const canonicalName = isSpeaker1 ? profile.speaker1Name : profile.speaker2Name;
      const canonicalStyle = isSpeaker1 ? profile.speaker1Style : profile.speaker2Style;
      return {
        text: `${canonicalName}: ${turn.text}`,
        speechMetadata: {
          speaker: canonicalName,
          style: canonicalStyle,
        },
      };
    });

    const ttsResp = await withRetry(() =>
      ttsAi.models.generateContent({
        model: "gemini-3.8-flash-tts",
        contents: [
          {
            role: "user",
            parts: ttsParts,
          },
        ],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            multiSpeakerVoiceConfig: {
              speakerVoiceConfigs: [
                {
                  speaker: profile.speaker1Name,
                  voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: profile.speaker1Voice },
                  },
                },
                {
                  speaker: profile.speaker2Name,
                  voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: profile.speaker2Voice },
                  },
                },
              ],
            },
          },
        },
      })
    );

    const audioBase64 = ttsResp.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!audioBase64) {
      throw new Error("La synthèse vocale multi-accents n'a pas renvoyé d'audio.");
    }

    // Strip internal backchannel pipes like |yeah| for clean transcript display
    const cleanTurns = turns.map((t, idx) => {
      const isSpeaker1 =
        t.speaker.toLowerCase().includes(profile.speaker1Name.toLowerCase()) ||
        (idx % 2 === 0 && !t.speaker.toLowerCase().includes(profile.speaker2Name.toLowerCase()));
      return {
        speaker: isSpeaker1 ? profile.speaker1Name : profile.speaker2Name,
        text: t.text.replace(/\|([^|]+)\|/g, "$1").replace(/<[^>]+>/g, "").trim(),
      };
    });

    res.json({
      id: `lst-${Date.now()}`,
      accentKey,
      accentLabel: profile.label,
      topicKey,
      difficulty,
      title: parsed.title,
      contextFr: parsed.contextFr,
      speakers: [
        { name: profile.speaker1Name, role: profile.speaker1Style },
        { name: profile.speaker2Name, role: profile.speaker2Style },
      ],
      turns: cleanTurns,
      questions: parsed.questions,
      accentNotesFr: parsed.accentNotesFr,
      audioBase64,
    });
  } catch (err) {
    const formatted = formatApiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// 2. Single-speaker TTS helper (for listening to corrected speaking sentences or reading items)
app.post("/api/tts/speak", async (req, res) => {
  try {
    getApiKey();
    const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
    const accent = typeof req.body?.accent === "string" ? req.body.accent : "us";
    if (!text) {
      res.status(400).json({ error: "Texte manquant pour la synthèse vocale." });
      return;
    }

    const styleMap: Record<string, { voice: string; style: string }> = {
      us: { voice: "Puck", style: "Clear, natural American English pronunciation, moderate pace" },
      uk: { voice: "Charon", style: "Clear, crisp British English pronunciation, moderate pace" },
      in: { voice: "Fenrir", style: "Clear, articulate Indian English pronunciation, moderate pace" },
      au: { voice: "Zephyr", style: "Clear, natural Australian English pronunciation, moderate pace" },
    };
    const chosen = styleMap[accent] ?? styleMap.us;

    const ttsResp = await withRetry(() =>
      ttsAi.models.generateContent({
        model: "gemini-3.8-flash-lite-tts",
        contents: [
          {
            role: "user",
            parts: [
              {
                text,
                speechMetadata: {
                  style: chosen.style,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: chosen.voice },
            },
          },
        },
      })
    );

    const audioBase64 = ttsResp.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!audioBase64) {
      throw new Error("Aucun flux audio généré.");
    }

    res.json({ audioBase64 });
  } catch (err) {
    const formatted = formatApiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// 3. Speaking Evaluation (Transcribe Audio via gemini-3.5-transcribe + Detailed Correction via gemini-4-hydrogen)
app.post("/api/speaking/evaluate", async (req, res) => {
  try {
    getApiKey();
    const promptTitle = typeof req.body?.promptTitle === "string" ? req.body.promptTitle : "Workplace speaking prompt";
    const promptQuestion = typeof req.body?.promptQuestion === "string" ? req.body.promptQuestion : "";
    const audioBase64 = typeof req.body?.audioBase64 === "string" ? req.body.audioBase64 : "";
    const mimeTypeRaw = typeof req.body?.mimeType === "string" ? req.body.mimeType : "audio/webm";
    const typedResponse = typeof req.body?.typedResponse === "string" ? req.body.typedResponse.trim() : "";

    let transcript = typedResponse;

    if (audioBase64) {
      // Strip codec suffix like "audio/webm;codecs=opus" -> "audio/webm"
      const cleanMime = mimeTypeRaw.split(";")[0].trim() || "audio/webm";
      const transcribeResp = await withRetry(() =>
        ai.models.generateContent({
          model: "gemini-3.5-transcribe",
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: cleanMime,
                  data: audioBase64,
                },
              },
              {
                text: "Transcribe this English speech strictly verbatim. Keep grammar mistakes, false starts, or French-influenced phrasing intact without silently fixing them. Output only the spoken transcript.",
              },
            ],
          },
        })
      );
      transcript = (transcribeResp.text ?? "").trim();
    }

    if (!transcript) {
      res.status(400).json({
        error: "Aucune parole n'a pu être détectée. Parlez près du micro ou saisissez votre réponse.",
      });
      return;
    }

    const targetLevel = typeof req.body?.level === "string" && ["B1", "B2", "C1"].includes(req.body.level)
      ? req.body.level
      : "B2";

    const evalPrompt = `You are an expert English coach preparing a French engineering student (working at CEFR ${targetLevel}, aiming to solidify B2/C1 for their engineering degree TOEIC/Linguaskill exam) for professional speaking accuracy.

Task prompt given to the student:
- Scenario: ${promptTitle}
- Question: ${promptQuestion}

Student's verbatim spoken/written response:
"${transcript}"

Evaluate strictly and constructively:
1. Identify EVERY real grammar mistake, awkward phrasing, preposition error, tense misuse, or French interference (e.g., "I am agree", "since 3 years", "actually" instead of "currently", "explain me", "depend of", "do a mistake", missing 3rd-person -s, wrong conditional).
2. If the sentence is grammatically fine but sounds basic or overly literal from French, suggest a sharper B2+/C1 engineering alternative.
3. For each correction, provide TWO complementary French explanations so both non-technical learners and grammar-oriented learners benefit:
   - "explanationFr": clear, encouraging everyday French with simple logic and direct contrast ("On dit ... plutôt que ..."), ZERO grammar jargon.
   - "grammarRuleFr": exact formal grammatical rule in French using proper terminology (e.g., "Present Perfect avec durée (for + durée vs since + point de départ)", "Préposition fixe : depend on", "Verbe d'état sans auxiliaire be", "Proposition infinitive vs gérondif").
4. Provide a natural, concise C1-level model rewrite of their response in English (keeping their core ideas) so they can listen and shadow it.
5. Provide a realistic follow-up question in English to keep the conversation going if they want a second turn.`;

    const evalResp = await generateWithFallback({
      contents: evalPrompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            estimatedLevel: { type: Type.STRING, description: "e.g., 'B2 solide', 'B2 intermédiaire', 'B2+ / C1'" },
            frenchSummary: { type: Type.STRING, description: "2-3 sentences in French summarizing strengths and main priority to fix." },
            improvedC1Version: { type: Type.STRING, description: "Natural, idiomatic C1 rewrite in English preserving the user's ideas." },
            corrections: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  original: { type: Type.STRING, description: "Exact flawed segment from transcript." },
                  corrected: { type: Type.STRING, description: "Corrected natural English phrasing." },
                  category: { type: Type.STRING, description: "One of: 'Grammaire', 'Faux-ami FR/EN', 'Préposition', 'Temps verbal', 'Vocabulaire pro'" },
                  explanationFr: { type: Type.STRING, description: "Simple everyday French explanation with 'On dit ... plutôt que ...' (zero jargon)." },
                  grammarRuleFr: { type: Type.STRING, description: "Exact formal grammatical rule in French with proper terminology." },
                },
                required: ["original", "corrected", "category", "explanationFr", "grammarRuleFr"],
              },
            },
            fluencyTipsFr: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "2-3 concise spoken fluency or pronunciation tips in French.",
            },
            followUpQuestion: { type: Type.STRING, description: "Next natural question in English." },
          },
          required: ["estimatedLevel", "frenchSummary", "improvedC1Version", "corrections", "fluencyTipsFr", "followUpQuestion"],
        },
      },
    });

    const feedback = JSON.parse((evalResp.text ?? "{}").trim());

    res.json({
      transcript,
      ...feedback,
    });
  } catch (err) {
    const formatted = formatApiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// 4. Generate Reading & Tricky Grammar Questions (TOEIC Part 5/6/7 & Linguaskill)
app.post("/api/reading/generate", async (req, res) => {
  try {
    getApiKey();
    const focus = typeof req.body?.focus === "string" ? req.body.focus : "mixed";
    const mode = req.body?.mode === "passage" ? "passage" : "grammar_clinic";
    const rawLevel = typeof req.body?.level === "string" ? req.body.level : "B2";
    const level = rawLevel === "B1" ? "B1" : rawLevel === "C1" ? "C1" : "B2";

    const focusMap: Record<string, string> = {
      mixed: "Mix of tricky TOEIC Part 5 grammar traps, French false friends, prepositions, conditionals, and engineering collocations",
      tenses: "Tense consistency, Present Perfect vs Past Simple (since/for/ago), Past Perfect, Future Perfect ('by the time...'), and conditionals (2nd/3rd/mixed)",
      syntax: "Inversions ('Not only did...', 'Seldom have...'), Participle clauses ('Having completed...'), Subjunctive ('insisted that he attend'), Passive voice traps",
      false_friends: "French-to-English false friends & precision lexis (actually/currently, eventually/possibly, delay/postpone, sensible/sensitive, resume/summarize, attend/wait, supply/provide)",
      connectors: "Linking words & prepositions (Despite vs Although, Provided that, Unless, Whereas, Due to vs Because of, Responsible for, Comply with)",
    };

    const levelGuidance =
      level === "B1"
        ? "Target CEFR B1 -> B1+ (essential engineering workplace tenses, modals, comparatives, common prepositions, since/for, countable/uncountable, common false friends like 'actually/currently'). Avoid rare C1 literary inversions."
        : level === "C1"
        ? "Target CEFR C1 (advanced inversions, mixed conditionals, subtle collocations, formal subjunctive, complex participle clauses)."
        : "Target CEFR B2 -> B2+ (challenging TOEIC Part 5 / Linguaskill traps: despite/although, conditionals, passive/active confusion, tense markers, engineering collocations, French false friends).";

    if (mode === "passage") {
      const passagePrompt = `Create a sharp TOEIC Part 7 / Linguaskill Reading comprehension exercise for a French engineering student at CEFR ${level} (${levelGuidance}).
Include a realistic technical/corporate workplace document (e.g., an internal engineering memo, vendor SLA notice, or project escalation email, 140-180 words) with subtle dates, conditions, exceptions, and implicit cause-effect.
Create 3 challenging multiple-choice questions:
- Q1: Main purpose or key policy change (paraphrased, not word-for-word).
- Q2: Specific exception or conditional requirement (where skimming carelessly causes an error).
- Q3: Inference or vocabulary-in-context nuance.
Provide 4 options (A, B, C, D) and TWO French explanations per question:
- "explanationFr": everyday French pointing simply to the clue/trap in the text (no grammar jargon).
- "grammarRuleFr": concise formal linguistic/grammar nuance in French (e.g., modal obligation, conditional clause, phrasal verb, or lexical nuance in context).`;

      const resp = await generateWithFallback({
        contents: passagePrompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              documentType: { type: Type.STRING, description: "e.g., 'Engineering Change Notice', 'Vendor Escalation Email'" },
              documentTitle: { type: Type.STRING },
              documentMeta: { type: Type.STRING, description: "From / To / Date header line" },
              documentBody: { type: Type.STRING },
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING },
                    options: { type: Type.ARRAY, items: { type: Type.STRING } },
                    correctIndex: { type: Type.INTEGER },
                    category: { type: Type.STRING },
                    trapWarningFr: { type: Type.STRING },
                    explanationFr: { type: Type.STRING, description: "Simple everyday French explanation referencing the text clue." },
                    grammarRuleFr: { type: Type.STRING, description: "Formal grammatical or lexical nuance in French." },
                  },
                  required: ["question", "options", "correctIndex", "category", "trapWarningFr", "explanationFr", "grammarRuleFr"],
                },
              },
            },
            required: ["documentType", "documentTitle", "documentMeta", "documentBody", "questions"],
          },
        },
      });

      const data = JSON.parse((resp.text ?? "{}").trim());
      res.json({ mode: "passage", ...data });
      return;
    }

    const focusDesc = focusMap[focus] ?? focusMap.mixed;
    const clinicPrompt = `Create 5 sharp TOEIC Part 5 / Linguaskill Reading fill-in-the-blank questions for a French engineering student.
Difficulty calibration: ${levelGuidance}
Focus area: ${focusDesc}

Strict rules:
- Each sentence must sound like real engineering, R&D, or international business English.
- Every question MUST test a high-value distinction calibrated to CEFR ${level} where French speakers often slip.
- Provide 4 plausible options per question.
- Provide TWO complementary explanations in French so both intuitive learners and grammar-focused learners get what they need:
  1. "explanationFr": plain, everyday French with ZERO grammar jargon (no "groupe nominal", "subordonnée", "subjonctif", "gérondif", "indénombrable", "prétérit", "inversion sujet-auxiliaire"). Give the visual cue / everyday reflex + 1 short example ("À retenir : ...").
  2. "grammarRuleFr": exact formal grammatical rule in French using proper terminology (e.g., "Préposition + groupe nominal vs conjonction de subordination + proposition conjuguée", "Subjonctif mandatif après verbe de recommandation", "Inversion sujet-auxiliaire après adverbe négatif initial", "Nom indénombrable singulier", "Gérondif (-ing) après préposition").`;

    const resp = await generateWithFallback({
      contents: clinicPrompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  sentence: { type: Type.STRING, description: "Sentence with ______ for the blank." },
                  options: { type: Type.ARRAY, items: { type: Type.STRING } },
                  correctIndex: { type: Type.INTEGER },
                  category: { type: Type.STRING, description: "Short French grammar/vocab category label." },
                  trapWarningFr: { type: Type.STRING, description: "1-line French note naming the classic trap." },
                  explanationFr: { type: Type.STRING, description: "Plain everyday French reflex + concrete example, zero grammar jargon." },
                  grammarRuleFr: { type: Type.STRING, description: "Exact formal grammatical rule with standard terminology in French." },
                },
                required: ["sentence", "options", "correctIndex", "category", "trapWarningFr", "explanationFr", "grammarRuleFr"],
              },
            },
          },
          required: ["items"],
        },
      },
    });

    const data = JSON.parse((resp.text ?? "{}").trim());
    res.json({ mode: "grammar_clinic", ...data });
  } catch (err) {
    const formatted = formatApiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// 5. Quick Grammar / Nuance Tutor (Ask why an answer is right/wrong)
app.post("/api/tutor/ask", async (req, res) => {
  try {
    getApiKey();
    const question = typeof req.body?.question === "string" ? req.body.question.trim() : "";
    const context = typeof req.body?.context === "string" ? req.body.context.trim() : "";
    if (!question) {
      res.status(400).json({ error: "Question manquante." });
      return;
    }

    const resp = await generateWithFallback({
      contents: `Contexte de l'exercice:\n${context}\n\nQuestion de l'étudiant ingénieur (niveau B2):\n${question}`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        systemInstruction:
          "Tu aides deux profils d'étudiants ingénieurs : l'un préfère les astuces concrètes sans jargon, l'autre veut le terme grammatical exact. Réponds en français (max 140 mots) structuré exactement en deux courtes parties :\n1. En clair : l'astuce pratique du premier coup + 2 exemples courts en anglais (zéro jargon).\n2. Règle grammaticale : le nom exact de la règle et sa structure (ex: groupe nominal, subordonnée, gérondif, subjonctif, inversion...).",
      },
    });

    res.json({ answer: (resp.text ?? "").trim() });
  } catch (err) {
    const formatted = formatApiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// 6. Diagnostic Listening Snippet (Short 4-turn calibrated B1/B2/C1 audio + 2 questions)
app.post("/api/diagnostic/listening", async (_req, res) => {
  try {
    getApiKey();
    const profile = ACCENT_PROFILES.mixed_in_us;

    const prompt = `Create a short, crisp 4-turn workplace dialogue (80-110 words total) between two engineers (${profile.speaker1Name}, US accent, and ${profile.speaker2Name}, Indian accent) discussing a lab server schedule change and an equipment delivery.
Include 2 comprehension questions:
- Question 1 (CEFR B1-B2): direct factual detail (e.g., revised day or reason for change).
- Question 2 (CEFR B2-C1): implied constraint or subtle distractor (e.g., what the speaker implies or why option X won't happen).
Provide 4 options each and brief French explanations.`;

    const scriptResp = await generateWithFallback({
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            turns: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  speaker: { type: Type.STRING },
                  text: { type: Type.STRING },
                },
                required: ["speaker", "text"],
              },
            },
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  cefr: { type: Type.STRING, description: "B1 or B2" },
                  question: { type: Type.STRING },
                  options: { type: Type.ARRAY, items: { type: Type.STRING } },
                  correctIndex: { type: Type.INTEGER },
                  explanationFr: { type: Type.STRING },
                },
                required: ["cefr", "question", "options", "correctIndex", "explanationFr"],
              },
            },
          },
          required: ["turns", "questions"],
        },
      },
    });

    const parsed = JSON.parse((scriptResp.text ?? "{}").trim());
    const turns: Array<{ speaker: string; text: string }> = Array.isArray(parsed.turns) ? parsed.turns : [];
    if (turns.length === 0) throw new Error("Dialogue diagnostique vide.");

    const ttsParts = turns.map((turn, idx) => {
      const isSpeaker1 =
        turn.speaker.toLowerCase().includes(profile.speaker1Name.toLowerCase()) ||
        (idx % 2 === 0 && !turn.speaker.toLowerCase().includes(profile.speaker2Name.toLowerCase()));
      const canonicalName = isSpeaker1 ? profile.speaker1Name : profile.speaker2Name;
      const canonicalStyle = isSpeaker1 ? profile.speaker1Style : profile.speaker2Style;
      return {
        text: `${canonicalName}: ${turn.text}`,
        speechMetadata: { speaker: canonicalName, style: canonicalStyle },
      };
    });

    const ttsResp = await withRetry(() =>
      ttsAi.models.generateContent({
        model: "gemini-3.8-flash-tts",
        contents: [{ role: "user", parts: ttsParts }],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            multiSpeakerVoiceConfig: {
              speakerVoiceConfigs: [
                {
                  speaker: profile.speaker1Name,
                  voiceConfig: { prebuiltVoiceConfig: { voiceName: profile.speaker1Voice } },
                },
                {
                  speaker: profile.speaker2Name,
                  voiceConfig: { prebuiltVoiceConfig: { voiceName: profile.speaker2Voice } },
                },
              ],
            },
          },
        },
      })
    );

    const audioBase64 = ttsResp.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!audioBase64) throw new Error("Audio diagnostique indisponible.");

    res.json({
      accentLabel: profile.label,
      turns,
      questions: parsed.questions,
      audioBase64,
    });
  } catch (err) {
    const formatted = formatApiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// 7. Generate a fresh calibrated 8-question Diagnostic Set (for another candidate / friend)
app.post("/api/diagnostic/generate", async (_req, res) => {
  try {
    getApiKey();
    const prompt = `Create a calibrated 8-question CEFR English placement test for a French engineering student (testing the boundary between B1, B2, and C1).
Exact structure (8 items in ascending difficulty):
- Items 1-2: CEFR "B1" (present perfect vs past simple, since/for, modals, basic workplace prepositions)
- Items 3-6: CEFR "B2" (despite vs although, conditionals 2/3, passive voice, French false friends like currently/actually, phrasal verbs)
- Items 7-8: CEFR "C1" (negative inversion, subjunctive, mixed conditional, subtle business lexis)
Each item has a sentence with ______, 4 plausible options, correctIndex, cefr ("B1"|"B2"|"C1"), skillTag ("Temps & durée"|"Faux-ami"|"Structure"|"Connecteur"), AND two French explanations:
- "explanationFr": intuitive everyday French reflex + short example (zero grammar jargon).
- "grammarRuleFr": exact formal grammatical rule in French with standard terminology.`;

    const resp = await generateWithFallback({
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  cefr: { type: Type.STRING },
                  skillTag: { type: Type.STRING },
                  sentence: { type: Type.STRING },
                  options: { type: Type.ARRAY, items: { type: Type.STRING } },
                  correctIndex: { type: Type.INTEGER },
                  explanationFr: { type: Type.STRING, description: "Plain everyday French reflex without grammar jargon." },
                  grammarRuleFr: { type: Type.STRING, description: "Formal grammatical rule in French with standard terminology." },
                },
                required: ["cefr", "skillTag", "sentence", "options", "correctIndex", "explanationFr", "grammarRuleFr"],
              },
            },
          },
          required: ["questions"],
        },
      },
    });

    const data = JSON.parse((resp.text ?? "{}").trim());
    res.json(data);
  } catch (err) {
    const formatted = formatApiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// 8. Analyze Diagnostic Results & Recommend TOEIC vs Linguaskill
app.post("/api/diagnostic/analyze", async (req, res) => {
  try {
    getApiKey();
    const body = req.body ?? {};
    const b1Score = Number(body.b1Score ?? 0);
    const b1Total = Number(body.b1Total ?? 2);
    const b2Score = Number(body.b2Score ?? 0);
    const b2Total = Number(body.b2Total ?? 4);
    const c1Score = Number(body.c1Score ?? 0);
    const c1Total = Number(body.c1Total ?? 2);
    const listeningScore = Number(body.listeningScore ?? 0);
    const listeningTotal = Number(body.listeningTotal ?? 2);
    const examPainPoint = typeof body.examPainPoint === "string" ? body.examPainPoint : "unsure";
    const targetRequirement = typeof body.targetRequirement === "string" ? body.targetRequirement : "785_b2";
    const practiceFrequency = typeof body.practiceFrequency === "string" ? body.practiceFrequency : "rusty";
    const missedTopics = Array.isArray(body.missedTopics) ? body.missedTopics : [];

    const analysisPrompt = `You are an expert French engineering-school English advisor (CTI requirements: 785+ TOEIC or 160+ Linguaskill B2).

A candidate just completed a calibrated placement assessment. Here are their exact results:
- B1 core items: ${b1Score}/${b1Total}
- B2 core items: ${b2Score}/${b2Total}
- C1 sharp items: ${c1Score}/${c1Total}
- Multi-accent Listening (US + Indian): ${listeningScore}/${listeningTotal}
- Missed categories: ${missedTopics.length > 0 ? missedTopics.join(", ") : "None"}
- Daily English practice: ${practiceFrequency}
- Engineering school target: ${targetRequirement}
- Main exam concern / experience: ${examPainPoint}

Critical domain knowledge to apply honestly and accurately:
1. Why Linguaskill feels brutal in mock/real tests: it is computer-adaptive. As soon as you succeed on B2 items, it pushes you into C1/C1+ items until you start failing — which leaves candidates feeling discouraged even when they are actually hitting B2! It is shorter (~60-85 min) and requires handling unpredictable adaptive items, open cloze/gap-fills, and varied accents (including Indian/Australian).
2. Why TOEIC feels intimidating by reputation, yet is often very strategic: it is 100% standardized (always 200 MCQs in 2h: 100 Listening + 100 Reading). Because it is NOT adaptive, a B1+/B2 candidate who drills TOEIC traps (Part 2 indirect answers, Part 5 grammar patterns, Part 7 scanning) can reliably cross 785/990 (~75-80% raw score) even without C1 mastery. Its main challenge is 2-hour endurance and reading speed in Part 7.
3. Recommend either "TOEIC Listening & Reading" or "Linguaskill" based on their actual scores + stress profile (e.g., if they are B1/B1+ or rusty B2 who felt crushed by Linguaskill's adaptive difficulty and want predictable, drillable patterns -> TOEIC is often safer; if they have solid B2/B2+ intuition, read at normal speed, and hate 2-hour marathon endurance tests -> Linguaskill is faster and more efficient).

Output a clear, actionable assessment IN FRENCH.`;

    const resp = await generateWithFallback({
      contents: analysisPrompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            cefrLevel: { type: Type.STRING, description: "One of: 'B1', 'B1+', 'B2', 'B2+', 'C1'" },
            recommendedTrainingTier: { type: Type.STRING, description: "Strictly one of: 'B1', 'B2', 'C1'" },
            toeicEstimate: { type: Type.STRING, description: "e.g., '640 – 720 / 990' or '780 – 845 / 990'" },
            linguaskillEstimate: { type: Type.STRING, description: "e.g., '150 – 159 (B1+)' or '165 – 175 (B2)'" },
            recommendedExam: { type: Type.STRING, description: "'TOEIC Listening & Reading' or 'Linguaskill Listening & Reading'" },
            verdictHeadlineFr: { type: Type.STRING, description: "1 punchy French sentence summarizing level & test choice." },
            whyRecommendedFr: { type: Type.STRING, description: "3-4 sentences in French explaining why this test fits their exact profile, directly addressing the TOEIC reputation vs Linguaskill adaptive trap." },
            toeicFitFr: { type: Type.STRING, description: "2 sentences on pros/risks of TOEIC for this specific candidate." },
            linguaskillFitFr: { type: Type.STRING, description: "2 sentences on pros/risks of Linguaskill for this specific candidate." },
            actionPlanFr: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "3 concrete, prioritized training steps using Cadence modules.",
            },
          },
          required: [
            "cefrLevel",
            "recommendedTrainingTier",
            "toeicEstimate",
            "linguaskillEstimate",
            "recommendedExam",
            "verdictHeadlineFr",
            "whyRecommendedFr",
            "toeicFitFr",
            "linguaskillFitFr",
            "actionPlanFr",
          ],
        },
      },
    });

    const analysis = JSON.parse((resp.text ?? "{}").trim());
    res.json(analysis);
  } catch (err) {
    const formatted = formatApiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// 9. Generate a fresh Speaking Prompt on demand
app.post("/api/speaking/prompt", async (req, res) => {
  try {
    getApiKey();
    const rawLevel = typeof req.body?.level === "string" ? req.body.level : "B2";
    const level = rawLevel === "B1" ? "B1" : rawLevel === "C1" ? "C1" : "B2";
    const category =
      typeof req.body?.category === "string" && req.body.category.trim()
        ? req.body.category.trim()
        : "Projets & Réunions";

    const prompt = `Create 1 realistic, crisp professional English speaking task for a French engineering student preparing for Linguaskill / TOEIC Speaking at CEFR ${level}.
Category: ${category}
Requirements:
- Realistic engineering, R&D, internship, supplier, or technical leadership situation.
- Short French title (4-7 words).
- Short French contextLabel (e.g., "Réunion technique · 45s").
- Clear English prompt question (2 sentences max, inviting structured explanation or opinion).
- Practical French hint ("hintFr") mentioning 1-2 key English linking phrases or French false-friend warnings (without grammar jargon).
- targetDurationSec: 45 or 60.`;

    const resp = await generateWithFallback({
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            contextLabel: { type: Type.STRING },
            question: { type: Type.STRING },
            hintFr: { type: Type.STRING },
            targetDurationSec: { type: Type.INTEGER },
          },
          required: ["title", "contextLabel", "question", "hintFr", "targetDurationSec"],
        },
      },
    });

    const parsed = JSON.parse((resp.text ?? "{}").trim());
    res.json({
      id: `spk-ai-${Date.now()}`,
      category,
      ...parsed,
    });
  } catch (err) {
    const formatted = formatApiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// 10. App Version & Update Check Endpoint
app.get("/api/app/version", (_req, res) => {
  let version = "2.2.0";
  try {
    const pkgPath = path.resolve(process.cwd(), "package.json");
    const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf-8"));
    if (typeof pkg.version === "string" && pkg.version.trim()) {
      version = pkg.version.trim();
    }
  } catch {
    // fallback version
  }

  res.json({
    version,
    releaseDate: "2026-12-06",
    codename: "Planning & Multi-Thèmes",
    highlights: [
      "Nouveau module Planning & Gestion du temps avec compte à rebours d'examen et minuteur Focus intégré.",
      "4 thèmes visuels sélectionnables (Clair Studio, Nuit Focus, Campus Sauge, Atelier Indigo).",
      "Catalogue étendu pour tenir plusieurs mois : 45 pièges Reading calibrés, 16 sujets d'oral + générateur IA, 10 contextes d'écoute.",
      "Double explication systématique (« En clair » sans jargon + « Règle grammaticale » complète).",
    ],
    packsCount: {
      grammarItems: 45,
      speakingPrompts: 16,
      listeningTopics: 10,
      accents: 6,
    },
  });
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
