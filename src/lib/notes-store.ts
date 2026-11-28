import { useCallback, useEffect, useRef, useState } from "react";
import type { Lang } from "./i18n";
import {
  loadSaved,
  persistState,
  persistStateSync,
  type StorageDelta,
  type StoredNote,
} from "./storage";

export type Comment = {
  id: string;
  text: string;
  createdAt: number;
  editedAt?: number;
};

export type Note = {
  id: string;
  title: string;
  body: string;
  mainTopic: string | null;
  createdAt: number;
  updatedAt: number;
  comments: Comment[];
};

export type Workspace = {
  id: string;
  name: string;
  notes: Note[];
};

/** An unsaved editor session, kept so closing the app never loses writing. */
export type Draft = {
  noteId: string | null;
  workspaceId: string;
  title: string;
  body: string;
  mainTopic: string | null;
};

/** Interface choices that should be the same next time the app opens. */
export type UiState = {
  workspaceSidebarCollapsed: boolean;
  notesSidebarCollapsed: boolean;
  activeNoteId: string | null;
};

export type Theme = "system" | "light" | "dark";

export type TextSize = "compact" | "regular" | "large";

/** How wide the note column (and the editor) is laid out. */
export type NoteWidth = "narrow" | "normal" | "wide" | "custom";

export type AiEngine = "builtin" | "ollama" | "gemini" | "openai" | "g4f";

export type AiSettings = {
  engine: AiEngine;
  geminiApiKey?: string;
  geminiModel?: string;
  ollamaEndpoint?: string;
  ollamaModel?: string;
  openaiApiKey?: string;
  openaiEndpoint?: string;
  openaiModel?: string;
  g4fBaseUrl?: string;
  g4fApiKey?: string;
  g4fModel?: string;
};

export const DEFAULT_AI_SETTINGS: AiSettings = {
  engine: "ollama",
  geminiModel: "gemini-2.5-flash",
  ollamaEndpoint: "http://localhost:11434",
  ollamaModel: "gemma2:2b",
  openaiEndpoint: "https://api.openai.com/v1",
  openaiModel: "gpt-4o-mini",
  g4fBaseUrl: "https://text.pollinations.ai/openai",
  g4fApiKey: "",
  g4fModel: "openai",
};

/** Interface preferences. Defaults reproduce the app's original behaviour. */
export type Prefs = {
  textSize: TextSize;
  noteWidth: NoteWidth;
  /** Reading width in characters, used when `noteWidth` is "custom". */
  noteWidthCustom: number;
  editorPreview: boolean;
  confirmDelete: boolean;
  ai: AiSettings;
};

export const DEFAULT_PREFS: Prefs = {
  textSize: "regular",
  noteWidth: "normal",
  noteWidthCustom: 78,
  editorPreview: true,
  confirmDelete: true,
  ai: { ...DEFAULT_AI_SETTINGS },
};

export type AppState = {
  lang: Lang;
  theme?: Theme;
  prefs: Prefs;
  workspaces: Workspace[];
  currentWorkspaceId: string;
  draft?: Draft | null;
  ui?: UiState;
};

export type SaveStatus = "saved" | "saving" | "error";

export const uid = () => Math.random().toString(36).slice(2, 10);

export function extractTopics(body: string): string[] {
  const out: string[] = [];
  const re = /(^|[\s([{־-])#([\p{L}\p{N}_-]{1,40})/gu;
  let m: RegExpExecArray | null;
  while ((m = re.exec(body))) {
    const t = m[2]!;
    if (!out.includes(t)) out.push(t);
  }
  return out;
}

export function orderedTopics(note: Note): string[] {
  const topics = extractTopics(note.body);
  if (note.mainTopic && topics.includes(note.mainTopic)) {
    return [note.mainTopic, ...topics.filter((t) => t !== note.mainTopic)];
  }
  return topics;
}

/** Mentions are stored as @[Title](note:ID) */
export function extractMentions(body: string): string[] {
  const out: string[] = [];
  const re = /@\[[^\]]*\]\(note:([a-z0-9]+)\)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(body))) if (!out.includes(m[1]!)) out.push(m[1]!);
  return out;
}

/** Workspace links are stored as @[Title](workspace:ID) */
export function extractWorkspaceMentions(body: string): string[] {
  const out: string[] = [];
  const re = /@\[[^\]]*\]\(workspace:([a-z0-9]+)\)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(body))) if (!out.includes(m[1]!)) out.push(m[1]!);
  return out;
}

