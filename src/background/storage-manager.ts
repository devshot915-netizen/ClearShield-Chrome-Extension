import { DEFAULT_SETTINGS, DEFAULT_STATS, MAX_ACTIVITY_EVENTS, MAX_CUSTOM_DOMAINS, STORAGE_SETTINGS_KEY, STORAGE_STATS_KEY } from '../shared/constants';
import type { ActivityEvent, AppState, DomainList, Settings, Stats, Theme, Language } from '../shared/types';
import { normalizeDomain } from '../shared/validation';
import { localDayKey } from '../shared/utilities';

function cleanDomainList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const result = new Set<string>();
  for (const candidate of value.slice(0, MAX_CUSTOM_DOMAINS * 2)) {
    if (typeof candidate !== 'string') continue;
    try { result.add(normalizeDomain(candidate)); } catch { /* Invalid imported entries are discarded. */ }
  }
  return [...result].slice(0, MAX_CUSTOM_DOMAINS);
}

export function normalizeSettings(raw: unknown): Settings {
  const source = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {};
  const theme: Theme = source.theme === 'light' || source.theme === 'system' ? source.theme : 'dark';
  const language: Language = source.language === 'en' ? 'en' : 'fa';
  const websites: Settings['websites'] = {};
  if (source.websites && typeof source.websites === 'object' && !Array.isArray(source.websites)) {
    for (const [rawDomain, rawOverride] of Object.entries(source.websites as Record<string, unknown>).slice(0, MAX_CUSTOM_DOMAINS)) {
      try {
        const domain = normalizeDomain(rawDomain);
        const override = rawOverride && typeof rawOverride === 'object' ? rawOverride as Record<string, unknown> : {};
        const mode = override.mode === 'enabled' || override.mode === 'disabled' ? override.mode : 'inherit';
        const paused = typeof override.pausedUntil === 'number' && (override.pausedUntil === -1 || override.pausedUntil > 0) ? override.pausedUntil : null;
        websites[domain] = { mode, pausedUntil: paused };
      } catch { /* Ignore malformed imported site keys. */ }
    }
  }
  const pauseUntil = typeof source.pauseUntil === 'number' && (source.pauseUntil === -1 || source.pauseUntil > 0) ? source.pauseUntil : null;
  const retention = typeof source.activityRetentionDays === 'number' && [7, 14, 30, 90].includes(source.activityRetentionDays) ? source.activityRetentionDays : 30;

  return {
    schemaVersion: 1,
    globalEnabled: typeof source.globalEnabled === 'boolean' ? source.globalEnabled : DEFAULT_SETTINGS.globalEnabled,
    youtubeEnabled: typeof source.youtubeEnabled === 'boolean' ? source.youtubeEnabled : DEFAULT_SETTINGS.youtubeEnabled,
    trackingEnabled: typeof source.trackingEnabled === 'boolean' ? source.trackingEnabled : DEFAULT_SETTINGS.trackingEnabled,
    cosmeticEnabled: typeof source.cosmeticEnabled === 'boolean' ? source.cosmeticEnabled : DEFAULT_SETTINGS.cosmeticEnabled,
    youtubeCosmeticEnabled: typeof source.youtubeCosmeticEnabled === 'boolean' ? source.youtubeCosmeticEnabled : DEFAULT_SETTINGS.youtubeCosmeticEnabled,
    theme, language,
    allowlist: cleanDomainList(source.allowlist),
    blocklist: cleanDomainList(source.blocklist),
    websites,
    pauseUntil,
    activityRetentionDays: retention,
  };
}

export function parseSettingsBackup(raw: unknown): Settings {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Invalid ClearShield backup file.');
  const payload = raw as Record<string, unknown>;
  if (payload.product !== undefined && payload.product !== 'ClearShield') throw new Error('This backup belongs to a different application.');
  const incoming = 'settings' in payload ? payload.settings : payload;
  if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) throw new Error('The backup does not contain a settings object.');
  const source = incoming as Record<string, unknown>;
  const recognized = ['globalEnabled', 'youtubeEnabled', 'trackingEnabled', 'cosmeticEnabled', 'allowlist', 'blocklist', 'websites', 'schemaVersion'];
  if (!recognized.some((key) => key in source)) throw new Error('The file does not look like a ClearShield settings backup.');
  if (typeof source.schemaVersion === 'number' && source.schemaVersion > 1) throw new Error('This backup was created by a newer ClearShield version.');
  return normalizeSettings(incoming);
}

