import { t } from '../shared/localization';
import type { Language, RuntimeMessage, SiteMode, StateResponse, Theme } from '../shared/types';
import { formatRemaining } from '../shared/utilities';
import { requestCurrentSiteCosmeticAccess } from '../shared/site-access';

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
let language: Language = 'fa';
let currentDomain = '';
let currentUrl = '';
let response: StateResponse | null = null;
let pauseRefreshTimer: number | undefined;

async function send(message: RuntimeMessage): Promise<unknown> {
  return chrome.runtime.sendMessage(message);
}

function showToast(message: string): void {
  $('toast').textContent = message;
  window.setTimeout(() => { $('toast').textContent = ''; }, 2200);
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

function applyTheme(theme: Theme): void {
  const actual = theme === 'system'
    ? (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark')
    : theme;
  document.documentElement.dataset.theme = actual;
}

function render(): void {
  if (!response) return;
  const settings = response.state.settings;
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
  $('siteStateDot').classList.toggle('off', !response.site?.protected);

  ($('youtubeToggle') as HTMLInputElement).checked = settings.youtubeEnabled;
  $('youtubeStatus').textContent = settings.youtubeEnabled ? t(language, 'enabled') : t(language, 'disabled');

  $('cosmeticCount').textContent = String(response.state.stats.cosmeticHiddenTotal);
  $('networkCount').textContent = response.networkFeedbackAvailable ? String(response.recentNetworkMatches ?? '—') : '—';

  const pauseUntil = settings.pauseUntil;
  $('pauseRemaining').textContent = pauseUntil === null ? t(language, 'noPause') : formatRemaining(pauseUntil, language);
  $('pauseSummary').textContent = pauseUntil === null ? t(language, 'noPause') : formatRemaining(pauseUntil, language);
  $('cancelPause').hidden = pauseUntil === null;
  $('siteCosmeticAccess').hidden = !currentUrl.startsWith('http');
}

async function refresh(): Promise<void> {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  currentUrl = tabs[0]?.url ?? '';
  try { currentDomain = new URL(currentUrl).hostname; } catch { currentDomain = ''; }
  response = await send({ type: 'GET_STATE', ...(currentDomain ? { domain: currentDomain } : {}) }) as StateResponse;
  render();
}

$('languageToggle').addEventListener('click', async () => {
  const next: Language = language === 'fa' ? 'en' : 'fa';
  await send({ type: 'SET_LANGUAGE', language: next });
  await refresh();
});

$('globalToggle').addEventListener('change', async (event) => {
  const enabled = (event.currentTarget as HTMLInputElement).checked;
  await send({ type: 'SET_GLOBAL', enabled });
  await refresh();
});
$('youtubeToggle').addEventListener('change', async (event) => {
  const enabled = (event.currentTarget as HTMLInputElement).checked;
  await send({ type: 'SET_FEATURE', feature: 'youtubeEnabled', enabled });
  await refresh();
});
$('siteMode').addEventListener('change', async (event) => {
  if (!currentDomain) return;
  const mode = (event.currentTarget as HTMLSelectElement).value as SiteMode;
  await send({ type: 'SET_SITE_MODE', domain: currentDomain, mode });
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
$('siteCosmeticAccess').addEventListener('click', async () => {
  try {
    const granted = await requestCurrentSiteCosmeticAccess(currentUrl);
    if (granted) {
      const feature = currentDomain === 'youtube.com' || currentDomain.endsWith('.youtube.com') ? 'youtubeCosmeticEnabled' : 'cosmeticEnabled';
      await send({ type: 'SET_FEATURE', feature, enabled: true });
      showToast(language === 'fa' ? 'دسترسی ثبت شد؛ صفحه را دوباره بارگذاری کنید.' : 'Access saved; reload this page to apply it.');
    }
  } catch (error) {
    showToast(error instanceof Error ? error.message : t(language, 'error'));
  }
  await refresh();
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
