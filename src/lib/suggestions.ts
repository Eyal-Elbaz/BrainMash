import type { AiEngine, AiSettings } from "./notes-store";

export type SuggestionParams = {
  body: string;
  currentTitle?: string | undefined;
  existingTopics?: string[] | undefined;
  aiSettings?: AiSettings | undefined;
};

export type SuggestionsResult = {
  titles: string[];
  tags: string[];
  engineUsed: AiEngine;
  fallbackUsed?: boolean;
  error?: string;
};

// Common Hebrew stop words
const HEBREW_STOP_WORDS = new Set([
  // מילות יחס וקישור
  "של", "על", "אל", "את", "עם", "מן", "עד", "בלי", "בגלל", "לפי", "עבור", "בשביל",
  "אצל", "ליד", "בין", "מול", "נגד", "מאז", "דרך", "סביב", "בעד", "כפי", "כמות",
  "בתוך", "מתוך", "מחוץ", "מעל", "מתחת", "לפני", "אחרי", "לאחר", "לקראת", "כדי",
  "מפני", "משום", "כיוון", "היות", "במידה", "בעקבות", "בנוגע", "לגבי", "אודות",
  "במקום", "למרות", "אף", "לכן", "לפיכך", "בעוד",
  // כינויי גוף ושייכות
  "אני", "אתה", "את", "הוא", "היא", "אנחנו", "אנו", "אתם", "אתן", "הם", "הן",
  "לי", "לך", "לו", "לה", "לנו", "לכם", "לכן", "להם", "להן",
  "אותי", "אותך", "אותו", "אותה", "אותנו", "אתכם", "אתכן", "אותם", "אותן",
  "שלי", "שלך", "שלו", "שלה", "שלנו", "שלכם", "שלכן", "שלהם", "שלהן",
  "עלי", "עליך", "עליו", "עליה", "עלינו", "עליכם", "עליכן", "עליהם", "עליהן",
  "עמו", "עמה", "עמנו", "עמם", "עמן",
  "איתי", "איתך", "איתו", "איתה", "איתנו", "איתכם", "איתכן", "איתם", "איתן",
  // מילות רמז וקיום
  "זה", "זו", "זאת", "אלה", "אלו", "אם", "כי", "או", "גם", "רק", "עוד", "כבר",
  "אלא", "אבל", "אולם", "כן", "לא", "אולי", "אפשר", "אין", "יש",
  "היה", "הייתה", "היו", "יהיה", "תהיה", "יהיו", "להיות", "הווה",
  "אינו", "אינה", "אינם", "אינן", "איננו", "הינו", "הינה", "הינם", "הינן",
  "הנה", "כאן", "שם", "פה", "איפה", "מתי", "למה", "מדוע", "איך", "כיצד", "כמה",
  "מה", "מי", "אשר",
  // פעלים ומילות עזר נפוצות
  "צריך", "צריכה", "צריכים", "צריכות", "ניתן", "ניתנת", "ניתנים", "ניתנות",
  "מאפשר", "מאפשרת", "מאפשרים", "מאפשרות", "מהווה", "מהווים", "מהוות",
  "עשוי", "עלול", "נמצא", "נמצאת", "נמצאים", "נמצאות",
  // מילים כלליות ותארים שכיחים
  "דבר", "דברים", "יום", "ימים", "זמן", "זמנים", "מקום", "שנה", "שנים", "אדם", "אנשים",
  "כל", "כולם", "כולן", "חלק", "הרבה", "מעט", "יותר", "פחות", "טוב", "מאוד", "ממש", "ביותר",
  "כזה", "כזאת", "כאלה", "בעל", "בעלת", "בעלי", "בעלות", "משהו", "מישהו", "כלום", "שום",
  "אחר", "אחרת", "אחרים", "אחרות", "נוסף", "נוספת", "נוספים", "נוספות", "כגון", "כמו",
  "למשל", "וכדומה", "וכו", "וגו", "בעיקר", "בפרט", "בכלל", "אכן", "בעצם", "למעשה", "כלומר",
  "גדול", "גדולה", "גדולים", "גדולות", "רב", "רבה", "רבים", "רבות", "שונה", "שונים", "שונות",
]);

