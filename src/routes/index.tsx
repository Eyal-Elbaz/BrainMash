import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { GraphView } from "@/components/notes/GraphView";
import { NoteEditor, type Fields, type NoteEditorHandle } from "@/components/notes/NoteEditor";
import { NoteList } from "@/components/notes/NoteList";
import { NoteView } from "@/components/notes/NoteView";
import { Sidebar } from "@/components/notes/Sidebar";
import { useDialogs } from "@/components/Dialog";
import { Settings } from "@/components/Settings";
import { BrandMark, Titlebar } from "@/components/Titlebar";
import { downloadBackup, mergeState, parseBackup } from "@/lib/backup";
import { dict } from "@/lib/i18n";
import { getBridge } from "@/lib/storage";
import {
  extractMentions,
  extractTopics,
  plainText,
  useNotesStore,
  type Draft,
  type Note,
} from "@/lib/notes-store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ארכיון — הערות מקושרות ומפת ידע" },
      {
        name: "description",
        content:
          "אפליקציית הערות מקושרות: כתיבה במרקדאון, נושאים עם #, אזכורי הערות עם @, קישורים חוזרים ומפת קשרים.",
      },
      { property: "og:title", content: "ארכיון — הערות מקושרות ומפת ידע" },
      {
        property: "og:description",
        content: "רשת הידע האישית שלך: נושאים, אזכורים, קישורים חוזרים ומפת קשרים.",
      },
    ],
  }),
  component: NotesApp,
});

