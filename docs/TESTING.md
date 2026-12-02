# Testing

Run all local checks with:

```bash
npm ci
npm run check
```

The automated Node.js test-runner suite covers domain normalization, exact/subdomain matching, global/site/allowlist precedence, pause expiry behavior, dynamic DNR priorities and ID uniqueness, settings normalization, and corrupt-stat recovery.

The validation scripts parse the extension manifest, verify required source/icon/rules paths, and check DNR JSON structures, rule IDs, priorities, and action types. The source lint rejects `eval`, `new Function`, unsafe `innerHTML` assignment, and unresolved TODO markers.

A real Chrome/Chromium installation smoke test is manual: load `dist/` at `chrome://extensions`, open the popup and options page, exercise global/site/YouTube switches, test pause expiry, then verify cosmetic permission prompts and restore behavior. Automated browser loading is not configured in CI.