export function plainText(body: string): string {
  return body
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/@\[([^\]]*)\]\((?:note|workspace):[a-z0-9]+\)/gi, "$1")
    .replace(/[*_`>#-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function wordCount(body: string): number {
  const t = plainText(body);
  return t ? t.split(/\s+/).length : 0;
}

function seed(lang: Lang): AppState {
  const now = Date.now();
  const a = uid();
  const b = uid();
  const c = uid();
  const he = lang === "he";
  const notes: Note[] = he
    ? [
        {
          id: a,
          title: "הערות על האסתטיקה של הדיוק",
          body: `הכלים בהם אנו משתמשים לכתיבה אינם ניטרליים. ממשק שמעודד היררכיה שטוחה מכתיב סגנון חשיבה שונה ממסמך ליניארי ארוך.\n\n> הסדר אינו מטרה כשלעצמה, אלא התשתית שעליה יכול הדמיון לנוע בחופשיות.\n\n## מבנה ה-Zettelkasten המודרני\n\n- קישור דו-כיווני\n- אטומיות של כל הערה\n- תיוג מבוסס הקשר\n\nראו גם @[מבנה הארכיון האישי](note:${b}).\n\n#אדריכלות_מידע #עיצוב #מחשבה`,
          mainTopic: "אדריכלות_מידע",
          createdAt: now - 8e7,
          updatedAt: now - 6e6,
          comments: [
            {
              id: uid(),
              text: "כדאי לחזור לכאן אחרי שאסיים את ההערה על מבנה הארכיון.",
              createdAt: now - 3e6,
            },
          ],
        },
        {
          id: b,
          title: "מבנה הארכיון האישי: בין סדר לכאוס",
          body: `דיון על המתח שבין קטלוג קפדני לבין הגילוי המקרי של רעיונות בתוך המערכת.\n\nהמסקנה הזמנית: עדיף מעט מבנה קבוע והרבה קישורים. בהמשך ל@[הערות על האסתטיקה של הדיוק](note:${a}).\n\n#מתודולוגיה #אדריכלות_מידע`,
          mainTopic: "מתודולוגיה",
          createdAt: now - 12e7,
          updatedAt: now - 4e7,
          comments: [],
        },
        {
          id: c,
          title: "לקראת אונטולוגיה של רשתות ידע",
          body: `מבט השוואתי בין גישות שונות לקישוריות בין יחידות תוכן קטנות.\n\n1. תגיות\n2. תיקיות\n3. קישורים\n\n#תיאוריה #מחשבה`,
          mainTopic: "תיאוריה",
          createdAt: now - 2e8,
          updatedAt: now - 1e8,
          comments: [],
        },
      ]
    : [];
  return {
    lang,
    prefs: { ...DEFAULT_PREFS },
    currentWorkspaceId: "w1",
    workspaces: [{ id: "w1", name: he ? "ארכיון מחקר" : "Research archive", notes }],
  };
}

/** Fills in anything missing from data saved by older versions. */
export function normalizeState(raw: unknown): AppState | null {
  const r = raw as Partial<AppState> | null;
  if (!r || !Array.isArray(r.workspaces) || !r.workspaces.length) return null;
  const now = Date.now();
  const workspaces: Workspace[] = r.workspaces.map((w) => ({
    id: String(w.id),
    name: typeof w.name === "string" ? w.name : "Workspace",
    notes: (Array.isArray(w.notes) ? w.notes : []).map((n) => ({
      id: String(n.id),
      title: typeof n.title === "string" ? n.title : "",
      body: typeof n.body === "string" ? n.body : "",
      mainTopic: typeof n.mainTopic === "string" ? n.mainTopic : null,
      createdAt: typeof n.createdAt === "number" ? n.createdAt : now,
      updatedAt: typeof n.updatedAt === "number" ? n.updatedAt : now,
      comments: normalizeComments((n as Partial<Note>).comments),
    })),
  }));
  const currentWorkspaceId = workspaces.some((w) => w.id === r.currentWorkspaceId)
    ? r.currentWorkspaceId!
    : workspaces[0]!.id;
  return {
    lang: r.lang === "en" ? "en" : "he",
    theme: r.theme === "light" || r.theme === "dark" ? r.theme : "system",
    prefs: normalizePrefs(r.prefs),
    workspaces,
    currentWorkspaceId,
    draft: r.draft && typeof r.draft.body === "string" ? r.draft : null,
    ui: {
      workspaceSidebarCollapsed: !!r.ui?.workspaceSidebarCollapsed,
      notesSidebarCollapsed: !!r.ui?.notesSidebarCollapsed,
      activeNoteId: typeof r.ui?.activeNoteId === "string" ? r.ui.activeNoteId : null,
    },
  };
}

