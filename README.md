<div align="center">

<img src="docs/images/logo.png" alt="BrainMash logo" width="120" height="120" />

# BrainMash

**Local-first connected notes — write in Markdown, link with `@` mentions and `#` topics,
and see the shape of your thinking on a connection map.**

Your notes never leave your machine.

[![License: MIT](https://img.shields.io/badge/License-MIT-b05a33.svg)](LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20Linux-8b3e1c.svg)](#desktop-app)
[![Built with](https://img.shields.io/badge/built%20with-TanStack%20Start%20%2B%20React%20%2B%20Tailwind-5a230f.svg)](#built-with)

<br />

<img src="docs/images/banner.png" alt="BrainMash — local-first connected notes" width="100%" />

</div>

---

## Table of contents

- [Why BrainMash](#why-brainmash)
- [Features](#features)
- [Privacy](#privacy)
- [Quick start](#quick-start)
- [Desktop app](#desktop-app)
- [AI features](#ai-features)
- [Keyboard shortcuts](#keyboard-shortcuts)
- [Project structure](#project-structure)
- [Contributing](#contributing)
- [License](#license)

## Why BrainMash

Most note apps store notes as a flat list of documents. BrainMash treats notes as a **network**:
every note can link to other notes with an `@` mention, every note can carry `#` topics, and the
connection map draws the graph those links and shared topics form. It is built for people who
think in connections — researchers, writers, and fans of the Zettelkasten method.

It is **local-first**: notes live in a SQLite database on the desktop app (or `localStorage` in the
browser), there is no account, and nothing is synced to a server.

## Features

|                           |                                                                                          |
| ------------------------- | ---------------------------------------------------------------------------------------- |
| **Workspaces**            | Multiple archives you can create, rename, and delete; move notes between them.           |
| **Markdown notes**        | Title + body, autosaved, with a Write/Preview split and a formatting toolbar.            |
| **`@` mentions**          | Wiki-style links to notes and workspaces with autocomplete; clickable in preview.        |
| **`#` topics**            | Tag a note inline; a **Top topics** sidebar, a **main topic**, and topic filtering.      |
| **Backlinks**             | Every note shows what links to it — including links from other workspaces.               |
| **Connection map**        | Force-directed graph of mentions and shared topics, for the current or all workspaces.   |
| **Quick search**          | Filter across titles, bodies, and comments; surfaces matching notes in other workspaces. |
| **Margin notes**          | Threaded comments attached to a note.                                                    |
| **Bilingual UI**          | Full Hebrew and English interface with correct RTL layout.                               |
| **Themes**                | Light, dark, or follow the system.                                                       |
| **AI helpers** (optional) | Title, tag, and teaser suggestions plus article drafts, via a local or remote engine.    |
| **Backups**               | Automatic daily snapshots of your data file (last 14 days).                              |

## Privacy

- **Notes stay on your device.** The desktop app persists to `brainmash.db` (SQLite + FTS5 full-text
  index) and writes a portable `brainmash-data.json` copy alongside it. The browser build uses
  `localStorage`. There is no BrainMash server, no account, and no analytics.
- **AI is local by default.** The default engine is Ollama on `localhost:11434`, and the built-in
  engine is an offline heuristic with no network calls. If a local model is unreachable, suggestions
  fall back to the built-in engine. Choosing a cloud engine (Gemini, OpenAI, or a `g4f` endpoint)
  sends the text you are working on to that provider.
- **API keys in backups.** If you configure a cloud AI engine, its key is stored in your data file and
  therefore included in backups and the JSON copy. Avoid sharing those files.
- **Do not paste secrets** into shared backups or screenshots.

## Quick start

You need [Bun](https://bun.sh) (recommended) or Node.js with npm, plus Git.

```sh
git clone https://github.com/<your-username>/BrainMash.git
cd BrainMash
bun install
bun run dev
```

Open the printed local URL. `bun run build` produces a production web bundle in `.output/`.

> The repo is Bun-first (`bun.lock`, `bunfig.toml`). `npm install` works too, but Bun is the tested path.

## Desktop app

BrainMash packages as a standalone Electron app. The production build embeds the TanStack server and
starts it locally, so the installed app needs no browser, no Node.js, and no network.

```sh
bun install
bun run package:win     # Windows installer (.exe)
bun run package:linux   # Linux AppImage + Arch/Manjaro pacman package
```

Artifacts land in `release/`. Build the Linux package on Linux and the Windows installer on Windows
(or matching CI runners) for the most reliable native output.

**Where your data lives:** the desktop app writes `brainmash.db` and `brainmash-data.json` in its
profile folder — `%APPDATA%\BrainMash` on Windows, `~/.config/BrainMash` on Linux. A `.bak` of the
previous version and daily snapshots (last 14 days, under `backups/`) sit next to them. The sidebar's
**Show data file** button opens that folder.

**Icon:** `build/icon.svg` is the source for every icon (`build/icon.png`, `build/icon.ico`,
`build/icons/`, `electron/assets/icon.png`, `public/favicon.*`). Edit the SVG and re-export.

## AI features

Set an engine in the app's settings. Available engines:

- **Built-in (offline)** — deterministic title/tag suggestions with no network calls.
- **Ollama** — run a model locally.
- **Gemini / OpenAI** — bring your own API key.
- **g4f** — a compatible endpoint you host.

AI is always optional; every core feature works without it.

## Keyboard shortcuts

The app has no native menu bar; these work everywhere:

| Shortcut                       | Action                    |
| ------------------------------ | ------------------------- |
| `F11`                          | Toggle full screen        |
| `Ctrl +` / `Ctrl -` / `Ctrl 0` | Zoom in / out / reset     |
| `Ctrl+Shift+I`                 | Developer tools (desktop) |

## Built with

TanStack Start · TanStack Router · React 19 · TypeScript · Tailwind CSS v4 · Vite · Nitro ·
Electron + electron-builder · Radix UI / shadcn components.

## Project structure

```
src/
  routes/        TanStack Router routes (root shell, index)
  components/    UI components (dialogs, sidebar, editor, graph)
  lib/           notes store, suggestions, AI, Markdown, i18n
electron/
  main.cjs       Electron main process
  db.cjs         SQLite (node:sqlite) + FTS5 store with JSON fallback
  build.cjs      Production build for the desktop bundle
build/           Icon sources and exported icon sizes
docs/images/     README logo and banner (screenshots welcome)
```

## Contributing

Issues and pull requests are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md). For security reports,
read [SECURITY.md](SECURITY.md) first.

## License

[MIT](LICENSE) © Eyal
