import { plainText, type AiEngine, type AiSettings } from "./notes-store";
import { cleanMarkdown, runLlm, suggestTitlesOffline } from "./suggestions";

/** A single angle/sub-topic for an article, with a one-line teaser. */
export type TopicHint = { title: string; hint: string };

export type HintsResult = {
  teaser: string;
  hints: TopicHint[];
  engineUsed: AiEngine;
  fallbackUsed?: boolean;
  error?: string;
};

export type ArticleResult = {
  markdown: string;
  engineUsed: AiEngine;
  fallbackUsed?: boolean;
  error?: string;
};

export type ArticleLength = "short" | "medium" | "long";

export type HintsParams = {
  body: string;
  currentTitle?: string | undefined;
  existingTopics?: string[] | undefined;
  aiSettings?: AiSettings | undefined;
};

export type ArticleParams = {
  topic?: string | undefined;
  hints?: TopicHint[] | undefined;
  currentTitle?: string | undefined;
  currentBody?: string | undefined;
  length?: ArticleLength | undefined;
  aiSettings?: AiSettings | undefined;
};

const ARTICLE_WORDS: Record<ArticleLength, number> = { short: 250, medium: 500, long: 900 };

const SAMPLE_LIMIT = 2500;

const isHebrew = (text: string) => /[\u0590-\u05FF]/.test(text);

const sample = (text: string) =>
  text.length > SAMPLE_LIMIT ? text.slice(0, SAMPLE_LIMIT) + "..." : text;

/** Parses the hints/teaser JSON, tolerating code fences and partial shapes. */
function parseHints(raw: string): { teaser: string; hints: TopicHint[] } | null {
  let data: { teaser?: unknown; hints?: unknown } | null = null;
  try {
    let clean = raw.trim();
    if (clean.startsWith("```")) {
      clean = clean.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
    }
    data = JSON.parse(clean) as { teaser?: unknown; hints?: unknown };
  } catch {
    return null;
  }
  if (!data) return null;

  const teaser = typeof data.teaser === "string" ? data.teaser.trim() : "";
  const hints: TopicHint[] = Array.isArray(data.hints)
    ? data.hints
        .map((h) => {
          if (!h || typeof h !== "object") return null;
          const rec = h as { title?: unknown; hint?: unknown };
          const title = typeof rec.title === "string" ? rec.title.trim() : "";
          const hint = typeof rec.hint === "string" ? rec.hint.trim() : "";
          return title ? { title, hint } : null;
        })
        .filter((h): h is TopicHint => Boolean(h))
    : [];

  if (!teaser && !hints.length) return null;
  return { teaser, hints: hints.slice(0, 7) };
}

