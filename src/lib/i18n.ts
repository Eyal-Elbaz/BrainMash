export type Lang = "he" | "en";

export type Strings = {
  appName: string;
  dir: "rtl" | "ltr";
  items: string;
  search: string;
  workspaces: string;
  topics: string;
  allNotes: string;
  newNote: string;
  newWorkspace: string;
  openGraph: string;
  graph: string;
  backTo: string;
  updated: string;
  words: string;
  linkedHere: string;
  noBacklinks: string;
  workspaceBadge: string;
  notesInOtherWorkspaces: string;
  allWorkspacesGraph: string;
  currentWorkspaceGraph: string;
  emptyTitle: string;
  emptyBody: string;
  noNotes: string;
  title: string;
  titlePlaceholder: string;
  bodyPlaceholder: string;
  save: string;
  cancel: string;
  edit: string;
  delete: string;
  moveTo: string;
  moveToWorkspace: string;
  confirmDelete: string;
  preview: string;
  write: string;
  topicsLabel: string;
  mainTopic: string;
  noResults: string;
  rename: string;
  workspaceName: string;
  language: string;
  bold: string;
  italic: string;
  heading: string;
  list: string;
  quote: string;
  code: string;
  link: string;
  data: string;
  exportBackup: string;
  importBackup: string;
  importMode: string;
  importFailed: string;
  importDone: string;
  collapseWorkspaceSidebar: string;
  collapseNotesSidebar: string;
  expandWorkspaceSidebar: string;
  expandNotesSidebar: string;
  comments: string;
  addComment: string;
  commentPlaceholder: string;
  commentHint: string;
  noComments: string;
  confirmDeleteComment: string;
  edited: string;
  saved: string;
  saving: string;
  saveFailed: string;
  retry: string;
  minimize: string;
  maximize: string;
  restore: string;
  close: string;
  showDataFile: string;
  autoSaved: string;
  draftRestored: string;
  discardChanges: string;
  commentsCount: string;
  themeSystem: string;
  themeLight: string;
  themeDark: string;
  settings: string;
  settingsSubtitle: string;
  settingsAppearance: string;
  settingsAppearanceHint: string;
  settingsEditor: string;
  settingsEditorHint: string;
  settingsData: string;
  settingsDataHint: string;
  settingsAbout: string;
  themeLabel: string;
  themeSystemLabel: string;
  themeLightLabel: string;
  themeDarkLabel: string;
  languageLabel: string;
  textSizeLabel: string;
  textSizeHint: string;
  textSizeCompact: string;
  textSizeRegular: string;
  textSizeLarge: string;
  noteWidthLabel: string;
  noteWidthHint: string;
  noteWidthNarrow: string;
  noteWidthNormal: string;
  noteWidthWide: string;
  noteWidthCustom: string;
  noteWidthCustomLabel: string;
  insertImage: string;
  editorPreviewLabel: string;
  editorPreviewHint: string;
  autosaveLabel: string;
  confirmDeleteLabel: string;
  confirmDeleteHint: string;
  storageLocationLabel: string;
  storageDesktopOnly: string;
  storageNotes: string;
  storageWorkspaces: string;
  storageSize: string;
  storageBackups: string;
  resetPreferences: string;
  resetPreferencesHint: string;
  resetDone: string;
  settingsAboutBody: string;
  aboutFormatLabel: string;
  aboutFormatValue: string;
  aboutBackupsLabel: string;
  aboutBackupsValue: string;
  ok: string;
  deleteWorkspace: string;
  deleteWorkspaceBody: string;
  deleteNoteBody: string;
  merge: string;
  replace: string;
  discardTitle: string;
  discardConfirm: string;
  keepEditing: string;
  unsavedLeave: string;
  suggestTitleAndTags: string;
  suggesting: string;
  suggestedTitles: string;
  suggestedTags: string;
  useThisTitle: string;
  addAllTags: string;
  addTag: string;
  noContentForSuggestions: string;
  tagAlreadyAdded: string;
  settingsAi: string;
  settingsAiHint: string;
  aiEngineLabel: string;
  aiEngineBuiltin: string;
  aiEngineBuiltinDesc: string;
  aiEngineOllama: string;
  aiEngineOllamaDesc: string;
  aiEngineGemini: string;
  aiEngineGeminiDesc: string;
  aiEngineOpenAI: string;
  aiEngineOpenAIDesc: string;
  apiKeyLabel: string;
  modelLabel: string;
  endpointLabel: string;
  testConnection: string;
  testingConnection: string;
  connectionSuccess: string;
  connectionFailed: string;
  aiFallbackNotice: string;
  closeSuggestions: string;
  aiEngineG4fDesc: string;
  aiTabSuggestions: string;
  aiTabHints: string;
  aiTabArticle: string;
  generateHints: string;
  generating: string;
  teaserLabel: string;
  topicHints: string;
  insertTeaser: string;
  insertAllHints: string;
  draftFromHints: string;
  draftArticle: string;
  drafting: string;
  articleTopic: string;
  lengthShort: string;
  lengthMedium: string;
  lengthLong: string;
  insertAtCursorLabel: string;
  replaceBody: string;
  noContentForArticle: string;
};

