import { MANAGED_RULE_ID_END, MANAGED_RULE_ID_START, STATIC_RULESET_IDS } from '../shared/constants';
import type { Settings } from '../shared/types';
import { isPauseActive } from '../shared/validation';

type DnrRule = chrome.declarativeNetRequest.Rule;

function uniqueDomains(values: string[]): string[] {
  return [...new Set(values)].slice(0, 600);
}

export function buildDynamicRules(settings: Settings, now = Date.now()): DnrRule[] {
  if (!settings.globalEnabled || isPauseActive(settings.pauseUntil, now)) return [];

  const rules: DnrRule[] = [];
  let id = MANAGED_RULE_ID_START;
  const allowed = uniqueDomains([
    ...settings.allowlist,
    ...Object.entries(settings.websites)
      .filter(([, override]) => override.mode === 'disabled' || isPauseActive(override.pausedUntil, now))
      .map(([domain]) => domain)
  ]);

  for (const domain of allowed) {
    // A site exception applies only to requests initiated by that site.
    // Never whitelist the domain as a destination for unrelated websites.
    rules.push({
      id: id++, priority: 100,
      action: { type: 'allow' },
      condition: { initiatorDomains: [domain] }
    });
  }

  for (const domain of uniqueDomains(settings.blocklist)) {
    rules.push({
      id: id++, priority: 20,
      action: { type: 'block' },
      condition: { requestDomains: [domain] }
    });
  }
  if (id - 1 > MANAGED_RULE_ID_END) throw new Error('ClearShield dynamic-rule capacity reached.');
  return rules;
}

export function getDesiredStaticRulesets(settings: Settings, now = Date.now()): string[] {
  if (!settings.globalEnabled || isPauseActive(settings.pauseUntil, now)) return [];
  const desired = ['base_ads'];
  if (settings.trackingEnabled) desired.push('tracking');
  if (settings.youtubeEnabled) desired.push('youtube_ads');
  return desired;
}

async function applyProtectionInternal(settings: Settings): Promise<void> {
  const desired = new Set(getDesiredStaticRulesets(settings));
  const enabled = await chrome.declarativeNetRequest.getEnabledRulesets();
  await chrome.declarativeNetRequest.updateEnabledRulesets({
    disableRulesetIds: STATIC_RULESET_IDS.filter((id) => enabled.includes(id) && !desired.has(id)),
    enableRulesetIds: [...desired].filter((id) => !enabled.includes(id))
  });

  const current = await chrome.declarativeNetRequest.getDynamicRules();
  const managedIds = current.filter((rule) => rule.id >= MANAGED_RULE_ID_START && rule.id <= MANAGED_RULE_ID_END).map((rule) => rule.id);
  const next = buildDynamicRules(settings);
  await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds: managedIds, addRules: next });
}

export async function getRecentNetworkMatchCount(): Promise<number | null> {
  const hasPermission = await chrome.permissions.contains({ permissions: ['declarativeNetRequestFeedback'] });
  if (!hasPermission) return null;
  try {
    const result = await chrome.declarativeNetRequest.getMatchedRules();
    return result.rulesMatchedInfo.length;
  } catch {
    return null;
  }
}

let applyQueue: Promise<void> = Promise.resolve();

/** Serialize DNR mutations so closely spaced setting changes cannot race. */
export function applyProtection(settings: Settings): Promise<void> {
  const task = applyQueue.then(() => applyProtectionInternal(settings));
  applyQueue = task.catch(() => undefined);
  return task;
}
