# Security Policy

## Supported version

Security fixes are applied to the latest version on the default branch and the latest published release.

## Reporting a vulnerability

Please do not publish exploitable details in a public issue. Use GitHub's private vulnerability reporting feature for this repository. Include the affected version, a reproducible description, the expected impact, and (when possible) a minimal proof of concept.

## Security design

- Manifest V3 service worker; no persistent background page.
- No `eval`, `new Function`, unsafe HTML insertion, remotely hosted code, or credentials.
- Optional host access is requested only through explicit user interaction.
- Runtime messages are checked for extension sender identity and validated before use.
- Imported domains are normalized and malformed input is discarded.
- DNR rules are bounded, assigned stable unique ID ranges, and validated before release.
