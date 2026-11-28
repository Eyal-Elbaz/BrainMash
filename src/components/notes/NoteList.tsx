import type { Strings } from "@/lib/i18n";
import { orderedTopics, plainText, type Note } from "@/lib/notes-store";

export type CrossWorkspaceMatch = {
  note: Note;
  workspaceId: string;
  workspaceName: string;
};

type Props = {
  t: Strings;
  lang: string;
  heading: string;
  notes: Note[];
  otherWorkspaceMatches?: CrossWorkspaceMatch[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
};

export function NoteList({
  t,
  lang,
  heading,
  notes,
  otherWorkspaceMatches,
  activeId,
  onSelect,
  onNew,
  collapsed,
  onToggleCollapsed,
}: Props) {
  const fmt = new Intl.DateTimeFormat(lang === "he" ? "he-IL" : "en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  return (
    <nav
      aria-hidden={collapsed}
      className={`flex shrink-0 flex-col overflow-hidden border-border transition-[width,opacity] duration-200 ${
        collapsed ? "invisible w-0 border-e-0 opacity-0" : "visible w-80 border-e opacity-100"
      }`}
    >
      <header className="flex items-center justify-between border-b border-border p-6">
        <h2 className="truncate text-sm font-semibold">{heading}</h2>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onNew}
            aria-label={t.newNote}
            title={t.newNote}
            className="flex size-7 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-accent"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              strokeWidth="1.5"
              stroke="currentColor"
              className="size-4"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
          </button>
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label={t.collapseNotesSidebar}
            title={t.collapseNotesSidebar}
            className="flex size-7 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              className="size-4"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="m15 18-6-6 6-6" />
            </svg>
          </button>
        </div>
      </header>

      <div className="flex-1 divide-y divide-border overflow-y-auto">
        {notes.length === 0 && <p className="p-6 text-xs text-muted-foreground">{t.noNotes}</p>}
        {notes.map((note) => {
          const active = note.id === activeId;
          const topics = orderedTopics(note);
          return (
            <article
              key={note.id}
              onClick={() => onSelect(note.id)}
              className={`group relative cursor-pointer p-6 transition-colors ${
                active ? "bg-accent/[0.03]" : "hover:bg-foreground/[0.03]"
              }`}
            >
              <div
                className={`absolute inset-y-0 start-0 w-0.5 bg-accent transition-opacity ${
                  active ? "opacity-100" : "opacity-0 group-hover:opacity-40"
                }`}
              />
              <div className="flex flex-col gap-2">
                <span className="flex items-center gap-2 text-[10px] tabular-nums text-muted-foreground">
                  {fmt.format(note.updatedAt)}
                  {note.comments.length > 0 && (
                    <span
                      className="ms-auto inline-flex items-center gap-1"
                      title={`${note.comments.length} ${t.commentsCount}`}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        className="size-3"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z"
                        />
                      </svg>
                      {note.comments.length}
                    </span>
                  )}
                </span>
                <h4 className="text-sm leading-snug font-medium">{note.title || "—"}</h4>
                <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                  {plainText(note.body)}
                </p>
                {topics.length > 0 && (
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {topics.slice(0, 3).map((tp, i) => (
                      <span
                        key={tp}
                        className={`rounded-full px-1.5 py-0.5 text-[9px] ${
                          i === 0
                            ? "bg-accent/10 text-accent"
                            : "bg-foreground/5 text-muted-foreground"
                        }`}
                      >
                        #{tp}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </article>
          );
        })}

        {otherWorkspaceMatches && otherWorkspaceMatches.length > 0 && (
          <div className="border-t border-border bg-foreground/[0.015] p-5">
            <div className="mb-3 flex items-center justify-between text-[11px] font-medium text-muted-foreground">
              <span>{t.notesInOtherWorkspaces}</span>
              <span className="rounded-full bg-accent/10 px-1.5 py-0.5 text-[10px] tabular-nums font-semibold text-accent">
                {otherWorkspaceMatches.length}
              </span>
            </div>
            <div className="space-y-1.5">
              {otherWorkspaceMatches.map(({ note, workspaceName }) => (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => onSelect(note.id)}
                  className="group flex w-full flex-col gap-1 rounded-sm p-2.5 text-start ring-1 ring-border/50 transition-colors hover:bg-foreground/5 hover:ring-accent/30"
                >
                  <div className="flex items-center justify-between gap-1 text-xs">
                    <span className="truncate font-medium group-hover:text-accent">
                      {note.title || "—"}
                    </span>
                    <span className="shrink-0 rounded bg-foreground/5 px-1.5 py-0.5 text-[10px] text-muted-foreground">
                      {workspaceName}
                    </span>
                  </div>
                  <p className="line-clamp-1 text-[11px] text-muted-foreground">
                    {plainText(note.body)}
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