/** Keeps preferences valid even when the saved file is old, partial or hand-edited. */
export function normalizePrefs(raw: unknown): Prefs {
  const p = (raw ?? {}) as Partial<Prefs>;
  const custom = typeof p.noteWidthCustom === "number" ? p.noteWidthCustom : NaN;
  const rawAi = (p.ai ?? {}) as Partial<AiSettings>;
  const validEngines: AiEngine[] = ["builtin", "ollama", "gemini", "openai", "g4f"];
  const engine = validEngines.includes(rawAi.engine as AiEngine)
    ? (rawAi.engine as AiEngine)
    : "builtin";

  return {
    textSize: p.textSize === "compact" || p.textSize === "large" ? p.textSize : "regular",
    noteWidth:
      p.noteWidth === "narrow" || p.noteWidth === "wide" || p.noteWidth === "custom"
        ? p.noteWidth
        : "normal",
    noteWidthCustom: Number.isFinite(custom)
      ? Math.min(140, Math.max(48, Math.round(custom)))
      : DEFAULT_PREFS.noteWidthCustom,
    editorPreview: p.editorPreview !== false,
    confirmDelete: p.confirmDelete !== false,
    ai: {
      engine,
      geminiApiKey: typeof rawAi.geminiApiKey === "string" ? rawAi.geminiApiKey : "",
      geminiModel:
        typeof rawAi.geminiModel === "string" && rawAi.geminiModel
          ? rawAi.geminiModel
          : "gemini-2.5-flash",
      ollamaEndpoint:
        typeof rawAi.ollamaEndpoint === "string" && rawAi.ollamaEndpoint
          ? rawAi.ollamaEndpoint
          : "http://localhost:11434",
      ollamaModel:
        typeof rawAi.ollamaModel === "string" && rawAi.ollamaModel
          ? rawAi.ollamaModel
          : "gemma2:2b",
      openaiApiKey: typeof rawAi.openaiApiKey === "string" ? rawAi.openaiApiKey : "",
      openaiEndpoint:
        typeof rawAi.openaiEndpoint === "string" && rawAi.openaiEndpoint
          ? rawAi.openaiEndpoint
          : "https://api.openai.com/v1",
      openaiModel:
        typeof rawAi.openaiModel === "string" && rawAi.openaiModel
          ? rawAi.openaiModel
          : "gpt-4o-mini",
      g4fBaseUrl:
        typeof rawAi.g4fBaseUrl === "string" && rawAi.g4fBaseUrl
          ? rawAi.g4fBaseUrl
          : "https://text.pollinations.ai/openai",
      g4fApiKey: typeof rawAi.g4fApiKey === "string" ? rawAi.g4fApiKey : "",
      g4fModel: typeof rawAi.g4fModel === "string" && rawAi.g4fModel ? rawAi.g4fModel : "openai",
    },
  };
}

export function normalizeComments(raw: unknown): Comment[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((c) => c && typeof c.id === "string" && typeof c.text === "string")
    .map((c) => ({
      id: c.id as string,
      text: c.text as string,
      createdAt: typeof c.createdAt === "number" ? c.createdAt : Date.now(),
      ...(typeof c.editedAt === "number" ? { editedAt: c.editedAt } : {}),
    }));
}

const SAVE_DELAY_MS = 350;

/**
 * Works out what changed between two states. Every update produces fresh objects
 * for exactly the entities it touched, so comparing references is both precise
 * and cheap — a keystroke in one note yields a one-note delta.
 */
