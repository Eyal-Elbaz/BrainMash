/**
 * Desktop data store.
 *
 * Notes live in a real SQLite database (Node's built-in `node:sqlite`, so no
 * native module is compiled and nothing needs unpacking from the asar archive),
 * with an FTS5 index for full-text search. Writes are incremental: the renderer
 * sends only what changed, so editing one note touches one row instead of
 * rewriting the whole file.
 *
 * A JSON copy is still written for portability and daily snapshots, and if
 * SQLite is ever unavailable the store silently falls back to the JSON file.
 */
const fs = require("node:fs");
const path = require("node:path");

const DATA_FILE = "brainmash-data.json";
const DB_FILE = "brainmash.db";
const SNAPSHOT_LIMIT = 14;

let sqlite = null;
try {
  sqlite = require("node:sqlite");
} catch {
  sqlite = null;
}

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS workspaces (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    position INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS notes (
    id TEXT PRIMARY KEY,
    workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    title TEXT NOT NULL DEFAULT '',
    body TEXT NOT NULL DEFAULT '',
    main_topic TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS notes_by_workspace ON notes(workspace_id, updated_at DESC);
  CREATE TABLE IF NOT EXISTS comments (
    id TEXT PRIMARY KEY,
    note_id TEXT NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
    text TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    edited_at INTEGER
  );
  CREATE INDEX IF NOT EXISTS comments_by_note ON comments(note_id, created_at);
  CREATE VIRTUAL TABLE IF NOT EXISTS notes_fts USING fts5(
    note_id UNINDEXED, title, body, comments,
    tokenize = 'unicode61 remove_diacritics 2'
  );
`;

function prepare(db) {
  return {
    meta: db.prepare("SELECT key, value FROM meta"),
    metaUpsert: db.prepare(
      "INSERT INTO meta(key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    ),
    workspaceAll: db.prepare("SELECT id, name FROM workspaces ORDER BY position, rowid"),
    workspaceUpsert: db.prepare(
      "INSERT INTO workspaces(id, name, position) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET name = excluded.name, position = excluded.position",
    ),
    workspaceDelete: db.prepare("DELETE FROM workspaces WHERE id = ?"),
    noteAll: db.prepare(
      "SELECT id, workspace_id, title, body, main_topic, created_at, updated_at FROM notes",
    ),
    noteUpsert: db.prepare(
      `INSERT INTO notes(id, workspace_id, title, body, main_topic, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET workspace_id = excluded.workspace_id, title = excluded.title,
         body = excluded.body, main_topic = excluded.main_topic, updated_at = excluded.updated_at`,
    ),
    noteDelete: db.prepare("DELETE FROM notes WHERE id = ?"),
    notesInWorkspace: db.prepare("SELECT id FROM notes WHERE workspace_id = ?"),
    commentAll: db.prepare(
      "SELECT id, note_id, text, created_at, edited_at FROM comments ORDER BY created_at",
    ),
    commentDeleteForNote: db.prepare("DELETE FROM comments WHERE note_id = ?"),
    commentInsert: db.prepare(
      "INSERT INTO comments(id, note_id, text, created_at, edited_at) VALUES (?, ?, ?, ?, ?)",
    ),
    ftsDelete: db.prepare("DELETE FROM notes_fts WHERE note_id = ?"),
    ftsInsert: db.prepare(
      "INSERT INTO notes_fts(note_id, title, body, comments) VALUES (?, ?, ?, ?)",
    ),
    search: db.prepare(
      `SELECT notes_fts.note_id AS id, n.workspace_id AS workspaceId,
              snippet(notes_fts, -1, '', '', '…', 12) AS snippet
       FROM notes_fts JOIN notes n ON n.id = notes_fts.note_id
       WHERE notes_fts MATCH ?
       ORDER BY bm25(notes_fts) LIMIT 50`,
    ),
    searchInWorkspace: db.prepare(
      `SELECT notes_fts.note_id AS id, n.workspace_id AS workspaceId,
              snippet(notes_fts, -1, '', '', '…', 12) AS snippet
       FROM notes_fts JOIN notes n ON n.id = notes_fts.note_id
       WHERE notes_fts MATCH ? AND n.workspace_id = ?
       ORDER BY bm25(notes_fts) LIMIT 50`,
    ),
    countWorkspaces: db.prepare("SELECT count(*) AS total FROM workspaces"),
  };
}

/** Turns user text into a safe FTS5 query: every word becomes a prefix term. */
function toMatchQuery(text) {
  const terms = String(text ?? "")
    .split(/\s+/)
    .map((term) => term.replace(/["*]/g, "").trim())
    .filter(Boolean)
    .slice(0, 12);
  if (!terms.length) return null;
  return terms.map((term) => `"${term}"*`).join(" ");
}

function createStore(userDataDir) {
  const dataFile = path.join(userDataDir, DATA_FILE);
  const backupDir = path.join(userDataDir, "backups");
  const dbFile = path.join(userDataDir, DB_FILE);

  let db = null;
  let sql = null;

  if (sqlite) {
    try {
      db = new sqlite.DatabaseSync(dbFile);
      db.exec("PRAGMA journal_mode = WAL");
      db.exec("PRAGMA synchronous = NORMAL");
      db.exec("PRAGMA foreign_keys = ON");
      db.exec(SCHEMA);
      sql = prepare(db);
    } catch (error) {
      console.error("SQLite is unavailable; using the JSON file instead:", error);
      db = null;
      sql = null;
    }
  }

  /* ----------------------------- JSON helpers ----------------------------- */

  function readJsonFile(file) {
    try {
      const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
      return parsed && typeof parsed === "object" ? parsed : null;
    } catch {
      return null;
    }
  }

  function legacyLoad() {
    const main = readJsonFile(dataFile);
    if (main) return main;
    const previous = readJsonFile(`${dataFile}.bak`);
    if (previous) return previous;
    try {
      for (const name of fs.readdirSync(backupDir).sort().reverse()) {
        const snapshot = readJsonFile(path.join(backupDir(), name));
        if (snapshot) return snapshot;
      }
    } catch {
      /* no snapshots yet */
    }
    return null;
  }

  function legacySave(text) {
    try {
      fs.mkdirSync(path.dirname(dataFile), { recursive: true });
      const tmp = `${dataFile}.tmp`;
      const handle = fs.openSync(tmp, "w");
      try {
        fs.writeFileSync(handle, text, "utf8");
        fs.fsyncSync(handle);
      } finally {
        fs.closeSync(handle);
      }
      if (fs.existsSync(dataFile)) {
        try {
          fs.copyFileSync(dataFile, `${dataFile}.bak`);
        } catch {
          /* the backup is best-effort */
        }
      }
      fs.renameSync(tmp, dataFile);
      return true;
    } catch (error) {
      console.error("Saving the JSON file failed:", error);
      return false;
    }
  }

  /** A portable copy plus one snapshot per day, keeping the last two weeks. */
  function writeSnapshots(state) {
    const text = JSON.stringify(state);
    try {
      fs.mkdirSync(backupDir, { recursive: true });
      fs.writeFileSync(dataFile, text, "utf8");
      const stamp = new Date().toISOString().slice(0, 10);
      fs.writeFileSync(path.join(backupDir, `${stamp}.json`), text, "utf8");
      const snapshots = fs
        .readdirSync(backupDir)
        .filter((name) => name.endsWith(".json"))
        .sort();
      for (const name of snapshots.slice(0, Math.max(0, snapshots.length - SNAPSHOT_LIMIT))) {
        fs.rmSync(path.join(backupDir, name), { force: true });
      }
    } catch (error) {
      console.error("Writing a snapshot failed:", error);
    }
  }

  /* ---------------------------- SQLite writers ---------------------------- */

  function writeMeta(state) {
    for (const key of ["lang", "theme", "prefs", "currentWorkspaceId", "draft", "ui"]) {
      const value = state[key];
      sql.metaUpsert.run(key, value === undefined ? "null" : JSON.stringify(value));
    }
  }

  function writeWorkspace(workspace, position) {
    sql.workspaceUpsert.run(workspace.id, workspace.name ?? "", position);
  }

  function writeComments(note) {
    sql.commentDeleteForNote.run(note.id);
    for (const comment of note.comments ?? []) {
      sql.commentInsert.run(
        comment.id,
        note.id,
        comment.text ?? "",
        comment.createdAt ?? Date.now(),
        comment.editedAt ?? null,
      );
    }
  }

  function writeIndex(note) {
    const commentText = (note.comments ?? []).map((comment) => comment.text ?? "").join("\n");
    sql.ftsDelete.run(note.id);
    sql.ftsInsert.run(note.id, note.title ?? "", note.body ?? "", commentText);
  }

  function writeNote(note, workspaceId) {
    sql.noteUpsert.run(
      note.id,
      workspaceId,
      note.title ?? "",
      note.body ?? "",
      note.mainTopic ?? null,
      note.createdAt ?? Date.now(),
      note.updatedAt ?? Date.now(),
    );
    writeComments(note);
    writeIndex(note);
  }

  function writeFullState(state) {
    writeMeta(state);
    (state.workspaces ?? []).forEach((workspace, index) => {
      writeWorkspace(workspace, index);
      for (const note of workspace.notes ?? []) writeNote(note, workspace.id);
    });
  }

  function inTransaction(run) {
    db.exec("BEGIN");
    try {
      const result = run();
      db.exec("COMMIT");
      return result;
    } catch (error) {
      try {
        db.exec("ROLLBACK");
      } catch {
        /* the transaction is already gone */
      }
      throw error;
    }
  }

  /* -------------------------------- Public -------------------------------- */

  function load() {
    if (!db) return legacyLoad();
    try {
      const meta = {};
      for (const row of sql.meta.all()) {
        try {
          meta[row.key] = JSON.parse(row.value);
        } catch {
          /* ignore a damaged value */
        }
      }
      const workspaces = sql.workspaceAll.all().map((row) => ({
        id: row.id,
        name: row.name,
        notes: [],
      }));
      const byId = new Map(workspaces.map((workspace) => [workspace.id, workspace]));

      const commentsByNote = new Map();
      for (const row of sql.commentAll.all()) {
        const list = commentsByNote.get(row.note_id) ?? [];
        const comment = { id: row.id, text: row.text, createdAt: row.created_at };
        if (row.edited_at) comment.editedAt = row.edited_at;
        list.push(comment);
        commentsByNote.set(row.note_id, list);
      }

      for (const row of sql.noteAll.all()) {
        const workspace = byId.get(row.workspace_id);
        if (!workspace) continue;
        workspace.notes.push({
          id: row.id,
          title: row.title,
          body: row.body,
          mainTopic: row.main_topic,
          createdAt: row.created_at,
          updatedAt: row.updated_at,
          comments: commentsByNote.get(row.id) ?? [],
        });
      }

      if (!workspaces.length) return null;
      return { ...meta, workspaces };
    } catch (error) {
      console.error("Reading the database failed:", error);
      return legacyLoad();
    }
  }

  /** Applies only the entities that changed. */
  function apply(delta) {
    if (!db) return false;
    try {
      inTransaction(() => {
        if (delta.meta) {
          for (const [key, value] of Object.entries(delta.meta)) {
            sql.metaUpsert.run(key, value === undefined ? "null" : JSON.stringify(value));
          }
        }
        for (const workspace of delta.workspaces ?? []) {
          if (!workspace?.id) continue;
          writeWorkspace(workspace, workspace.position ?? 0);
        }
        for (const note of delta.notes ?? []) {
          // A note without somewhere to live is unusable; skip it rather than
          // throwing away the whole batch.
          if (!note?.id || typeof note.workspaceId !== "string") {
            console.error("Skipping a note with no workspace:", note?.id ?? note);
            continue;
          }
          writeNote(note, note.workspaceId);
        }
        for (const id of delta.removedNoteIds ?? []) {
          sql.ftsDelete.run(id);
          sql.noteDelete.run(id);
        }
        for (const id of delta.removedWorkspaceIds ?? []) {
          // The full-text index is not covered by the foreign key cascade.
          for (const row of sql.notesInWorkspace.all(id)) sql.ftsDelete.run(row.id);
          sql.workspaceDelete.run(id);
        }
      });
      return true;
    } catch (error) {
      console.error("Applying changes failed:", error);
      return false;
    }
  }

  /** Rewrites everything; used on the first save, on import, and on quit. */
  function replace(state) {
    if (!db) return legacySave(JSON.stringify(state));
    try {
      inTransaction(() => {
        db.exec("DELETE FROM notes_fts");
        db.exec("DELETE FROM comments");
        db.exec("DELETE FROM notes");
        db.exec("DELETE FROM workspaces");
        db.exec("DELETE FROM meta");
        writeFullState(state);
      });
      writeSnapshots(state);
      return true;
    } catch (error) {
      console.error("Saving the database failed:", error);
      return false;
    }
  }

  function search(query, workspaceId) {
    if (!db) return [];
    const match = toMatchQuery(query);
    if (!match) return [];
    try {
      return workspaceId ? sql.searchInWorkspace.all(match, workspaceId) : sql.search.all(match);
    } catch (error) {
      console.error("Search failed:", error);
      return [];
    }
  }

  function fileSize(file) {
    try {
      return fs.statSync(file).size;
    } catch {
      return 0;
    }
  }

  function info() {
    let backups = 0;
    try {
      backups = fs.readdirSync(backupDir).filter((name) => name.endsWith(".json")).length;
    } catch {
      /* no snapshots yet */
    }
    if (!db) return { path: dataFile, bytes: fileSize(dataFile), backups };
    return { path: dbFile, bytes: fileSize(dbFile) + fileSize(`${dbFile}-wal`), backups };
  }

  /** First run on a newer version: pull the old JSON file into the database. */
  function migrateFromJson() {
    if (!db || !sql) return;
    try {
      const empty = sql.workspaceAll.all().length === 0;
      if (!empty) return;
      const legacy = readJsonFile(dataFile);
      if (!legacy || !Array.isArray(legacy.workspaces) || !legacy.workspaces.length) return;
      if (replace(legacy)) console.log("Imported the existing JSON data into SQLite.");
    } catch (error) {
      console.error("Importing the JSON data failed:", error);
    }
  }

  function close() {
    try {
      db?.close();
    } catch {
      /* already closed */
    }
  }

  migrateFromJson();

  return {
    available: !!db,
    load,
    apply,
    replace,
    search,
    info,
    close,
    revealPath: () => (db ? dbFile : dataFile),
  };
}

module.exports = { createStore };
