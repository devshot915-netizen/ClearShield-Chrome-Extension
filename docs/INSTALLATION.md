# Installation

## Load the release

1. Download and extract `ClearShield-1.1.0.zip`.
2. Open `chrome://extensions` in Chrome.
3. Enable Developer mode.
4. Click Load unpacked and select the extracted directory containing `manifest.json`.
5. Pin the extension if desired.

## Build a local copy

Install Node.js 20.19+ (22 recommended), then run:

```bash
npm ci
npm run check
npm run package
```

Load the `dist/` directory through Chrome's Load unpacked button.

## Updating

Run `npm run build`, open `chrome://extensions`, and click Reload on the ClearShield card. If the extension directory moved, remove the old unpacked copy and load the new `dist/` directory.
