export type Language = 'fa' | 'en';
export type Theme = 'dark' | 'light' | 'system';
export type SiteMode = 'inherit' | 'enabled' | 'disabled';
export type DomainList = 'allowlist' | 'blocklist';
export type Feature = 'youtubeEnabled' | 'trackingEnabled' | 'cosmeticEnabled' | 'youtubeCosmeticEnabled';

export interface SiteOverride {
  mode: SiteMode;
  pausedUntil: number | null;
}

export interface Settings {
  schemaVersion: 1;
  globalEnabled: boolean;
  youtubeEnabled: boolean;
  trackingEnabled: boolean;
  cosmeticEnabled: boolean;
  youtubeCosmeticEnabled: boolean;
  theme: Theme;
  language: Language;
  allowlist: string[];
  blocklist: string[];
  websites: Record<string, SiteOverride>;
  /** null = not paused, -1 = indefinite, otherwise an epoch timestamp. */
  pauseUntil: number | null;
  activityRetentionDays: number;
}

export interface ActivityEvent {
  id: string;
  at: number;
  category: 'cosmetic' | 'settings' | 'pause' | 'error';
  message: string;
  domain?: string;
  count?: number;
}

export interface Stats {
  schemaVersion: 1;
  cosmeticHiddenTotal: number;
  cosmeticByDay: Record<string, number>;
  activity: ActivityEvent[];
}

export interface AppState {
  settings: Settings;
  stats: Stats;
}

export interface SiteState {
  domain: string;
  mode: SiteMode;
  protected: boolean;
  paused: boolean;
}

export type RuntimeMessage =
  | { type: 'GET_STATE'; domain?: string }
  | { type: 'SET_GLOBAL'; enabled: boolean }
  | { type: 'SET_FEATURE'; feature: Feature; enabled: boolean }
  | { type: 'SET_SITE_MODE'; domain: string; mode: SiteMode }
  | { type: 'PAUSE_SITE'; domain: string; minutes: number | 'indefinite' | 0 }
  | { type: 'IMPORT_SETTINGS'; settings: unknown }
  | { type: 'RESET_SETTINGS' }
  | { type: 'PAUSE'; minutes: number | 'indefinite' | 0 }
  | { type: 'ADD_DOMAIN'; list: DomainList; domain: string }
  | { type: 'REMOVE_DOMAIN'; list: DomainList; domain: string }
  | { type: 'SET_THEME'; theme: Theme }
  | { type: 'SET_LANGUAGE'; language: Language }
  | { type: 'SET_RETENTION'; days: number }
  | { type: 'CLEAR_ACTIVITY' }
  | { type: 'RESET_STATS' }
  | { type: 'COSMETIC_HIDDEN'; count: number; domain: string }
  | { type: 'GET_COSMETIC_CONFIG'; domain: string }
  | { type: 'SYNC_COSMETIC' };

export interface StateResponse {
  state: AppState;
  site?: SiteState;
  effectiveProtection: boolean;
  networkFeedbackAvailable: boolean;
  recentNetworkMatches: number | null;
}

export interface CosmeticConfig {
  enabled: boolean;
  selectors: string[];
}
