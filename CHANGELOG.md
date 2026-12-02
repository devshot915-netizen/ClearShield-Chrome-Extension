# Changelog

## 1.1.0 — Current-tab tools and per-site exceptions

- Added one-click cleanup for recognizable ad slots on the active tab using `activeTab` and `scripting`.
- Added a persistent per-site network allow exception with a one-click restore control.
- Kept subscription prompts and anti-adblock UI outside the cleanup selectors.
- Updated release packaging and CI artifact naming to 1.1.0.

## 1.0.0 — Initial release candidate

- Added a Manifest V3 service worker and Declarative Net Request rulesets.
- Added global protection, website overrides, allowlist/blocklist, and timed pause controls.
- Added independent optional tracking and YouTube filtering.
- Added opt-in isolated-world cosmetic filtering.
- Added Persian/English UI, themes, local settings backup, and local activity counters.
- Added automated core tests, manifest/rules validation, CI, and release packaging.

This initial release uses a deliberately small curated rule collection. See README for limitations.