// Common English stop words
const ENGLISH_STOP_WORDS = new Set([
  "the", "be", "to", "of", "and", "a", "in", "that", "have", "i", "it", "for", "not", "on", "with",
  "he", "as", "you", "do", "at", "this", "but", "his", "by", "from", "they", "we", "say", "her",
  "she", "or", "an", "will", "my", "one", "all", "would", "there", "their", "what", "so", "up",
  "out", "if", "about", "who", "get", "which", "go", "me", "when", "make", "can", "like", "time",
  "no", "just", "him", "know", "take", "people", "into", "year", "your", "good", "some", "could",
  "them", "see", "other", "than", "then", "now", "look", "only", "come", "its", "over", "think",
  "also", "back", "after", "use", "two", "how", "our", "work", "first", "well", "way", "even",
  "new", "want", "because", "any", "these", "give", "day", "most", "us", "is", "are", "was", "were",
  "been", "being",
]);

const H_NOUNS = new Set([
  "הערה", "הערות", "הגדרה", "הגדרות", "הבנה", "הבנות", "היררכיה", "היסטוריה", "היבט", "היבטים",
  "הסדר", "הסדרים", "הקשר", "הקשרים", "הבדל", "הבדלים", "התפתחות", "התנהגות", "השפעה", "השפעות",
  "הצעה", "הצעות", "החלטה", "החלטות", "התחלה", "התחלות", "הסבר", "הסברים"
]);

/** Strips Hebrew prefixes without corrupting intrinsic root letters or noun patterns */
export function normalizeHebrewWord(word: string, existingTopics: string[] = []): string {
  if (word.length < 3) return word;
  if (HEBREW_STOP_WORDS.has(word)) return word;
  if (existingTopics.includes(word)) return word;

  let res = word;
  // Handle "ו-" prefix (e.g. ו-zettelkasten)
  if (res.startsWith("ו-") && res.length >= 4) {
    res = res.slice(2);
  } else if (res.startsWith("ו") && res.length >= 4) {
    const afterVav = res.slice(1);
    if (existingTopics.includes(afterVav) || (!HEBREW_STOP_WORDS.has(afterVav) && afterVav.length >= 3)) {
      res = afterVav;
    }
  }

  // Handle "ה" (the) only if safe
  if (res.startsWith("ה") && res.length >= 4) {
    const afterHe = res.slice(1);
    if (existingTopics.includes(afterHe)) {
      return afterHe;
    }
    if (!H_NOUNS.has(res) && afterHe.length >= 3 && !res.startsWith("הת") && !res.startsWith("הש")) {
      if (!HEBREW_STOP_WORDS.has(afterHe)) {
        res = afterHe;
      }
    }
  }

  return res;
}

