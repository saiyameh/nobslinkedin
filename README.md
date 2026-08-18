# NO BS LinkedIn

A Chrome extension that detects AI-generated "slop" posts in your LinkedIn
feed and neutralizes them (collapse, blur, or badge) — no network calls, no
LLM API, purely local pattern scoring.

## How detection works

`src/detector.ts` scores each post's text against weighted categories
grounded in documented AI-slop tells: humble-brag openers ("I'm thrilled to
announce..."), AI cliché phrases ("let that sink in", "game-changer"),
engagement bait ("Agree? 👇"), emoji-bullet listicle formatting, and
buzzword density. The extension compares the total score against a
threshold from the popup's sensitivity preset (Strict / Balanced / Lenient).

## Build

```sh
npm install
npm run build     # one-off build into dist/
npm run watch      # rebuild on change
npm run typecheck  # type-check without emitting
```

## Load into Chrome

1. `npm run build`
2. Go to `chrome://extensions`
3. Enable **Developer mode** (top right)
4. Click **Load unpacked** and select the `dist/` folder
5. Open `linkedin.com/feed` — flagged posts get collapsed by default

Click the extension icon to change the manipulation mode, sensitivity
preset, or turn detection off entirely, and to see today's/total flagged
counts.

## Notes

- Detection and stats tracking happen even in "Off" mode (mode="off"
  disables visual manipulation only). Use the header toggle to fully
  disable the extension.
- Settings changes re-render already-flagged posts on the current page
  without a reload. Newly loaded posts pick up changes automatically.
- The icon (`icons/favicon.png`, resized to 16/48/128px) is wired into
  both `manifest.json`'s `icons` and `action.default_icon` fields.
