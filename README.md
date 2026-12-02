# ClearShield

**A local-first Chrome Manifest V3 extension for transparent ad, annoyance, and tracking-request controls.**

ClearShield provides a compact popup, a full settings dashboard, per-site overrides, a temporary pause, custom allow/block lists, an optional YouTube ruleset, and opt-in cosmetic filtering. The default interface is Persian (RTL); English is available from the dashboard.

> ClearShield is deliberately conservative. It uses a small, documented set of network rules rather than claiming to block every advertisement. YouTube changes frequently, and no guarantee is made that every ad can be filtered.

## Screenshots

No screenshots are included in this source release. The UI should be captured from a real installed browser build rather than represented with mock screenshots.

## Features

- Global protection switch that enables or disables ClearShield's static and dynamic DNR rules.
- Per-domain `inherit`, `enabled`, and `disabled` modes, with subdomain-aware matching.
- Temporary global and per-site pause, including persisted expiry timestamps.
- Custom allowlist and blocklist, including JSON import and export.
- Independent, opt-in tracking ruleset.
- Independent YouTube ruleset, defaulting to **off**, with separately controlled cosmetic selectors.
- One-click cleanup of recognizable ad slots on the active tab, using temporary `activeTab` access; no repeated per-site permission prompt is needed for this manual action.
- Optional automatic cosmetic filtering. Its separate site-access controls remain opt-in; the network filter does not require broad page access.
- A per-site network allow exception, so a user can genuinely allow a website's ad requests without disabling protection elsewhere. This does not bypass subscription gates or anti-adblock checks.
- Persian/English localization and dark/light/system appearance.
- Local settings backup and restoration.
- Local cosmetic-element counts and activity events. Network-match inspection is optional and requires Chrome's `declarativeNetRequestFeedback` permission; the displayed value is a recent match count, not a lifetime total.
- No account, external analytics, telemetry, remote executable code, or browsing-history upload.

## Install in Chrome

1. Download the release ZIP, or build the project as described below.
2. Extract the ZIP to a folder.
3. Open `chrome://extensions`.
4. Turn on **Developer mode**.
5. Select **Load unpacked** and choose the extracted extension folder containing `manifest.json` (or choose `dist/` after a local build).
6. Pin ClearShield from the Extensions menu for convenient access.

To update an unpacked installation, run a new build, return to `chrome://extensions`, and press the extension's **Reload** button. If the `dist` folder location changed, use **Remove** and **Load unpacked** again with the new folder.

## Build from source

Requirements: Node.js 20.19+ (Node.js 22 recommended) and npm.

```bash
npm ci
npm run dev
npm run check
npm run package
```

The production extension is written to `dist/`. The versioned archive is written to `release/ClearShield-1.1.0.zip`.

Useful scripts:

| Command | Purpose |
| --- | --- |
| `npm run dev` | Watch source/assets and rebuild `dist/` when files change; reload the unpacked extension in Chrome. |
| `npm run build` | Create the production extension in `dist/`. |
| `npm run typecheck` | Run strict TypeScript checking. |
| `npm run lint` | Check source for unsafe dynamic execution and unresolved markers. |
| `npm run test` | Run the automated core-logic tests. |
| `npm run validate` | Validate the manifest and DNR rule files. |
| `npm run check` | Run lint, typecheck, tests, validation, and production build. |
| `npm run package` | Run the full check and create the release ZIP. |

## Using website controls

The popup shows the current hostname and allows it to inherit global settings or use an explicit enabled/disabled mode. **Allow ads on this site** adds a saved network exception for requests initiated by that website; use the same button to restore blocking. **Clean ads from this page** removes only recognized ad-slot elements from the currently active tab when clicked. The dashboard's Website Protection page manages saved overrides. The Allowlist exempts requests initiated by the listed websites from ClearShield's blocking rules; it does not whitelist those domains as destinations on unrelated websites. Custom blocklist domains are direct domain blocks and can break sites that depend on those hosts; add entries carefully.

A global OFF state or active global pause takes precedence over site-specific settings. Site-specific `enabled` means “do not disable protection for this site”; it does not override a globally disabled extension.

## YouTube filtering limitations

YouTube filtering is **off by default** and independent from the global website filter. When explicitly enabled, ClearShield turns on a small set of narrowly scoped DNR request rules and, only when separately enabled, known ad-related cosmetic selectors. It does not alter player internals, delivery mechanisms, authentication, DRM, subscription access, or anti-adblock behavior. The current-tab cleanup button also leaves subscription and anti-adblock prompts untouched. These rules may stop matching as YouTube changes. If playback or navigation is affected, disable YouTube filtering independently.

## Permissions

| Permission | Why it is used |
| --- | --- |
| `storage` | Persist settings, local counters, and the activity list. |
| `alarms` | Expire timed pauses without relying on a continuously running worker. |
| `declarativeNetRequest` | Apply documented static and dynamic network rules. |
| `activeTab` | Temporarily access the current tab after the user invokes ClearShield; it is not a permanent host permission. |
| `scripting` | Run the explicitly clicked, limited ad-slot cleanup on the active tab and register optional cosmetic filtering. |
| Optional `declarativeNetRequestFeedback` | Read recent DNR rule matches for the optional statistics view. |
| Optional `http://*/*` and `https://*/*` | Allow the user to opt into cosmetic filtering across websites. These are not requested at installation. |

The optional broad host permission is requested only if the user explicitly enables automatic cosmetic filtering across all websites in the dashboard. If it is declined, network filtering and manual current-tab cleanup remain available. Manual cleanup uses temporary active-tab access and does not request a separate website permission.

## Privacy

All settings, cosmetic counts, and activity events are stored locally with `chrome.storage.local`. ClearShield does not include telemetry, accounts, remote APIs, or external script/font dependencies. See [PRIVACY.md](PRIVACY.md).

## Known limitations

- The bundled DNR lists are intentionally small and are not a full EasyList/EasyPrivacy replacement.
- No ad blocker can guarantee that every advertisement is removed, especially on rapidly changing platforms.
- YouTube's advertising behavior can change; compatibility is not guaranteed.
- Cosmetic filtering requires an optional site permission and is limited to selectors documented in the source.
- The network statistics page shows Chrome's currently available recent rule matches only after the user grants feedback permission; it does not claim cumulative blocked-request totals.
- Browser-level smoke tests must be run in an installed Chrome/Chromium profile. Automated tests in this repository cover core logic, configuration, and generated files.

## Development

See [the Persian user guide](docs/USER-GUIDE.fa.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/TESTING.md](docs/TESTING.md), [docs/PERMISSIONS.md](docs/PERMISSIONS.md), and [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT. See [LICENSE](LICENSE).
