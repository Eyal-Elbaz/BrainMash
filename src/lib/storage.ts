/**
 * Persistence layer.
 *
 * In the desktop app, notes live in a SQLite database with a full-text index
 * (see electron/db.cjs), and the renderer sends only what changed — so editing a
 * single note writes a single row instead of the whole document. In a plain
 * browser it falls back to localStorage, which holds the entire document under
 * one key.
 */

import type { Lang } from "./i18n";
import type { Comment, Draft, Prefs, Theme, UiState } from "./notes-store";

/** Facts about the on-disk store, shown in Settings. */
export type StorageInfo = {
  path: string;
  bytes: number;
  backups: number;
};

/** A note as it is stored: flattened, carrying the workspace it belongs to. */
export type StoredNote = {
  id: string;
  workspaceId: string;
  title: string;
  body: string;
  mainTopic: string | null;
  createdAt: number;
  updatedAt: number;
  comments: Comment[];
};

/** Only what changed since the previous write. */
export type StorageDelta = {
  meta?: {
    lang: Lang;
    theme: Theme | null;
    prefs: Prefs;
    currentWorkspaceId: string;
    draft: Draft | null;
    ui: UiState | null;
  };
  workspaces?: { id: string; name: string; position: number }[];
  notes?: StoredNote[];
  removedNoteIds?: string[];
  removedWorkspaceIds?: string[];
};

export type SearchHit = {
  id: string;
  workspaceId: string;
  snippet: string;
};

export type BrainMashBridge = {
  platform: string;
  storage: {
    load: () => Promise<unknown | null>;
    apply: (delta: StorageDelta) => Promise<boolean>;
    replace: (state: unknown) => Promise<boolean>;
    replaceSync: (state: unknown) => boolean;
    search: (query: string, workspaceId?: string | null) => Promise<SearchHit[]>;
    info: () => Promise<StorageInfo>;
    reveal: () => Promise<void>;
  };
  theme: { set: (theme: string) => void };
  /** Copies note images into the app's attachments folder. Desktop only. */
  attachments?: {
    save: (dataUrl: string) => Promise<string | null>;
  };
  window: {
    minimize: () => void;
    toggleMaximize: () => void;
    close: () => void;
    isMaximized: () => Promise<boolean>;
    onMaximizeChange: (callback: (maximized: boolean) => void) => () => void;
  };
};

declare global {
  interface Window {
    brainmash?: BrainMashBridge;
  }
}

export const STORAGE_KEY = "connected-notes-v1";

export const getBridge = (): BrainMashBridge | undefined =>
  typeof window === "undefined" ? undefined : window.brainmash;

function readLocal(): unknown | null {
  try {
    const text = localStorage.getItem(STORAGE_KEY);
    return text ? JSON.parse(text) : null;
  } catch {
    return null;
  }
}

/** Returns the stored document, already parsed, or null on a first run. */
export async function loadSaved(): Promise<unknown | null> {
  const bridge = getBridge();
  if (bridge) {
    try {
      const fromDatabase = await bridge.storage.load();
      if (fromDatabase) return fromDatabase;
    } catch {
      /* fall through to whatever the browser holds */
    }
  }
  return readLocal();
}

/**
 * Writes the current state. A delta is merged in place; without one — the first
 * save, an import, or a wholesale change — the entire document is rewritten.
 */
export async function persistState(delta: StorageDelta | null, state: unknown): Promise<boolean> {
  const bridge = getBridge();
  if (bridge) {
    try {
      return delta ? await bridge.storage.apply(delta) : await bridge.storage.replace(state);
    } catch {
      return false;
    }
  }
  return writeLocal(state);
}

/** Synchronous full write, used while the window is closing. */
export function persistStateSync(state: unknown): boolean {
  const bridge = getBridge();
  if (bridge) {
    try {
      return bridge.storage.replaceSync(state);
    } catch {
      return false;
    }
  }
  return writeLocal(state);
}

function writeLocal(state: unknown): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

/** Full-text search across the database. Desktop only; [] in the browser. */
export async function searchNotes(
  query: string,
  workspaceId?: string | null,
): Promise<SearchHit[]> {
  const bridge = getBridge();
  if (!bridge) return [];
  try {
    return await bridge.storage.search(query, workspaceId ?? null);
  } catch {
    return [];
  }
}

export async function storageInfo(): Promise<StorageInfo | null> {
  const bridge = getBridge();
  if (!bridge) return null;
  try {
    return await bridge.storage.info();
  } catch {
    return null;
  }
}

export async function revealDataFile(): Promise<void> {
  try {
    await getBridge()?.storage.reveal();
  } catch {
    /* nothing to show */
  }
}