function NotesApp() {
  const store = useNotesStore();
  const dialogs = useDialogs();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [editing, setEditing] = useState<"new" | "edit" | null>(null);
  const [topicFilter, setTopicFilter] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [graph, setGraph] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [workspaceSidebarCollapsed, setWorkspaceSidebarCollapsed] = useState(false);
  const [notesSidebarCollapsed, setNotesSidebarCollapsed] = useState(false);
  const [restoredDraft, setRestoredDraft] = useState<Draft | null>(null);
  const [uiReady, setUiReady] = useState(false);
  /** Distinguishes one "new note" session from the next, so each starts blank. */
  const [editorSession, setEditorSession] = useState(0);
  const editorRef = useRef<NoteEditorHandle | null>(null);
  const restoredRef = useRef(false);

  const state = store.state;
  const workspace = state?.workspaces.find((w) => w.id === state.currentWorkspaceId) ?? null;
  const t = dict[state?.lang ?? "he"];

  useEffect(() => {
    if (typeof document !== "undefined" && state) {
      document.documentElement.lang = state.lang;
      document.documentElement.dir = t.dir;
    }
  }, [state, t.dir]);

  // Apply the chosen theme, and mirror it where the page can read it before first paint.
  const theme = state?.theme ?? "system";
  useEffect(() => {
    if (!state) return;
    document.documentElement.dataset["theme"] = theme;
    try {
      localStorage.setItem("brainmash-theme", theme);
    } catch {
      /* private mode: the saved file still holds the choice */
    }
    getBridge()?.theme.set(theme);
  }, [state, theme]);

  // Reading size, shared by the note prose and the editor preview.
  const textSize = state?.prefs.textSize;
  useEffect(() => {
    if (textSize) document.documentElement.dataset["textSize"] = textSize;
  }, [textSize]);

  // Reading width, chosen in Settings and applied to the note column and the editor.
  const noteWidth = state?.prefs.noteWidth;
  const noteWidthCustom = state?.prefs.noteWidthCustom;
  useEffect(() => {
    if (!noteWidth) return;
    const reading =
      noteWidth === "narrow"
        ? 56
        : noteWidth === "wide"
          ? 90
          : noteWidth === "custom"
            ? (noteWidthCustom ?? 78)
            : 70;
    document.documentElement.style.setProperty("--note-width", `${reading}ch`);
    document.documentElement.style.setProperty("--note-editor-width", `${reading + 22}ch`);
  }, [noteWidth, noteWidthCustom]);

  // Command/Ctrl + comma opens Settings, as in most desktop apps.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === ",") {
        event.preventDefault();
        setSettingsOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Once, after the saved data loads: bring back sidebars, the open note and any unsaved draft.
  useEffect(() => {
    if (!state || restoredRef.current) return;
    restoredRef.current = true;
    const ui = state.ui;
    if (ui) {
      setWorkspaceSidebarCollapsed(ui.workspaceSidebarCollapsed);
      setNotesSidebarCollapsed(ui.notesSidebarCollapsed);
    }
    const d = state.draft;
    if (d) {
      const ws = state.workspaces.find((w) => w.id === d.workspaceId);
      const noteExists = d.noteId === null || !!ws?.notes.some((n) => n.id === d.noteId);
      if (ws && noteExists) {
        if (ws.id !== state.currentWorkspaceId) store.selectWorkspace(ws.id);
        setActiveId(d.noteId);
        setEditing(d.noteId ? "edit" : "new");
        setRestoredDraft(d);
        setUiReady(true);
        return;
      }
      store.setDraft(null);
    }
    const current = state.workspaces.find((w) => w.id === state.currentWorkspaceId);
    if (ui?.activeNoteId && current?.notes.some((n) => n.id === ui.activeNoteId)) {
      setActiveId(ui.activeNoteId);
    }
    setUiReady(true);
  }, [state, store]);

  // Remember interface choices between launches.
  useEffect(() => {
    if (!uiReady || !state) return;
    const ui = state.ui;
    if (
      ui &&
      ui.workspaceSidebarCollapsed === workspaceSidebarCollapsed &&
      ui.notesSidebarCollapsed === notesSidebarCollapsed &&
      ui.activeNoteId === activeId
    )
      return;
    store.setUi({
      workspaceSidebarCollapsed,
      notesSidebarCollapsed,
      activeNoteId: activeId,
    });
  }, [uiReady, state, workspaceSidebarCollapsed, notesSidebarCollapsed, activeId, store]);

  const topics = useMemo(() => {
    const counts = new Map<string, number>();
    for (const n of workspace?.notes ?? [])
      for (const tp of extractTopics(n.body)) counts.set(tp, (counts.get(tp) ?? 0) + 1);
    return [...counts.entries()]
      .map(([topic, count]) => ({ topic, count }))
      .sort((a, b) => b.count - a.count || a.topic.localeCompare(b.topic));
  }, [workspace]);

  const allTopicsAcrossWorkspaces = useMemo(() => {
    if (!state) return [];
    const set = new Set<string>();
    for (const w of state.workspaces) {
      for (const n of w.notes) {
        for (const tp of extractTopics(n.body)) {
          set.add(tp);
        }
      }
    }
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [state]);

  const filtered = useMemo(() => {
    let list = workspace?.notes ?? [];
    if (topicFilter) list = list.filter((n) => extractTopics(n.body).includes(topicFilter));
    const q = query.trim().toLowerCase();
    if (q)
      list = list.filter(
        (n) =>
          n.title.toLowerCase().includes(q) ||
          plainText(n.body).toLowerCase().includes(q) ||
          n.comments.some((c) => c.text.toLowerCase().includes(q)),
      );
    return [...list].sort((a, b) => b.updatedAt - a.updatedAt);
  }, [workspace, topicFilter, query]);

  const activeNote = useMemo(
    () => workspace?.notes.find((n) => n.id === activeId) ?? null,
    [workspace, activeId],
  );

  const otherWorkspaceMatches = useMemo(() => {
    if (!state || !workspace || (!topicFilter && !query.trim())) return [];
    const q = query.trim().toLowerCase();
    const list: { note: Note; workspaceName: string; workspaceId: string }[] = [];
    for (const w of state.workspaces) {
      if (w.id === workspace.id) continue;
      for (const n of w.notes) {
        const matchesTopic = !topicFilter || extractTopics(n.body).includes(topicFilter);
        const matchesQuery =
          !q ||
          n.title.toLowerCase().includes(q) ||
          plainText(n.body).toLowerCase().includes(q) ||
          n.comments.some((c) => c.text.toLowerCase().includes(q));
        if (matchesTopic && matchesQuery) {
          list.push({ note: n, workspaceName: w.name, workspaceId: w.id });
        }
      }
    }
    return list;
  }, [state, workspace, topicFilter, query]);

  const backlinks = useMemo(() => {
    if (!activeNote || !state || !workspace) return [];
    const list: (Note & {
      workspaceId: string;
      workspaceName: string;
      isCrossWorkspace: boolean;
    })[] = [];
    for (const w of state.workspaces) {
      for (const n of w.notes) {
        if (n.id === activeNote.id) continue;
        if (extractMentions(n.body).includes(activeNote.id)) {
          list.push({
            ...n,
            workspaceId: w.id,
            workspaceName: w.name,
            isCrossWorkspace: w.id !== workspace.id,
          });
        }
      }
    }
    return list;
  }, [activeNote, state, workspace]);

  if (!state || !workspace) {
    return <div className="min-h-screen bg-paper" />;
  }

  const heading = topicFilter ? `#${topicFilter}` : query ? query : t.allNotes;

  const context = activeNote ? `${workspace.name}  /  ${activeNote.title}` : workspace.name;

  /** Writes the editor's contents, either as a new note or onto the note being edited. */
  const commitNote = (fields: Fields) => {
    if (editing === "edit" && activeNote) {
      store.saveNote(activeNote.id, fields);
    } else {
      const id = store.createNote(fields);
      setActiveId(id);
    }
    store.setDraft(null);
    setRestoredDraft(null);
    setEditing(null);
  };

  /**
   * Anything that closes the editor goes through here first. When there is
   * writing in progress the app asks what to do with it, so navigating — or a
   * stray click on another note — can never throw the text away silently.
   */
  const leaveEditor = async (): Promise<boolean> => {
    const editor = editorRef.current;
    if (!editing || !editor?.isDirty()) return true;
    const choice = await dialogs.choose({
      title: t.discardTitle,
      body: t.unsavedLeave,
      confirmLabel: t.save,
      altLabel: t.discardConfirm,
      cancelLabel: t.keepEditing,
    });
    if (!choice) return false;
    if (choice === "confirm") commitNote(editor.getFields());
    else store.setDraft(null);
    return true;
  };

  // A brand-new note must be visible once saved, so any active filter or search
  // is cleared first — otherwise the note is created but hidden from the list.
  const startNewNote = async () => {
    if (!(await leaveEditor())) return;
    setTopicFilter(null);
    setQuery("");
    setActiveId(null);
    setEditing("new");
    setEditorSession((session) => session + 1);
  };

  const importFile = async (file: File) => {
    try {
      if (!(await leaveEditor())) return;
      const incoming = parseBackup(await file.text());
      const choice = await dialogs.choose({
        title: t.importBackup,
        body: t.importMode,
        confirmLabel: t.merge,
        altLabel: t.replace,
        cancelLabel: t.cancel,
      });
      if (!choice) return;
      if (choice === "confirm") store.mergeInState((s) => mergeState(s, incoming));
      else store.replaceState(incoming);
      setActiveId(null);
      setEditing(null);
      setTopicFilter(null);
      await dialogs.alert({
        title: t.importBackup,
        body: t.importDone,
        confirmLabel: t.ok,
        cancelLabel: t.cancel,
      });
    } catch {
      await dialogs.alert({
        title: t.importBackup,
        body: t.importFailed,
        confirmLabel: t.ok,
        cancelLabel: t.cancel,
      });
    }
  };

  const openNote = async (id: string) => {
    if (!(await leaveEditor())) return;
    for (const w of state.workspaces) {
      const found = w.notes.find((n) => n.id === id);
      if (found) {
        if (w.id !== state.currentWorkspaceId) {
          store.selectWorkspace(w.id);
          if (topicFilter && !extractTopics(found.body).includes(topicFilter)) {
            setTopicFilter(null);
          }
        }
        setActiveId(id);
        setEditing(null);
        return;
      }
    }
  };

  const openWorkspace = async (workspaceId: string) => {
    if (!(await leaveEditor())) return;
    if (state.workspaces.some((w) => w.id === workspaceId)) {
      store.selectWorkspace(workspaceId);
      setActiveId(null);
      setEditing(null);
      setTopicFilter(null);
      store.setDraft(null);
    }
  };

  return (
    <div className="app-shell text-foreground">
      <Titlebar t={t} context={context} status={store.saveStatus} onRetry={store.retrySave} />
      <div dir={t.dir} className="relative flex min-h-0 flex-1 overflow-hidden">
        <Sidebar
          t={t}
          workspaces={state.workspaces}
          current={workspace}
          topics={topics}
          activeTopic={topicFilter}
          query={query}
          onQuery={setQuery}
          onSelectWorkspace={openWorkspace}
          onAddWorkspace={store.addWorkspace}
          onRenameWorkspace={store.renameWorkspace}
          onSelectTopic={setTopicFilter}
          onOpenGraph={() => setGraph(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          onToggleLang={() => store.setLang(state.lang === "he" ? "en" : "he")}
          onDeleteWorkspace={(id) => {
            if (id === workspace.id) {
              setActiveId(null);
              setEditing(null);
              setTopicFilter(null);
              store.setDraft(null);
            }
            store.deleteWorkspace(id);
          }}
          collapsed={workspaceSidebarCollapsed}
          onToggleCollapsed={() => setWorkspaceSidebarCollapsed((collapsed) => !collapsed)}
        />

        <NoteList
          t={t}
          lang={state.lang}
          heading={heading}
          notes={filtered}
          otherWorkspaceMatches={otherWorkspaceMatches}
          activeId={activeId}
          onSelect={openNote}
          onNew={startNewNote}
          collapsed={notesSidebarCollapsed}
          onToggleCollapsed={() => setNotesSidebarCollapsed((collapsed) => !collapsed)}
        />

        <main className="flex-1 overflow-y-auto">
          {editing ? (
            <NoteEditor
              ref={editorRef}
              key={`${editing}-${editing === "edit" ? activeNote?.id : editorSession}`}
              t={t}
              note={editing === "edit" ? activeNote : null}
              workspaceId={workspace.id}
              allNotes={workspace.notes}
              allTopics={allTopicsAcrossWorkspaces}
              workspaces={state.workspaces}
              initialDraft={restoredDraft}
              initialPreview={state.prefs.editorPreview}
              aiSettings={state.prefs.ai}
              onDraftChange={store.setDraft}
              onCancel={() => {
                store.setDraft(null);
                setRestoredDraft(null);
                setEditing(null);
              }}
              onSave={commitNote}
            />
          ) : activeNote ? (
            <NoteView
              t={t}
              lang={state.lang}
              note={activeNote}
              backlinks={backlinks}
              workspaces={state.workspaces.map((w) => ({ id: w.id, name: w.name }))}
              currentWorkspaceId={workspace.id}
              onEdit={() => setEditing("edit")}
              onMove={(targetId) => {
                store.moveNote(activeNote.id, targetId);
                setActiveId(null);
              }}
              confirmDelete={state.prefs.confirmDelete}
              onDelete={async () => {
                const ok = await dialogs.confirm({
                  title: t.confirmDelete,
                  body: t.deleteNoteBody,
                  confirmLabel: t.delete,
                  cancelLabel: t.cancel,
                  tone: "danger",
                });
                if (ok) {
                  store.deleteNote(activeNote.id);
                  setActiveId(null);
                }
              }}
              onOpenNote={openNote}
              onSelectWorkspace={openWorkspace}
              onSelectTopic={(tp) => setTopicFilter(tp)}
              onAddComment={(text) => store.addComment(activeNote.id, text)}
              onEditComment={(id, text) => store.editComment(activeNote.id, id, text)}
              onDeleteComment={(id) => store.deleteComment(activeNote.id, id)}
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-4 px-12 text-center">
              <BrandMark size={44} />
              <h2 className="mt-2 font-serif text-3xl font-medium">{t.emptyTitle}</h2>
              <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
                {t.emptyBody}
              </p>
            </div>
          )}
        </main>

        {(workspaceSidebarCollapsed || notesSidebarCollapsed) && (
          <div className="absolute start-1 top-1/2 z-20 flex -translate-y-1/2 flex-col gap-1">
            {workspaceSidebarCollapsed && (
              <button
                type="button"
                onClick={() => setWorkspaceSidebarCollapsed(false)}
                aria-label={t.expandWorkspaceSidebar}
                aria-expanded={false}
                title={t.expandWorkspaceSidebar}
                className="flex size-7 items-center justify-center rounded-sm border border-border bg-paper text-muted-foreground shadow-drawer transition-colors hover:bg-drawer hover:text-foreground"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="size-4 rtl:rotate-180"
                  aria-hidden="true"
                >
                  <path d="m9 18 6-6-6-6" />
                </svg>
              </button>
            )}
            {notesSidebarCollapsed && (
              <button
                type="button"
                onClick={() => setNotesSidebarCollapsed(false)}
                aria-label={t.expandNotesSidebar}
                aria-expanded={false}
                title={t.expandNotesSidebar}
                className="flex size-7 items-center justify-center rounded-sm border border-border bg-paper text-muted-foreground shadow-drawer transition-colors hover:bg-drawer hover:text-foreground"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="size-4 rtl:rotate-180"
                  aria-hidden="true"
                >
                  <path d="m9 18 6-6-6-6" />
                </svg>
              </button>
            )}
          </div>
        )}

        <div className="absolute bottom-8 end-8 z-10">
          <button
            type="button"
            onClick={startNewNote}
            className="flex items-center gap-2 rounded-full bg-accent py-2.5 ps-3 pe-5 text-accent-foreground shadow-lift transition-shadow hover:shadow-xl"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              strokeWidth="2"
              stroke="currentColor"
              className="size-4"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            <span className="text-sm font-medium">{t.newNote}</span>
          </button>
        </div>

        {graph && (
          <GraphView
            t={t}
            workspaces={state.workspaces}
            currentWorkspaceId={workspace.id}
            onClose={() => setGraph(false)}
            onOpenNote={async (id) => {
              setGraph(false);
              await openNote(id);
            }}
          />
        )}

        {settingsOpen && (
          <Settings
            t={t}
            lang={state.lang}
            theme={theme}
            prefs={state.prefs}
            noteCount={state.workspaces.reduce((total, w) => total + w.notes.length, 0)}
            workspaceCount={state.workspaces.length}
            onTheme={store.setTheme}
            onLang={store.setLang}
            onPrefs={store.updatePrefs}
            onResetPrefs={store.resetPrefs}
            onExport={() => downloadBackup(state)}
            onImport={importFile}
            onClose={() => setSettingsOpen(false)}
          />
        )}
      </div>
    </div>
  );
}
