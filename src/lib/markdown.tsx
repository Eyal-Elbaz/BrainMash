import type { ReactNode } from "react";

type Ctx = {
  onTopic?: (topic: string) => void;
  onMention?: (noteId: string) => void;
  onWorkspace?: (workspaceId: string) => void;
};

const escapeRe = /[.*+?^${}()|[\]\\]/g;
export const escapeRegExp = (s: string) => s.replace(escapeRe, "\\$&");

/** Inline parser: bold, italic, code, mentions, topics, links, images. */
function inline(text: string, ctx: Ctx, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const re =
    /(@\[([^\]]*)\]\((note|workspace):([a-z0-9]+)\))|(\*\*([^*]+)\*\*)|(\*([^*]+)\*)|(`([^`]+)`)|(\[([^\]]+)\]\((https?:\/\/[^)\s]+)\))|(#([\p{L}\p{N}_-]{1,40}))|(!\[([^\]]*)\]\(([^)\s]+)\))/giu;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) nodes.push(text.slice(last, m.index));
    const key = `${keyPrefix}-i${i++}`;
    if (m[1]) {
      const kind = m[3]!;
      const id = m[4]!;
      if (kind === "workspace") {
        nodes.push(
          <button
            key={key}
            type="button"
            onClick={() => ctx.onWorkspace?.(id)}
            className="mx-0.5 inline-flex items-center gap-1 rounded-sm bg-foreground/5 px-1.5 align-baseline text-xs text-foreground ring-1 ring-border transition-colors hover:bg-foreground/10 hover:text-accent"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              className="inline size-3 shrink-0"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M2.25 12.75V12A2.25 2.25 0 0 1 4.5 9.75h15A2.25 2.25 0 0 1 21.75 12v.75m-8.69-6.44-2.12-2.12a1.5 1.5 0 0 0-1.061-.44H4.5A2.25 2.25 0 0 0 2.25 6v12a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9a2.25 2.25 0 0 0-2.25-2.25h-5.379a1.5 1.5 0 0 1-1.06-.44Z"
              />
            </svg>
            <span>{m[2]}</span>
          </button>,
        );
      } else {
        nodes.push(
          <button
            key={key}
            type="button"
            onClick={() => ctx.onMention?.(id)}
            className="mx-0.5 inline-flex items-center rounded-sm bg-accent/5 px-1.5 align-baseline text-accent ring-1 ring-accent/15 transition-colors hover:bg-accent/10"
          >
            @{m[2]}
          </button>,
        );
      }
    } else if (m[5]) {
      nodes.push(
        <strong key={key} className="font-semibold">
          {m[6]}
        </strong>,
      );
    } else if (m[7]) {
      nodes.push(
        <em key={key} className="italic">
          {m[8]}
        </em>,
      );
    } else if (m[9]) {
      nodes.push(
        <code key={key} className="rounded-sm bg-drawer px-1.5 py-0.5 font-mono text-[0.85em]">
          {m[10]}
        </code>,
      );
    } else if (m[11]) {
      nodes.push(
        <a
          key={key}
          href={m[13]}
          target="_blank"
          rel="noreferrer"
          className="text-accent underline decoration-accent/30 underline-offset-4"
        >
          {m[12]}
        </a>,
      );
    } else if (m[14]) {
      const topic = m[15]!;
      nodes.push(
        <button
          key={key}
          type="button"
          onClick={() => ctx.onTopic?.(topic)}
          className="mx-0.5 align-baseline text-accent/80 transition-colors hover:text-accent"
        >
          #{topic}
        </button>,
      );
    } else if (m[16]) {
      nodes.push(
        <img
          key={key}
          src={m[18]}
          alt={m[17] ?? ""}
          loading="lazy"
          className="my-2 block max-w-full rounded-sm ring-1 ring-border"
        />,
      );
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

export function renderMarkdown(src: string, ctx: Ctx = {}): ReactNode[] {
  const lines = src.replace(/\r/g, "").split("\n");
  const out: ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i]!;
    if (!line.trim()) {
      i++;
      continue;
    }
    const h = /^(#{1,4})\s+(.*)$/.exec(line);
    // A heading needs a space after hashes; "#topic" is a tag, not a heading.
    if (h) {
      const level = h[1]!.length;
      const cls =
        level <= 2
          ? "font-serif text-[1.27em] font-medium text-foreground mt-10"
          : "font-serif text-[1.06em] font-medium text-foreground mt-8";
      out.push(
        <p key={key++} className={cls}>
          {inline(h[2]!, ctx, `h${key}`)}
        </p>,
      );
      i++;
      continue;
    }
    if (/^>\s?/.test(line)) {
      const buf: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i]!)) {
        buf.push(lines[i]!.replace(/^>\s?/, ""));
        i++;
      }
      out.push(
        <blockquote
          key={key++}
          className="border-accent/25 py-1 text-muted-foreground italic border-s-2 ps-6"
        >
          {inline(buf.join(" "), ctx, `q${key}`)}
        </blockquote>,
      );
      continue;
    }
    if (/^\s*([-*]|\d+\.)\s+/.test(line)) {
      const ordered = /^\s*\d+\./.test(line);
      const item = ordered ? /^\s*\d+\.\s+/ : /^\s*[-*]\s+/;
      const startMatch = ordered ? /^\s*(\d+)\./.exec(line) : null;
      const startNum = startMatch ? parseInt(startMatch[1]!, 10) : 1;
      const items: string[] = [];
      while (i < lines.length) {
        if (item.test(lines[i]!)) {
          items.push(lines[i]!.replace(item, ""));
          i++;
          continue;
        }
        // A blank line between items of the same kind keeps one list, so its
        // numbering keeps counting instead of restarting at 1 for each item.
        let j = i;
        while (j < lines.length && !lines[j]!.trim()) j++;
        if (j > i && j < lines.length && item.test(lines[j]!)) {
          i = j;
          continue;
        }
        break;
      }
      if (ordered) {
        out.push(
          <ol
            key={key++}
            start={startNum}
            className="space-y-2 ps-5 list-decimal marker:text-accent/50"
          >
            {items.map((it, n) => (
              <li key={n}>{inline(it, ctx, `l${key}-${n}`)}</li>
            ))}
          </ol>,
        );
      } else {
        out.push(
          <ul key={key++} className="space-y-2 ps-5 list-disc marker:text-accent/50">
            {items.map((it, n) => (
              <li key={n}>{inline(it, ctx, `l${key}-${n}`)}</li>
            ))}
          </ul>,
        );
      }
      continue;
    }
    if (/^(---|\*\*\*)\s*$/.test(line)) {
      out.push(<hr key={key++} className="border-border" />);
      i++;
      continue;
    }
    const buf: string[] = [];
    while (
      i < lines.length &&
      lines[i]!.trim() &&
      !/^(#{1,4}\s|>|\s*([-*]|\d+\.)\s)/.test(lines[i]!)
    ) {
      buf.push(lines[i]!);
      i++;
    }
    out.push(
      <p key={key++} className="text-pretty">
        {inline(buf.join(" "), ctx, `p${key}`)}
      </p>,
    );
  }
  return out;
}