export const dict: Record<Lang, Strings> = {
  he: {
    appName: "ארכיון",
    dir: "rtl",
    items: "פריטים",
    search: "חיפוש מהיר...",
    workspaces: "מרחבי עבודה",
    topics: "נושאים מובילים",
    allNotes: "כל ההערות",
    newNote: "הערה חדשה",
    newWorkspace: "מרחב חדש",
    openGraph: "פתח מפת קשרים",
    graph: "מפת קשרים",
    backTo: "חזרה",
    updated: "עודכן",
    words: "מילים",
    linkedHere: "הערות מקושרות לכאן",
    noBacklinks: "אין עדיין הערות המקשרות לכאן.",
    workspaceBadge: "מרחב עבודה",
    notesInOtherWorkspaces: "הערות ממרחבים אחרים",
    allWorkspacesGraph: "כל מרחבי העבודה",
    currentWorkspaceGraph: "המרחב הנוכחי",
    emptyTitle: "בחר הערה מהארכיון",
    emptyBody: "או צור הערה חדשה כדי להתחיל לבנות את רשת הידע שלך.",
    noNotes: "אין הערות במרחב הזה עדיין.",
    title: "כותרת",
    titlePlaceholder: "כותרת ההערה",
    bodyPlaceholder: "כתוב כאן. #נושא ליצירת נושא, @ לאזכור הערה או מרחב.",
    save: "שמירה",
    cancel: "ביטול",
    edit: "עריכה",
    delete: "מחיקה",
    moveTo: "העברה…",
    moveToWorkspace: "העברה למרחב עבודה",
    confirmDelete: "למחוק את ההערה הזו?",
    preview: "תצוגה מקדימה",
    write: "כתיבה",
    topicsLabel: "נושאים",
    mainTopic: "נושא ראשי",
    noResults: "אין תוצאות",
    rename: "שינוי שם",
    workspaceName: "שם המרחב",
    language: "English",
    bold: "מודגש",
    italic: "נטוי",
    heading: "כותרת משנה",
    list: "רשימה",
    quote: "ציטוט",
    code: "קוד",
    link: "קישור",
    data: "גיבוי ונתונים",
    exportBackup: "ייצוא לקובץ",
    importBackup: "ייבוא מקובץ",
    importMode: "ניתן למזג את הקובץ עם הנתונים הקיימים, או להחליף את כל הנתונים.",
    importFailed: "הקובץ אינו קובץ גיבוי תקין.",
    importDone: "הייבוא הושלם בהצלחה.",
    collapseWorkspaceSidebar: "צמצום סרגל מרחבי העבודה",
    collapseNotesSidebar: "צמצום סרגל ההערות",
    expandWorkspaceSidebar: "הרחבת סרגל מרחבי העבודה",
    expandNotesSidebar: "הרחבת סרגל ההערות",
    comments: "הערות שוליים",
    addComment: "הוספת הערה",
    commentPlaceholder: "כתבו הערה על הרשומה הזו...",
    commentHint: "Ctrl + Enter לשליחה",
    noComments: "עדיין אין הערות שוליים. זה המקום לשאלות, מחשבות ומטלות להמשך.",
    confirmDeleteComment: "למחוק את ההערה?",
    edited: "נערך",
    saved: "נשמר",
    saving: "שומר",
    saveFailed: "השמירה נכשלה",
    retry: "נסה שוב",
    minimize: "מזעור",
    maximize: "הגדלה",
    restore: "שחזור גודל",
    close: "סגירה",
    showDataFile: "הצגת קובץ הנתונים",
    autoSaved: "כל שינוי נשמר אוטומטית במחשב.",
    draftRestored: "טיוטה שלא נשמרה שוחזרה",
    discardChanges: "יש שינויים שלא נשמרו. לבטל אותם?",
    commentsCount: "הערות",
    themeSystem: "ערכת נושא: לפי המערכת",
    themeLight: "ערכת נושא: בהירה",
    themeDark: "ערכת נושא: כהה",
    settings: "הגדרות",
    settingsSubtitle: "התאימו את מרחב העבודה שלכם",
    settingsAppearance: "מראה",
    settingsAppearanceHint: "ערכת נושא, שפה וגודל הטקסט.",
    settingsEditor: "עריכה",
    settingsEditorHint: "איך הערות מתנהגות בזמן הכתיבה.",
    settingsData: "נתונים וגיבוי",
    settingsDataHint: "כל הנתונים נשמרים בקובץ מקומי אחד.",
    settingsAbout: "אודות",
    themeLabel: "ערכת נושא",
    themeSystemLabel: "מערכת",
    themeLightLabel: "בהיר",
    themeDarkLabel: "כהה",
    languageLabel: "שפה",
    textSizeLabel: "גודל טקסט",
    textSizeHint: "גודל הטקסט בהערות ובתצוגה המקדימה.",
    textSizeCompact: "קומפקטי",
    textSizeRegular: "רגיל",
    textSizeLarge: "גדול",
    noteWidthLabel: "רוחב ההערה",
    noteWidthHint: "רוחב עמודת הטקסט של ההערה ושל העורך.",
    noteWidthNarrow: "צר",
    noteWidthNormal: "רגיל",
    noteWidthWide: "רחב",
    noteWidthCustom: "מותאם",
    noteWidthCustomLabel: "רוחב מותאם",
    insertImage: "הוספת תמונה",
    editorPreviewLabel: "תצוגה מקדימה כברירת מחדל",
    editorPreviewHint: "פתיחת העורך עם תצוגה מקדימה לצד הכתיבה.",
    autosaveLabel: "שמירה אוטומטית",
    confirmDeleteLabel: "אישור לפני מחיקה",
    confirmDeleteHint: "לבקש אישור לפני מחיקת הערה או הערת שוליים.",
    storageLocationLabel: "מיקום מסד הנתונים",
    storageDesktopOnly: "זמין בגרסת שולחן העבודה.",
    storageNotes: "הערות",
    storageWorkspaces: "מרחבי עבודה",
    storageSize: "גודל קובץ",
    storageBackups: "גיבויים יומיים",
    resetPreferences: "איפוס העדפות",
    resetPreferencesHint: "החזרת כל ההעדפות לברירת המחדל. ההערות לא נמחקות.",
    resetDone: "ההעדפות אופסו.",
    settingsAboutBody: "מרחב הערות מקושרות. כל שינוי נשמר אוטומטית במחשב הזה.",
    aboutFormatLabel: "מבנה",
    aboutFormatValue: "SQLite עם חיפוש FTS5",
    aboutBackupsLabel: "גיבוי",
    aboutBackupsValue: "14 תמונות יומיות",
    ok: "אישור",
    deleteWorkspace: "מחיקת מרחב עבודה",
    deleteWorkspaceBody: "המרחב וכל ההערות שבו יימחקו לצמיתות. אין דרך לשחזר אותם.",
    deleteNoteBody: "ההערה תימחק לצמיתות. אין דרך לשחזר אותה.",
    merge: "מיזוג",
    replace: "החלפה",
    discardTitle: "שינויים שלא נשמרו",
    discardConfirm: "התעלמות מהשינויים",
    keepEditing: "המשך עריכה",
    unsavedLeave: "יש שינויים שלא נשמרו. אפשר לשמור אותם, לוותר עליהם או להמשיך לערוך.",
    suggestTitleAndTags: "הצע כותרת ותגיות",
    suggesting: "מייצר הצעות...",
    suggestedTitles: "כותרות מוצעות",
    suggestedTags: "תגיות מוצעות",
    useThisTitle: "השתמש בכותרת זו",
    addAllTags: "הוסף את כל התגיות",
    addTag: "הוסף תגית",
    noContentForSuggestions: "יש לכתוב תוכן בהערה כדי לקבל הצעות.",
    tagAlreadyAdded: "כבר נוסף",
    settingsAi: "הצעות ו-AI",
    settingsAiHint: "הגדרת מנוע להצעת כותרות ותגיות בעברית ובאנגלית",
    aiEngineLabel: "מנוע הצעות",
    aiEngineBuiltin: "מובנה — ללא רשת (עברית ואנגלית)",
    aiEngineBuiltinDesc: "ניתוח טקסט מקומי, מהיר ופרטי לחלוטין. פועל מיידית ללא צורך במפתח או חיבור לאינטרנט.",
    aiEngineOllama: "Ollama — מודל מקומי (LLM)",
    aiEngineOllamaDesc: "שימוש במודל מקומי קטן (כגון Llama 3.2 או Qwen 2.5) בכתובת localhost, 100% פרטי.",
    aiEngineGemini: "Google Gemini (Gemini Flash)",
    aiEngineGeminiDesc: "מודל מהיר וחכם עם הבנה מעולה של עברית. דורש מפתח API מ-Google AI Studio.",
    aiEngineOpenAI: "OpenAI / תואם (Groq, OpenRouter וכו')",
    aiEngineOpenAIDesc: "התחברות ל-OpenAI, Groq או כל שרת תואם OpenAI API.",
    apiKeyLabel: "מפתח API",
    modelLabel: "שם דגם",
    endpointLabel: "כתובת שרת",
    testConnection: "בדיקת חיבור",
    testingConnection: "בודק...",
    connectionSuccess: "החיבור הצליח!",
    connectionFailed: "הבדיקה נכשלה",
    aiFallbackNotice: "ה-AI לא היה זמין, הופעל המנוע המובנה",
    closeSuggestions: "סגור הצעות",
    aiEngineG4fDesc:
      "שימוש ב-g4f.dev / GPT4Free — נקודות קצה תואמות OpenAI. ברירת המחדל (text.pollinations.ai) חינמית ללא מפתח; נקודות ה-g4f.space דורשות קרדיטים או מפתח API.",
    aiTabSuggestions: "כותרות ותגיות",
    aiTabHints: "רמזים",
    aiTabArticle: "מאמר",
    generateHints: "רמזים ותקציר",
    generating: "מייצר...",
    teaserLabel: "תקציר",
    topicHints: "כיוונים להמשך",
    insertTeaser: "הוסף תקציר",
    insertAllHints: "הוסף הכל",
    draftFromHints: "נסח מאמר מהרמזים",
    draftArticle: "נסח מאמר",
    drafting: "מנסח...",
    articleTopic: "נושא המאמר",
    lengthShort: "קצר",
    lengthMedium: "בינוני",
    lengthLong: "ארוך",
    insertAtCursorLabel: "הוסף בנקודת הסמן",
    replaceBody: "החלף גוף",
    noContentForArticle: "יש לכתוב תוכן או להזין נושא כדי לנסח מאמר.",
  },
  en: {
    appName: "Archive",
    dir: "ltr",
    items: "items",
    search: "Quick search...",
    workspaces: "Workspaces",
    topics: "Top topics",
    allNotes: "All notes",
    newNote: "New note",
    newWorkspace: "New workspace",
    openGraph: "Open connection map",
    graph: "Connection map",
    backTo: "Back",
    updated: "Updated",
    words: "words",
    linkedHere: "notes link here",
    noBacklinks: "No notes link here yet.",
    workspaceBadge: "Workspace",
    notesInOtherWorkspaces: "Notes in other workspaces",
    allWorkspacesGraph: "All workspaces",
    currentWorkspaceGraph: "Current workspace",
    emptyTitle: "Pick a note from the archive",
    emptyBody: "Or create a new note to start building your knowledge network.",
    noNotes: "No notes in this workspace yet.",
    title: "Title",
    titlePlaceholder: "Note title",
    bodyPlaceholder: "Write here. #topic to tag, @ to mention another note or workspace.",
    save: "Save",
    cancel: "Cancel",
    edit: "Edit",
    delete: "Delete",
    moveTo: "Move to…",
    moveToWorkspace: "Move to workspace",
    confirmDelete: "Delete this note?",
    preview: "Preview",
    write: "Write",
    topicsLabel: "Topics",
    mainTopic: "Main topic",
    noResults: "No results",
    rename: "Rename",
    workspaceName: "Workspace name",
    language: "עברית",
    bold: "Bold",
    italic: "Italic",
    heading: "Heading",
    list: "List",
    quote: "Quote",
    code: "Code",
    link: "Link",
    data: "Backup & data",
    exportBackup: "Export to file",
    importBackup: "Import from file",
    importMode: "Merge the file with your existing data, or replace everything.",
    importFailed: "This file is not a valid backup.",
    importDone: "Import completed successfully.",
    collapseWorkspaceSidebar: "Collapse workspace sidebar",
    collapseNotesSidebar: "Collapse notes sidebar",
    expandWorkspaceSidebar: "Expand workspace sidebar",
    expandNotesSidebar: "Expand notes sidebar",
    comments: "Margin notes",
    addComment: "Add comment",
    commentPlaceholder: "Write a comment on this note...",
    commentHint: "Ctrl + Enter to post",
    noComments: "No comments yet. A place for questions, afterthoughts and follow-ups.",
    confirmDeleteComment: "Delete this comment?",
    edited: "edited",
    saved: "Saved",
    saving: "Saving",
    saveFailed: "Save failed",
    retry: "Retry",
    minimize: "Minimize",
    maximize: "Maximize",
    restore: "Restore",
    close: "Close",
    showDataFile: "Show data file",
    autoSaved: "Every change is saved automatically on this computer.",
    draftRestored: "Unsaved draft restored",
    discardChanges: "You have unsaved changes. Discard them?",
    commentsCount: "comments",
    themeSystem: "Theme: follow system",
    themeLight: "Theme: light",
    themeDark: "Theme: dark",
    settings: "Settings",
    settingsSubtitle: "Make the workspace yours",
    settingsAppearance: "Appearance",
    settingsAppearanceHint: "Theme, language and text size.",
    settingsEditor: "Editing",
    settingsEditorHint: "How notes behave while you write.",
    settingsData: "Data & backup",
    settingsDataHint: "Everything is stored in a single local file.",
    settingsAbout: "About",
    themeLabel: "Theme",
    themeSystemLabel: "System",
    themeLightLabel: "Light",
    themeDarkLabel: "Dark",
    languageLabel: "Language",
    textSizeLabel: "Text size",
    textSizeHint: "Size of note text and the editor preview.",
    textSizeCompact: "Compact",
    textSizeRegular: "Regular",
    textSizeLarge: "Large",
    noteWidthLabel: "Note width",
    noteWidthHint: "Width of the note reading column and the editor.",
    noteWidthNarrow: "Narrow",
    noteWidthNormal: "Normal",
    noteWidthWide: "Wide",
    noteWidthCustom: "Custom",
    noteWidthCustomLabel: "Custom width",
    insertImage: "Insert image",
    editorPreviewLabel: "Preview by default",
    editorPreviewHint: "Open the editor with the preview beside the text.",
    autosaveLabel: "Autosave",
    confirmDeleteLabel: "Confirm before deleting",
    confirmDeleteHint: "Ask before deleting a note or a margin note.",
    storageLocationLabel: "Database location",
    storageDesktopOnly: "Available in the desktop app.",
    storageNotes: "Notes",
    storageWorkspaces: "Workspaces",
    storageSize: "File size",
    storageBackups: "Daily backups",
    resetPreferences: "Reset preferences",
    resetPreferencesHint: "Restore all preferences to their defaults. Notes are not affected.",
    resetDone: "Preferences reset.",
    settingsAboutBody:
      "A connected-notes workspace. Every change is saved automatically on this computer.",
    aboutFormatLabel: "Format",
    aboutFormatValue: "SQLite with FTS5 search",
    aboutBackupsLabel: "Backups",
    aboutBackupsValue: "14 daily snapshots",
    ok: "OK",
    deleteWorkspace: "Delete workspace",
    deleteWorkspaceBody:
      "The workspace and all of its notes will be deleted permanently. This cannot be undone.",
    deleteNoteBody: "The note will be deleted permanently. This cannot be undone.",
    merge: "Merge",
    replace: "Replace",
    discardTitle: "Unsaved changes",
    discardConfirm: "Discard changes",
    keepEditing: "Keep editing",
    unsavedLeave: "You have unsaved changes. Save them, discard them, or keep editing.",
    suggestTitleAndTags: "Suggest title and tags",
    suggesting: "Generating suggestions...",
    suggestedTitles: "Suggested titles",
    suggestedTags: "Suggested tags",
    useThisTitle: "Use this title",
    addAllTags: "Add all tags",
    addTag: "Add tag",
    noContentForSuggestions: "Write some note content first to get suggestions.",
    tagAlreadyAdded: "Already added",
    settingsAi: "AI & Suggestions",
    settingsAiHint: "Configure engine for Hebrew and English title and tag suggestions",
    aiEngineLabel: "Suggestion Engine",
    aiEngineBuiltin: "Built-in — Offline (Hebrew & English)",
    aiEngineBuiltinDesc: "Fast, completely private local text analysis. Works instantly without an API key or internet.",
    aiEngineOllama: "Ollama — Local LLM",
    aiEngineOllamaDesc: "Uses a local small model (such as Llama 3.2 or Qwen 2.5) via localhost, 100% private.",
    aiEngineGemini: "Google Gemini (Gemini Flash)",
    aiEngineGeminiDesc: "Fast, intelligent model with excellent Hebrew and English comprehension. Requires a Google AI Studio API key.",
    aiEngineOpenAI: "OpenAI / Compatible (Groq, OpenRouter, etc.)",
    aiEngineOpenAIDesc: "Connect to OpenAI, Groq, or any OpenAI-compatible API endpoint.",
    apiKeyLabel: "API Key",
    modelLabel: "Model Name",
    endpointLabel: "Endpoint URL",
    testConnection: "Test Connection",
    testingConnection: "Testing...",
    connectionSuccess: "Connection successful!",
    connectionFailed: "Connection failed",
    aiFallbackNotice: "AI unavailable, used built-in engine instead",
    closeSuggestions: "Close suggestions",
    aiEngineG4fDesc:
      "Use g4f.dev / GPT4Free — OpenAI-compatible endpoints. The default (text.pollinations.ai) is free with no key; g4f.space endpoints need credits or an API key.",
    aiTabSuggestions: "Titles & tags",
    aiTabHints: "Hints",
    aiTabArticle: "Article",
    generateHints: "Hints & teaser",
    generating: "Generating...",
    teaserLabel: "Teaser",
    topicHints: "Follow-up angles",
    insertTeaser: "Insert teaser",
    insertAllHints: "Insert all",
    draftFromHints: "Draft article from hints",
    draftArticle: "Draft article",
    drafting: "Drafting...",
    articleTopic: "Article topic",
    lengthShort: "Short",
    lengthMedium: "Medium",
    lengthLong: "Long",
    insertAtCursorLabel: "Insert at cursor",
    replaceBody: "Replace body",
    noContentForArticle: "Write some content or enter a topic to draft an article.",
  },
};
