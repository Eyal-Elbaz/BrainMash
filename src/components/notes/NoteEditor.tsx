import {
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type Ref,
} from "react";
import { Check, FileText, ImagePlus, ListTree, Loader2, Sparkles, X } from "lucide-react";
import { useDialogs } from "@/components/Dialog";
import { imagesToMarkdown } from "@/lib/attachments";
import type { Strings } from "@/lib/i18n";
import { renderMarkdown } from "@/lib/markdown";
import {
  extractTopics,
  type AiEngine,
  type AiSettings,
  type Draft,
  type Note,
  type Workspace,
} from "@/lib/notes-store";
import {
  generateArticle,
  generateHintsAndTeaser,
  type ArticleLength,
  type ArticleResult,
  type HintsResult,
  type TopicHint,
} from "@/lib/ai-content";
import { generateSuggestions, type SuggestionsResult } from "@/lib/suggestions";
import { cn } from "@/lib/utils";

export type Fields = { title: string; body: string; mainTopic: string | null };

/** The editor's unsaved work, so the app can deal with it before navigating away. */
export type NoteEditorHandle = {
  isDirty: () => boolean;
  getFields: () => Fields;
};

type Props = {
  ref?: Ref<NoteEditorHandle>;
  t: Strings;
  note: Note | null;
  workspaceId: string;
  allNotes: Note[];
  allTopics: string[];
  workspaces?: Workspace[];
  /** An unsaved session restored from the last time the app was open. */
  initialDraft: Draft | null;
  onDraftChange: (draft: Draft | null) => void;
  onSave: (fields: Fields) => void;
  onCancel: () => void;
  /** Whether the preview pane starts open, from the user's preference. */
  initialPreview?: boolean;
  aiSettings?: AiSettings;
};

type Suggestion = {
  label: string;
  insert: string;
  hint?: string;
  kind?: "current-note" | "other-note" | "workspace" | "topic";
};

/** Width of the suggestion list, kept in sync with its `w-80` class. */
const SUGG_WIDTH = 320;
const SUGG_ITEM_HEIGHT = 36;

/** Typography the mirror clone copies from the textarea so the caret lines up. */
const MIRROR_PROPS = [
  "boxSizing",
  "fontFamily",
  "fontSize",
  "fontStyle",
  "fontWeight",
  "letterSpacing",
  "lineHeight",
  "tabSize",
  "textIndent",
  "textTransform",
  "wordSpacing",
  "paddingTop",
  "paddingRight",
  "paddingBottom",
  "paddingLeft",
  "borderTopWidth",
  "borderRightWidth",
  "borderBottomWidth",
  "borderLeftWidth",
] as const;

/**
 * Where the caret sits in the textarea, in viewport coordinates. A hidden clone
 * of the textarea is measured so the suggestion list can float next to the
 * caret instead of being pinned to the bottom of a long document.
 */
function caretPosition(area: HTMLTextAreaElement, mirror: HTMLDivElement) {
  const style = window.getComputedStyle(area);
  const target = mirror.style as unknown as Record<string, string>;
  const source = style as unknown as Record<string, string>;
  for (const prop of MIRROR_PROPS) target[prop] = source[prop] ?? "";
  mirror.style.width = `${area.clientWidth}px`;
  mirror.style.whiteSpace = "pre-wrap";
  mirror.style.overflowWrap = "break-word";
  mirror.style.height = "auto";

  mirror.textContent = area.value.slice(0, area.selectionStart);
  const marker = document.createElement("span");
  marker.textContent = "\u200b";
  mirror.appendChild(marker);

  const rect = area.getBoundingClientRect();
  return {
    left: rect.left + marker.offsetLeft - area.scrollLeft,
    top: rect.top + marker.offsetTop - area.scrollTop,
    lineHeight: Number.parseFloat(style.lineHeight) || 24,
  };
}

