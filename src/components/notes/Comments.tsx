import { useEffect, useRef, useState } from "react";
import { useDialogs } from "@/components/Dialog";
import type { Strings } from "@/lib/i18n";
import { renderMarkdown } from "@/lib/markdown";
import type { Comment } from "@/lib/notes-store";

type Props = {
  t: Strings;
  lang: string;
  comments: Comment[];
  onAdd: (text: string) => void;
  onEdit: (id: string, text: string) => void;
  onDelete: (id: string) => void;
  confirmDelete?: boolean;
  /** Comment text is written in Markdown; these make topics and mentions clickable. */
  onTopic?: (topic: string) => void;
  onMention?: (noteId: string) => void;
  onWorkspace?: (workspaceId: string) => void;
};

function useAutoGrow(value: string) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 280)}px`;
  }, [value]);
  return ref;
}

export function Comments({
  t,
  lang,
  comments,
  onAdd,
  onEdit,
  onDelete,
  confirmDelete = true,
  onTopic,
  onMention,
  onWorkspace,
}: Props) {
  const [draft, setDraft] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const draftRef = useAutoGrow(draft);
  const editRef = useAutoGrow(editText);
  const dialogs = useDialogs();

  const fmt = new Intl.DateTimeFormat(lang === "he" ? "he-IL" : "en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

  // Comment Markdown is rendered with the note's own topic and mention handlers.
  const mdCtx = {
    ...(onTopic ? { onTopic } : {}),
    ...(onMention ? { onMention } : {}),
    ...(onWorkspace ? { onWorkspace } : {}),
  };

  const post = () => {
    const text = draft.trim();
    if (!text) return;
    onAdd(text);
    setDraft("");
  };

  const commitEdit = () => {
    const text = editText.trim();
    if (editingId && text) onEdit(editingId, text);
    setEditingId(null);
  };

  return (
    <section className="mt-20 border-t border-border pt-10" aria-labelledby="comments-heading">
      <div className="mb-7 flex items-baseline gap-3">
        <h3 id="comments-heading" className="font-serif text-xl font-medium">
          {t.comments}
        </h3>
        {comments.length > 0 && (
          <span className="text-xs tabular-nums text-muted-foreground">{comments.length}</span>
        )}
      </div>

      {comments.length === 0 ? (
        <p className="mb-6 max-w-[52ch] text-sm leading-relaxed text-muted-foreground">
          {t.noComments}
        </p>
      ) : (
        <ol className="mb-8 space-y-6">
          {comments.map((c) => (
            <li key={c.id} className="group border-s-2 border-accent/25 ps-5">
              {editingId === c.id ? (
                <div className="space-y-2">
                  <textarea
                    ref={editRef}
                    autoFocus
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) commitEdit();
                      if (e.key === "Escape") setEditingId(null);
                    }}
                    className="w-full resize-none rounded-sm bg-card px-3 py-2 text-[15px] leading-relaxed ring-1 ring-border outline-none focus:ring-ring"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={commitEdit}
                      className="rounded-sm bg-accent px-3 py-1 text-xs font-medium text-accent-foreground hover:bg-accent/90"
                    >
                      {t.save}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="rounded-sm px-3 py-1 text-xs text-muted-foreground hover:bg-foreground/5"
                    >
                      {t.cancel}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="space-y-3 text-[15px] leading-relaxed">
                    {renderMarkdown(c.text, mdCtx)}
                  </div>
                  <div className="mt-1.5 flex items-center gap-3 text-[11px] text-muted-foreground">
                    <time className="tabular-nums">{fmt.format(c.createdAt)}</time>
                    {c.editedAt && <span>· {t.edited}</span>}
                    <span className="ms-auto flex gap-1 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(c.id);
                          setEditText(c.text);
                        }}
                        className="rounded-sm px-1.5 py-0.5 hover:bg-foreground/5 hover:text-foreground"
                      >
                        {t.edit}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          if (confirmDelete) {
                            const ok = await dialogs.confirm({
                              title: t.confirmDeleteComment,
                              confirmLabel: t.delete,
                              cancelLabel: t.cancel,
                              tone: "danger",
                            });
                            if (!ok) return;
                          }
                          onDelete(c.id);
                        }}
                        className="rounded-sm px-1.5 py-0.5 hover:bg-destructive/10 hover:text-destructive"
                      >
                        {t.delete}
                      </button>
                    </span>
                  </div>
                </>
              )}
            </li>
          ))}
        </ol>
      )}

      <div className="rounded-sm bg-card ring-1 ring-border transition-shadow focus-within:ring-ring">
        <textarea
          ref={draftRef}
          rows={2}
          value={draft}
          placeholder={t.commentPlaceholder}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
              e.preventDefault();
              post();
            }
          }}
          className="block w-full resize-none bg-transparent px-4 pt-3 text-[15px] leading-relaxed outline-none placeholder:text-muted-foreground/60"
        />
        <div className="flex items-center justify-between px-3 pb-2.5 pt-1">
          <span className="text-[11px] text-muted-foreground/70">{t.commentHint}</span>
          <button
            type="button"
            disabled={!draft.trim()}
            onClick={post}
            className="rounded-sm bg-accent px-3.5 py-1.5 text-xs font-medium text-accent-foreground transition-opacity hover:bg-accent/90 disabled:opacity-30"
          >
            {t.addComment}
          </button>
        </div>
      </div>
    </section>
  );
}
