import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Check,
  Database,
  Download,
  FolderOpen,
  Info,
  Loader2,
  Monitor,
  Moon,
  Palette,
  PenLine,
  RotateCcw,
  Sparkles,
  Sun,
  Upload,
  X,
  type LucideIcon,
} from "lucide-react";
import { BrandMark } from "@/components/Titlebar";
import type { Lang, Strings } from "@/lib/i18n";
import type { AiEngine, AiSettings, NoteWidth, Prefs, TextSize, Theme } from "@/lib/notes-store";
import { fetchOllamaModels, G4F_BASE_URLS, testAiConnection } from "@/lib/suggestions";
import { getBridge, revealDataFile, storageInfo, type StorageInfo } from "@/lib/storage";
import { cn } from "@/lib/utils";

type Props = {
  t: Strings;
  lang: Lang;
  theme: Theme;
  prefs: Prefs;
  noteCount: number;
  workspaceCount: number;
  onTheme: (theme: Theme) => void;
  onLang: (lang: Lang) => void;
  onPrefs: (patch: Partial<Prefs>) => void;
  onResetPrefs: () => void;
  onExport: () => void;
  onImport: (file: File) => void;
  onClose: () => void;
};

type SectionId = "appearance" | "editor" | "ai" | "data" | "about";

/**
 * The settings surface. Presented as a solid overlay over the workspace, so the
 * title bar stays put and no second copy of the note store is ever mounted.
 */
