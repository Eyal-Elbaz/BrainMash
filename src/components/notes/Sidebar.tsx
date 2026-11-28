import { useState } from "react";
import { useDialogs } from "@/components/Dialog";
import type { Strings } from "@/lib/i18n";
import type { Workspace } from "@/lib/notes-store";

type Props = {
  t: Strings;
  workspaces: Workspace[];
  current: Workspace;
  topics: { topic: string; count: number }[];
  activeTopic: string | null;
  query: string;
  onQuery: (v: string) => void;
  onSelectWorkspace: (id: string) => void;
  onAddWorkspace: (name: string) => void;
  onRenameWorkspace: (id: string, name: string) => void;
  onDeleteWorkspace: (id: string) => void;
  onSelectTopic: (topic: string | null) => void;
  onOpenGraph: () => void;
  onOpenSettings: () => void;
  onToggleLang: () => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
};

export function Sidebar({
  t,
  workspaces,
  current,
  topics,
  activeTopic,
  query,
  onQuery,
  onSelectWorkspace,
  onAddWorkspace,
  onRenameWorkspace,
  onDeleteWorkspace,
  onSelectTopic,
  onOpenGraph,
  onOpenSettings,
  onToggleLang,
  collapsed,
  onToggleCollapsed,
}: Props) {
  const dialogs = useDialogs();
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");

  const rename = async (workspace: Workspace) => {
    const name = await dialogs.prompt({
      title: t.rename,
      label: t.workspaceName,
      defaultValue: workspace.name,
      confirmLabel: t.save,
      cancelLabel: t.cancel,
    });
    if (name && name !== workspace.name) onRenameWorkspace(workspace.id, name);
  };

  const remove = async (workspace: Workspace) => {
    const ok = await dialogs.confirm({
      title: t.deleteWorkspace,
      body: t.deleteWorkspaceBody,
      confirmLabel: t.delete,
      cancelLabel: t.cancel,
      tone: "danger",
    });
    if (ok) onDeleteWorkspace(workspace.id);
  };

  return (
    <aside
      aria-hidden={collapsed}
      className={`flex shrink-0 flex-col overflow-hidden border-border bg-drawer transition-[width,opacity] duration-200 ${
        collapsed ? "invisible w-0 border-e-0 opacity-0" : "visible w-64 border-e opacity-100"
      }`}
    >
      <div className="shrink-0 space-y-8 p-6">
        <div className="flex items-center gap-3">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-sm bg-accent ring-1 ring-border">
            <span className="font-serif text-xs text-accent-foreground">
              {current.name.slice(0, 2)}
            </span>
          </div>
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-medium">{current.name}</span>
            <span className="text-[11px] text-muted-foreground">
              {current.notes.length} {t.items}
            </span>
          </div>
          <div className="ms-auto flex shrink-0 items-center gap-0.5">
            <button
              type="button"
              onClick={onToggleLang}
              title={t.languageLabel}
              className="rounded-sm px-1.5 py-1 text-[11px] text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground"
            >
              {t.language}
            </button>
            <button
              type="button"
              onClick={onToggleCollapsed}
              aria-label={t.collapseWorkspaceSidebar}
              aria-expanded={!collapsed}
              title={t.collapseWorkspaceSidebar}
              className="flex size-7 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground"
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
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>
          </div>
        </div>

        <div className="relative">
          <input
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            placeholder={t.search}
            className="w-full rounded-sm bg-paper/70 px-3 py-2 text-sm ring-1 ring-border outline-none placeholder:text-muted-foreground/70 focus:ring-ring"
          />
        </div>
      </div>

      <nav className="min-h-0 flex-1 space-y-6 overflow-y-auto px-6 pb-6">
        <div>
          <h3 className="label-caps mb-3">{t.workspaces}</h3>
          <ul className="space-y-1">
            {workspaces.map((workspace) => (
              <li key={workspace.id} className="group relative">
                <button
                  type="button"
                  onClick={() => onSelectWorkspace(workspace.id)}
                  className={`w-full truncate rounded-sm px-2 py-1.5 pe-14 text-start text-sm transition-colors ${
                    workspace.id === current.id
                      ? "bg-accent/8 font-medium text-accent"
                      : "text-muted-foreground hover:bg-foreground/5"
                  }`}
                >
                  {workspace.name}
                </button>
                <span className="absolute inset-y-0 end-1 flex items-center gap-0.5 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 hover-none:opacity-100">
                  <button
                    type="button"
                    onClick={() => void rename(workspace)}
                    aria-label={t.rename}
                    title={t.rename}
                    className="flex size-6 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-foreground/10 hover:text-foreground"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="size-3.5"
                      aria-hidden="true"
                    >
                      <path d="M12 20h9" />
                      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                    </svg>
                  </button>
                  {workspaces.length > 1 && (
                    <button
                      type="button"
                      onClick={() => void remove(workspace)}
                      aria-label={t.deleteWorkspace}
                      title={t.deleteWorkspace}
                      className="flex size-6 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="size-3.5"
                        aria-hidden="true"
                      >
                        <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" />
                      </svg>
                    </button>
                  )}
                </span>
              </li>
            ))}
          </ul>
          {adding ? (
            <input
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={() => {
                if (draft.trim()) onAddWorkspace(draft.trim());
                setDraft("");
                setAdding(false);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.blur();
                if (e.key === "Escape") {
                  setDraft("");
                  setAdding(false);
                }
              }}
              placeholder={t.workspaceName}
              className="mt-2 w-full rounded-sm bg-foreground/5 px-2 py-1.5 text-sm outline-none focus:ring-1 focus:ring-ring"
            />
          ) : (
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="mt-2 px-2 text-[11px] text-muted-foreground transition-colors hover:text-accent"
            >
              + {t.newWorkspace}
            </button>
          )}
        </div>

        <div>
          <h3 className="label-caps mb-3">{t.topics}</h3>
          <ul className="space-y-1">
            <li>
              <button
                type="button"
                onClick={() => onSelectTopic(null)}
                className={`flex w-full items-center justify-between rounded-sm px-2 py-1.5 text-sm transition-colors ${
                  activeTopic === null
                    ? "bg-accent/8 font-medium text-accent"
                    : "text-muted-foreground hover:bg-foreground/5"
                }`}
              >
                <span>{t.allNotes}</span>
                <span className="text-[11px] tabular-nums opacity-60">{current.notes.length}</span>
              </button>
            </li>
            {topics.map(({ topic, count }) => (
              <li key={topic}>
                <button
                  type="button"
                  onClick={() => onSelectTopic(topic)}
                  className={`flex w-full items-center justify-between rounded-sm px-2 py-1.5 text-sm transition-colors ${
                    activeTopic === topic
                      ? "bg-accent/8 font-medium text-accent"
                      : "text-muted-foreground hover:bg-foreground/5"
                  }`}
                >
                  <span className="truncate">
                    <span className="opacity-50">#</span>
                    {topic}
                  </span>
                  <span className="text-[11px] tabular-nums opacity-60">{count}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      <div className="shrink-0 space-y-3 border-t border-border p-4">
        <button
          type="button"
          onClick={onOpenGraph}
          className="group relative block aspect-video w-full overflow-hidden rounded-sm bg-paper/60 ring-1 ring-border"
        >
          <GraphThumb />
          <span className="absolute inset-0 flex items-center justify-center bg-drawer/60 text-[11px] font-medium opacity-0 transition-opacity group-hover:opacity-100">
            {t.openGraph}
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground"
        >
          <SettingsIcon />
          <span className="flex-1 text-start">{t.settings}</span>
        </button>
      </div>
    </aside>
  );
}

function GraphThumb() {
  return (
    <svg viewBox="0 0 160 100" className="size-full text-accent/60">
      <g stroke="currentColor" strokeWidth="0.6" opacity="0.6">
        <line x1="40" y1="30" x2="80" y2="50" />
        <line x1="80" y1="50" x2="120" y2="28" />
        <line x1="80" y1="50" x2="60" y2="78" />
        <line x1="80" y1="50" x2="118" y2="72" />
        <line x1="40" y1="30" x2="60" y2="78" />
      </g>
      <g fill="currentColor">
        <circle cx="80" cy="50" r="4" />
        <circle cx="40" cy="30" r="2.5" />
        <circle cx="120" cy="28" r="2.5" />
        <circle cx="60" cy="78" r="2.5" />
        <circle cx="118" cy="72" r="2.5" />
      </g>
    </svg>
  );
}

function SettingsIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-4"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
    </svg>
  );
}