/** Cleans markdown syntax out of text */
export function cleanMarkdown(text: string): string {
  return text
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "") // images
    .replace(/@\[([^\]]*)\]\((?:note|workspace):[a-z0-9]+\)/gi, "$1") // mentions
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") // markdown links
    .replace(/^>+\s*/gm, "") // blockquotes
    .replace(/^#{1,6}\s+/gm, "") // headings
    .replace(/\*\*([^*]+)\*\*/g, "$1") // bold **
    .replace(/\*([^*]+)\*/g, "$1") // italic *
    .replace(/__([^_]+)__/g, "$1") // bold __
    .replace(/(?<=\s|^)_([^_]+)_(?=\s|$)/g, "$1") // italic _
    .replace(/```[\s\S]*?```/g, "") // code blocks
    .replace(/`([^`]+)`/g, "$1") // inline code
    .replace(/^\s*[-*+]\s+/gm, "") // lists
    .replace(/^\s*\d+\.\s+/gm, "") // numbered lists
    .replace(/#([\p{L}\p{N}_-]{1,40})/gu, "$1") // hashtags
    .trim();
}

/** Extracts candidate titles from note body using rule-based heuristics */
export function suggestTitlesOffline(body: string, currentTitle?: string): string[] {
  const titles: string[] = [];
  const lines = body.split("\n").map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return titles;

  // 1. Look for explicit markdown headings (# Heading or ## Heading)
  const headingMatch = body.match(/^#{1,3}\s+(.+)$/m);
  if (headingMatch && headingMatch[1]) {
    const heading = cleanMarkdown(headingMatch[1]).trim();
    if (heading && heading.length >= 2 && heading.length <= 80 && heading !== currentTitle) {
      titles.push(heading);
    }
  }

  // 2. Look at the very first line if it's short and clean (like a title)
  const firstLine = cleanMarkdown(lines[0] ?? "").trim();
  if (
    firstLine &&
    firstLine.length >= 2 &&
    firstLine.length <= 60 &&
    !firstLine.endsWith(".") &&
    !firstLine.startsWith("-") &&
    !titles.includes(firstLine) &&
    firstLine !== currentTitle
  ) {
    titles.push(firstLine);
  }

  // 3. Extract the first meaningful sentence or primary clause
  const cleanedText = cleanMarkdown(body);
  const sentenceMatch = cleanedText.match(/([^.?!:\n]{6,65})/);
  if (sentenceMatch && sentenceMatch[1]) {
    let sentence = sentenceMatch[1].trim();
    // Trim leading/trailing punctuation or connectives
    sentence = sentence.replace(/^[,\-—\s]+|[,\-—\s]+$/g, "");
    if (
      sentence.length >= 6 &&
      sentence.length <= 60 &&
      !titles.includes(sentence) &&
      sentence !== currentTitle
    ) {
      titles.push(sentence);
    }
  }

  // 4. If heading had a subtitle (e.g. "כותרת: כותרת משנה"), offer just the main part
  if (titles[0] && titles[0].includes(":")) {
    const part = titles[0].split(":")[0]?.trim();
    if (part && part.length >= 3 && !titles.includes(part)) {
      titles.push(part);
    }
  }

  return titles.slice(0, 3);
}

/** Suggests tags using keyword frequency, Hebrew prefix stripping, and existing topics matching */
export function suggestTagsOffline(
  body: string,
  existingTopics: string[] = [],
  maxTags = 6,
): string[] {
  const text = cleanMarkdown(body).toLowerCase();
  const wordCounts = new Map<string, number>();

  // Extract words (letters, digits, underscore, hyphen)
  const rawWords = text.match(/[\p{L}\p{N}_-]{3,40}/gu) || [];

  for (const raw of rawWords) {
    const isHebrew = /[\u0590-\u05FF]/.test(raw);
    const cleaned = isHebrew ? normalizeHebrewWord(raw, existingTopics) : raw;

    if (HEBREW_STOP_WORDS.has(cleaned) || ENGLISH_STOP_WORDS.has(cleaned)) {
      continue;
    }
    // Also ignore numeric-only strings
    if (/^\d+$/.test(cleaned)) continue;

    wordCounts.set(cleaned, (wordCounts.get(cleaned) || 0) + 1);
  }

  // Find multi-word collocations (2 consecutive meaningful words)
  const collocations = new Map<string, number>();
  for (let i = 0; i < rawWords.length - 1; i++) {
    const w1 = rawWords[i]!;
    const w2 = rawWords[i + 1]!;
    const isH1 = /[\u0590-\u05FF]/.test(w1);
    const isH2 = /[\u0590-\u05FF]/.test(w2);
    const c1 = isH1 ? normalizeHebrewWord(w1, existingTopics) : w1;
    const c2 = isH2 ? normalizeHebrewWord(w2, existingTopics) : w2;

    if (
      !HEBREW_STOP_WORDS.has(c1) &&
      !ENGLISH_STOP_WORDS.has(c1) &&
      !HEBREW_STOP_WORDS.has(c2) &&
      !ENGLISH_STOP_WORDS.has(c2) &&
      !/^\d+$/.test(c1) &&
      !/^\d+$/.test(c2)
    ) {
      const phrase = `${c1}_${c2}`;
      collocations.set(phrase, (collocations.get(phrase) || 0) + 1);
    }
  }

  // Score candidate tags
  type Candidate = { tag: string; score: number };
  const candidates: Candidate[] = [];

  // Check matching against existing workspace topics (give them high priority!)
  for (const topic of existingTopics) {
    const topicLower = topic.toLowerCase();
    const topicNormalized = normalizeHebrewWord(topicLower, existingTopics);
    const topicPhrase = topicLower.replace(/[\s-]+/g, "_");

    let count = 0;
    // Check if topic is in text directly
    if (text.includes(topicLower) || text.includes(topicNormalized)) {
      count += 3;
    }
    if (wordCounts.has(topicLower)) {
      count += (wordCounts.get(topicLower) || 0) * 2;
    }
    if (wordCounts.has(topicNormalized)) {
      count += (wordCounts.get(topicNormalized) || 0) * 2;
    }

    if (count > 0) {
      candidates.push({ tag: topicPhrase, score: count * 3 }); // strong bonus for existing topic
    }
  }

  // Add strong collocations (2-word phrases)
  for (const [phrase, count] of collocations) {
    if (count >= 2) {
      candidates.push({ tag: phrase, score: count * 2.5 });
    }
  }

  // Add single high-frequency words
  for (const [word, count] of wordCounts) {
    // Only if not already covered in a candidate
    if (!candidates.some((c) => c.tag === word || c.tag.includes(word))) {
      candidates.push({ tag: word, score: count });
    }
  }

  // Sort descending by score
  candidates.sort((a, b) => b.score - a.score);

  // Deduplicate and sanitize
  const uniqueTags: string[] = [];
  for (const { tag } of candidates) {
    const sanitized = tag.replace(/^[#_\-]+|[#_\-]+$/g, "");
    if (sanitized && !uniqueTags.includes(sanitized)) {
      uniqueTags.push(sanitized);
    }
    if (uniqueTags.length >= maxTags) break;
  }

  return uniqueTags;
}

/**
 * Known g4f.dev / GPT4Free base URLs (OpenAI-compatible) tried in order.
 * text.pollinations.ai is the free endpoint g4f proxies; the g4f.space
 * endpoints need baked "cake credits" or an API key.
 */
export const G4F_BASE_URLS = [
  "https://text.pollinations.ai/openai",
  "https://g4f.space/api/pollinations",
  "https://g4f.space/api/groq",
  "https://g4f.space/v1",
];

/** Parses JSON output from LLM, handling optional markdown code fences */
export function parseJsonFromLlm(raw: string): { titles?: string[]; tags?: string[] } | null {
  try {
    let clean = raw.trim();
    // Strip markdown code fences if present e.g. ```json ... ```
    if (clean.startsWith("```")) {
      clean = clean.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
    }
    const parsed = JSON.parse(clean) as { titles?: unknown; tags?: unknown };
    const titles = Array.isArray(parsed.titles)
      ? (parsed.titles.filter((t) => typeof t === "string" && t.trim()) as string[])
      : [];
    const tags = Array.isArray(parsed.tags)
      ? (parsed.tags
          .filter((t) => typeof t === "string" && t.trim())
          .map((t: string) => t.replace(/^[#\s]+/, "").replace(/\s+/g, "_")) as string[])
      : [];
    return { titles, tags };
  } catch {
    return null;
  }
}

/** Fetches list of models installed in local Ollama */
export async function fetchOllamaModels(endpoint = "http://localhost:11434"): Promise<string[]> {
  try {
    const base = endpoint.replace(/\/+$/, "");
    const res = await fetch(`${base}/api/tags`);
    if (!res.ok) return [];
    const data = (await res.json()) as { models?: Array<{ name?: string }> };
    return (data.models || []).map((m) => m.name).filter((n): n is string => Boolean(n));
  } catch {
    return [];
  }
}

/** Builds prompt for LLM */
function buildPrompt(body: string, existingTopics: string[] = []): string {
  const isHebrew = /[\u0590-\u05FF]/.test(body);
  const sample = body.length > 2500 ? body.slice(0, 2500) + "..." : body;

  if (isHebrew) {
    const topicsContext = existingTopics.length
      ? `\nנושאים קיימים במרחב העבודה של המשתמש: ${existingTopics.slice(0, 20).join(", ")}. העדף להתאים לנושאים אלו במידת הרלוונטיות.`
      : "";

    return `אתה עוזר להצעת כותרות ותגיות לאפליקציית פתקים ורשתות ידע (BrainMash).
נתח את תוכן ההערה הבאה והחזר כותרות ותגיות בעברית בלבד:

--- תוכן ההערה ---
${sample}
--- סוף ההערה ---
${topicsContext}

הוראות:
1. "titles": 1 עד 3 כותרות תמציתיות, טבעיות וברורות בעברית בלבד המתארות את נושא ההערה.
2. "tags": 3 עד 6 תגיות או נושאים מרכזיים בעברית בלבד (מילים או ביטויים קצרים עם קו תחתון, למשל "אדריכלות_מידע", "בינה_מלאכותית", ללא סולמית #).

החזר אך ורק אובייקט JSON תקין במבנה הבא (ללא טקסט מקדים או מסכם):
{
  "titles": ["כותרת 1", "כותרת 2"],
  "tags": ["תגית1", "תגית2"]
}`;
  }

  const topicsContext = existingTopics.length
    ? `Existing topics in the user's workspace: ${existingTopics.slice(0, 20).join(", ")}. Prefer matching these existing topics when relevant.`
    : "";

  return `You are a title and tag suggestion assistant for a personal connected-notes knowledge base app (BrainMash).
Analyze the following note content:

--- NOTE CONTENT START ---
${sample}
--- NOTE CONTENT END ---

${topicsContext}

Provide:
1. "titles": 1 to 3 concise, clear, natural titles (in English).
2. "tags": 3 to 6 high-relevance topics or tags (single words or short phrases with underscores, e.g. "knowledge_base", NO "#" prefix).

Output ONLY a valid JSON object matching this structure:
{
  "titles": ["title 1", "title 2"],
  "tags": ["tag1", "tag2", "tag3"]
}`;
}

/** Calls Google Gemini API and returns the model's raw text */
async function callGemini(
  prompt: string,
  apiKey: string,
  model = "gemini-2.5-flash",
  json = false,
): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(25000),
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        ...(json ? { responseMimeType: "application/json" } : {}),
        temperature: 0.3,
      },
    }),
  });

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`Gemini API error (${res.status}): ${errorText}`);
  }

  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Empty response from Gemini");
  return text;
}

