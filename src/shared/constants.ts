import type { Settings, Stats } from './types';

export const STORAGE_SETTINGS_KEY = 'clearshield.settings';
export const STORAGE_STATS_KEY = 'clearshield.stats';
export const PAUSE_ALARM = 'clearshield.pause-expiry';
export const SITE_PAUSE_ALARM_PREFIX = 'clearshield.site-pause.';
export const MANAGED_RULE_ID_START = 10_000;
export const MANAGED_RULE_ID_END = 49_999;
export const STATIC_RULESET_IDS = ['base_ads', 'tracking', 'youtube_ads'] as const;
export const MAX_ACTIVITY_EVENTS = 300;
export const MAX_CUSTOM_DOMAINS = 200;

export const DEFAULT_SETTINGS: Settings = {
  schemaVersion: 1,
  globalEnabled: true,
  youtubeEnabled: false,
  trackingEnabled: false,
  cosmeticEnabled: false,
  youtubeCosmeticEnabled: false,
  theme: 'dark',
  language: 'fa',
  allowlist: [],
  blocklist: [],
  websites: {},
  pauseUntil: null,
  activityRetentionDays: 30,
};

export const DEFAULT_STATS: Stats = {
  schemaVersion: 1,
  cosmeticHiddenTotal: 0,
  cosmeticByDay: {},
  activity: []
};
