> A Chrome extension that detects AI-generated "slop" posts in your LinkedIn feed and neutralizes them (collapse, blur, or badge) — no network calls, no LLM API, purely local pattern scoring.

## Overview

`src/detector.ts` scores each post's text against weighted categories grounded in documented AI-slop tells: humble-brag openers ("I'm thrilled to announce..."), AI cliché phrases ("let that sink in", "game-changer"), engagement bait ("Agree? 👇"), emoji-bullet listicle formatting, and buzzword density. The extension compares the total score against a threshold from the popup's sensitivity preset (Strict / Balanced / Lenient).

## Build

```sh
npm install
npm run build      # one-off build into dist/
npm run watch      # rebuild code and copy changed static assets
npm test           # run regression checks
npm run typecheck  # type-check without emitting
```

## Load into Chrome

1. `npm run build`
2. Go to `chrome://extensions`
3. Enable **Developer mode** (top right)
4. Click **Load unpacked** and select the `dist/` folder
5. Open `linkedin.com/feed` — flagged posts get collapsed by default

Click the extension icon to change the manipulation mode, sensitivity preset, or turn detection off entirely, and to see today's/total flagged counts.

## Notes

- Detection and stats tracking continue in "Off" mode because it disables only visual manipulation. The header toggle fully disables detection and restores hidden posts.
- Mode and sensitivity changes re-evaluate posts already loaded on the current page. Late-rendered and newly loaded posts are scored automatically.
- The daily count resets at local midnight. Counts are best-effort when multiple LinkedIn tabs flag posts simultaneously.
- `manifest.json` uses the 16, 48, and 128px files in `icons/` for the extension and toolbar icons.
