import { handleRuntimeMessage } from './message-router';
import { applyProtection } from './rules-manager';
import { handlePauseAlarm, recoverPauseState, schedulePause } from './pause-manager';
import { loadState } from './storage-manager';
import type { RuntimeMessage } from '../shared/types';

async function initialize(): Promise<void> {
  await recoverPauseState();
  const { settings } = await loadState();
  await applyProtection(settings);
  await schedulePause(settings);
}

void initialize().catch((error: unknown) => console.error('[ClearShield] Initialization failed', error));

chrome.runtime.onInstalled.addListener(() => {
  void initialize().catch((error: unknown) => console.error('[ClearShield] Install initialization failed', error));
});

chrome.runtime.onStartup.addListener(() => {
  void initialize().catch((error: unknown) => console.error('[ClearShield] Startup initialization failed', error));
});

chrome.alarms.onAlarm.addListener((alarm) => {
  void handlePauseAlarm(alarm.name).catch((error: unknown) => console.error('[ClearShield] Pause alarm failed', error));
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== 'local' || !changes['clearshield.settings']) return;
  void loadState().then(({ settings }) => applyProtection(settings)).catch((error: unknown) => console.error('[ClearShield] Settings sync failed', error));
});

chrome.runtime.onMessage.addListener((rawMessage: unknown, sender, sendResponse) => {
  if (sender.id !== chrome.runtime.id || !rawMessage || typeof rawMessage !== 'object' || !('type' in rawMessage)) return false;
  const message = rawMessage as RuntimeMessage;
  if (message.type === 'GET_COSMETIC_CONFIG' || message.type === 'COSMETIC_HIDDEN') {
    const sourceUrl = sender.tab?.url ?? sender.url;
    if (!sourceUrl || !sender.tab?.id) return false;
    try {
      const sourceHost = new URL(sourceUrl).hostname.toLowerCase();
      if (sourceHost !== String(message.domain).toLowerCase()) return false;
    } catch { return false; }
  }
  if (message.type === 'SYNC_COSMETIC') return false;
  void handleRuntimeMessage(message).then(sendResponse).catch((error: unknown) => {
    console.error('[ClearShield] Message failed', error);
    sendResponse({ ok: false, error: error instanceof Error ? error.message : 'Unexpected error' });
  });
  return true;
});

chrome.permissions.onAdded.addListener(() => {
  void initialize();
});

chrome.permissions.onRemoved.addListener(() => {
  void initialize();
});

export {};