export function diffState(prev: AppState, next: AppState): StorageDelta | null {
  const delta: StorageDelta = {};

  if (
    prev.lang !== next.lang ||
    prev.theme !== next.theme ||
    prev.prefs !== next.prefs ||
    prev.currentWorkspaceId !== next.currentWorkspaceId ||
    prev.draft !== next.draft ||
    prev.ui !== next.ui
  ) {
    delta.meta = {
      lang: next.lang,
      theme: next.theme ?? null,
      prefs: next.prefs,
      currentWorkspaceId: next.currentWorkspaceId,
      draft: next.draft ?? null,
      ui: next.ui ?? null,
    };
  }

  const previousNotes = new Map<string, Note>();
  const previousPositions = new Map<string, number>();
  for (const [index, workspace] of prev.workspaces.entries()) {
    previousPositions.set(workspace.id, index);
    for (const note of workspace.notes) previousNotes.set(note.id, note);
  }

  const workspaces: NonNullable<StorageDelta["workspaces"]> = [];
  const notes: StoredNote[] = [];
  const currentNoteIds = new Set<string>();

  next.workspaces.forEach((workspace, index) => {
    const before = prev.workspaces.find((candidate) => candidate.id === workspace.id);
    if (
      !before ||
      before.name !== workspace.name ||
      previousPositions.get(workspace.id) !== index
    ) {
      workspaces.push({ id: workspace.id, name: workspace.name, position: index });
    }
    for (const note of workspace.notes) {
      currentNoteIds.add(note.id);
      if (previousNotes.get(note.id) !== note) notes.push({ ...note, workspaceId: workspace.id });
    }
  });

  const removedWorkspaceIds = prev.workspaces
    .filter((workspace) => !next.workspaces.some((candidate) => candidate.id === workspace.id))
    .map((workspace) => workspace.id);

  // Notes inside a deleted workspace go with it, so they need no separate entry.
  const removedNoteIds = [...previousNotes.keys()].filter((id) => {
    if (currentNoteIds.has(id)) return false;
    return !removedWorkspaceIds.some((workspaceId) =>
      prev.workspaces
        .find((workspace) => workspace.id === workspaceId)
        ?.notes.some((note) => note.id === id),
    );
  });

  if (workspaces.length) delta.workspaces = workspaces;
  if (notes.length) delta.notes = notes;
  if (removedNoteIds.length) delta.removedNoteIds = removedNoteIds;
  if (removedWorkspaceIds.length) delta.removedWorkspaceIds = removedWorkspaceIds;

  return delta.meta ||
    workspaces.length ||
    notes.length ||
    removedNoteIds.length ||
    removedWorkspaceIds.length
    ? delta
    : null;
}