/** Calls Ollama API (local small LLM) and returns the model's raw text */
async function callOllama(
  prompt: string,
  endpoint = "http://localhost:11434",
  model = "llama3.2:3b",
  json = false,
): Promise<string> {
  const base = endpoint.replace(/\/+$/, "");
  const url = `${base}/api/chat`;

  let targetModel = model;
  const availableModels = await fetchOllamaModels(base);
  if (availableModels.length > 0) {
    if (!availableModels.includes(targetModel)) {
      const match = availableModels.find(
        (m) => m === targetModel || m.startsWith(targetModel + ":") || targetModel.startsWith(m + ":"),
      );
      targetModel = match || availableModels[0]!;
    }
  }

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(25000),
    body: JSON.stringify({
      model: targetModel,
      messages: [{ role: "user", content: prompt }],
      stream: false,
      ...(json ? { format: "json" } : {}),
      options: { temperature: 0.3 },
    }),
  });

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`Ollama error (${res.status}): ${errorText}`);
  }

  const data = (await res.json()) as { message?: { content?: string } };
  const content = data.message?.content;
  if (!content) throw new Error("Empty response from Ollama");
  return content;
}

/** Calls OpenAI or an OpenAI-compatible API (Groq, OpenRouter, etc.) and returns raw text */
async function callOpenAi(
  prompt: string,
  apiKey: string,
  endpoint = "https://api.openai.com/v1",
  model = "gpt-4o-mini",
  json = false,
): Promise<string> {
  const base = endpoint.replace(/\/+$/, "");
  const url = `${base}/chat/completions`;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (apiKey) {
    headers["Authorization"] = `Bearer ${apiKey}`;
  }

  const res = await fetch(url, {
    method: "POST",
    headers,
    signal: AbortSignal.timeout(25000),
    body: JSON.stringify({
      model,
      messages: [{ role: "user", content: prompt }],
      ...(json ? { response_format: { type: "json_object" } } : {}),
      temperature: 0.3,
    }),
  });

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`OpenAI API error (${res.status}): ${errorText}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error("Empty response from OpenAI endpoint");
  return content;
}

/**
 * Calls g4f.dev (GPT4Free) — an OpenAI-compatible endpoint that proxies free
 * providers. Tries the user's base URL first, then the known public fallbacks.
 * `response_format` is intentionally omitted: free providers don't support it
 * reliably, so JSON tasks rely on the prompt plus `parseJsonFromLlm`.
 */
async function callG4f(prompt: string, settings: AiSettings): Promise<string> {
  const model = settings.g4fModel?.trim() || "openai";
  const configured = settings.g4fBaseUrl?.trim();
  const bases = [...new Set([configured, ...G4F_BASE_URLS].filter((b): b is string => Boolean(b)))];

  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (settings.g4fApiKey?.trim()) {
    headers["Authorization"] = `Bearer ${settings.g4fApiKey.trim()}`;
  }

  let lastError: unknown;
  for (const rawBase of bases) {
    const base = rawBase.replace(/\/+$/, "");
    try {
      const res = await fetch(`${base}/chat/completions`, {
        method: "POST",
        headers,
        signal: AbortSignal.timeout(30000),
        body: JSON.stringify({
          model,
          messages: [{ role: "user", content: prompt }],
          temperature: 0.3,
        }),
      });

      if (!res.ok) {
        lastError = new Error(`g4f error (${res.status}) at ${base}: ${await res.text()}`);
        continue;
      }

      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const content = data.choices?.[0]?.message?.content;
      if (!content) {
        lastError = new Error(`Empty response from g4f at ${base}`);
        continue;
      }
      return content;
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError instanceof Error ? lastError : new Error("All g4f endpoints failed");
}

/**
 * Runs the configured LLM engine with a raw prompt and returns its text output.
 * Shared by the title/tag suggestions and the teaser/article generators.
 * The "builtin" engine has no LLM and throws.
 */
export async function runLlm(prompt: string, settings: AiSettings, json = false): Promise<string> {
  switch (settings.engine) {
    case "gemini": {
      if (!settings.geminiApiKey?.trim()) throw new Error("Missing Gemini API Key");
      return callGemini(prompt, settings.geminiApiKey, settings.geminiModel, json);
    }
    case "ollama":
      return callOllama(prompt, settings.ollamaEndpoint, settings.ollamaModel, json);
    case "openai":
      return callOpenAi(
        prompt,
        settings.openaiApiKey || "",
        settings.openaiEndpoint,
        settings.openaiModel,
        json,
      );
    case "g4f":
      return callG4f(prompt, settings);
    default:
      throw new Error(`Engine "${settings.engine}" has no LLM`);
  }
}

/** Tests an AI configuration from Settings */
export async function testAiConnection(
  settings: AiSettings,
): Promise<{ ok: boolean; message: string; sampleTitles?: string[]; sampleTags?: string[] }> {
  const testText = `
# ארכיון רשתות ידע ומחשבה מקושרת

הרשת של הערות אינה סתם אוסף מסמכים, אלא כלי לפיתוח רעיונות.
באמצעות קישורים דו-כיווניים ותיוג הקשרי, ניתן לייצר תובנות חדשות שלא היו גלויות במסמך רגיל.
`;

  try {
    if (settings.engine === "builtin") {
      const titles = suggestTitlesOffline(testText);
      const tags = suggestTagsOffline(testText, ["רשתות_ידע", "עיצוב"]);
      return {
        ok: true,
        message: "מנוע מובנה פעיל ומוכן לשימוש (אופליין)",
        sampleTitles: titles,
        sampleTags: tags,
      };
    }

    const messages: Record<Exclude<AiEngine, "builtin">, string> = {
      gemini: "החיבור ל-Gemini הצליח!",
      ollama: "החיבור ל-Ollama הצליח!",
      openai: "החיבור לשרת OpenAI / תואם הצליח!",
      g4f: "החיבור ל-g4f.dev הצליח!",
    };
    if (settings.engine === "gemini" && !settings.geminiApiKey?.trim()) {
      return { ok: false, message: "נא להזין מפתח API של Google Gemini" };
    }

    const raw = await runLlm(buildPrompt(testText, ["רשתות_ידע"]), settings, true);
    const parsed = parseJsonFromLlm(raw);
    return {
      ok: true,
      message: messages[settings.engine],
      sampleTitles: parsed?.titles ?? [],
      sampleTags: parsed?.tags ?? [],
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : String(err),
    };
  }
}

/**
 * Main entry point: Generates suggested titles and tags for a note.
 * If an LLM is configured and fails, it automatically falls back to the built-in offline engine!
 */
export async function generateSuggestions({
  body,
  currentTitle,
  existingTopics = [],
  aiSettings,
}: SuggestionParams): Promise<SuggestionsResult> {
  const engine = aiSettings?.engine || "builtin";

  // If built-in engine or no text, execute fast offline heuristics
  if (engine === "builtin" || !aiSettings) {
    const titles = suggestTitlesOffline(body, currentTitle);
    const tags = suggestTagsOffline(body, existingTopics);
    return { titles, tags, engineUsed: "builtin" };
  }

  // Try LLM with automatic graceful fallback to offline heuristic
  try {
    const raw = await runLlm(buildPrompt(body, existingTopics), aiSettings, true);
    const parsed = parseJsonFromLlm(raw);
    if (!parsed) throw new Error("Failed to parse JSON response from AI engine");

    // If LLM returned empty titles or tags, supplement with offline
    const titles = parsed.titles?.length ? parsed.titles : suggestTitlesOffline(body, currentTitle);
    const tags = parsed.tags?.length ? parsed.tags : suggestTagsOffline(body, existingTopics);

    return { titles, tags, engineUsed: engine };
  } catch (err) {
    // Graceful fallback to offline NLP
    const offlineTitles = suggestTitlesOffline(body, currentTitle);
    const offlineTags = suggestTagsOffline(body, existingTopics);
    const errorMessage = err instanceof Error ? err.message : String(err);

    return {
      titles: offlineTitles,
      tags: offlineTags,
      engineUsed: "builtin",
      fallbackUsed: true,
      error: errorMessage,
    };
  }
}
