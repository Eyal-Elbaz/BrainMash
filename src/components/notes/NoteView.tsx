import { useEffect, useRef, useState } from "react";
import type { Strings } from "@/lib/i18n";
import { renderMarkdown } from "@/lib/markdown";
import { orderedTopics, plainText, wordCount, type Note } from "@/lib/notes-store";
import { Comments } from "./Comments";

export type BacklinkItem = Note & {
  workspaceId?: string;
  workspaceName?: string;
  isCrossWorkspace?: boolean;
};

type Props = {
  t: Strings;
  lang: string;
  note: Note;
  backlinks: BacklinkItem[];
  workspaces: { id: string; name: string }[];
  currentWorkspaceId: string;
  onEdit: () => void;
  onMove: (workspaceId: string) => void;
  confirmDelete: boolean;
  onDelete: () => void;
  onOpenNote: (id: string) => void;
  onSelectWorkspace?: (workspaceId: string) => void;
  onSelectTopic: (topic: string) => void;
  onAddComment: (text: string) => void;
  onEditComment: (id: string, text: string) => void;
  onDeleteComment: (id: string) => void;
};

export function NoteView({
  t,
  lang,
  note,
  backlinks,
  workspaces,
  currentWorkspaceId,
  onEdit,
  onMove,
  confirmDelete,
  onDelete,
  onOpenNote,
  onSelectWorkspace,
  onSelectTopic,
  onAddComment,
  onEditComment,
  onDeleteComment,
}: Props) {
  const topics = orderedTopics(note);
  const [moveOpen, setMoveOpen] = useState(false);
  const moveRef = useRef<HTMLDivElement>(null);
  const otherWorkspaces = workspaces.filter((w) => w.id !== currentWorkspaceId);

  useEffect(() => {
    if (!moveOpen) return;
    const onDown = (event: MouseEvent) => {
      if (!moveRef.current?.contains(event.target as Node)) setMoveOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [moveOpen]);

  const fmt = new Intl.DateTimeFormat(lang === "he" ? "he-IL" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="mx-auto w-full px-12 pt-16 pb-32" style={{ maxWidth: "var(--note-width)" }}>
      <header className="mb-12 space-y-6">
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span>
            {t.updated}: {fmt.format(note.updatedAt)}
          </span>
          <span aria-hidden>•</span>
          <span className="tabular-nums">
            {wordCount(note.body)} {t.words}
          </span>
          <div className="ms-auto flex items-center gap-2">
            {otherWorkspaces.length > 0 && (
              <div ref={moveRef} className="relative">
                <button
                  type="button"
                  onClick={() => setMoveOpen((open) => !open)}
                  aria-haspopup="menu"
                  aria-expanded={moveOpen}
                  className="rounded-sm px-2.5 py-1 text-xs text-foreground ring-1 ring-border transition-colors hover:bg-foreground/5"
                >
                  {t.moveTo}
                </button>
                {moveOpen && (
                  <ul
                    role="menu"
                    aria-label={t.moveToWorkspace}
                    className="absolute end-0 top-full z-30 mt-1 w-48 rounded-sm bg-card py-1 shadow-lift ring-1 ring-border"
                  >
                    {otherWorkspaces.map((workspace) => (
                      <li key={workspace.id}>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setMoveOpen(false);
                            onMove(workspace.id);
                          }}
                          className="block w-full truncate px-3 py-1.5 text-start text-xs transition-colors hover:bg-foreground/5"
                        >
                          {workspace.name}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
            <button
              type="button"
              onClick={onEdit}
              className="rounded-sm px-2.5 py-1 text-xs text-foreground ring-1 ring-border transition-colors hover:bg-foreground/5"
            >
              {t.edit}
            </button>
            <button
              type="button"
              onClick={onDelete}
              className="rounded-sm px-2 py-1 text-xs text-destructive/80 transition-colors hover:bg-destructive/8"
            >
              {t.delete}
            </button>
          </div>
        </div>

        <h1 className="font-serif text-[2.6rem] leading-[1.2] font-medium tracking-tight text-balance">
          {note.title}
        </h1>

        {topics.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {topics.map((tp, i) => (
              <button
                key={tp}
                type="button"
                onClick={() => onSelectTopic(tp)}
                className={`inline-flex items-center rounded-sm px-2 py-0.5 text-xs font-medium transition-colors ${
                  i === 0
                    ? "bg-accent/10 text-accent ring-1 ring-accent/20"
                    : "bg-foreground/5 text-muted-foreground ring-1 ring-border hover:text-foreground"
                }`}
                title={i === 0 ? t.mainTopic : undefined}
              >
                #{tp}
              </button>
            ))}
          </div>
        )}
      </header>

      <div className="note-prose space-y-6 font-serif">
        {renderMarkdown(note.body, {
          onMention: onOpenNote,
          onTopic: onSelectTopic,
          onWorkspace: onSelectWorkspace,
        })}
      </div>

      <Comments
        t={t}
        lang={lang}
        comments={note.comments}
        confirmDelete={confirmDelete}
        onAdd={onAddComment}
        onEdit={onEditComment}
        onDelete={onDeleteComment}
        onTopic={onSelectTopic}
        onMention={onOpenNote}
        onWorkspace={onSelectWorkspace}
      />

      <section className="mt-16 border-t border-border pt-10">
        <h3 className="label-caps mb-6">
          {backlinks.length} {t.linkedHere}
        </h3>
        {backlinks.length === 0 ? (
          <p className="text-xs text-muted-foreground">{t.noBacklinks}</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {backlinks.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => onOpenNote(b.id)}
                className="rounded-sm bg-drawer p-4 text-start ring-1 ring-border transition-colors hover:ring-accent/30"
              >
                <div className="mb-1 flex items-center justify-between gap-2">
                  <h5 className="text-sm font-medium truncate">{b.title}</h5>
                  {b.isCrossWorkspace && b.workspaceName && (
                    <span className="shrink-0 inline-flex items-center gap-1 rounded bg-accent/10 px-1.5 py-0.5 text-[10px] font-medium text-accent ring-1 ring-accent/20">
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        className="size-2.5"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M2.25 12.75V12A2.25 2.25 0 0 1 4.5 9.75h15A2.25 2.25 0 0 1 21.75 12v.75m-8.69-6.44-2.12-2.12a1.5 1.5 0 0 0-1.061-.44H4.5A2.25 2.25 0 0 0 2.25 6v12a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9a2.25 2.25 0 0 0-2.25-2.25h-5.379a1.5 1.5 0 0 1-1.06-.44Z"
                        />
                      </svg>
                      {b.workspaceName}
                    </span>
                  )}
                </div>
                <p className="line-clamp-2 text-xs text-muted-foreground">{plainText(b.body)}</p>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
