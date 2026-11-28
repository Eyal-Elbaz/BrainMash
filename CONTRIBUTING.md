# Contributing to BrainMash

Thanks for wanting to help. BrainMash is a local-first notes app, and the best contributions keep it
fast, private, and pleasant to use.

## Getting set up

You need [Bun](https://bun.sh) and Git.

```sh
git clone https://github.com/<your-username>/BrainMash.git
cd BrainMash
bun install
bun run dev
```

Useful scripts:

| Command                                         | What it does                                    |
| ----------------------------------------------- | ----------------------------------------------- |
| `bun run dev`                                   | Start the dev server.                           |
| `bun run build`                                 | Production web build into `.output/`.           |
| `bun run build:desktop`                         | Build the embedded server for the Electron app. |
| `bun run package:linux` / `bun run package:win` | Build installers into `release/`.               |
| `bun run lint`                                  | ESLint + Prettier checks.                       |
| `bun run format`                                | Format with Prettier.                           |

## Before you open a pull request

1. **Keep it working.** Run `bun run build` (and `bun run build:desktop` if you touched server or
   Electron code) and make sure it passes.
2. **Match the style.** Run `bun run format` and `bun run lint` on the files you changed. Follow the
   existing patterns rather than introducing new ones.
3. **Stay local-first.** Do not add network calls, telemetry, or accounts unless the feature is
   explicitly opt-in and documented in the README's privacy section.
4. **Keep the diff focused.** One logical change per pull request beats a mixed bag.

## Reporting bugs

Open an issue with:

- what you expected and what happened,
- steps to reproduce,
- your OS and whether you used the web or desktop app,
- the app version (from `package.json`).

Screenshots help. Please avoid including real note contents or API keys.

## Feature requests

Open an issue describing the problem you want solved before writing code, so we can agree on the
approach. BrainMash deliberately favors depth (linking, graph, workspaces) over breadth of features.

## Security

Do not open public issues for security problems — see [SECURITY.md](SECURITY.md).
