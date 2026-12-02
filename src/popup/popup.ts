import { t } from '../shared/localization';
import type { Language, RuntimeMessage, SiteMode, StateResponse } from '../shared/types';
import { formatRemaining } from '../shared/utilities';
import { requestCurrentSiteCosmeticAccess } from '../shared/site-access';

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
let language: Language = 'fa';
let currentDomain = '';
let currentUrl = '';
let response: StateResponse | null = null;

async function send(message: RuntimeMessage): Promise<unknown> {
  return chrome.runtime.sendMessage(message);
}

function showToast(message: string): void {
  $('toast').textContent = message;
  window.setTimeout(() => { $('toast').textContent = ''; }, 1800);
}

function applyLanguage(next: Language): void {
  language = next;
  document.documentElement.lang = language;
  document.documentElement.dir = language === 'fa' ? 'rtl' : 'ltr';
  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((element) => {
    const key = element.dataset.i18n as Parameters<typeof t>[1];
    if (key) element.textContent = t(language, key);
  });
}

function getPauseUntil(): number | null {
  return response?.state.settings.pauseUntil ?? null;
}

function render(): void {
  if (!response) return;
  const settings = response.state.settings;
  applyLanguage(settings.language);
  ($('globalToggle') as HTMLInputElement).checked = settings.globalEnabled;
  ($('youtubeToggle') as HTMLInputElement).checked = settings.youtubeEnabled;
  $('globalStatus').textContent = settings.globalEnabled ? t(language, 'active') : t(language, 'inactive');
  $('statusText').textContent = response.effectiveProtection ? t(language, 'protectionOn') : t(language, 'protectionOff');
  $('statusDot').classList.toggle('off', !response.effectiveProtection);
  $('domainText').textContent = currentDomain || t(language, 'siteUnavailable');
  const siteMode = response.site?.mode ?? 'inherit';
  ($('siteMode') as HTMLSelectElement).value = siteMode;
  ($('siteMode') as HTMLSelectElement).disabled = !currentDomain;
  $('siteStatus').textContent = response.site?.protected ? t(language, 'statusProtected') : t(language, 'statusUnprotected');
  $('cosmeticCount').textContent = String(response.state.stats.cosmeticHiddenTotal);
  $('networkCount').textContent = response.networkFeedbackAvailable ? String(response.recentNetworkMatches ?? '—') : '—';
  const pauseUntil = getPauseUntil();
  $('pauseRemaining').textContent = pauseUntil === null ? t(language, 'noPause') : `${t(language, 'pauseRemaining')}: ${formatRemaining(pauseUntil, language)}`;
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
$('pauseMenu').addEventListener('click', () => { $('pausePanel').hidden = !$('pausePanel').hidden; });
document.querySelectorAll<HTMLButtonElement>('[data-pause]').forEach((button) => {
  button.addEventListener('click', async () => {
    const raw = button.dataset.pause ?? '10';
    await send({ type: 'PAUSE', minutes: raw === 'indefinite' ? 'indefinite' : Number(raw) });
    await refresh();
  });
});
$('cancelPause').addEventListener('click', async () => { await send({ type: 'PAUSE', minutes: 0 }); await refresh(); });
$('openOptions').addEventListener('click', () => { void chrome.runtime.openOptionsPage(); });
$('siteCosmeticAccess').addEventListener('click', async () => {
  try {
    const granted = await requestCurrentSiteCosmeticAccess(currentUrl);
    if (granted) {
      const feature = currentDomain === 'youtube.com' || currentDomain.endsWith('.youtube.com') ? 'youtubeCosmeticEnabled' : 'cosmeticEnabled';
      await send({ type: 'SET_FEATURE', feature, enabled: true });
      showToast(language === 'fa' ? 'دسترسی ثبت شد؛ صفحه را دوباره بارگذاری کنید.' : 'Access saved; reload this page to apply it.');
    }
  } catch (error) { showToast(error instanceof Error ? error.message : t(language, 'error')); }
  await refresh();
});
void refresh().catch((error: unknown) => showToast(error instanceof Error ? error.message : t(language, 'error')));
