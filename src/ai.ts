/**
 * Firebase for Siglee: AI Logic hybrid inference, App Check and Firestore.
 *
 *   Gemini Nano (ONLY_ON_DEVICE): reads receipt photos, writes today's moves,
 *     drafts reminders. Private records only ever go here, never to the cloud.
 *   Gemini (PREFER_IN_CLOUD): explains collective discoveries. It only ever
 *     sees anonymous signal statistics.
 */
import { initializeApp, type FirebaseApp } from "firebase/app";
import { initializeAppCheck, ReCaptchaEnterpriseProvider, ReCaptchaV3Provider } from "firebase/app-check";
import { record } from "./ledger";
import { getAI, getGenerativeModel, GoogleAIBackend, InferenceMode, InferenceSource, type GenerativeModel, type ObjectSchemaRequest, type Part } from "firebase/ai";

const env = import.meta.env;
const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
  appId: env.VITE_FIREBASE_APP_ID as string | undefined,
};

export const configured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);
export const CLOUD_MODEL = (env.VITE_CLOUD_MODEL as string | undefined) || "gemini-3.5-flash-lite";

const SYSTEM =
  "You are Siglee, a calm, practical assistant for small shop owners anywhere in the world. " +
  "Use plain words, short sentences, the shop's own currency, and never invent numbers: only use the numbers you are given.";

let app: FirebaseApp | null = null;
let cloud: GenerativeModel | null = null;

export function firebaseApp(): FirebaseApp | null {
  if (app || !configured) return app;
  app = initializeApp(firebaseConfig);
  const debugToken = env.VITE_APPCHECK_DEBUG_TOKEN as string | undefined;
  if (debugToken || env.DEV) (self as unknown as { FIREBASE_APPCHECK_DEBUG_TOKEN: string | boolean }).FIREBASE_APPCHECK_DEBUG_TOKEN = debugToken || true;
  const enterpriseKey = env.VITE_RECAPTCHA_ENTERPRISE_KEY as string | undefined;
  const v3Key = env.VITE_RECAPTCHA_V3_KEY as string | undefined;
  const provider = enterpriseKey ? new ReCaptchaEnterpriseProvider(enterpriseKey) : v3Key ? new ReCaptchaV3Provider(v3Key) : null;
  if (provider || debugToken || env.DEV) initializeAppCheck(app, { provider: provider ?? new ReCaptchaV3Provider("debug-mode"), isTokenAutoRefreshEnabled: true });
  return app;
}

function ai() {
  const a = firebaseApp();
  return a ? getAI(a, { backend: new GoogleAIBackend() }) : null;
}

/** A Gemini Nano model that never falls back to the cloud (for anything touching private records). */
function device(schema?: ObjectSchemaRequest | Record<string, unknown>, image = false): GenerativeModel | null {
  const a = ai();
  if (!a) return null;
  return getGenerativeModel(a, {
    mode: InferenceMode.ONLY_ON_DEVICE,
    onDeviceParams: {
      createOptions: {
        expectedInputs: [{ type: "text", languages: ["en"] }, ...(image ? [{ type: "image" as const }] : [])],
        expectedOutputs: [{ type: "text", languages: ["en"] }],
        initialPrompts: [{ role: "system", content: [{ type: "text", value: SYSTEM }] }],
      },
      ...(schema ? { promptOptions: { responseConstraint: schema } } : {}),
    },
  });
}

/* ---------------- Gemini Nano status (Chrome's Prompt API) ---------------- */

export type DeviceStatus = "available" | "downloadable" | "downloading" | "unavailable" | "unsupported";

export async function deviceStatus(): Promise<DeviceStatus> {
  const lm = (globalThis as unknown as { LanguageModel?: { availability(o?: unknown): Promise<string> } }).LanguageModel;
  if (!lm) return "unsupported";
  try {
    const a = await lm.availability({ expectedInputs: [{ type: "text", languages: ["en"] }], expectedOutputs: [{ type: "text", languages: ["en"] }] });
    return a === "available" || a === "downloadable" || a === "downloading" ? a : "unavailable";
  } catch {
    return "unavailable";
  }
}

/** Downloads Gemini Nano (needs a click, Chrome's rule for downloads). */
export async function prepareDevice(onProgress: (p: number) => void): Promise<void> {
  const a = ai();
  if (!a) throw new Error("Firebase isn't configured.");
  await getGenerativeModel(a, { mode: InferenceMode.PREFER_ON_DEVICE }).initializeDeviceModel(onProgress);
}

