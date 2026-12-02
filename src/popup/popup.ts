import { t } from '../shared/localization';
import type { Language, RuntimeMessage, SiteMode, StateResponse, Theme } from '../shared/types';
import { domainMatches } from '../shared/validation';
import { formatRemaining } from '../shared/utilities';

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
let language: Language = 'fa';
let currentDomain = '';
let currentUrl = '';
let currentTabId: number | undefined;
let response: StateResponse | null = null;
let pauseRefreshTimer: number | undefined;

async function send(message: RuntimeMessage): Promise<unknown> {
  return chrome.runtime.sendMessage(message);
}

/** Remove recognizable ad slots, but never subscription or anti-adblock prompts. */
function cleanCurrentPageAds(): number {
  const selectors = [
    'ins.adsbygoogle',
    '[data-ad-slot]',
    '[data-ad-client]',
    'iframe[src*="doubleclick.net"]',
    'iframe[src*="googlesyndication.com"]',
    'iframe[id^="google_ads_iframe"]',
    'div[id^="div-gpt-ad"]',
    '[aria-label="Advertisement"]'
  ];
  const matches = new Set<Element>();
  for (const selector of selectors) {
    try {
      for (const element of document.querySelectorAll(selector)) {
        if (element.closest('dialog,[role="dialog"],[aria-modal="true"],[data-paywall],[class*="anti-adblock"],[id*="anti-adblock"]')) continue;
        matches.add(element);
      }
    } catch {
      // Ignore unsupported selectors without affecting the page.
    }
  }
  let removed = 0;
  for (const element of matches) {
    if (!element.isConnected) continue;
    element.remove();
    removed += 1;
  }
  return removed;
}

function showToast(message: string): void {
  $('toast').textContent = message;
  window.setTimeout(() => { $('toast').textContent = ''; }, 2600);
}

function applyLanguage(next: Language): void {
  language = next;
  document.documentElement.lang = language;
  document.documentElement.dir = language === 'fa' ? 'rtl' : 'ltr';
  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((element) => {
    const key = element.dataset.i18n as Parameters<typeof t>[1];
    if (key) element.textContent = t(language, key);
  });
  $('languageToggle').textContent = language === 'fa' ? 'EN' : 'فا';
  $('languageToggle').setAttribute('aria-label', language === 'fa' ? 'Switch to English' : 'تغییر زبان به فارسی');
}

function getAllowlistMatch(): string | undefined {
  if (!response || !currentDomain) return undefined;
  return response.state.settings.allowlist.find((domain) => domain === currentDomain);
}

