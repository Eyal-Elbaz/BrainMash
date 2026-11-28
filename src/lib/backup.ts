import type { AppState, Comment, Note, Workspace } from "./notes-store";
import { extractMentions, normalizeComments, normalizePrefs, orderedTopics } from "./notes-store";

export const BACKUP_FORMAT = "connected-notes-backup";
export const BACKUP_VERSION = 2;

export type BackupFile = {
  format: typeof BACKUP_FORMAT;
  version: number;
  exportedAt: string;
  state: AppState;
  /** Derived, human-readable index of topics and links (not used on import). */
  index: {
    topics: { topic: string; count: number }[];
    links: { from: string; to: string }[];
  };
};

function buildIndex(workspaces: Workspace[]) {
  const counts = new Map<string, number>();
  const links: { from: string; to: string }[] = [];
  for (const w of workspaces) {
    for (const n of w.notes) {
      for (const tp of orderedTopics(n)) counts.set(tp, (counts.get(tp) ?? 0) + 1);
      for (const to of extractMentions(n.body)) links.push({ from: n.id, to });
    }
  }
  return {
    topics: [...counts.entries()]
      .map(([topic, count]) => ({ topic, count }))
      .sort((a, b) => b.count - a.count),
    links,
  };
}

export function buildBackup(state: AppState): BackupFile {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    state,
    index: buildIndex(state.workspaces),
  };
}

export function downloadBackup(state: AppState) {
  const data = JSON.stringify(buildBackup(state), null, 2);
  const blob = new Blob([data], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `notes-backup-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function isNote(n: unknown): n is Note {
  const x = n as Note;
  return (
    !!x && typeof x.id === "string" && typeof x.title === "string" && typeof x.body === "string"
  );
}

/** Parses and validates a backup file's text. Throws on invalid input. */
export function parseBackup(text: string): AppState {
  const raw = JSON.parse(text) as Partial<BackupFile> & Partial<AppState>;
  const state = (raw as BackupFile).state ?? (raw as AppState);
  if (!state || !Array.isArray(state.workspaces) || !state.workspaces.length) {
    throw new Error("invalid backup");
  }
  const workspaces: Workspace[] = state.workspaces.map((w) => {
    if (!w || typeof w.id !== "string" || !Array.isArray(w.notes))
      throw new Error("invalid backup");
    return {
      id: w.id,
      name: typeof w.name === "string" ? w.name : "Workspace",
      notes: w.notes.filter(isNote).map((n) => ({
        id: n.id,
        title: n.title,
        body: n.body,
        mainTopic: typeof n.mainTopic === "string" ? n.mainTopic : null,
        createdAt: typeof n.createdAt === "number" ? n.createdAt : Date.now(),
        updatedAt: typeof n.updatedAt === "number" ? n.updatedAt : Date.now(),
        comments: normalizeComments((n as Partial<Note>).comments),
      })),
    };
  });
  const currentWorkspaceId = workspaces.some((w) => w.id === state.currentWorkspaceId)
    ? state.currentWorkspaceId!
    : workspaces[0]!.id;
  return {
    lang: state.lang === "en" ? "en" : "he",
    theme: state.theme === "light" || state.theme === "dark" ? state.theme : "system",
    prefs: normalizePrefs(state.prefs),
    workspaces,
    currentWorkspaceId,
  };
}

function mergeComments(a: Comment[], b: Comment[]): Comment[] {
  const byId = new Map<string, Comment>();
  for (const c of [...a, ...b]) {
    const seen = byId.get(c.id);
    if (!seen || (c.editedAt ?? c.createdAt) > (seen.editedAt ?? seen.createdAt)) byId.set(c.id, c);
  }
  return [...byId.values()].sort((x, y) => x.createdAt - y.createdAt);
}

/** Merges an imported state into the existing one, keeping both sets of data. */
export function mergeState(current: AppState, incoming: AppState): AppState {
  const workspaces = current.workspaces.map((w) => ({ ...w, notes: [...w.notes] }));
  for (const inc of incoming.workspaces) {
    const existing = workspaces.find((w) => w.id === inc.id || w.name === inc.name);
    if (!existing) {
      workspaces.push({ ...inc, notes: [...inc.notes] });
      continue;
    }
    for (const n of inc.notes) {
      const dup = existing.notes.find((e) => e.id === n.id);
      if (!dup) existing.notes.push(n);
      else {
        const newer = n.updatedAt > dup.updatedAt ? n : dup;
        // Comments from both sides are kept, whichever copy of the note wins.
        existing.notes[existing.notes.indexOf(dup)] = {
          ...newer,
          comments: mergeComments(dup.comments, n.comments),
        };
      }
    }
  }
  return { ...current, workspaces };
}