export function normalizeStats(raw: unknown): Stats {
  const source = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {};
  const cosmeticByDay: Record<string, number> = {};
  if (source.cosmeticByDay && typeof source.cosmeticByDay === 'object') {
    for (const [day, count] of Object.entries(source.cosmeticByDay as Record<string, unknown>).slice(-120)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(day) && typeof count === 'number' && Number.isFinite(count) && count >= 0) cosmeticByDay[day] = Math.floor(count);
    }
  }
  const activity: ActivityEvent[] = Array.isArray(source.activity)
    ? source.activity.slice(0, MAX_ACTIVITY_EVENTS).filter((entry): entry is ActivityEvent => {
      if (!entry || typeof entry !== 'object') return false;
      const item = entry as Record<string, unknown>;
      return typeof item.id === 'string' && typeof item.at === 'number' && ['cosmetic', 'settings', 'pause', 'error'].includes(String(item.category)) && typeof item.message === 'string';
    })
    : [];
  const total = typeof source.cosmeticHiddenTotal === 'number' && Number.isFinite(source.cosmeticHiddenTotal) && source.cosmeticHiddenTotal >= 0
    ? Math.floor(source.cosmeticHiddenTotal) : 0;
  return { schemaVersion: 1, cosmeticHiddenTotal: total, cosmeticByDay, activity };
}

export async function loadState(): Promise<AppState> {
  const stored = await chrome.storage.local.get([STORAGE_SETTINGS_KEY, STORAGE_STATS_KEY]);
  const rawSettings = stored[STORAGE_SETTINGS_KEY];
  const rawStats = stored[STORAGE_STATS_KEY];
  const settings = normalizeSettings(rawSettings);
  const stats = normalizeStats(rawStats);
  const changes: Record<string, unknown> = {};
  if (JSON.stringify(rawSettings ?? null) !== JSON.stringify(settings)) changes[STORAGE_SETTINGS_KEY] = settings;
  if (JSON.stringify(rawStats ?? null) !== JSON.stringify(stats)) changes[STORAGE_STATS_KEY] = stats;
  if (Object.keys(changes).length) await chrome.storage.local.set(changes);
  return { settings, stats };
}

export async function saveSettings(settings: Settings): Promise<Settings> {
  const normalized = normalizeSettings(settings);
  await chrome.storage.local.set({ [STORAGE_SETTINGS_KEY]: normalized });
  return normalized;
}

export async function saveStats(stats: Stats): Promise<Stats> {
  const normalized = normalizeStats(stats);
  await chrome.storage.local.set({ [STORAGE_STATS_KEY]: normalized });
  return normalized;
}

export async function updateDomainList(list: DomainList, domain: string, operation: 'add' | 'remove'): Promise<Settings> {
  const state = await loadState();
  const normalized = normalizeDomain(domain);
  const values = new Set(state.settings[list]);
  if (operation === 'add') values.add(normalized); else values.delete(normalized);
  return saveSettings({ ...state.settings, [list]: [...values].slice(0, MAX_CUSTOM_DOMAINS) });
}

export async function addActivity(category: ActivityEvent['category'], message: string, details: Partial<ActivityEvent> = {}): Promise<void> {
  const state = await loadState();
  const now = Date.now();
  const cutoff = now - state.settings.activityRetentionDays * 86_400_000;
  const event: ActivityEvent = {
    id: `${now}-${Math.random().toString(36).slice(2, 8)}`,
    at: now,
    category,
    message: message.slice(0, 240),
    ...details
  };
  const activity = [event, ...state.stats.activity.filter((item) => item.at >= cutoff)].slice(0, MAX_ACTIVITY_EVENTS);
  await saveStats({ ...state.stats, activity });
}

export async function recordCosmeticHidden(count: number, domain: string): Promise<void> {
  const safeCount = Math.max(0, Math.min(1000, Math.floor(count)));
  if (!safeCount) return;
  const state = await loadState();
  const day = localDayKey();
  const stats: Stats = {
    ...state.stats,
    cosmeticHiddenTotal: state.stats.cosmeticHiddenTotal + safeCount,
    cosmeticByDay: { ...state.stats.cosmeticByDay, [day]: (state.stats.cosmeticByDay[day] ?? 0) + safeCount }
  };
  await saveStats(stats);
  await addActivity('cosmetic', `${safeCount} page element(s) hidden`, { domain, count: safeCount });
}

export async function resetStats(): Promise<Stats> {
  await chrome.storage.local.set({ [STORAGE_STATS_KEY]: DEFAULT_STATS });
  return DEFAULT_STATS;
}

export async function resetSettings(): Promise<Settings> {
  await chrome.storage.local.set({ [STORAGE_SETTINGS_KEY]: DEFAULT_SETTINGS });
  return DEFAULT_SETTINGS;
}
