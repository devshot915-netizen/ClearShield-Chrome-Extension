# Privacy

ClearShield is designed to work locally in the browser.

- Settings, allow/block lists, local cosmetic counts, and recent activity are stored in `chrome.storage.local`.
- The extension does not send browsing history, page contents, passwords, authentication data, or counters to a developer-controlled server.
- There is no account, analytics endpoint, telemetry, cloud backup, or external database.
- Network filtering is handled by Chrome's Declarative Net Request engine.
- Cosmetic filtering is optional and runs in an isolated content-script world only on host patterns for which the user granted access.
- The optional `declarativeNetRequestFeedback` permission is used only when the user requests recent rule-match inspection. Chrome does not expose a reliable lifetime blocked-request total through this feature, so ClearShield does not fabricate one.
- Exported backups contain settings and custom domains. They do not contain browsing history or activity records.

The project includes no remotely hosted executable code, remote fonts, or external analytics libraries.