export function Settings({
  t,
  lang,
  theme,
  prefs,
  noteCount,
  workspaceCount,
  onTheme,
  onLang,
  onPrefs,
  onResetPrefs,
  onExport,
  onImport,
  onClose,
}: Props) {
  const [section, setSection] = useState<SectionId>("appearance");
  const [storage, setStorage] = useState<StorageInfo | null>(null);
  const [reset, setReset] = useState(false);
  const [aiTesting, setAiTesting] = useState(false);
  const [aiTestResult, setAiTestResult] = useState<{
    ok: boolean;
    message: string;
    sampleTitles?: string[];
    sampleTags?: string[];
  } | null>(null);
  const [installedOllamaModels, setInstalledOllamaModels] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const desktop = !!getBridge();

  useEffect(() => {
    void storageInfo().then(setStorage);
  }, []);

  useEffect(() => {
    if (section === "ai" && prefs.ai.engine === "ollama") {
      void fetchOllamaModels(prefs.ai.ollamaEndpoint).then(setInstalledOllamaModels);
    }
  }, [section, prefs.ai.engine, prefs.ai.ollamaEndpoint]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const sections: { id: SectionId; label: string; icon: LucideIcon }[] = [
    { id: "appearance", label: t.settingsAppearance, icon: Palette },
    { id: "editor", label: t.settingsEditor, icon: PenLine },
    { id: "ai", label: t.settingsAi, icon: Sparkles },
    { id: "data", label: t.settingsData, icon: Database },
    { id: "about", label: t.settingsAbout, icon: Info },
  ];

  const themeOptions: { value: Theme; label: string; icon: LucideIcon }[] = [
    { value: "system", label: t.themeSystemLabel, icon: Monitor },
    { value: "light", label: t.themeLightLabel, icon: Sun },
    { value: "dark", label: t.themeDarkLabel, icon: Moon },
  ];

  const sizeOptions: { value: TextSize; label: string }[] = [
    { value: "compact", label: t.textSizeCompact },
    { value: "regular", label: t.textSizeRegular },
    { value: "large", label: t.textSizeLarge },
  ];

  const widthOptions: { value: NoteWidth; label: string }[] = [
    { value: "narrow", label: t.noteWidthNarrow },
    { value: "normal", label: t.noteWidthNormal },
    { value: "wide", label: t.noteWidthWide },
    { value: "custom", label: t.noteWidthCustom },
  ];

  return (
    <div className="settings-enter absolute inset-0 z-50 flex flex-col bg-paper">
      <header className="flex shrink-0 items-center gap-4 border-b border-border px-8 py-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-8 items-center justify-center rounded-sm bg-accent/10 text-accent">
            <Palette className="size-4" />
          </span>
          <div className="min-w-0">
            <h2 className="font-serif text-lg leading-tight font-medium">{t.settings}</h2>
            <p className="truncate text-xs text-muted-foreground">{t.settingsSubtitle}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.close}
          title={t.close}
          className="ms-auto flex size-8 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground"
        >
          <X className="size-4" />
        </button>
      </header>

      <div className="flex min-h-0 flex-1">
        <nav className="w-56 shrink-0 space-y-0.5 overflow-y-auto border-e border-border p-3">
          {sections.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setSection(id)}
              aria-current={section === id ? "page" : undefined}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-sm px-2.5 py-2 text-start text-sm transition-colors",
                section === id
                  ? "bg-accent/10 font-medium text-accent"
                  : "text-muted-foreground hover:bg-foreground/5 hover:text-foreground",
              )}
            >
              <Icon className="size-4 shrink-0" />
              {label}
            </button>
          ))}
        </nav>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto max-w-[46rem] space-y-8 px-10 py-10">
            {section === "appearance" && (
              <>
                <SectionHeading title={t.settingsAppearance} hint={t.settingsAppearanceHint} />
                <Panel>
                  <Row label={t.themeLabel}>
                    <Segmented value={theme} options={themeOptions} onChange={onTheme} />
                  </Row>
                  <Row label={t.languageLabel}>
                    <Segmented
                      value={lang}
                      options={[
                        { value: "he" as Lang, label: "עברית" },
                        { value: "en" as Lang, label: "English" },
                      ]}
                      onChange={onLang}
                    />
                  </Row>
                  <Row label={t.textSizeLabel} hint={t.textSizeHint}>
                    <Segmented
                      value={prefs.textSize}
                      options={sizeOptions}
                      onChange={(textSize) => onPrefs({ textSize })}
                    />
                  </Row>
                  <Row label={t.noteWidthLabel} hint={t.noteWidthHint}>
                    <Segmented
                      value={prefs.noteWidth}
                      options={widthOptions}
                      onChange={(noteWidth) => onPrefs({ noteWidth })}
                    />
                  </Row>
                  {prefs.noteWidth === "custom" && (
                    <Row label={t.noteWidthCustomLabel}>
                      <div className="flex items-center gap-3">
                        <input
                          type="range"
                          min={48}
                          max={140}
                          step={2}
                          value={prefs.noteWidthCustom}
                          aria-label={t.noteWidthCustomLabel}
                          onChange={(event) =>
                            onPrefs({ noteWidthCustom: Number(event.target.value) })
                          }
                          className="w-40 cursor-pointer accent-[var(--accent)]"
                        />
                        <span className="w-10 text-end text-xs tabular-nums text-muted-foreground">
                          {prefs.noteWidthCustom}ch
                        </span>
                      </div>
                    </Row>
                  )}
                </Panel>
              </>
            )}

            {section === "editor" && (
              <>
                <SectionHeading title={t.settingsEditor} hint={t.settingsEditorHint} />
                <Panel>
                  <Row label={t.editorPreviewLabel} hint={t.editorPreviewHint}>
                    <Switch
                      label={t.editorPreviewLabel}
                      checked={prefs.editorPreview}
                      onChange={(editorPreview) => onPrefs({ editorPreview })}
                    />
                  </Row>
                  <Row label={t.confirmDeleteLabel} hint={t.confirmDeleteHint}>
                    <Switch
                      label={t.confirmDeleteLabel}
                      checked={prefs.confirmDelete}
                      onChange={(confirmDelete) => onPrefs({ confirmDelete })}
                    />
                  </Row>
                  <Row label={t.autosaveLabel} hint={t.autoSaved}>
                    <Switch label={t.autosaveLabel} checked disabled onChange={() => {}} />
                  </Row>
                </Panel>
              </>
            )}

            {section === "ai" && (
              <>
                <SectionHeading title={t.settingsAi} hint={t.settingsAiHint} />
                <Panel>
                  <Row label={t.aiEngineLabel}>
                    <Segmented
                      value={prefs.ai.engine}
                      options={[
                        { value: "builtin" as AiEngine, label: "מובנה (Offline)" },
                        { value: "ollama" as AiEngine, label: "Ollama (Local)" },
                        { value: "gemini" as AiEngine, label: "Gemini Flash" },
                        { value: "openai" as AiEngine, label: "OpenAI / Custom" },
                        { value: "g4f" as AiEngine, label: "g4f.dev (Free)" },
                      ]}
                      onChange={(engine) =>
                        onPrefs({ ai: { ...prefs.ai, engine } })
                      }
                    />
                  </Row>

                  <div className="py-2.5">
                    <p className="rounded-sm bg-foreground/5 p-3 text-xs leading-relaxed text-muted-foreground">
                      {prefs.ai.engine === "builtin" && t.aiEngineBuiltinDesc}
                      {prefs.ai.engine === "ollama" && t.aiEngineOllamaDesc}
                      {prefs.ai.engine === "gemini" && t.aiEngineGeminiDesc}
                      {prefs.ai.engine === "openai" && t.aiEngineOpenAIDesc}
                      {prefs.ai.engine === "g4f" && t.aiEngineG4fDesc}
                    </p>
                  </div>

                  {prefs.ai.engine === "gemini" && (
                    <>
                      <Row label={t.apiKeyLabel} hint="Google AI Studio (aistudio.google.com)">
                        <input
                          type="password"
                          value={prefs.ai.geminiApiKey ?? ""}
                          placeholder="AIzaSy..."
                          onChange={(e) =>
                            onPrefs({ ai: { ...prefs.ai, geminiApiKey: e.target.value } })
                          }
                          className="w-64 rounded-sm bg-foreground/5 px-2.5 py-1.5 text-xs outline-none focus:ring-1 focus:ring-ring"
                        />
                      </Row>
                      <Row label={t.modelLabel}>
                        <input
                          type="text"
                          value={prefs.ai.geminiModel ?? "gemini-2.5-flash"}
                          placeholder="gemini-2.5-flash"
                          onChange={(e) =>
                            onPrefs({ ai: { ...prefs.ai, geminiModel: e.target.value } })
                          }
                          className="w-64 rounded-sm bg-foreground/5 px-2.5 py-1.5 text-xs outline-none focus:ring-1 focus:ring-ring"
                        />
                      </Row>
                    </>
                  )}

                  {prefs.ai.engine === "ollama" && (
                    <>
                      <Row label={t.endpointLabel} hint="Default: http://localhost:11434">
                        <input
                          type="text"
                          value={prefs.ai.ollamaEndpoint ?? "http://localhost:11434"}
                          placeholder="http://localhost:11434"
                          onChange={(e) =>
                            onPrefs({ ai: { ...prefs.ai, ollamaEndpoint: e.target.value } })
                          }
                          className="w-64 rounded-sm bg-foreground/5 px-2.5 py-1.5 text-xs font-mono outline-none focus:ring-1 focus:ring-ring"
                        />
                      </Row>
                      <Row label={t.modelLabel} hint="e.g. llama3.2:3b, gemma2:2b">
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            list="ollama-installed-models"
                            value={prefs.ai.ollamaModel ?? "llama3.2:3b"}
                            placeholder="llama3.2:3b"
                            onChange={(e) =>
                              onPrefs({ ai: { ...prefs.ai, ollamaModel: e.target.value } })
                            }
                            className="w-48 rounded-sm bg-foreground/5 px-2.5 py-1.5 text-xs font-mono outline-none focus:ring-1 focus:ring-ring"
                          />
                          <datalist id="ollama-installed-models">
                            {installedOllamaModels.map((m) => (
                              <option key={m} value={m} />
                            ))}
                          </datalist>
                          {installedOllamaModels.length > 0 && (
                            <select
                              value={prefs.ai.ollamaModel ?? ""}
                              onChange={(e) =>
                                onPrefs({ ai: { ...prefs.ai, ollamaModel: e.target.value } })
                              }
                              className="rounded-sm bg-foreground/5 px-2 py-1.5 text-xs font-mono outline-none focus:ring-1 focus:ring-ring"
                            >
                              <option value="" disabled>
                                מודלים מותקנים ({installedOllamaModels.length})
                              </option>
                              {installedOllamaModels.map((m) => (
                                <option key={m} value={m}>
                                  {m}
                                </option>
                              ))}
                            </select>
                          )}
                        </div>
                      </Row>
                    </>
                  )}

                  {prefs.ai.engine === "openai" && (
                    <>
                      <Row label={t.endpointLabel} hint="e.g. https://api.openai.com/v1 or https://api.groq.com/openai/v1">
                        <input
                          type="text"
                          value={prefs.ai.openaiEndpoint ?? "https://api.openai.com/v1"}
                          placeholder="https://api.openai.com/v1"
                          onChange={(e) =>
                            onPrefs({ ai: { ...prefs.ai, openaiEndpoint: e.target.value } })
                          }
                          className="w-64 rounded-sm bg-foreground/5 px-2.5 py-1.5 text-xs font-mono outline-none focus:ring-1 focus:ring-ring"
                        />
                      </Row>
                      <Row label={t.apiKeyLabel}>
                        <input
                          type="password"
                          value={prefs.ai.openaiApiKey ?? ""}
                          placeholder="sk-..."
                          onChange={(e) =>
                            onPrefs({ ai: { ...prefs.ai, openaiApiKey: e.target.value } })
                          }
                          className="w-64 rounded-sm bg-foreground/5 px-2.5 py-1.5 text-xs outline-none focus:ring-1 focus:ring-ring"
                        />
                      </Row>
                      <Row label={t.modelLabel} hint="e.g. gpt-4o-mini or llama-3.1-8b-instant">
                        <input
                          type="text"
                          value={prefs.ai.openaiModel ?? "gpt-4o-mini"}
                          placeholder="gpt-4o-mini"
                          onChange={(e) =>
                            onPrefs({ ai: { ...prefs.ai, openaiModel: e.target.value } })
                          }
                          className="w-64 rounded-sm bg-foreground/5 px-2.5 py-1.5 text-xs font-mono outline-none focus:ring-1 focus:ring-ring"
                        />
                      </Row>
                    </>
                  )}

                  {prefs.ai.engine === "g4f" && (
                    <>
                      <Row
                        label={t.endpointLabel}
                        hint="text.pollinations.ai is free; g4f.space needs credits or a key"
                      >
                        <input
                          type="text"
                          list="g4f-base-urls"
                          value={prefs.ai.g4fBaseUrl ?? "https://text.pollinations.ai/openai"}
                          placeholder="https://text.pollinations.ai/openai"
                          onChange={(e) =>
                            onPrefs({ ai: { ...prefs.ai, g4fBaseUrl: e.target.value } })
                          }
                          className="w-64 rounded-sm bg-foreground/5 px-2.5 py-1.5 text-xs font-mono outline-none focus:ring-1 focus:ring-ring"
                        />
                        <datalist id="g4f-base-urls">
                          {G4F_BASE_URLS.map((url) => (
                            <option key={url} value={url} />
                          ))}
                        </datalist>
                      </Row>
                      <Row label={t.modelLabel} hint="e.g. openai, gpt-4.1, deepseek">
                        <input
                          type="text"
                          value={prefs.ai.g4fModel ?? "openai"}
                          placeholder="openai"
                          onChange={(e) =>
                            onPrefs({ ai: { ...prefs.ai, g4fModel: e.target.value } })
                          }
                          className="w-64 rounded-sm bg-foreground/5 px-2.5 py-1.5 text-xs font-mono outline-none focus:ring-1 focus:ring-ring"
                        />
                      </Row>
                      <Row
                        label={t.apiKeyLabel}
                        hint="Optional — only for the hosted https://g4f.space/v1 endpoint"
                      >
                        <input
                          type="password"
                          value={prefs.ai.g4fApiKey ?? ""}
                          placeholder="optional"
                          onChange={(e) =>
                            onPrefs({ ai: { ...prefs.ai, g4fApiKey: e.target.value } })
                          }
                          className="w-64 rounded-sm bg-foreground/5 px-2.5 py-1.5 text-xs outline-none focus:ring-1 focus:ring-ring"
                        />
                      </Row>
                    </>
                  )}

                  <Row label={t.testConnection}>
                    <div className="flex flex-col items-end gap-2">
                      <GhostButton
                        onClick={async () => {
                          setAiTesting(true);
                          setAiTestResult(null);
                          try {
                            const res = await testAiConnection(prefs.ai);
                            setAiTestResult(res);
                          } finally {
                            setAiTesting(false);
                          }
                        }}
                      >
                        {aiTesting ? (
                          <>
                            <Loader2 className="size-3.5 animate-spin" />
                            {t.testingConnection}
                          </>
                        ) : (
                          <>
                            <Sparkles className="size-3.5" />
                            {t.testConnection}
                          </>
                        )}
                      </GhostButton>
                    </div>
                  </Row>

                  {aiTestResult && (
                    <div className="py-3">
                      <div
                        className={cn(
                          "rounded-sm p-3 text-xs space-y-2",
                          aiTestResult.ok
                            ? "bg-accent/10 text-foreground ring-1 ring-accent/20"
                            : "bg-destructive/10 text-destructive ring-1 ring-destructive/20",
                        )}
                      >
                        <div className="flex items-center gap-1.5 font-medium">
                          {aiTestResult.ok ? (
                            <Check className="size-3.5 text-accent" />
                          ) : (
                            <X className="size-3.5" />
                          )}
                          <span>{aiTestResult.message}</span>
                        </div>
                        {aiTestResult.sampleTitles && aiTestResult.sampleTitles.length > 0 && (
                          <div className="text-[11px] text-muted-foreground">
                            <span className="font-medium text-foreground">{t.suggestedTitles}:</span>{" "}
                            {aiTestResult.sampleTitles.join(" • ")}
                          </div>
                        )}
                        {aiTestResult.sampleTags && aiTestResult.sampleTags.length > 0 && (
                          <div className="text-[11px] text-muted-foreground">
                            <span className="font-medium text-foreground">{t.suggestedTags}:</span>{" "}
                            {aiTestResult.sampleTags.map((tag) => `#${tag}`).join(" ")}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </Panel>
              </>
            )}

            {section === "data" && (
              <>
                <SectionHeading title={t.settingsData} hint={t.settingsDataHint} />
                <Panel>
                  <div className="grid grid-cols-2 gap-3 py-4 sm:grid-cols-4">
                    <Stat label={t.storageNotes} value={String(noteCount)} />
                    <Stat label={t.storageWorkspaces} value={String(workspaceCount)} />
                    <Stat
                      label={t.storageSize}
                      value={storage ? formatBytes(storage.bytes) : "—"}
                    />
                    <Stat
                      label={t.storageBackups}
                      value={storage ? String(storage.backups) : "—"}
                    />
                  </div>

                  <Row label={t.storageLocationLabel} stack>
                    {!desktop ? (
                      <p className="text-xs text-muted-foreground">{t.storageDesktopOnly}</p>
                    ) : storage ? (
                      <div className="flex flex-col items-start gap-2">
                        <code
                          dir="ltr"
                          title={storage.path}
                          className="max-w-full truncate rounded-sm bg-foreground/5 px-2.5 py-1.5 font-mono text-xs text-muted-foreground"
                        >
                          {storage.path}
                        </code>
                        <GhostButton onClick={() => void revealDataFile()}>
                          <FolderOpen className="size-3.5" />
                          {t.showDataFile}
                        </GhostButton>
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">…</p>
                    )}
                  </Row>

                  <div className="flex flex-wrap gap-2 py-4">
                    <SolidButton onClick={onExport}>
                      <Download className="size-3.5" />
                      {t.exportBackup}
                    </SolidButton>
                    <GhostButton onClick={() => fileRef.current?.click()}>
                      <Upload className="size-3.5" />
                      {t.importBackup}
                    </GhostButton>
                  </div>

                  <Row label={t.resetPreferences} hint={t.resetPreferencesHint}>
                    <div className="flex items-center gap-3">
                      {reset && (
                        <span
                          className="flex items-center gap-1 text-xs"
                          style={{ color: "var(--ok)" }}
                        >
                          <Check className="size-3.5" />
                          {t.resetDone}
                        </span>
                      )}
                      <GhostButton
                        onClick={() => {
                          onResetPrefs();
                          setReset(true);
                          setTimeout(() => setReset(false), 2200);
                        }}
                      >
                        <RotateCcw className="size-3.5" />
                        {t.resetPreferences}
                      </GhostButton>
                    </div>
                  </Row>
                </Panel>
              </>
            )}

            {section === "about" && (
              <>
                <SectionHeading title={t.settingsAbout} />
                <Panel>
                  <div className="flex items-center gap-4 py-5">
                    <BrandMark size={40} />
                    <div className="min-w-0">
                      <div className="font-serif text-lg font-medium">BrainMash</div>
                      <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                        {t.settingsAboutBody}
                      </p>
                    </div>
                  </div>
                  <Row label={t.aboutFormatLabel}>
                    <span className="text-sm text-muted-foreground">{t.aboutFormatValue}</span>
                  </Row>
                  <Row label={t.aboutBackupsLabel}>
                    <span className="text-sm text-muted-foreground">{t.aboutBackupsValue}</span>
                  </Row>
                </Panel>
              </>
            )}
          </div>
        </div>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onImport(file);
          event.target.value = "";
        }}
      />
    </div>
  );
}

