# Contributing

Thanks for helping improve ClearShield. Keep changes small, auditable, and privacy-first.

## Local setup

```bash
npm ci
npm run check
```

## Guidelines

- Preserve Manifest V3 and the service-worker lifecycle model.
- Prefer Chrome's declarative APIs over interception or page-world manipulation.
- Do not add telemetry, external executable code, broad permissions, or obfuscation.
- Document the origin and license of any third-party rule list before redistributing it.
- Keep YouTube rules narrow and independent; never break playback or access controls to pursue broader blocking.
- Add tests for domain precedence, rule behavior, migration, and validation changes.
- Do not introduce fake counters or unverified feature claims.

## Pull requests

Describe the user impact, permissions touched, test commands and results, and any known compatibility limitation. Attach genuine screenshots only when UI changes are involved.