const parse = <T>(text: string): T | null => {
  try {
    return JSON.parse(text) as T;
  } catch {
    const m = text.match(/\{[\s\S]*\}/);
    try {
      return m ? (JSON.parse(m[0]) as T) : null;
    } catch {
      return null;
    }
  }
};

/* ---------------- On the device: today's moves ---------------- */

export interface Move {
  title: string;
  why: string;
  source: "records" | "collective";
}

/** Gemini Nano turns private findings + collective discoveries into today's moves. Never leaves the device. */
export async function movesOnDevice(findings: string[], discoveries: string[]): Promise<Move[]> {
  const m = device({
    type: "object",
    properties: {
      moves: {
        type: "array",
        items: { type: "object", properties: { title: { type: "string" }, why: { type: "string" }, source: { type: "string", enum: ["records", "collective"] } }, required: ["title", "why", "source"] },
      },
    },
    required: ["moves"],
  });
  if (!m) return [];
  record("device", "Gemini Nano wrote today's moves");
  const res = await m.generateContent(
    "Write 3 or 4 concrete moves for today for this shop owner. Each: a short imperative title (under 9 words), one short reason, and source " +
      '"records" if it comes from the shop\'s own findings or "collective" if it comes from what many shops found. ' +
      "Combine both where they connect (for example: if costs are rising everywhere, the supplier is not the problem). Use only the numbers given.\n\n" +
      `Shop's private findings:\n- ${findings.join("\n- ")}\n\nCollective discoveries (anonymous, many shops):\n- ${discoveries.join("\n- ") || "none yet"}`,
  );
  const out = parse<{ moves?: Move[] }>(res.response.text());
  return (out?.moves ?? []).filter((x) => x && x.title && (x.source === "records" || x.source === "collective")).slice(0, 4);
}

/** Gemini Nano drafts a polite payment reminder (on the device; the name never leaves). */
export async function reminderOnDevice(party: string, amount: string, days: number): Promise<string> {
  const m = device();
  if (!m) return "";
  record("device", "Gemini Nano drafted a reminder");
  const res = await m.generateContent(`Write a short, warm, polite reminder (max 3 sentences) from a small shop owner to ${party}, about ${amount} that has been outstanding for ${days} days. No subject line.`);
  return res.response.text().trim();
}

/** Answers a question about the shop's own records, on the device only. */
export async function askOnDevice(question: string, summary: string): Promise<string> {
  const m = device();
  if (!m) return "";
  record("device", "Gemini Nano answered a question about your records");
  const res = await m.generateContent(
    `Here is a summary of a small shop's own records:\n${summary}\n\nThe owner asks: "${question}"\nAnswer in at most 3 short, plain sentences, using only the summary. If the summary can't answer it, say so and suggest what to record.`,
  );
  return res.response.text().trim();
}

/* ---------------- On the device: reading a receipt photo ---------------- */

export interface ReadRow {
  date: string;
  type: "purchase" | "sale" | "expense";
  item: string;
  qty: number;
  unit_price: number;
  party?: string;
  ref?: string;
}

export async function readReceiptOnDevice(image: { mimeType: "image/jpeg" | "image/png"; data: string }, today: string): Promise<ReadRow[]> {
  const m = device(
    {
      type: "object",
      properties: {
        rows: {
          type: "array",
          items: {
            type: "object",
            properties: {
              date: { type: "string" },
              type: { type: "string", enum: ["purchase", "sale", "expense"] },
              item: { type: "string" },
              qty: { type: "number" },
              unit_price: { type: "number" },
              party: { type: "string" },
              ref: { type: "string" },
            },
            required: ["date", "type", "item", "qty", "unit_price"],
          },
        },
      },
      required: ["rows"],
    },
    true,
  );
  if (!m) return [];
  record("device", "Gemini Nano read a receipt photo");
  const res = await m.generateContent([
    { inlineData: { mimeType: image.mimeType, data: image.data } } as Part,
    { text: `This is a receipt, invoice or a page of a shop's sales notebook. List each line as a row. Dates as YYYY-MM-DD (use ${today} if missing). Prices as plain numbers.` } as Part,
  ]);
  return (parse<{ rows?: ReadRow[] }>(res.response.text())?.rows ?? []).filter((r) => r.item && r.unit_price > 0);
}