/** Rule-based teaser + hints used when the built-in engine is selected or an LLM fails. */
function offlineHints(body: string, currentTitle?: string): { teaser: string; hints: TopicHint[] } {
  const text = plainText(body);
  const sentences = text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 15);
  const teaser = (sentences[0] ?? text).slice(0, 240);

  const headings = [...body.matchAll(/^#{1,4}\s+(.+)$/gm)]
    .map((m) => cleanMarkdown(m[1] ?? "").trim())
    .filter(Boolean);
  const titles = headings.length ? headings : suggestTitlesOffline(body, currentTitle);

  const hints: TopicHint[] = titles.slice(0, 6).map((title, i) => ({
    title,
    hint: (sentences[i + 1] ?? "").slice(0, 140),
  }));

  return { teaser, hints };
}

function buildHintsPrompt(body: string, existingTopics: string[] = []): string {
  const he = isHebrew(body);
  const s = sample(body);

  if (he) {
    const topics = existingTopics.length
      ? `\nנושאים קיימים במרחב העבודה: ${existingTopics.slice(0, 20).join(", ")}.`
      : "";
    return `אתה עוזר כתיבה לאפליקציית פתקים ורשתות ידע (BrainMash).
בהתבסס על תוכן ההערה, החזר תקציר ורעיונות להמשך כתיבה בעברית בלבד.

--- תוכן ההערה ---
${s}
--- סוף ההערה ---
${topics}

הוראות:
1. "teaser": משפט או שניים (עד 240 תווים) שמסקרנים את הקורא ומתארים את מהות ההערה.
2. "hints": 4 עד 7 כיוונים או תת-נושאים להמשך כתיבה. לכל אחד שדה "title" קצר (עד 6 מילים) ושדה "hint" עם משפט הסבר קצר.

החזר אך ורק אובייקט JSON תקין במבנה הבא (ללא טקסט מקדים):
{
  "teaser": "...",
  "hints": [{ "title": "כיוון ראשון", "hint": "הסבר קצר" }]
}`;
  }

  const topics = existingTopics.length
    ? `\nExisting topics in the workspace: ${existingTopics.slice(0, 20).join(", ")}.`
    : "";
  return `You are a writing assistant for a personal connected-notes app (BrainMash).
Based on the note content, return a teaser and follow-up writing angles in English.

--- NOTE CONTENT START ---
${s}
--- NOTE CONTENT END ---
${topics}

Provide:
1. "teaser": one or two sentences (max 240 chars) that intrigue the reader and describe the note.
2. "hints": 4 to 7 angles or sub-topics to expand on. Each has a short "title" (max 6 words) and a one-line "hint".

Output ONLY a valid JSON object matching this structure (no preamble):
{
  "teaser": "...",
  "hints": [{ "title": "First angle", "hint": "Short explanation" }]
}`;
}

/**
 * Generates a teaser and a set of topic hints for a note.
 * Falls back to offline heuristics when the built-in engine is selected or the LLM fails.
 */
export async function generateHintsAndTeaser({
  body,
  currentTitle,
  existingTopics = [],
  aiSettings,
}: HintsParams): Promise<HintsResult> {
  const engine = aiSettings?.engine || "builtin";

  if (engine === "builtin" || !aiSettings) {
    return { ...offlineHints(body, currentTitle), engineUsed: "builtin" };
  }

  try {
    const raw = await runLlm(buildHintsPrompt(body, existingTopics), aiSettings, true);
    const parsed = parseHints(raw) ?? offlineHints(body, currentTitle);
    return { teaser: parsed.teaser, hints: parsed.hints, engineUsed: engine };
  } catch (err) {
    return {
      ...offlineHints(body, currentTitle),
      engineUsed: "builtin",
      fallbackUsed: true,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

function buildArticlePrompt({
  topic,
  hints,
  currentTitle,
  currentBody,
  length = "medium",
}: ArticleParams): string {
  const he = isHebrew(`${topic ?? ""} ${currentBody ?? ""} ${currentTitle ?? ""}`);
  const subject = topic?.trim() || currentTitle?.trim() || (he ? "נושא חופשי" : "a free topic");
  const words = ARTICLE_WORDS[length];
  const outline = hints?.length
    ? hints.map((h) => `- ${h.title}${h.hint ? `: ${h.hint}` : ""}`).join("\n")
    : "";
  const source = currentBody?.trim() ? sample(currentBody) : "";

  if (he) {
    return `אתה עוזר כתיבה לאפליקציית פתקים ורשתות ידע (BrainMash).
כתוב מאמר מלא ומסודר בפורמט Markdown בעברית על הנושא: "${subject}".
${outline ? `\nסכם את הכיוונים הבאים:\n${outline}\n` : ""}${
      source ? `\nהשתמש בחומר המקור הבא כבסיס:\n---\n${source}\n---\n` : ""
    }
דרישות: כותרות משנה עם "##", פסקאות קצרות, רשימות תבליטים היכן שמתאים. סיים עם 3 עד 6 תגיות "#נושא_מרכזי" (מילים עם קו תחתון). אורך יעד: כ-${words} מילים.
החזר אך ורק את גוף המאמר ב-Markdown, ללא טקסט מקדים וללא גדרות קוד.`;
  }

  return `You are a writing assistant for a personal connected-notes app (BrainMash).
Write a full, well-structured markdown article in English about: "${subject}".
${outline ? `\nCover these angles:\n${outline}\n` : ""}${
    source ? `\nUse the following source material as a basis:\n---\n${source}\n---\n` : ""
  }
Requirements: use "##" section headings, short paragraphs, and bullet lists where useful. End with 3 to 6 "#main_topic" hashtags (underscored phrases). Target about ${words} words.
Output ONLY the article markdown, with no preamble and no code fences.`;
}

/** Rule-based article skeleton from the hints, used as a fallback. */
function offlineArticle(topic: string | undefined, hints?: TopicHint[]): string {
  const heading = topic?.trim() || hints?.[0]?.title || "";
  const lines: string[] = [];
  if (heading) lines.push(`# ${heading}`, "");
  if (hints?.length) {
    for (const h of hints) {
      lines.push(`## ${h.title}`, h.hint ? `${h.hint}` : "", "");
    }
  } else {
    lines.push("## הקדמה", "", "## עיקרי הדברים", "", "## סיכום", "");
  }
  const tag = (topic || heading || "note").trim().replace(/\s+/g, "_");
  lines.push(`#${tag}`);
  return lines.join("\n").trim();
}

/**
 * Drafts a full markdown article from a topic, optionally using hints as an outline
 * and an existing body as source material. Falls back to a skeleton when offline.
 */
export async function generateArticle(params: ArticleParams): Promise<ArticleResult> {
  const { aiSettings, topic, hints } = params;
  const engine = aiSettings?.engine || "builtin";

  if (engine === "builtin" || !aiSettings) {
    return { markdown: offlineArticle(topic, hints), engineUsed: "builtin" };
  }

  try {
    const raw = await runLlm(buildArticlePrompt(params), aiSettings, false);
    const markdown = raw
      .trim()
      .replace(/^```(?:markdown|md)?\s*/i, "")
      .replace(/\s*```$/, "");
    if (!markdown) throw new Error("Empty response from AI engine");
    return { markdown, engineUsed: engine };
  } catch (err) {
    return {
      markdown: offlineArticle(topic, hints),
      engineUsed: "builtin",
      fallbackUsed: true,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