export function useNotesStore() {
  const [state, setState] = useState<AppState | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const latest = useRef<AppState | null>(null);
  /** The last state the store confirmed it had written, if any. */
  const sent = useRef<AppState | null>(null);
  const dirty = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load once. Data saved by older versions is upgraded in place.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      let loaded: AppState | null = null;
      try {
        loaded = normalizeState(await loadSaved());
      } catch {
        /* unreadable data: start fresh rather than crash */
      }
      if (cancelled) return;
      const initial = loaded ?? seed("he");
      latest.current = initial;
      // A first run (or an upgrade) is written straight away so it is never lost.
      dirty.current = true;
      setState(initial);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const flush = useCallback(async () => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    const next = latest.current;
    if (!dirty.current || !next) return;
    dirty.current = false;

    // The first write sends the whole document; every one after it is a delta.
    const delta = sent.current ? diffState(sent.current, next) : null;
    if (sent.current && !delta) {
      setSaveStatus("saved");
      return;
    }

    setSaveStatus("saving");
    const ok = await persistState(delta, next);
    if (ok) sent.current = next;
    else dirty.current = true;
    setSaveStatus(ok ? (dirty.current ? "saving" : "saved") : "error");
  }, []);

  // Every change is written shortly after it happens.
  useEffect(() => {
    if (!state) return;
    latest.current = state;
    dirty.current = true;
    setSaveStatus("saving");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), SAVE_DELAY_MS);
  }, [state, flush]);

  // ...and written immediately when the window is hidden or closed.
  useEffect(() => {
    const saveNow = () => {
      const next = latest.current;
      if (!dirty.current || !next) return;
      // A full write on the way out, so the store always ends up exact.
      if (persistStateSync(next)) {
        dirty.current = false;
        sent.current = next;
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") saveNow();
    };
    window.addEventListener("pagehide", saveNow);
    window.addEventListener("beforeunload", saveNow);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pagehide", saveNow);
      window.removeEventListener("beforeunload", saveNow);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const update = useCallback((fn: (s: AppState) => AppState) => {
    setState((s) => (s ? fn(s) : s));
  }, []);

  const mutateWorkspace = useCallback(
    (fn: (w: Workspace) => Workspace) =>
      update((s) => ({
        ...s,
        workspaces: s.workspaces.map((w) => (w.id === s.currentWorkspaceId ? fn(w) : w)),
      })),
    [update],
  );

  const mutateNote = useCallback(
    (id: string, fn: (n: Note) => Note) =>
      mutateWorkspace((w) => ({ ...w, notes: w.notes.map((n) => (n.id === id ? fn(n) : n)) })),
    [mutateWorkspace],
  );

  const api = {
    setLang: (lang: Lang) => update((s) => ({ ...s, lang })),
    setTheme: (theme: Theme) => update((s) => ({ ...s, theme })),
    updatePrefs: (patch: Partial<Prefs>) =>
      update((s) => ({ ...s, prefs: { ...s.prefs, ...patch } })),
    resetPrefs: () => update((s) => ({ ...s, prefs: { ...DEFAULT_PREFS } })),
    selectWorkspace: (id: string) => update((s) => ({ ...s, currentWorkspaceId: id })),
    addWorkspace: (name: string) =>
      update((s) => {
        const id = uid();
        return {
          ...s,
          currentWorkspaceId: id,
          workspaces: [...s.workspaces, { id, name, notes: [] }],
        };
      }),
    renameWorkspace: (id: string, name: string) =>
      update((s) => ({
        ...s,
        workspaces: s.workspaces.map((w) => (w.id === id ? { ...w, name } : w)),
      })),
    deleteWorkspace: (id: string) =>
      update((s) => {
        const workspaces = s.workspaces.filter((w) => w.id !== id);
        if (!workspaces.length) return s;
        return {
          ...s,
          workspaces,
          currentWorkspaceId:
            s.currentWorkspaceId === id ? workspaces[0]!.id : s.currentWorkspaceId,
        };
      }),
    createNote: (note: Pick<Note, "title" | "body" | "mainTopic">) => {
      const id = uid();
      const now = Date.now();
      mutateWorkspace((w) => ({
        ...w,
        notes: [{ id, createdAt: now, updatedAt: now, comments: [], ...note }, ...w.notes],
      }));
      return id;
    },
    saveNote: (id: string, patch: Partial<Pick<Note, "title" | "body" | "mainTopic">>) =>
      mutateNote(id, (n) => ({ ...n, ...patch, updatedAt: Date.now() })),
    deleteNote: (id: string) =>
      mutateWorkspace((w) => ({ ...w, notes: w.notes.filter((n) => n.id !== id) })),

    /** Moves a note out of the current workspace and into another one. */
    moveNote: (id: string, targetWorkspaceId: string) =>
      update((s) => {
        if (targetWorkspaceId === s.currentWorkspaceId) return s;
        const source = s.workspaces.find((w) => w.id === s.currentWorkspaceId);
        const note = source?.notes.find((n) => n.id === id);
        if (!note) return s;
        if (!s.workspaces.some((w) => w.id === targetWorkspaceId)) return s;
        // A fresh object marks the note as changed, so the move is written out.
        const moved = { ...note };
        return {
          ...s,
          workspaces: s.workspaces.map((w) =>
            w.id === s.currentWorkspaceId
              ? { ...w, notes: w.notes.filter((n) => n.id !== id) }
              : w.id === targetWorkspaceId
                ? { ...w, notes: [moved, ...w.notes] }
                : w,
          ),
        };
      }),

    // Comments never change a note's "updated" date, so the list order stays put.
    addComment: (noteId: string, text: string) =>
      mutateNote(noteId, (n) => ({
        ...n,
        comments: [...n.comments, { id: uid(), text, createdAt: Date.now() }],
      })),
    editComment: (noteId: string, commentId: string, text: string) =>
      mutateNote(noteId, (n) => ({
        ...n,
        comments: n.comments.map((c) =>
          c.id === commentId ? { ...c, text, editedAt: Date.now() } : c,
        ),
      })),
    deleteComment: (noteId: string, commentId: string) =>
      mutateNote(noteId, (n) => ({ ...n, comments: n.comments.filter((c) => c.id !== commentId) })),

    setDraft: (draft: Draft | null) => update((s) => (!draft && !s.draft ? s : { ...s, draft })),
    setUi: (patch: Partial<UiState>) =>
      update((s) => ({
        ...s,
        ui: {
          workspaceSidebarCollapsed: false,
          notesSidebarCollapsed: false,
          activeNoteId: null,
          ...s.ui,
          ...patch,
        },
      })),

    replaceState: (next: AppState) => setState(next),
    mergeInState: (fn: (s: AppState) => AppState) => update(fn),
  };

  return { state, saveStatus, retrySave: flush, ...api };
}
