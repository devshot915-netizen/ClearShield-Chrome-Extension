import { PAUSE_ALARM, SITE_PAUSE_ALARM_PREFIX } from '../shared/constants';
import type { Settings } from '../shared/types';
import { loadState, saveSettings } from './storage-manager';
import { applyProtection } from './rules-manager';

export async function schedulePause(settings: Settings): Promise<void> {
  await chrome.alarms.clear(PAUSE_ALARM);
  if (settings.pauseUntil !== null && settings.pauseUntil !== -1) {
    const when = Math.max(Date.now() + 1000, settings.pauseUntil);
    await chrome.alarms.create(PAUSE_ALARM, { when });
  }
  for (const alarm of await chrome.alarms.getAll()) {
    if (alarm.name.startsWith(SITE_PAUSE_ALARM_PREFIX)) {
      const domain = alarm.name.slice(SITE_PAUSE_ALARM_PREFIX.length);
      const override = settings.websites[domain];
      if (!override || override.pausedUntil === null || override.pausedUntil === -1) await chrome.alarms.clear(alarm.name);
    }
  }
  for (const [domain, override] of Object.entries(settings.websites)) {
    if (override.pausedUntil !== null && override.pausedUntil !== -1) {
      await chrome.alarms.create(`${SITE_PAUSE_ALARM_PREFIX}${domain}`, { when: Math.max(Date.now() + 1000, override.pausedUntil) });
    }
  }
}

export async function recoverPauseState(): Promise<void> {
  const { settings } = await loadState();
  await schedulePause(settings);
  if (settings.pauseUntil !== null && settings.pauseUntil !== -1 && settings.pauseUntil <= Date.now()) {
    await saveSettings({ ...settings, pauseUntil: null });
  }
  await applyProtection(await loadState().then((state) => state.settings));
}

export async function handlePauseAlarm(name: string): Promise<void> {
  const { settings } = await loadState();
  if (name === PAUSE_ALARM) {
    if (settings.pauseUntil !== null && settings.pauseUntil !== -1 && settings.pauseUntil <= Date.now()) {
      await saveSettings({ ...settings, pauseUntil: null });
    }
  } else if (name.startsWith(SITE_PAUSE_ALARM_PREFIX)) {
    const domain = name.slice(SITE_PAUSE_ALARM_PREFIX.length);
    const existing = settings.websites[domain];
    if (existing && existing.pausedUntil !== null && existing.pausedUntil !== -1 && existing.pausedUntil <= Date.now()) {
      await saveSettings({ ...settings, websites: { ...settings.websites, [domain]: { ...existing, pausedUntil: null } } });
    }
  }
  const latest = await loadState();
  await schedulePause(latest.settings);
  await applyProtection(latest.settings);
}