function SectionHeading({ title, hint }: { title: string; hint?: string }) {
  return (
    <header className="px-1">
      <h2 className="font-serif text-xl font-medium tracking-tight">{title}</h2>
      {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
    </header>
  );
}

function Panel({ children }: { children: ReactNode }) {
  return (
    <section className="overflow-hidden rounded-md bg-card ring-1 ring-border">
      <div className="divide-y divide-border px-6">{children}</div>
    </section>
  );
}

function Row({
  label,
  hint,
  stack,
  children,
}: {
  label: string;
  hint?: string;
  stack?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={cn("gap-4 py-4", stack ? "flex flex-col" : "flex items-center gap-6")}>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium">{label}</div>
        {hint && <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{hint}</p>}
      </div>
      <div className={stack ? "" : "shrink-0"}>{children}</div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-sm bg-drawer/50 px-3 py-2.5 ring-1 ring-border">
      <div className="font-serif text-lg leading-none font-medium tabular-nums">{value}</div>
      <div className="label-caps mt-1.5">{label}</div>
    </div>
  );
}

function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string; icon?: LucideIcon }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="inline-flex items-center gap-0.5 rounded-sm bg-foreground/5 p-0.5">
      {options.map((option) => {
        const active = option.value === value;
        const Icon = option.icon;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "flex items-center gap-1.5 rounded-[3px] px-2.5 py-1 text-xs transition-colors",
              active
                ? "bg-card font-medium text-foreground shadow-drawer ring-1 ring-border"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {Icon && <Icon className="size-3.5" />}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function Switch({
  label,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-5 w-9 shrink-0 rounded-full transition-colors",
        checked ? "bg-accent" : "bg-foreground/15",
        disabled ? "cursor-default opacity-60" : "cursor-pointer",
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 size-4 rounded-full bg-card shadow-drawer transition-[inset-inline-start]",
          checked ? "start-[18px]" : "start-0.5",
        )}
      />
    </button>
  );
}

function SolidButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-2 rounded-sm bg-accent px-3 py-1.5 text-xs font-medium text-accent-foreground transition-colors hover:bg-accent/90"
    >
      {children}
    </button>
  );
}

function GhostButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-2 rounded-sm px-3 py-1.5 text-xs font-medium text-muted-foreground ring-1 ring-border transition-colors hover:bg-foreground/5 hover:text-foreground"
    >
      {children}
    </button>
  );
}

function formatBytes(bytes: number) {
  if (!bytes) return "0 KB";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  const rounded = unit === 0 ? value : value < 10 ? value.toFixed(1) : Math.round(value);
  return `${rounded} ${units[unit]}`;
}
