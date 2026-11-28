# Docs images

| File         | What it is                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------------ |
| `logo.png`   | App icon / logo, copied from `build/icon.png` (source of truth is `build/icon.svg`).             |
| `banner.png` | 1600×900 promo banner for the README hero. Terracotta network-graph motif matching the app icon. |

## Adding real screenshots

There are no captured UI screenshots yet — the banner above is generated artwork. To show the
real product, drop PNGs into this folder and reference them in the README:

```md
![Notes with @ mentions and # topics](docs/images/notes.png)
```

Good shots to capture (light or dark theme):

1. **Notes view** — a note open in Preview with an `@` mention and a `#` topic visible.
2. **Connection map** — the force-directed graph for a workspace with several linked notes.
3. **Margin notes / backlinks** — the right-hand panel showing comments and "notes link here".

Keep screenshots under ~1600px wide so the repo stays light.
