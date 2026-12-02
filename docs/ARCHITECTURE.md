# Architecture

## Runtime components

- `background/service-worker.ts`: lifecycle entry point, alarm and storage listeners, and runtime message dispatch.
- `background/storage-manager.ts`: versioned settings normalization, migrations/default recovery, bounded activity, and local statistics.
- `background/rules-manager.ts`: static ruleset activation and replacement of ClearShield-owned dynamic DNR rules.
- `background/pause-manager.ts`: stores epoch expiration in settings and recreates alarms at worker startup.
- `background/message-router.ts`: validates messages and coordinates settings, rules, and cosmetic state.
- `content/content-script.ts`: isolated-world, targeted cosmetic selectors; a MutationObserver processes newly inserted nodes and restores its own changes when disabled.
- `popup/`: compact current-tab controls.
- `options/`: dashboard and management pages.

## Protection precedence

1. Global protection OFF or active global pause disables all ClearShield rule sets and removes ClearShield-owned dynamic rules.
2. Otherwise, a matching allowlist entry creates a high-priority initiator-domain exception for requests originating from that site only. It does not exempt that domain as a destination for unrelated websites.
3. A matching site override in `disabled` mode or an active site pause creates an initiator-domain exception.
4. Custom blocklist rules have higher priority than the bundled base rules but lower priority than allow exceptions.
5. Site `enabled` means it inherits the active global rules; it cannot re-enable filtering while global protection is off.

Domain matching is exact-or-subdomain matching. A longer matching site entry is used for the UI's displayed mode.

## Network rules

The bundled `base_ads`, `tracking`, and `youtube_ads` rulesets are separate static DNR rule files. Tracking and YouTube are disabled by default. Custom domain rules and exception rules occupy a reserved dynamic ID range (`10000–49999`) and are rebuilt atomically by removing the previous ClearShield-owned range and adding the desired rules.

The first-party rules are intentionally conservative and small. They are not represented as a complete subscription filter list.

## Cosmetic filtering

Cosmetic filtering is separate from network filtering and disabled by default. Host permissions are optional. The user can authorize one current site or opt into all HTTP(S) sites. The registered script runs in Chrome's isolated world, never modifies page globals, only hides explicit ad-related selectors, batches newly inserted nodes through `requestAnimationFrame`, and restores the inline `display` value it changed when disabled.

## Persistence and lifecycle

Settings are stored under `clearshield.settings`; aggregate cosmetic counts and a bounded activity list are stored under `clearshield.stats`. The service worker does not rely on global variables for persisted configuration. Timed pauses store their expiration timestamp and recreate alarms during install/startup recovery.
