# Security Policy

## Reporting a vulnerability

Please **do not** open a public issue for a security problem. Instead, report it privately to the
maintainer at **3yal3lbaz@gmail.com** with:

- a description of the issue and its impact,
- steps to reproduce,
- affected version (from `package.json`) and platform.

You will get an acknowledgement, and a fix or mitigation will be coordinated with you before any
public disclosure.

## How BrainMash handles data

BrainMash is local-first. Understanding the data model is the fastest way to judge whether a report
is a real vulnerability:

- **Notes stay on the device.** The desktop app stores data in `brainmash.db` (SQLite + FTS5) with a
  portable `brainmash-data.json` copy beside it, in the app's profile folder
  (`%APPDATA%\BrainMash` on Windows, `~/.config/BrainMash` on Linux). The browser build uses
  `localStorage`. There is no BrainMash backend, account system, or analytics.
- **AI engines are opt-in.** The default engine is local Ollama; the built-in engine makes no network
  calls. Only when you select a cloud engine (Gemini, OpenAI, or a `g4f` endpoint) is the text you are
  working on sent to that provider, using the key you supply.
- **API keys live in the data file** and are therefore included in backups and the JSON copy. Treat
  those files as sensitive.

## Scope

In scope: the app's own code in `src/` and `electron/`, the build configuration, and how it stores
or transmits user data.

Out of scope: vulnerabilities in third-party dependencies that you have not demonstrated to be
triggerable through BrainMash; issues that require the attacker to already have full control of the
user's machine; and reports that only point at the use of a cloud AI provider the user chose.

## Guidance for users

- Do not share `brainmash.bak`, `brainmash-data.json`, or `backups/` publicly if you use a cloud AI
  engine — they contain your key.
- Scrub real note contents and keys out of screenshots and bug reports.
