import { useEffect, useMemo, useRef, useState } from "react";
import type { Strings } from "@/lib/i18n";
import { extractMentions, orderedTopics, type Workspace } from "@/lib/notes-store";

type P = {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  title: string;
  workspaceName?: string;
  workspaceColor?: string;
};

const WS_COLORS = [
  "hsl(var(--accent))",
  "hsl(150 50% 45%)",
  "hsl(210 65% 55%)",
  "hsl(35 85% 50%)",
  "hsl(280 55% 55%)",
  "hsl(340 65% 55%)",
];

export function GraphView({
  t,
  workspaces,
  currentWorkspaceId,
  onClose,
  onOpenNote,
}: {
  t: Strings;
  workspaces: Workspace[];
  currentWorkspaceId: string;
  onClose: () => void;
  onOpenNote: (id: string) => void;
}) {
  const W = 900;
  const H = 560;
  const [mode, setMode] = useState<"current" | "all">("current");
  const [, force] = useState(0);
  const [hover, setHover] = useState<string | null>(null);
  const nodesRef = useRef<P[]>([]);

  const currentWorkspace = workspaces.find((w) => w.id === currentWorkspaceId);

  const activeNotes = useMemo(() => {
    if (mode === "current") return currentWorkspace?.notes ?? [];
    return workspaces.flatMap((w) => w.notes);
  }, [mode, currentWorkspace, workspaces]);

  const noteToWs = useMemo(() => {
    const map = new Map<string, { id: string; name: string; color: string }>();
    workspaces.forEach((ws, idx) => {
      const color = WS_COLORS[idx % WS_COLORS.length]!;
      for (const n of ws.notes) {
        map.set(n.id, { id: ws.id, name: ws.name, color });
      }
    });
    return map;
  }, [workspaces]);

  const edges = useMemo(() => {
    const list: { a: string; b: string; strong: boolean; cross: boolean }[] = [];
    const seen = new Set<string>();
    for (const n of activeNotes) {
      for (const m of extractMentions(n.body)) {
        if (!activeNotes.some((x) => x.id === m)) continue;
        const key = [n.id, m].sort().join("|");
        if (!seen.has(key)) {
          seen.add(key);
          const isCross = noteToWs.get(n.id)?.id !== noteToWs.get(m)?.id;
          list.push({ a: n.id, b: m, strong: true, cross: isCross });
        }
      }
    }
    for (let i = 0; i < activeNotes.length; i++) {
      for (let j = i + 1; j < activeNotes.length; j++) {
        const shared = orderedTopics(activeNotes[i]!).some((tp) =>
          orderedTopics(activeNotes[j]!).includes(tp),
        );
        const key = [activeNotes[i]!.id, activeNotes[j]!.id].sort().join("|");
        if (shared && !seen.has(key)) {
          seen.add(key);
          const isCross =
            noteToWs.get(activeNotes[i]!.id)?.id !== noteToWs.get(activeNotes[j]!.id)?.id;
          list.push({
            a: activeNotes[i]!.id,
            b: activeNotes[j]!.id,
            strong: false,
            cross: isCross,
          });
        }
      }
    }
    return list;
  }, [activeNotes, noteToWs]);

  useEffect(() => {
    nodesRef.current = activeNotes.map((n, i) => {
      const angle = (i / Math.max(activeNotes.length, 1)) * Math.PI * 2;
      const deg = edges.filter((e) => e.a === n.id || e.b === n.id).length;
      const wsInfo = noteToWs.get(n.id);
      return {
        id: n.id,
        title: n.title,
        workspaceName: wsInfo?.name,
        workspaceColor: wsInfo?.color,
        x: W / 2 + Math.cos(angle) * 180,
        y: H / 2 + Math.sin(angle) * 140,
        vx: 0,
        vy: 0,
        r: 5 + Math.min(deg, 6) * 1.6,
      };
    });

    let frame = 0;
    let raf = 0;
    const step = () => {
      const nodes = nodesRef.current;
      const byId = new Map(nodes.map((n) => [n.id, n]));
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i]!;
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j]!;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const d2 = dx * dx + dy * dy || 1;
          const rep = 12000 / d2;
          const d = Math.sqrt(d2);
          a.vx -= (dx / d) * rep;
          a.vy -= (dy / d) * rep;
          b.vx += (dx / d) * rep;
          b.vy += (dy / d) * rep;
        }
      }
      for (const e of edges) {
        const a = byId.get(e.a);
        const b = byId.get(e.b);
        if (!a || !b) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 1;
        const target = e.strong ? 130 : 200;
        const k = (d - target) * (e.strong ? 0.008 : 0.003);
        a.vx += (dx / d) * k * d * 0.02;
        a.vy += (dy / d) * k * d * 0.02;
        b.vx -= (dx / d) * k * d * 0.02;
        b.vy -= (dy / d) * k * d * 0.02;
      }
      for (const n of nodes) {
        n.vx += (W / 2 - n.x) * 0.002;
        n.vy += (H / 2 - n.y) * 0.002;
        n.vx *= 0.82;
        n.vy *= 0.82;
        n.x = Math.max(40, Math.min(W - 40, n.x + n.vx));
        n.y = Math.max(30, Math.min(H - 30, n.y + n.vy));
      }
      force((v) => v + 1);
      if (frame++ < 320) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [activeNotes, edges, noteToWs]);

  const nodes = nodesRef.current;
  const byId = new Map(nodes.map((n) => [n.id, n]));

  return (
    <div className="absolute inset-0 z-50 flex flex-col bg-paper/95 backdrop-blur-sm">
      <header className="flex items-center justify-between border-b border-border px-8 py-4">
        <div className="flex items-center gap-4">
          <h2 className="font-serif text-lg font-medium">{t.graph}</h2>
          {workspaces.length > 1 && (
            <div className="inline-flex rounded-sm bg-foreground/5 p-0.5 ring-1 ring-border text-xs">
              <button
                type="button"
                onClick={() => setMode("current")}
                className={`rounded-sm px-2.5 py-1 transition-colors ${
                  mode === "current"
                    ? "bg-card text-foreground font-medium shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {currentWorkspace?.name ?? t.currentWorkspaceGraph}
              </button>
              <button
                type="button"
                onClick={() => setMode("all")}
                className={`rounded-sm px-2.5 py-1 transition-colors ${
                  mode === "all"
                    ? "bg-card text-foreground font-medium shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {t.allWorkspacesGraph}
              </button>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-sm px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-foreground/5"
        >
          {t.cancel}
        </button>
      </header>
      <div className="flex flex-1 items-center justify-center p-6">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full max-w-5xl">
          {edges.map((e) => {
            const a = byId.get(e.a);
            const b = byId.get(e.b);
            if (!a || !b) return null;
            return (
              <line
                key={`${e.a}-${e.b}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                strokeDasharray={e.cross ? "4 3" : undefined}
                className={
                  e.cross
                    ? "stroke-accent/70"
                    : e.strong
                      ? "stroke-accent/40"
                      : "stroke-foreground/10"
                }
                strokeWidth={e.cross ? 1.5 : e.strong ? 1.2 : 0.7}
              />
            );
          })}
          {nodes.map((n) => {
            const isHover = hover === n.id;
            const fillColor = mode === "all" && n.workspaceColor ? n.workspaceColor : undefined;
            return (
              <g
                key={n.id}
                className="cursor-pointer"
                onMouseEnter={() => setHover(n.id)}
                onMouseLeave={() => setHover(null)}
                onClick={() => onOpenNote(n.id)}
              >
                <circle
                  cx={n.x}
                  cy={n.y}
                  r={n.r}
                  style={fillColor ? { fill: fillColor, opacity: isHover ? 1 : 0.75 } : undefined}
                  className={!fillColor ? (isHover ? "fill-accent" : "fill-accent/70") : undefined}
                />
                <text
                  x={n.x}
                  y={n.y - n.r - 6}
                  textAnchor="middle"
                  className="fill-foreground text-[10px]"
                >
                  {isHover && mode === "all" && n.workspaceName
                    ? `${n.title} · ${n.workspaceName}`
                    : n.title.length > 26
                      ? `${n.title.slice(0, 26)}…`
                      : n.title}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
