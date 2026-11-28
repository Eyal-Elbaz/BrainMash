import { useEffect, useState } from "react";
import type { Strings } from "@/lib/i18n";
import type { SaveStatus } from "@/lib/notes-store";
import { getBridge } from "@/lib/storage";

type Props = {
  t: Strings;
  context: string;
  status: SaveStatus;
  onRetry: () => void;
};

/** The app's own title bar. Hidden by CSS unless running inside the desktop shell. */
export function Titlebar({ t, context, status, onRetry }: Props) {
  const [maximized, setMaximized] = useState(false);

  useEffect(() => {
    const bridge = getBridge();
    if (!bridge) return;
    const apply = (value: boolean) => {
      setMaximized(value);
      document.documentElement.dataset["maximized"] = value ? "true" : "false";
    };
    void bridge.window.isMaximized().then(apply);
    return bridge.window.onMaximizeChange(apply);
  }, []);

  const win = () => getBridge()?.window;

  return (
    <header className="titlebar" dir="ltr">
      <div className="titlebar-brand">
        <BrandMark />
        <span>BrainMash</span>
      </div>

      <div className="titlebar-context" dir="auto">
        {context}
      </div>

      <div className="titlebar-status" role="status" aria-live="polite">
        {status === "error" ? (
          <button
            type="button"
            onClick={onRetry}
            className="flex items-center gap-1.5 text-destructive hover:underline"
          >
            <span className="size-1.5 rounded-full bg-destructive" />
            {t.saveFailed} · {t.retry}
          </button>
        ) : (
          <>
            <span
              className={`size-1.5 rounded-full transition-colors ${
                status === "saving" ? "animate-pulse bg-accent" : "bg-[var(--ok)]"
              }`}
            />
            <span dir="auto">{status === "saving" ? t.saving : t.saved}</span>
          </>
        )}
      </div>

      <div className="titlebar-controls">
        <button
          type="button"
          onClick={() => win()?.minimize()}
          aria-label={t.minimize}
          title={t.minimize}
        >
          <svg
            width="10"
            height="10"
            viewBox="0 0 10 10"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
          >
            <path d="M0 5.5h10" />
          </svg>
        </button>
        <button
          type="button"
          onClick={() => win()?.toggleMaximize()}
          aria-label={maximized ? t.restore : t.maximize}
          title={maximized ? t.restore : t.maximize}
        >
          {maximized ? (
            <svg
              width="10"
              height="10"
              viewBox="0 0 10 10"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
            >
              <path d="M2.5 2.5V.5h7v7h-2" />
              <rect x=".5" y="2.5" width="7" height="7" />
            </svg>
          ) : (
            <svg
              width="10"
              height="10"
              viewBox="0 0 10 10"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
            >
              <rect x=".5" y=".5" width="9" height="9" />
            </svg>
          )}
        </button>
        <button
          type="button"
          className="is-close"
          onClick={() => win()?.close()}
          aria-label={t.close}
          title={t.close}
        >
          <svg
            width="10"
            height="10"
            viewBox="0 0 10 10"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
          >
            <path d="M.5.5l9 9M9.5.5l-9 9" />
          </svg>
        </button>
      </div>
    </header>
  );
}

/** The app mark: a "B" drawn as connected notes. */
export function BrandMark({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 1024 1024" aria-hidden="true">
      <rect x="32" y="32" width="960" height="960" rx="224" fill="var(--accent)" />
      <g fill="none" stroke="#fbf1de" strokeWidth="64" strokeLinecap="round" strokeLinejoin="round">
        <path d="M318 262V762" />
        <path d="M318 262H566L690 388L566 512H318" />
        <path d="M566 512L728 640L580 762H318" />
      </g>
      <g fill="#fbf1de">
        <circle cx="318" cy="262" r="70" />
        <circle cx="318" cy="512" r="84" />
        <circle cx="318" cy="762" r="70" />
        <circle cx="690" cy="388" r="64" />
        <circle cx="728" cy="640" r="68" />
      </g>
    </svg>
  );
}