export function NoteEditor({
  t,
  note,
  workspaceId,
  allNotes,
  allTopics,
  workspaces,
  initialDraft,
  onDraftChange,
  onSave,
  onCancel,
  initialPreview = true,
  aiSettings,
  ref,
}: Props) {
  const [title, setTitle] = useState(initialDraft?.title ?? note?.title ?? "");
  const [body, setBody] = useState(initialDraft?.body ?? note?.body ?? "");
  const [mainTopic, setMainTopic] = useState<string | null>(
    initialDraft?.mainTopic ?? note?.mainTopic ?? null,
  );
  const [restored] = useState(!!initialDraft);
  const [showPreview, setShowPreview] = useState(initialPreview);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [suggestions, setSuggestions] = useState<SuggestionsResult | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestionNotice, setSuggestionNotice] = useState<string | null>(null);
  const [aiTab, setAiTab] = useState<"suggestions" | "hints" | "article">("suggestions");
  const [isHinting, setIsHinting] = useState(false);
  const [hints, setHints] = useState<HintsResult | null>(null);
  const [hintNotice, setHintNotice] = useState<string | null>(null);
  const [isWriting, setIsWriting] = useState(false);
  const [article, setArticle] = useState<ArticleResult | null>(null);
  const [articleNotice, setArticleNotice] = useState<string | null>(null);
  const [articleTopic, setArticleTopic] = useState("");
  const [articleLength, setArticleLength] = useState<ArticleLength>("medium");
  const [sugg, setSugg] = useState<{ items: Suggestion[]; start: number; index: number } | null>(
    null,
  );
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const imageRef = useRef<HTMLInputElement>(null);
  const mirrorRef = useRef<HTMLDivElement | null>(null);
  const [menuPos, setMenuPos] = useState<{ left: number; top: number } | null>(null);
  const dialogs = useDialogs();

  const topics = useMemo(() => extractTopics(body), [body]);

  // The suggestion list floats beside the caret, so it stays readable in long notes.
  useLayoutEffect(() => {
    const area = areaRef.current;
    if (!sugg || !area) return;
    let mirror = mirrorRef.current;
    if (!mirror) {
      mirror = document.createElement("div");
      mirror.setAttribute("aria-hidden", "true");
      mirror.style.position = "fixed";
      mirror.style.top = "0";
      mirror.style.left = "-9999px";
      mirror.style.visibility = "hidden";
      mirror.style.pointerEvents = "none";
      document.body.appendChild(mirror);
      mirrorRef.current = mirror;
    }
    const caret = caretPosition(area, mirror);
    const height = sugg.items.length * SUGG_ITEM_HEIGHT + 2;
    const below = caret.top + caret.lineHeight + 4;
    const fitsBelow = below + height <= window.innerHeight - 8;
    const top = fitsBelow || caret.top - height - 4 < 8 ? below : caret.top - height - 4;
    const left = Math.min(Math.max(8, caret.left), Math.max(8, window.innerWidth - SUGG_WIDTH - 8));
    setMenuPos({ left, top: Math.max(8, Math.min(top, window.innerHeight - height - 8)) });
  }, [sugg]);

  useEffect(() => () => mirrorRef.current?.remove(), []);

  const dirty = title !== (note?.title ?? "") || body !== (note?.body ?? "");
  const onDraftChangeRef = useRef(onDraftChange);
  onDraftChangeRef.current = onDraftChange;

  // Always holds the newest edits, so the app can read them the instant it needs
  // them rather than waiting for the draft below to be written.
  const editsRef = useRef<{ dirty: boolean; fields: Fields }>({
    dirty,
    fields: { title, body, mainTopic },
  });
  editsRef.current = { dirty, fields: { title, body, mainTopic } };

  useImperativeHandle(
    ref,
    () => ({
      isDirty: () => editsRef.current.dirty,
      getFields: () => editsRef.current.fields,
    }),
    [],
  );

  // Writing in progress is kept as a draft, so closing the app never loses it.
  useEffect(() => {
    const id = setTimeout(() => {
      onDraftChangeRef.current(
        dirty ? { noteId: note?.id ?? null, workspaceId, title, body, mainTopic } : null,
      );
    }, 400);
    return () => clearTimeout(id);
  }, [dirty, title, body, mainTopic, note?.id, workspaceId]);

  const cancel = async () => {
    if (dirty) {
      const discard = await dialogs.confirm({
        title: t.discardTitle,
        body: t.discardChanges,
        confirmLabel: t.discardConfirm,
        cancelLabel: t.keepEditing,
        tone: "danger",
      });
      if (!discard) return;
    }
    onCancel();
  };

  useEffect(() => {
    if (mainTopic && !topics.includes(mainTopic)) setMainTopic(topics[0] ?? null);
    if (!mainTopic && topics.length) setMainTopic(topics[0]!);
  }, [topics, mainTopic]);

  function refreshSuggestions(value: string, caret: number) {
    const before = value.slice(0, caret);
    const m = /([#@])([\p{L}\p{N}_-]*)$/u.exec(before);
    if (!m) return setSugg(null);
    const [, trigger, term] = m as unknown as [string, string, string];
    const q = term.toLowerCase();
    let items: Suggestion[] = [];
    if (trigger === "#") {
      const existing = allTopics.filter((tp) => tp.toLowerCase().includes(q));
      items = existing.slice(0, 8).map((tp) => ({
        label: `#${tp}`,
        insert: `#${tp} `,
        kind: "topic" as const,
      }));
      if (term && !allTopics.some((tp) => tp.toLowerCase() === q)) {
        items.unshift({ label: `#${term} +`, insert: `#${term} `, kind: "topic" });
      }
    } else {
      // 1. Current workspace notes
      const currentNotes: Suggestion[] = allNotes
        .filter((n) => n.id !== note?.id && n.title.toLowerCase().includes(q))
        .map((n) => ({
          label: n.title,
          insert: `@[${n.title}](note:${n.id}) `,
          kind: "current-note" as const,
        }));

      // 2. Notes from other workspaces
      const otherNotes: Suggestion[] = [];
      if (workspaces) {
        for (const ws of workspaces) {
          if (ws.id === workspaceId) continue;
          for (const n of ws.notes) {
            if (n.id !== note?.id && n.title.toLowerCase().includes(q)) {
              otherNotes.push({
                label: n.title,
                insert: `@[${n.title}](note:${n.id}) `,
                hint: ws.name,
                kind: "other-note" as const,
              });
            }
          }
        }
      }

      // 3. Workspaces themselves
      const wsSuggestions: Suggestion[] = [];
      if (workspaces) {
        for (const ws of workspaces) {
          if (ws.name.toLowerCase().includes(q)) {
            wsSuggestions.push({
              label: ws.name,
              insert: `@[${ws.name}](workspace:${ws.id}) `,
              hint: t.workspaceBadge,
              kind: "workspace" as const,
            });
          }
        }
      }

      items = [
        ...currentNotes.slice(0, 5),
        ...otherNotes.slice(0, 5),
        ...wsSuggestions.slice(0, 3),
      ].slice(0, 10);
    }
    setSugg(items.length ? { items, start: caret - m[0].length, index: 0 } : null);
  }

  function applySuggestion(s: Suggestion) {
    const area = areaRef.current;
    if (!area || !sugg) return;
    const caret = area.selectionStart;
    const next = body.slice(0, sugg.start) + s.insert + body.slice(caret);
    setBody(next);
    setSugg(null);
    requestAnimationFrame(() => {
      const pos = sugg.start + s.insert.length;
      area.focus();
      area.setSelectionRange(pos, pos);
    });
  }

  function wrap(prefix: string, suffix = prefix) {
    const area = areaRef.current;
    if (!area) return;
    const { selectionStart: s, selectionEnd: e } = area;
    const selected = body.slice(s, e) || "";
    const next = body.slice(0, s) + prefix + selected + suffix + body.slice(e);
    setBody(next);
    requestAnimationFrame(() => {
      area.focus();
      area.setSelectionRange(s + prefix.length, s + prefix.length + selected.length);
    });
  }

  function linePrefix(prefix: string) {
    const area = areaRef.current;
    if (!area) return;
    const s = area.selectionStart;
    const lineStart = body.lastIndexOf("\n", s - 1) + 1;
    const next = body.slice(0, lineStart) + prefix + body.slice(lineStart);
    setBody(next);
    requestAnimationFrame(() => {
      area.focus();
      area.setSelectionRange(s + prefix.length, s + prefix.length);
    });
  }

  /** Drops a block (an image, say) in at the caret, on its own line. */
  function insertAtCursor(snippet: string) {
    if (!snippet) return;
    const area = areaRef.current;
    const start = area?.selectionStart ?? body.length;
    const end = area?.selectionEnd ?? body.length;
    const before = body.slice(0, start);
    const insert = `${before && !before.endsWith("\n") ? "\n" : ""}${snippet}\n`;
    setBody(before + insert + body.slice(end));
    requestAnimationFrame(() => {
      const pos = start + insert.length;
      area?.focus();
      area?.setSelectionRange(pos, pos);
    });
  }

  async function addImages(files: File[]) {
    const snippet = await imagesToMarkdown(files);
    if (snippet) insertAtCursor(snippet);
  }

  async function handleGenerateSuggestions() {
    if (!body.trim() || body.trim().length < 5) {
      setSuggestionNotice(t.noContentForSuggestions);
      setShowSuggestions(true);
      setAiTab("suggestions");
      return;
    }
    setIsSuggesting(true);
    setSuggestionNotice(null);
    setShowSuggestions(true);
    setAiTab("suggestions");
    try {
      const res = await generateSuggestions({
        body,
        currentTitle: title,
        existingTopics: allTopics,
        aiSettings,
      });
      setSuggestions(res);
      setShowSuggestions(true);
      if (res.fallbackUsed) {
        setSuggestionNotice(t.aiFallbackNotice);
      }
    } catch (err) {
      setSuggestionNotice(err instanceof Error ? err.message : String(err));
      setShowSuggestions(true);
    } finally {
      setIsSuggesting(false);
    }
  }

  function applyTitle(candTitle: string) {
    setTitle(candTitle);
  }

  function applyTag(tag: string) {
    const clean = tag.replace(/^[#_\-]+|[#_\-]+$/g, "");
    if (!clean) return;
    if (!topics.includes(clean)) {
      const hasTrailingNewline = body.endsWith("\n");
      const separator = !body.trim() ? "" : hasTrailingNewline ? (body.endsWith("\n\n") ? "" : "\n") : "\n\n";
      setBody((prev) => `${prev}${separator}#${clean}`);
    }
    if (!mainTopic) {
      setMainTopic(clean);
    }
  }

  function applyAllTags() {
    if (!suggestions?.tags.length) return;
    const newTags = suggestions.tags.filter((tag) => !topics.includes(tag));
    if (!newTags.length) return;
    const formatted = newTags.map((tag) => `#${tag}`).join(" ");
    const hasTrailingNewline = body.endsWith("\n");
    const separator = !body.trim() ? "" : hasTrailingNewline ? (body.endsWith("\n\n") ? "" : "\n") : "\n\n";
    setBody((prev) => `${prev}${separator}${formatted}`);
    if (!mainTopic && newTags[0]) {
      setMainTopic(newTags[0]);
    }
  }

  async function handleGenerateHints() {
    setShowSuggestions(true);
    setAiTab("hints");
    if (!body.trim() || body.trim().length < 5) {
      setHintNotice(t.noContentForSuggestions);
      return;
    }
    setIsHinting(true);
    setHintNotice(null);
    try {
      const res = await generateHintsAndTeaser({
        body,
        currentTitle: title,
        existingTopics: allTopics,
        aiSettings,
      });
      setHints(res);
      if (res.fallbackUsed) setHintNotice(t.aiFallbackNotice);
    } catch (err) {
      setHintNotice(err instanceof Error ? err.message : String(err));
    } finally {
      setIsHinting(false);
    }
  }

  async function handleGenerateArticle(topicArg?: string, useHints?: TopicHint[]) {
    setShowSuggestions(true);
    setAiTab("article");
    if (!body.trim() && !(topicArg ?? articleTopic).trim() && !title.trim() && !topics.length) {
      setArticleNotice(t.noContentForArticle);
      return;
    }
    const topic = (topicArg ?? articleTopic).trim() || title.trim() || topics[0] || "";
    setIsWriting(true);
    setArticleNotice(null);
    try {
      const res = await generateArticle({
        topic,
        hints: useHints ?? hints?.hints,
        currentTitle: title,
        currentBody: body,
        length: articleLength,
        aiSettings,
      });
      setArticle(res);
      if (res.fallbackUsed) setArticleNotice(t.aiFallbackNotice);
    } catch (err) {
      setArticleNotice(err instanceof Error ? err.message : String(err));
    } finally {
      setIsWriting(false);
    }
  }

  function insertTeaser() {
    if (!hints?.teaser) return;
    insertAtCursor(
      hints.teaser
        .split("\n")
        .map((line) => `> ${line}`)
        .join("\n"),
    );
  }

  function insertHint(hint: TopicHint) {
    insertAtCursor(`- ${hint.title}${hint.hint ? ` — ${hint.hint}` : ""}`);
  }

  function insertAllHints() {
    if (!hints?.hints.length) return;
    insertAtCursor(
      hints.hints.map((h) => `- ${h.title}${h.hint ? ` — ${h.hint}` : ""}`).join("\n"),
    );
  }

  const imageFiles = (list: FileList | File[] | null | undefined) =>
    [...(list ?? [])].filter((file) => file.type.startsWith("image/"));

  const tools: { label: string; title: string; run: () => void }[] = [
    { label: "B", title: t.bold, run: () => wrap("**") },
    { label: "I", title: t.italic, run: () => wrap("*") },
    { label: "H", title: t.heading, run: () => linePrefix("## ") },
    { label: "•", title: t.list, run: () => linePrefix("- ") },
    { label: "❝", title: t.quote, run: () => linePrefix("> ") },
    { label: "‹›", title: t.code, run: () => wrap("`") },
    { label: "#", title: t.topicsLabel, run: () => wrap("#", "") },
    { label: "@", title: t.link, run: () => wrap("@", "") },
  ];

  const engineLabel = (engine: AiEngine) =>
    engine === "gemini"
      ? "Gemini Flash"
      : engine === "ollama"
        ? "Ollama (Local)"
        : engine === "openai"
          ? "OpenAI"
          : engine === "g4f"
            ? "g4f.dev"
            : "מובנה (Offline)";

  const activeEngine =
    aiTab === "suggestions"
      ? suggestions?.engineUsed
      : aiTab === "hints"
        ? hints?.engineUsed
        : article?.engineUsed;

  const aiTabs = [
    { id: "suggestions" as const, label: t.aiTabSuggestions, Icon: Sparkles },
    { id: "hints" as const, label: t.aiTabHints, Icon: ListTree },
    { id: "article" as const, label: t.aiTabArticle, Icon: FileText },
  ];

  return (
    <div className="mx-auto w-full px-12 py-16" style={{ maxWidth: "var(--note-editor-width)" }}>
      <div className="mb-8 flex items-center gap-2">
        <button
          type="button"
          onClick={() => onSave({ title: title.trim() || t.titlePlaceholder, body, mainTopic })}
          className="rounded-sm bg-accent px-4 py-1.5 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent/90"
        >
          {t.save}
        </button>
        <button
          type="button"
          onClick={cancel}
          className="rounded-sm px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-foreground/5"
        >
          {t.cancel}
        </button>
        {restored && (
          <span className="ms-2 rounded-sm bg-accent/8 px-2 py-1 text-[11px] text-accent">
            {t.draftRestored}
          </span>
        )}
        <button
          type="button"
          onClick={() => setShowPreview((v) => !v)}
          className="ms-auto rounded-sm px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-foreground/5"
        >
          {showPreview ? t.write : t.preview}
        </button>
      </div>

      <div className="relative mb-6">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t.titlePlaceholder}
          className="w-full bg-transparent font-serif text-4xl leading-tight font-medium outline-none placeholder:text-muted-foreground/40 pe-10"
        />
        {(!title.trim() || isSuggesting) && (
          <button
            type="button"
            title={t.suggestTitleAndTags}
            aria-label={t.suggestTitleAndTags}
            disabled={isSuggesting}
            onClick={handleGenerateSuggestions}
            className="absolute end-1 top-1/2 -translate-y-1/2 p-2 text-muted-foreground/40 transition-colors hover:text-accent"
          >
            {isSuggesting ? (
              <Loader2 className="size-5 animate-spin text-accent" />
            ) : (
              <Sparkles className="size-5" />
            )}
          </button>
        )}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-1 border-y border-border py-2">
        {tools.map((tool) => (
          <button
            key={tool.label}
            type="button"
            title={tool.title}
            onClick={tool.run}
            className="flex size-8 items-center justify-center rounded-sm text-sm text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-accent"
          >
            {tool.label}
          </button>
        ))}
        <button
          type="button"
          title={t.insertImage}
          aria-label={t.insertImage}
          onClick={() => imageRef.current?.click()}
          className="flex size-8 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-accent"
        >
          <ImagePlus className="size-4" />
        </button>
        <input
          ref={imageRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(event) => {
            const files = imageFiles(event.target.files);
            event.target.value = "";
            void addImages(files);
          }}
        />

        <div className="mx-1 h-4 w-px bg-border" />

        <button
          type="button"
          title={t.suggestTitleAndTags}
          aria-label={t.suggestTitleAndTags}
          disabled={isSuggesting}
          onClick={handleGenerateSuggestions}
          className={cn(
            "flex items-center gap-1.5 rounded-sm px-2.5 py-1 text-xs font-medium transition-colors",
            isSuggesting
              ? "bg-accent/15 text-accent animate-pulse"
              : "bg-foreground/5 text-muted-foreground hover:bg-foreground/10 hover:text-accent",
          )}
        >
          {isSuggesting ? (
            <Loader2 className="size-3.5 animate-spin text-accent" />
          ) : (
            <Sparkles className="size-3.5 text-accent" />
          )}
          <span>{isSuggesting ? t.suggesting : t.suggestTitleAndTags}</span>
        </button>

        <button
          type="button"
          title={t.generateHints}
          aria-label={t.generateHints}
          disabled={isHinting}
          onClick={handleGenerateHints}
          className={cn(
            "flex items-center gap-1.5 rounded-sm px-2.5 py-1 text-xs font-medium transition-colors",
            isHinting
              ? "bg-accent/15 text-accent animate-pulse"
              : "bg-foreground/5 text-muted-foreground hover:bg-foreground/10 hover:text-accent",
          )}
        >
          {isHinting ? (
            <Loader2 className="size-3.5 animate-spin text-accent" />
          ) : (
            <ListTree className="size-3.5 text-accent" />
          )}
          <span>{isHinting ? t.generating : t.generateHints}</span>
        </button>

        <button
          type="button"
          title={t.draftArticle}
          aria-label={t.draftArticle}
          disabled={isWriting}
          onClick={() => handleGenerateArticle()}
          className={cn(
            "flex items-center gap-1.5 rounded-sm px-2.5 py-1 text-xs font-medium transition-colors",
            isWriting
              ? "bg-accent/15 text-accent animate-pulse"
              : "bg-foreground/5 text-muted-foreground hover:bg-foreground/10 hover:text-accent",
          )}
        >
          {isWriting ? (
            <Loader2 className="size-3.5 animate-spin text-accent" />
          ) : (
            <FileText className="size-3.5 text-accent" />
          )}
          <span>{isWriting ? t.drafting : t.draftArticle}</span>
        </button>

        {topics.length > 0 && (
          <div className="ms-auto flex items-center gap-2">
            <span className="label-caps">{t.mainTopic}</span>
            <select
              value={mainTopic ?? ""}
              onChange={(e) => setMainTopic(e.target.value || null)}
              className="rounded-sm bg-foreground/5 px-2 py-1 text-xs outline-none focus:ring-1 focus:ring-ring"
            >
              {topics.map((tp) => (
                <option key={tp} value={tp}>
                  #{tp}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {showSuggestions && (
        <div className="mb-6 rounded-md border border-border bg-card p-4 shadow-lift transition-all">
          <div className="mb-3 flex items-center justify-between gap-3 border-b border-border/60 pb-2">
            <div className="flex items-center gap-1">
              {aiTabs.map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setAiTab(id)}
                  className={cn(
                    "flex items-center gap-1.5 rounded-sm px-2.5 py-1 text-xs font-medium transition-colors",
                    aiTab === id
                      ? "bg-accent/15 text-accent"
                      : "text-muted-foreground hover:bg-foreground/5 hover:text-foreground",
                  )}
                >
                  <Icon className="size-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              {activeEngine && (
                <span className="rounded-sm bg-foreground/5 px-2 py-0.5 text-[10px] text-muted-foreground">
                  {engineLabel(activeEngine)}
                </span>
              )}
              <button
                type="button"
                title={t.closeSuggestions}
                aria-label={t.closeSuggestions}
                onClick={() => setShowSuggestions(false)}
                className="rounded-sm p-1 text-muted-foreground/70 transition-colors hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>

          {aiTab === "suggestions" && (
            <>
              {suggestionNotice && (
                <div className="mb-3 rounded-sm bg-foreground/5 px-3 py-2 text-xs text-muted-foreground">
                  {suggestionNotice}
                </div>
              )}

              {suggestions && (
                <div className="space-y-3">
                  {suggestions.titles.length > 0 && (
                    <div>
                      <div className="label-caps mb-1.5">{t.suggestedTitles}</div>
                      <div className="flex flex-wrap gap-1.5">
                        {suggestions.titles.map((candTitle) => {
                          const isCurrent = title.trim() === candTitle;
                          return (
                            <button
                              key={candTitle}
                              type="button"
                              onClick={() => applyTitle(candTitle)}
                              className={cn(
                                "flex items-center gap-1.5 rounded-sm px-2.5 py-1 text-xs transition-colors",
                                isCurrent
                                  ? "bg-accent/15 text-accent font-medium ring-1 ring-accent/30"
                                  : "bg-foreground/5 text-foreground hover:bg-foreground/10",
                              )}
                            >
                              {isCurrent && <Check className="size-3 text-accent" />}
                              <span>{candTitle}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {suggestions.tags.length > 0 && (
                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <div className="label-caps">{t.suggestedTags}</div>
                        {suggestions.tags.some((tg) => !topics.includes(tg)) && (
                          <button
                            type="button"
                            onClick={applyAllTags}
                            className="text-[11px] font-medium text-accent hover:underline"
                          >
                            {t.addAllTags}
                          </button>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {suggestions.tags.map((tag) => {
                          const inNote = topics.includes(tag);
                          return (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => applyTag(tag)}
                              className={cn(
                                "flex items-center gap-1 rounded-sm px-2 py-0.5 text-xs transition-colors",
                                inNote
                                  ? "bg-foreground/10 text-muted-foreground cursor-default"
                                  : "bg-foreground/5 text-foreground hover:bg-accent/10 hover:text-accent",
                              )}
                            >
                              {inNote ? (
                                <Check className="size-3 text-muted-foreground" />
                              ) : (
                                <span>+</span>
                              )}
                              <span>#{tag}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {aiTab === "hints" && (
            <>
              {hintNotice && (
                <div className="mb-3 rounded-sm bg-foreground/5 px-3 py-2 text-xs text-muted-foreground">
                  {hintNotice}
                </div>
              )}

              {hints ? (
                <div className="space-y-3">
                  {hints.teaser && (
                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <div className="label-caps">{t.teaserLabel}</div>
                        <button
                          type="button"
                          onClick={insertTeaser}
                          className="text-[11px] font-medium text-accent hover:underline"
                        >
                          {t.insertTeaser}
                        </button>
                      </div>
                      <p className="rounded-sm bg-foreground/5 px-3 py-2 text-sm leading-relaxed text-foreground">
                        {hints.teaser}
                      </p>
                    </div>
                  )}

                  {hints.hints.length > 0 && (
                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <div className="label-caps">{t.topicHints}</div>
                        <button
                          type="button"
                          onClick={insertAllHints}
                          className="text-[11px] font-medium text-accent hover:underline"
                        >
                          {t.insertAllHints}
                        </button>
                      </div>
                      <div className="flex flex-col gap-1.5">
                        {hints.hints.map((hint) => (
                          <button
                            key={hint.title}
                            type="button"
                            onClick={() => insertHint(hint)}
                            className="flex items-start gap-1.5 rounded-sm bg-foreground/5 px-2.5 py-1.5 text-start text-xs text-foreground transition-colors hover:bg-accent/10 hover:text-accent"
                          >
                            <span className="mt-px">+</span>
                            <span>
                              <span className="font-medium">{hint.title}</span>
                              {hint.hint && (
                                <span className="text-muted-foreground"> — {hint.hint}</span>
                              )}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={isWriting}
                    onClick={() => handleGenerateArticle(undefined, hints.hints)}
                    className="flex items-center gap-1.5 rounded-sm bg-accent px-3 py-1.5 text-xs font-medium text-accent-foreground transition-colors hover:bg-accent/90 disabled:opacity-60"
                  >
                    {isWriting ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <FileText className="size-3.5" />
                    )}
                    <span>{t.draftFromHints}</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={isHinting}
                  onClick={handleGenerateHints}
                  className="flex items-center gap-1.5 rounded-sm bg-accent px-3 py-1.5 text-xs font-medium text-accent-foreground transition-colors hover:bg-accent/90 disabled:opacity-60"
                >
                  {isHinting ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="size-3.5" />
                  )}
                  <span>{isHinting ? t.generating : t.generateHints}</span>
                </button>
              )}
            </>
          )}

          {aiTab === "article" && (
            <>
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <input
                  value={articleTopic}
                  onChange={(e) => setArticleTopic(e.target.value)}
                  placeholder={title.trim() || t.articleTopic}
                  className="min-w-0 flex-1 rounded-sm bg-foreground/5 px-2.5 py-1.5 text-xs outline-none focus:ring-1 focus:ring-ring"
                />
                <div className="flex items-center gap-1">
                  {(["short", "medium", "long"] as const).map((len) => (
                    <button
                      key={len}
                      type="button"
                      onClick={() => setArticleLength(len)}
                      className={cn(
                        "rounded-sm px-2 py-1 text-xs transition-colors",
                        articleLength === len
                          ? "bg-accent/15 text-accent"
                          : "text-muted-foreground hover:bg-foreground/5",
                      )}
                    >
                      {len === "short"
                        ? t.lengthShort
                        : len === "medium"
                          ? t.lengthMedium
                          : t.lengthLong}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={isWriting}
                  onClick={() => handleGenerateArticle()}
                  className="flex items-center gap-1.5 rounded-sm bg-accent px-3 py-1.5 text-xs font-medium text-accent-foreground transition-colors hover:bg-accent/90 disabled:opacity-60"
                >
                  {isWriting ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="size-3.5" />
                  )}
                  <span>{isWriting ? t.drafting : t.draftArticle}</span>
                </button>
              </div>

              {articleNotice && (
                <div className="mb-3 rounded-sm bg-foreground/5 px-3 py-2 text-xs text-muted-foreground">
                  {articleNotice}
                </div>
              )}

              {article && (
                <div className="space-y-2">
                  <pre className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-sm bg-foreground/5 p-3 text-xs leading-relaxed text-foreground">
                    {article.markdown}
                  </pre>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => insertAtCursor(article.markdown)}
                      className="rounded-sm bg-accent px-3 py-1.5 text-xs font-medium text-accent-foreground transition-colors hover:bg-accent/90"
                    >
                      {t.insertAtCursorLabel}
                    </button>
                    <button
                      type="button"
                      onClick={() => setBody(article.markdown)}
                      className="rounded-sm px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground"
                    >
                      {t.replaceBody}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      <div className={`grid gap-8 ${showPreview ? "lg:grid-cols-2" : "grid-cols-1"}`}>
        <div className="relative">
          <textarea
            ref={areaRef}
            value={body}
            placeholder={t.bodyPlaceholder}
            onChange={(e) => {
              setBody(e.target.value);
              refreshSuggestions(e.target.value, e.target.selectionStart);
            }}
            onClick={(e) => refreshSuggestions(body, e.currentTarget.selectionStart)}
            onBlur={() => setTimeout(() => setSugg(null), 120)}
            onPaste={(e) => {
              const files = imageFiles(e.clipboardData?.files);
              if (!files.length) return;
              e.preventDefault();
              void addImages(files);
            }}
            onDragOver={(e) => {
              if (e.dataTransfer?.types.includes("Files")) e.preventDefault();
            }}
            onDrop={(e) => {
              const files = imageFiles(e.dataTransfer?.files);
              if (!files.length) return;
              e.preventDefault();
              void addImages(files);
            }}
            onKeyDown={(e) => {
              if (!sugg) return;
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                setSugg({
                  ...sugg,
                  index:
                    (sugg.index + (e.key === "ArrowDown" ? 1 : sugg.items.length - 1)) %
                    sugg.items.length,
                });
              } else if (e.key === "Enter" || e.key === "Tab") {
                e.preventDefault();
                applySuggestion(sugg.items[sugg.index]!);
              } else if (e.key === "Escape") {
                setSugg(null);
              }
            }}
            className="min-h-[52vh] w-full resize-none bg-transparent font-sans text-base leading-relaxed outline-none placeholder:text-muted-foreground/50"
          />
          {sugg && (
            <ul
              style={{ left: menuPos?.left, top: menuPos?.top }}
              className="fixed z-50 max-h-72 w-80 overflow-y-auto rounded-sm bg-card shadow-lift ring-1 ring-border"
            >
              {sugg.items.map((s, i) => (
                <li key={s.insert}>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      applySuggestion(s);
                    }}
                    className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-start text-sm transition-colors ${
                      i === sugg.index ? "bg-accent/8 text-accent" : "hover:bg-foreground/5"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      {s.kind === "workspace" && (
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.75"
                          className="size-3.5 shrink-0 text-muted-foreground"
                          aria-hidden="true"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M2.25 12.75V12A2.25 2.25 0 0 1 4.5 9.75h15A2.25 2.25 0 0 1 21.75 12v.75m-8.69-6.44-2.12-2.12a1.5 1.5 0 0 0-1.061-.44H4.5A2.25 2.25 0 0 0 2.25 6v12a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9a2.25 2.25 0 0 0-2.25-2.25h-5.379a1.5 1.5 0 0 1-1.06-.44Z"
                          />
                        </svg>
                      )}
                      <span className="truncate">{s.label}</span>
                    </div>
                    {s.hint && (
                      <span className="shrink-0 text-[11px] font-normal text-muted-foreground/75">
                        {s.hint}
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {showPreview && (
          <div className="note-prose max-h-[calc(100vh-10rem)] space-y-5 overflow-y-auto overscroll-contain border-border border-s ps-8 pe-3 font-serif lg:sticky lg:top-6">
            {renderMarkdown(body)}
          </div>
        )}
      </div>
    </div>
  );
}
