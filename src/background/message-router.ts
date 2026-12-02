import type { CosmeticConfig, RuntimeMessage, SiteState, StateResponse } from '../shared/types';
import { DEFAULT_STATS } from '../shared/constants';
import { isPauseActive, isSiteProtected, normalizeDomain, pauseExpiration } from '../shared/validation';
import { addActivity, loadState, parseSettingsBackup, recordCosmeticHidden, resetSettings, resetStats, saveSettings, updateDomainList } from './storage-manager';
import { applyProtection, getRecentNetworkMatchCount } from './rules-manager';
import { schedulePause } from './pause-manager';

const REGULAR_SELECTORS = [
  'ins.adsbygoogle',
  '[data-ad-slot]',
  'iframe[src*="doubleclick.net"]',
  'iframe[src*="googlesyndication.com"]'
];
const YOUTUBE_SELECTORS = [
  'ytd-display-ad-renderer',
  'ytd-promoted-sparkles-web-renderer',
  '#player-ads',
  '.ytp-ad-overlay-container',
  '.ytp-ad-overlay-slot',
  '.ytp-ad-text',
  '.ytp-ad-image-overlay'
];

function isYoutube(domain: string): boolean {
  return domain === 'youtube.com' || domain.endsWith('.youtube.com');
}

async function syncCosmeticScripts(): Promise<void> {
  const tabs = await chrome.tabs.query({});
  await Promise.all(tabs.filter((tab) => tab.id !== undefined).map(async (tab) => {
    try { await chrome.tabs.sendMessage(tab.id!, { type: 'SYNC_COSMETIC' }); } catch { /* No content script in this tab. */ }
  }));
}

async function makeResponse(domain?: string): Promise<StateResponse> {
  const state = await loadState();
  const effectiveProtection = state.settings.globalEnabled && !isPauseActive(state.settings.pauseUntil);
  let site: SiteState | undefined;
  if (domain) {
    const host = normalizeDomain(domain);
    const matches = Object.entries(state.settings.websites).filter(([candidate]) => host === candidate || host.endsWith(`.${candidate}`)).sort(([a], [b]) => b.length - a.length);
    const override = matches[0]?.[1];
    site = {
      domain: host,
      mode: override?.mode ?? 'inherit',
      protected: isSiteProtected(state.settings, host),
      paused: override?.pausedUntil === -1 || (override?.pausedUntil !== null && override?.pausedUntil !== undefined && override.pausedUntil > Date.now())
    };
    if (state.settings.allowlist.some((item) => host === item || host.endsWith(`.${item}`))) site.protected = false;
  }
  const hasFeedback = await chrome.permissions.contains({ permissions: ['declarativeNetRequestFeedback'] });
  const recentNetworkMatches = hasFeedback ? await getRecentNetworkMatchCount() : null;
  return { state, site, effectiveProtection, networkFeedbackAvailable: hasFeedback, recentNetworkMatches };
}

async function getCosmeticConfig(domainInput: string): Promise<CosmeticConfig> {
  const domain = normalizeDomain(domainInput);
  const { settings } = await loadState();
  const isSiteAllowed = settings.allowlist.some((item) => domain === item || domain.endsWith(`.${item}`));
  const matches = Object.entries(settings.websites).filter(([candidate]) => domain === candidate || domain.endsWith(`.${candidate}`)).sort(([a], [b]) => b.length - a.length);
  const override = matches[0]?.[1];
  const siteOff = override?.mode === 'disabled' || override?.pausedUntil === -1 || (override?.pausedUntil !== null && override?.pausedUntil !== undefined && override.pausedUntil > Date.now());
  const active = settings.globalEnabled && !isPauseActive(settings.pauseUntil) && !isSiteAllowed && !siteOff;
  if (!active) return { enabled: false, selectors: [] };
  if (isYoutube(domain)) return { enabled: settings.youtubeEnabled && settings.youtubeCosmeticEnabled, selectors: settings.youtubeEnabled && settings.youtubeCosmeticEnabled ? YOUTUBE_SELECTORS : [] };
  return { enabled: settings.cosmeticEnabled, selectors: settings.cosmeticEnabled ? REGULAR_SELECTORS : [] };
}

