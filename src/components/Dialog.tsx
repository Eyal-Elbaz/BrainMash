import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

export type DialogTone = "default" | "danger";

type BaseOptions = {
  title: string;
  body?: string;
  confirmLabel: string;
  cancelLabel: string;
  /** An optional third choice, offered alongside confirm. */
  altLabel?: string;
  tone?: DialogTone;
};

export type ConfirmOptions = BaseOptions;
export type PromptOptions = BaseOptions & {
  label?: string;
  defaultValue?: string;
  placeholder?: string;
};

type RequestKind = "confirm" | "choose" | "prompt" | "alert";

type Request = BaseOptions & {
  kind: RequestKind;
  label?: string;
  defaultValue?: string;
  placeholder?: string;
  resolve: (value: never) => void;
};

export type DialogsApi = {
  /** Resolves true when confirmed. */
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  /** Resolves "confirm", "alt", or null when cancelled. */
  choose: (options: ConfirmOptions) => Promise<"confirm" | "alt" | null>;
  /** Resolves the entered text, or null when cancelled. */
  prompt: (options: PromptOptions) => Promise<string | null>;
  alert: (options: ConfirmOptions) => Promise<void>;
};

const DialogsContext = createContext<DialogsApi | null>(null);

export function useDialogs(): DialogsApi {
  const api = useContext(DialogsContext);
  if (!api) throw new Error("useDialogs must be used within <DialogProvider>");
  return api;
}

/**
 * In-app replacement for the native confirm/prompt/alert popups. Requests are
 * queued, so overlapping asks are answered one after another.
 */
export function DialogProvider({ children }: { children: ReactNode }) {
  const [queue, setQueue] = useState<Request[]>([]);
  const request = queue[0] ?? null;

  const enqueue = useCallback(
    (next: Omit<Request, "resolve">) =>
      new Promise<unknown>((resolve) => {
        setQueue((current) => [...current, { ...next, resolve } as Request]);
      }),
    [],
  );

  const settle = useCallback((value: unknown) => {
    setQueue((current) => {
      current[0]?.resolve(value as never);
      return current.slice(1);
    });
  }, []);

  const api = useMemo<DialogsApi>(
    () => ({
      confirm: async (options) => (await enqueue({ kind: "confirm", ...options })) === true,
      choose: async (options) =>
        (await enqueue({ kind: "choose", ...options })) as "confirm" | "alt" | null,
      prompt: async (options) => (await enqueue({ kind: "prompt", ...options })) as string | null,
      alert: async (options) => {
        await enqueue({ kind: "alert", ...options });
      },
    }),
    [enqueue],
  );

  return (
    <DialogsContext.Provider value={api}>
      {children}
      {request && (
        <DialogView key={request.title + queue.length} request={request} onSettle={settle} />
      )}
    </DialogsContext.Provider>
  );
}

function DialogView({ request, onSettle }: { request: Request; onSettle: (v: unknown) => void }) {
  const [text, setText] = useState(request.defaultValue ?? "");
  const inputRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const cancel = useCallback(() => {
    if (request.kind === "alert") onSettle(undefined);
    else if (request.kind === "confirm") onSettle(false);
    else onSettle(null);
  }, [onSettle, request.kind]);

  const accept = useCallback(() => {
    if (request.kind === "prompt") {
      const value = text.trim();
      onSettle(value ? value : null);
    } else if (request.kind === "choose") {
      onSettle("confirm");
    } else {
      onSettle(true);
    }
  }, [onSettle, request.kind, text]);

  useEffect(() => {
    (request.kind === "prompt" ? inputRef.current : confirmRef.current)?.focus();
  }, [request.kind]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        cancel();
      } else if (event.key === "Enter") {
        event.preventDefault();
        accept();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [accept, cancel]);

  return createPortal(
    <div
      className="dialog-enter fixed inset-0 z-[200] flex items-center justify-center bg-foreground/25 p-6 backdrop-blur-[2px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) cancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={request.title}
        className="w-full max-w-md rounded-md bg-card p-6 shadow-lift ring-1 ring-border"
      >
        <h2 className="font-serif text-lg leading-snug font-medium text-balance">
          {request.title}
        </h2>
        {request.body && (
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{request.body}</p>
        )}

        {request.kind === "prompt" && (
          <label className="mt-5 block">
            {request.label && <span className="label-caps mb-2 block">{request.label}</span>}
            <input
              ref={inputRef}
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder={request.placeholder}
              className="w-full rounded-sm bg-foreground/5 px-3 py-2 text-sm ring-1 ring-border outline-none placeholder:text-muted-foreground/60 focus:ring-ring"
            />
          </label>
        )}

        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={cancel}
            className="rounded-sm px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground"
          >
            {request.cancelLabel}
          </button>
          {request.altLabel && (
            <button
              type="button"
              onClick={() => onSettle("alt")}
              className="rounded-sm px-3 py-1.5 text-sm text-foreground ring-1 ring-border transition-colors hover:bg-foreground/5"
            >
              {request.altLabel}
            </button>
          )}
          <button
            ref={confirmRef}
            type="button"
            onClick={accept}
            className={cn(
              "rounded-sm px-3.5 py-1.5 text-sm font-medium transition-colors",
              request.tone === "danger"
                ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                : "bg-accent text-accent-foreground hover:bg-accent/90",
            )}
          >
            {request.confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
