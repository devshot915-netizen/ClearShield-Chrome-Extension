const LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

/** Accepts a bare domain or an http(s) URL and returns a normalized hostname. */
export function normalizeDomain(input: string): string {
  const value = input.trim().toLowerCase();
  if (!value || value.length > 253 || value.includes('*') || /\s/.test(value)) {
    throw new Error('Enter a valid domain name.');
  }

  let hostname: string;
  if (/^https?:\/\//i.test(value)) {
    let parsed: URL;
    try {
      parsed = new URL(value);
    } catch {
      throw new Error('The URL is not valid.');
    }
    if (parsed.username || parsed.password || parsed.port) {
      throw new Error('Credentials and custom ports are not supported.');
    }
    hostname = parsed.hostname;
  } else {
    if (/[/:?#@]/.test(value)) throw new Error('Enter a domain only, without a path.');
    hostname = value;
  }

  hostname = hostname.replace(/\.$/, '');
  const labels = hostname.split('.');
  if (labels.length < 2 || labels.some((label) => !LABEL.test(label))) {
    throw new Error('Enter a fully qualified domain such as example.com.');
  }
  if (hostname.length > 253) throw new Error('The domain is too long.');
  return hostname;
}

export function domainMatches(hostname: string, domain: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, '');
  const candidate = domain.toLowerCase().replace(/\.$/, '');
  return host === candidate || host.endsWith(`.${candidate}`);
}

export function isPauseActive(pauseUntil: number | null, now = Date.now()): boolean {
  if (pauseUntil === -1) return true;
  return typeof pauseUntil === 'number' && pauseUntil > now;
}

export function isProtectionActive(globalEnabled: boolean, pauseUntil: number | null, now = Date.now()): boolean {
  return globalEnabled && !isPauseActive(pauseUntil, now);
}

export function isSiteProtected(
  settings: { globalEnabled: boolean; pauseUntil: number | null; allowlist: string[]; websites: Record<string, { mode: string; pausedUntil: number | null }> },
  hostname: string,
  now = Date.now()
): boolean {
  if (!isProtectionActive(settings.globalEnabled, settings.pauseUntil, now)) return false;
  if (settings.allowlist.some((domain) => domainMatches(hostname, domain))) return false;

  const matches = Object.entries(settings.websites)
    .filter(([domain]) => domainMatches(hostname, domain))
    .sort(([a], [b]) => b.length - a.length);
  const override = matches[0]?.[1];
  if (!override) return true;
  if (override.pausedUntil === -1 || (override.pausedUntil !== null && override.pausedUntil > now)) return false;
  return override.mode !== 'disabled';
}

export function pauseExpiration(duration: number | 'indefinite' | 0, now = Date.now()): number | null {
  if (duration === 0) return null;
  if (duration === 'indefinite') return -1;
  if (![10, 30, 60, 1440].includes(duration)) throw new Error('Unsupported pause duration.');
  return now + duration * 60_000;
}
