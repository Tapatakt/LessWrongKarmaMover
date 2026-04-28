# LessWrongKarmaMover

A cross-browser (tested with Brave) extension that moves karma and agreement scores from the top of LessWrong / Alignment Forum comments to the bottom, reducing anchoring bias before you read the content.

Vibecoded with Kimi Code.

## Installation (Chrome / Brave / Edge)

1. Open `chrome://extensions/` (or `brave://extensions/`, `edge://extensions/`)
2. Enable **Developer mode** (toggle in the top-right)
3. Click **Load unpacked**
4. Select the `extension/` folder

## Installation (Firefox)

1. Open `about:debugging#/runtime/this-firefox`
2. Click **Load Temporary Add-on…**
3. Select `manifest.json` inside the `extension/` folder

## Usage

- Browse [LessWrong](https://www.lesswrong.com) or [Alignment Forum](https://www.alignmentforum.org). Comment karma/agreement panels automatically move to the bottom.
- Click the extension icon in the toolbar to open settings:
  - unchecked **Show read-only karma at the top** (by default): moves the full voting panel to the bottom of each comment
  - checked **Show read-only karma at the top**: keeps a read-only karma score near the top of each comment, while moving the full interactive voting panel to the bottom
- Changing the setting reloads the current tab so the layout resets cleanly.

## How it works

- Content script runs on `lesswrong.com` and `alignmentforum.org`
- Waits for `window.load` + 2 seconds to avoid interfering with React SSR/hydration
- Uses a debounced `MutationObserver` plus a 3-second interval to handle React SPA dynamics (new comments, re-renders, real-time karma updates)
- Moves actual DOM nodes (never clones interactive elements) so React event handlers stay attached
- Skips single-line / collapsed comments and inline reply forms

## Files

| File | Purpose |
|------|---------|
| `manifest.json` | Extension manifest (MV3, cross-browser) |
| `content.js` | DOM manipulation logic |
| `styles.css` | Minimal layout styles for the moved panels and read-only karma |
| `options.html` + `options.js` | Popup UI for settings |

## Buy me a coffee

USDT (TRX): TS8PiHiG5TNCPo2BnJ2dx2dzMcJ38Jxxch