export async function handleRuntimeMessage(message: RuntimeMessage): Promise<unknown> {
  switch (message.type) {
    case 'GET_STATE':
      return makeResponse(message.domain);
    case 'SET_GLOBAL': {
      const { settings } = await loadState();
      const updated = await saveSettings({ ...settings, globalEnabled: message.enabled });
      await applyProtection(updated);
      await syncCosmeticScripts();
      await addActivity('settings', `Global protection ${message.enabled ? 'enabled' : 'disabled'}`);
      return makeResponse();
    }
    case 'SET_FEATURE': {
      if (!['youtubeEnabled', 'trackingEnabled', 'cosmeticEnabled', 'youtubeCosmeticEnabled'].includes(message.feature)) throw new Error('Unsupported feature switch.');
      const { settings } = await loadState();
      const updated = await saveSettings({ ...settings, [message.feature]: message.enabled });
      await applyProtection(updated);
      await syncCosmeticScripts();
      await addActivity('settings', `${message.feature} ${message.enabled ? 'enabled' : 'disabled'}`);
      return makeResponse();
    }
    case 'SET_SITE_MODE': {
      if (!['inherit', 'enabled', 'disabled'].includes(message.mode)) throw new Error('Unsupported website mode.');
      const domain = normalizeDomain(message.domain);
      const { settings } = await loadState();
      const websites = { ...settings.websites, [domain]: { mode: message.mode, pausedUntil: null } };
      const updated = await saveSettings({ ...settings, websites });
      await schedulePause(updated);
      await applyProtection(updated);
      await syncCosmeticScripts();
      return makeResponse(domain);
    }
    case 'PAUSE_SITE': {
      const domain = normalizeDomain(message.domain);
      const { settings } = await loadState();
      const previous = settings.websites[domain] ?? { mode: 'inherit' as const, pausedUntil: null };
      const pausedUntil = pauseExpiration(message.minutes);
      const updated = await saveSettings({ ...settings, websites: { ...settings.websites, [domain]: { ...previous, pausedUntil } } });
      await schedulePause(updated);
      await applyProtection(updated);
      await syncCosmeticScripts();
      return makeResponse(domain);
    }
    case 'IMPORT_SETTINGS': {
      const updated = await saveSettings(parseSettingsBackup(message.settings));
      await schedulePause(updated);
      await applyProtection(updated);
      await syncCosmeticScripts();
      return makeResponse();
    }
    case 'RESET_SETTINGS': {
      const updated = await resetSettings();
      await schedulePause(updated);
      await applyProtection(updated);
      await syncCosmeticScripts();
      return makeResponse();
    }
    case 'PAUSE': {
      const { settings } = await loadState();
      const pauseUntil = pauseExpiration(message.minutes);
      const updated = await saveSettings({ ...settings, pauseUntil });
      await schedulePause(updated);
      await applyProtection(updated);
      await syncCosmeticScripts();
      await addActivity('pause', pauseUntil === null ? 'Protection pause cancelled' : 'Protection paused');
      return makeResponse();
    }
    case 'ADD_DOMAIN': {
      if (message.list !== 'allowlist' && message.list !== 'blocklist') throw new Error('Unsupported domain list.');
      const updated = await updateDomainList(message.list, message.domain, 'add');
      await applyProtection(updated);
      await syncCosmeticScripts();
      return makeResponse();
    }
    case 'REMOVE_DOMAIN': {
      if (message.list !== 'allowlist' && message.list !== 'blocklist') throw new Error('Unsupported domain list.');
      const updated = await updateDomainList(message.list, message.domain, 'remove');
      await applyProtection(updated);
      await syncCosmeticScripts();
      return makeResponse();
    }
    case 'SET_THEME': {
      if (!['dark', 'light', 'system'].includes(message.theme)) throw new Error('Unsupported theme.');
      const { settings } = await loadState();
      await saveSettings({ ...settings, theme: message.theme });
      return makeResponse();
    }
    case 'SET_LANGUAGE': {
      if (message.language !== 'fa' && message.language !== 'en') throw new Error('Unsupported language.');
      const { settings } = await loadState();
      await saveSettings({ ...settings, language: message.language });
      return makeResponse();
    }
    case 'SET_RETENTION': {
      if (![7, 14, 30, 90].includes(message.days)) throw new Error('Unsupported activity retention period.');
      const { settings } = await loadState();
      await saveSettings({ ...settings, activityRetentionDays: message.days });
      return makeResponse();
    }
    case 'CLEAR_ACTIVITY': {
      const { stats } = await loadState();
      await chrome.storage.local.set({ 'clearshield.stats': { ...stats, activity: [] } });
      return makeResponse();
    }
    case 'RESET_STATS':
      await resetStats();
      return makeResponse();
    case 'COSMETIC_HIDDEN': {
      if (!Number.isInteger(message.count) || message.count < 1 || message.count > 1000) return { ok: false };
      const domain = normalizeDomain(message.domain);
      await recordCosmeticHidden(message.count, domain);
      return { ok: true };
    }
    case 'GET_COSMETIC_CONFIG':
      return getCosmeticConfig(message.domain);
    case 'SYNC_COSMETIC':
      return { ok: true };
    default:
      return { ok: false, error: 'Unsupported message.' };
  }
}

export async function restoreFactoryDefaults(): Promise<void> {
  await chrome.alarms.clearAll();
  const settings = await resetSettings();
  await chrome.storage.local.set({ 'clearshield.stats': DEFAULT_STATS });
  await applyProtection(settings);
  await schedulePause(settings);
  await syncCosmeticScripts();
}