/* ---------------- In the cloud: what a collective discovery means ---------------- */

export interface Meaning {
  text: string;
  where: "device" | "cloud";
}

/** Gemini (cloud) explains a discovery. It only sees anonymous statistics: item, cities, band, counts. */
export async function explainInCloud(stats: string, signal?: AbortSignal): Promise<Meaning> {
  const a = ai();
  if (!a) throw new Error("not configured");
  if (!cloud) cloud = getGenerativeModel(a, { mode: InferenceMode.PREFER_IN_CLOUD, inCloudParams: { model: CLOUD_MODEL, systemInstruction: SYSTEM } });
  const res = await cloud.generateContent(
    "Many small shops shared anonymous signals (no names, no amounts). Explain in 2 or 3 short sentences what this pattern most likely means for small businesses that buy or sell this product, " +
      "and one sensible thing a shop could do about it. Be careful: say 'likely', not certain. No headings.\n\n" +
      stats,
    signal ? { signal } : undefined,
  );
  const where = res.response.inferenceSource === InferenceSource.ON_DEVICE ? "device" : "cloud";
  if (where === "cloud") record("cloud", "Signal statistics to Gemini in the cloud", stats);
  else record("device", "Gemini Nano explained a discovery");
  return { text: res.response.text().trim(), where };
}

/** Answers a general question about a collective discovery, in the cloud, from anonymous statistics only. */
export async function askCloud(question: string, stats: string): Promise<Meaning> {
  const a = ai();
  if (!a) throw new Error("not configured");
  if (!cloud) cloud = getGenerativeModel(a, { mode: InferenceMode.PREFER_IN_CLOUD, inCloudParams: { model: CLOUD_MODEL, systemInstruction: SYSTEM } });
  const prompt =
    "Many small shops shared anonymous signals (no names, no amounts). Using only these statistics and general knowledge, answer the question " +
    "in 2 or 3 short, plain sentences. Say 'likely', not certain. No headings.\n\nStatistics: " +
    stats +
    "\n\nQuestion: " +
    question;
  const res = await cloud.generateContent(prompt);
  const where = res.response.inferenceSource === InferenceSource.ON_DEVICE ? "device" : "cloud";
  if (where === "cloud") record("cloud", "A question and signal statistics to Gemini in the cloud", `${question} | ${stats}`);
  else record("device", "Gemini Nano answered a question about a discovery");
  return { text: res.response.text().trim(), where };
}


/* ---------------- Market research: Gemini in the cloud with Google Search ---------------- */

export interface Research {
  text: string;
  sources: { title: string; uri: string }[];
}

let researcher: GenerativeModel | null = null;

/** Researches a product's market on the web. Only the product, city and question are sent: never the shop's records. */
export async function marketResearch(item: string, city: string, country: string, question?: string): Promise<Research> {
  const a = ai();
  if (!a) throw new Error("not configured");
  if (!researcher) researcher = getGenerativeModel(a, { model: CLOUD_MODEL, systemInstruction: SYSTEM, tools: [{ googleSearch: {} }] } as Parameters<typeof getGenerativeModel>[1]);
  const prompt =
    `Do quick market research for a small business owner in ${city}, ${country} about: ${item}.` +
    (question ? ` Their question: ${question}.` : "") +
    ` Use recent information from the web. Answer in simple, friendly English with no jargon, in 4 short parts with these headings: What's happening, Prices, What customers want, What you could do. Keep it under 180 words. Say "likely" where you are not sure.`;
  const res = await researcher.generateContent(prompt);
  const r = res.response;
  type Chunk = { web?: { uri?: string; title?: string } };
  const meta = r.candidates?.[0]?.groundingMetadata as { groundingChunks?: Chunk[] } | undefined;
  const sources = (meta?.groundingChunks ?? [])
    .map((c) => ({ title: c.web?.title ?? c.web?.uri ?? "", uri: c.web?.uri ?? "" }))
    .filter((s) => s.uri)
    .filter((s, i, all) => all.findIndex((x) => x.uri === s.uri) === i)
    .slice(0, 5);
  record("cloud", `Market research on ${item} (Gemini with Google Search)`, `${item} | ${city}, ${country}${question ? ` | ${question}` : ""}`);
  return { text: r.text().trim(), sources };
}