function applyTheme(theme: Theme): void {
  const actual = theme === 'system'
    ? (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark')
    : theme;
  document.documentElement.dataset.theme = actual;
}

function render(): void {
  if (!response) return;
  const settings = response.state.settings;
  const supportsPageActions = currentTabId !== undefined && /^https?:\/\//i.test(currentUrl);
  applyLanguage(settings.language);
  applyTheme(settings.theme);

  ($('globalToggle') as HTMLInputElement).checked = settings.globalEnabled;
  $('globalStatus').textContent = settings.globalEnabled ? t(language, 'active') : t(language, 'inactive');
  $('statusText').textContent = response.effectiveProtection ? t(language, 'protectionOn') : t(language, 'protectionOff');
  $('statusDot').classList.toggle('off', !response.effectiveProtection);

  $('domainText').textContent = currentDomain || t(language, 'siteUnavailable');
  const siteMode = response.site?.mode ?? 'inherit';
  ($('siteMode') as HTMLSelectElement).value = siteMode;
  ($('siteMode') as HTMLSelectElement).disabled = !currentDomain;
  $('siteStatus').textContent = response.site?.protected ? t(language, 'statusProtected') : t(language, 'statusUnprotected');

  const allowButton = $('siteAllowAds') as HTMLButtonElement;
  allowButton.hidden = !supportsPageActions;
  allowButton.disabled = !supportsPageActions;
  allowButton.textContent = t(language, getAllowlistMatch() ? 'removeSiteException' : 'allowAdsHere');

  const cleanButton = $('siteCleanPage') as HTMLButtonElement;
  cleanButton.hidden = !supportsPageActions;
  cleanButton.disabled = !supportsPageActions;

  ($('youtubeToggle') as HTMLInputElement).checked = settings.youtubeEnabled;
  $('youtubeStatus').textContent = settings.youtubeEnabled ? t(language, 'enabled') : t(language, 'disabled');

  const pauseUntil = settings.pauseUntil;
  $('pauseRemaining').textContent = pauseUntil === null ? t(language, 'noPause') : formatRemaining(pauseUntil, language);
  $('pauseSummary').textContent = pauseUntil === null ? t(language, 'noPause') : formatRemaining(pauseUntil, language);
  $('cancelPause').hidden = pauseUntil === null;
}

async function refresh(): Promise<void> {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  currentUrl = tabs[0]?.url ?? '';
  currentTabId = tabs[0]?.id;
  try { currentDomain = new URL(currentUrl).hostname.toLowerCase(); } catch { currentDomain = ''; }
  response = await send({ type: 'GET_STATE', ...(currentDomain ? { domain: currentDomain } : {}) }) as StateResponse;
  render();
}

$('languageToggle').addEventListener('click', async () => {
  const next: Language = language === 'fa' ? 'en' : 'fa';
  await send({ type: 'SET_LANGUAGE', language: next });
  await refresh();
});
$('globalToggle').addEventListener('change', async (event) => {
  await send({ type: 'SET_GLOBAL', enabled: (event.currentTarget as HTMLInputElement).checked });
  await refresh();
});
$('youtubeToggle').addEventListener('change', async (event) => {
  await send({ type: 'SET_FEATURE', feature: 'youtubeEnabled', enabled: (event.currentTarget as HTMLInputElement).checked });
  await refresh();
});
$('siteMode').addEventListener('change', async (event) => {
  if (!currentDomain) return;
  await send({ type: 'SET_SITE_MODE', domain: currentDomain, mode: (event.currentTarget as HTMLSelectElement).value as SiteMode });
  await refresh();
});
$('pauseMenu').addEventListener('click', () => {
  const panel = $('pausePanel');
  panel.hidden = !panel.hidden;
  $('pauseMenu').setAttribute('aria-expanded', String(!panel.hidden));
});
document.querySelectorAll<HTMLButtonElement>('[data-pause]').forEach((button) => {
  button.addEventListener('click', async () => {
    const raw = button.dataset.pause ?? '10';
    await send({ type: 'PAUSE', minutes: raw === 'indefinite' ? 'indefinite' : Number(raw) });
    await refresh();
  });
});
$('cancelPause').addEventListener('click', async () => {
  await send({ type: 'PAUSE', minutes: 0 });
  await refresh();
});
$('openOptions').addEventListener('click', () => { void chrome.runtime.openOptionsPage(); });

$('siteAllowAds').addEventListener('click', async () => {
  if (!currentDomain || !response) return;
  try {
    const existing = getAllowlistMatch();
    if (existing) {
      await send({ type: 'REMOVE_DOMAIN', list: 'allowlist', domain: existing });
      showToast(t(language, 'exceptionRemoved'));
    } else {
      await send({ type: 'ADD_DOMAIN', list: 'allowlist', domain: currentDomain });
      showToast(t(language, 'adsAllowedForSite'));
    }
    await refresh();
  } catch (error) {
    showToast(error instanceof Error ? error.message : t(language, 'error'));
  }
});
$('siteCleanPage').addEventListener('click', async () => {
  if (currentTabId === undefined) return;
  try {
    const results = await chrome.scripting.executeScript<number>({
      target: { tabId: currentTabId },
      func: cleanCurrentPageAds
    });
    const removed = results[0]?.result ?? 0;
    showToast(removed > 0
      ? t(language, 'cleanedCount').replace('{count}', String(removed))
      : t(language, 'noAdsFound'));
  } catch {
    showToast(t(language, 'pageActionUnavailable'));
  }
});

function schedulePauseRefresh(): void {
  if (pauseRefreshTimer !== undefined) window.clearInterval(pauseRefreshTimer);
  pauseRefreshTimer = window.setInterval(() => {
    if (!response) return;
    const until = response.state.settings.pauseUntil;
    if (until !== null && until !== -1) {
      const remaining = formatRemaining(until, language);
      $('pauseRemaining').textContent = remaining;
      $('pauseSummary').textContent = remaining;
    }
  }, 1000);
}
void refresh().then(schedulePauseRefresh).catch((error: unknown) => showToast(error instanceof Error ? error.message : t(language, 'error')));
