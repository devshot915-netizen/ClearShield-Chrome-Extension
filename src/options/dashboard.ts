import { t } from '../shared/localization';
import type { DomainList, Language, RuntimeMessage, SiteMode, StateResponse, Theme } from '../shared/types';
import { normalizeDomain } from '../shared/validation';
import { formatRemaining } from '../shared/utilities';
import { requestAllSitesCosmeticAccess } from '../shared/site-access';

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
let app: StateResponse | null = null;
let language: Language = 'fa';
let activePage = 'dashboard';

async function send(message: RuntimeMessage): Promise<unknown> {
  return chrome.runtime.sendMessage(message);
}

function toast(message: string): void {
  const element = $('globalToast');
  element.textContent = message;
  element.classList.add('show');
  window.setTimeout(() => element.classList.remove('show'), 2200);
}

function applyTranslations(): void {
  if (!app) return;
  language = app.state.settings.language;
  document.documentElement.lang = language;
  document.documentElement.dir = language === 'fa' ? 'rtl' : 'ltr';
  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((element) => {
    const key = element.dataset.i18n as Parameters<typeof t>[1];
    if (key) element.textContent = t(language, key);
  });
  $('topLanguage').textContent = language === 'fa' ? 'EN' : 'فارسی';
}

function setPage(page: string): void {
  activePage = page;
  document.querySelectorAll<HTMLElement>('.page-section').forEach((section) => section.classList.toggle('active', section.id === `page-${page}`));
  document.querySelectorAll<HTMLElement>('.nav-item').forEach((item) => item.classList.toggle('active', item.dataset.page === page));
  const active = document.querySelector<HTMLElement>(`.nav-item[data-page="${page}"] [data-i18n], .nav-item[data-page="${page}"] span:last-child`);
  $('pageTitle').textContent = active?.textContent ?? page;
  $('breadcrumb').textContent = page.toUpperCase();
  $('sidebar').classList.remove('open');
}

function applyTheme(theme: Theme): void {
  const actual = theme === 'system' ? (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : theme;
  document.documentElement.dataset.theme = actual;
  document.querySelectorAll<HTMLButtonElement>('[data-theme]').forEach((button) => button.classList.toggle('selected', button.dataset.theme === theme));
}

function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleString(language === 'fa' ? 'fa-IR' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' });
}

function renderEntries(list: DomainList, containerId: string): void {
  if (!app) return;
  const container = $(containerId);
  container.replaceChildren();
  const entries = app.state.settings[list];
  $(list === 'allowlist' ? 'allowCount' : 'blockCount').textContent = String(entries.length);
  if (!entries.length) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = t(language, 'noEntries');
    container.append(empty);
    return;
  }
  for (const domain of entries) {
    const row = document.createElement('div');
    row.className = 'entry-row';
    const name = document.createElement('span');
    name.className = 'entry-domain';
    name.textContent = domain;
    const actions = document.createElement('div');
    actions.className = 'entry-actions';
    const remove = document.createElement('button');
    remove.textContent = t(language, 'remove');
    remove.addEventListener('click', async () => { await send({ type: 'REMOVE_DOMAIN', list, domain }); await refresh(); });
    actions.append(remove);
    row.append(name, actions);
    container.append(row);
  }
}

function renderSites(): void {
  if (!app) return;
  const container = $('siteEntries');
  container.replaceChildren();
  const query = ($('siteSearch') as HTMLInputElement).value.trim().toLowerCase();
  const sites = Object.entries(app.state.settings.websites).filter(([domain]) => domain.includes(query)).sort(([a], [b]) => a.localeCompare(b));
  if (!sites.length) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = t(language, 'noEntries');
    container.append(empty);
    return;
  }
  for (const [domain, override] of sites) {
    const row = document.createElement('div');
    row.className = 'entry-row';
    const info = document.createElement('div');
    const name = document.createElement('div');
    name.className = 'entry-domain';
    name.textContent = domain;
    const meta = document.createElement('div');
    meta.className = 'entry-meta';
    const paused = override.pausedUntil === -1 || (override.pausedUntil !== null && override.pausedUntil > Date.now());
    meta.textContent = paused ? `${t(language, 'pauseRemaining')}: ${formatRemaining(override.pausedUntil ?? -1, language)}` : t(language, override.mode === 'enabled' ? 'enabled' : override.mode === 'disabled' ? 'disabled' : 'inherit');
    info.append(name, meta);
    const actions = document.createElement('div');
    actions.className = 'entry-actions';
    const mode = document.createElement('select');
    for (const [value, key] of [['inherit', 'inherit'], ['enabled', 'enable'], ['disabled', 'disable']] as const) {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = t(language, key);
      mode.append(option);
    }
    mode.value = override.mode;
    mode.addEventListener('change', async () => { await send({ type: 'SET_SITE_MODE', domain, mode: mode.value as SiteMode }); await refresh(); });
    const pause = document.createElement('button');
    pause.textContent = paused ? t(language, 'cancelPause') : (language === 'fa' ? 'توقف ۳۰د' : 'Pause 30m');
    pause.addEventListener('click', async () => { await send({ type: 'PAUSE_SITE', domain, minutes: paused ? 0 : 30 }); await refresh(); });
    actions.append(mode, pause);
    row.append(info, actions);
    container.append(row);
  }
}

function renderActivity(): void {
  if (!app) return;
  const container = $('activityEntries');
  container.replaceChildren();
  const events = app.state.stats.activity.slice(0, 40);
  if (!events.length) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = t(language, 'noEntries');
    container.append(empty);
    return;
  }
  const icons = { cosmetic: '✳', settings: '⚙', pause: 'Ⅱ', error: '!' };
  for (const event of events) {
    const row = document.createElement('div');
    row.className = 'activity-row';
    const marker = document.createElement('span');
    marker.className = 'activity-marker';
    marker.textContent = icons[event.category];
    const main = document.createElement('div');
    main.className = 'activity-main';
    const message = document.createElement('strong');
    message.textContent = event.message;
    const domain = document.createElement('small');
    domain.textContent = event.domain ?? event.category;
    main.append(message, domain);
    const time = document.createElement('span');
    time.className = 'activity-time';
    time.textContent = formatDate(event.at);
    row.append(marker, main, time);
    container.append(row);
  }
}

function render(): void {
  if (!app) return;
  const settings = app.state.settings;
  applyTranslations();
  applyTheme(settings.theme);
  const on = app.effectiveProtection;
  $('sidebarStatus').textContent = on ? t(language, 'protectionOn') : t(language, 'protectionOff');
  $('metricProtection').textContent = on ? t(language, 'active') : t(language, 'inactive');
  $('metricProtectionHint').textContent = settings.pauseUntil === null ? (settings.globalEnabled ? t(language, 'protectionOn') : t(language, 'protectionOff')) : formatRemaining(settings.pauseUntil, language);
  ($('dashboardGlobal') as HTMLInputElement).checked = settings.globalEnabled;
  $('metricCosmetic').textContent = String(app.state.stats.cosmeticHiddenTotal);
  ($('dashboardTracking') as HTMLInputElement).checked = settings.trackingEnabled;
  ($('rulesTracking') as HTMLInputElement).checked = settings.trackingEnabled;
  ($('dashboardCosmetic') as HTMLInputElement).checked = settings.cosmeticEnabled;
  ($('rulesCosmetic') as HTMLInputElement).checked = settings.cosmeticEnabled;
  ($('youtubeEnabled') as HTMLInputElement).checked = settings.youtubeEnabled;
  ($('youtubeCosmetic') as HTMLInputElement).checked = settings.youtubeCosmeticEnabled;
  $('metricYoutube').textContent = settings.youtubeEnabled ? t(language, 'enabled') : t(language, 'disabled');
  const pause = settings.pauseUntil;
  $('pauseStatus').textContent = pause === null ? t(language, 'noPause') : `${t(language, 'pauseRemaining')}: ${formatRemaining(pause, language)}`;
  $('resumeProtection').hidden = pause === null;
  $('statsCosmetic').textContent = String(app.state.stats.cosmeticHiddenTotal);
  $('statsNetwork').textContent = app.networkFeedbackAvailable ? String(app.recentNetworkMatches ?? '—') : '—';
  $('feedbackStatus').textContent = app.networkFeedbackAvailable ? t(language, 'feedbackOn') : t(language, 'feedbackOff');
  const since = new Date();
  since.setDate(since.getDate() - 6);
  let week = 0;
  for (const [day, count] of Object.entries(app.state.stats.cosmeticByDay)) {
    const date = new Date(`${day}T00:00:00`);
    if (date >= new Date(since.getFullYear(), since.getMonth(), since.getDate())) week += count;
  }
  $('statsWeek').textContent = String(week);
  renderSites();
  renderEntries('allowlist', 'allowEntries');
  renderEntries('blocklist', 'blockEntries');
  renderActivity();
}

async function refresh(): Promise<void> {
  app = await send({ type: 'GET_STATE' }) as StateResponse;
  render();
  setPage(activePage);
}

async function enableCosmetic(): Promise<boolean> {
  const origins = ['http://*/*', 'https://*/*'];
  const has = await chrome.permissions.contains({ origins });
  if (!has && !(await requestAllSitesCosmeticAccess())) return false;
  await send({ type: 'SET_FEATURE', feature: 'cosmeticEnabled', enabled: true });
  return true;
}

async function setFeature(feature: 'trackingEnabled' | 'cosmeticEnabled' | 'youtubeEnabled' | 'youtubeCosmeticEnabled', enabled: boolean): Promise<void> {
  if (feature === 'cosmeticEnabled' && enabled) {
    const ready = await enableCosmetic();
    if (!ready) { toast(language === 'fa' ? 'مجوز دسترسی صادر نشد.' : 'Site access was not granted.'); await refresh(); return; }
  } else {
    await send({ type: 'SET_FEATURE', feature, enabled });
  }
  await refresh();
}

function downloadJson(filename: string, value: unknown): void {
  const blob = new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function importJson(file: File): Promise<unknown> {
  const text = await file.text();
  if (text.length > 1_000_000) throw new Error('Backup file is too large.');
  return JSON.parse(text) as unknown;
}

async function addToList(list: DomainList, inputId: string, messageId: string): Promise<void> {
  const input = $(inputId) as HTMLInputElement;
  const message = $(messageId);
  try {
    const domain = normalizeDomain(input.value);
    await send({ type: 'ADD_DOMAIN', list, domain });
    input.value = '';
    message.textContent = t(language, 'saved');
    await refresh();
  } catch (error) {
    message.textContent = error instanceof Error ? error.message : t(language, 'error');
    message.style.color = 'var(--danger)';
  }
}

document.querySelectorAll<HTMLElement>('.nav-item').forEach((item) => item.addEventListener('click', () => setPage(item.dataset.page ?? 'dashboard')));
$('mobileMenu').addEventListener('click', () => $('sidebar').classList.toggle('open'));
$('topLanguage').addEventListener('click', async () => { await send({ type: 'SET_LANGUAGE', language: language === 'fa' ? 'en' : 'fa' }); await refresh(); });
$('dashboardGlobal').addEventListener('change', async (event) => { await send({ type: 'SET_GLOBAL', enabled: (event.currentTarget as HTMLInputElement).checked }); await refresh(); });
$('dashboardTracking').addEventListener('change', async (event) => setFeature('trackingEnabled', (event.currentTarget as HTMLInputElement).checked));
$('rulesTracking').addEventListener('change', async (event) => setFeature('trackingEnabled', (event.currentTarget as HTMLInputElement).checked));
$('dashboardCosmetic').addEventListener('change', async (event) => setFeature('cosmeticEnabled', (event.currentTarget as HTMLInputElement).checked));
$('rulesCosmetic').addEventListener('change', async (event) => setFeature('cosmeticEnabled', (event.currentTarget as HTMLInputElement).checked));
$('youtubeEnabled').addEventListener('change', async (event) => setFeature('youtubeEnabled', (event.currentTarget as HTMLInputElement).checked));
$('youtubeCosmetic').addEventListener('change', async (event) => setFeature('youtubeCosmeticEnabled', (event.currentTarget as HTMLInputElement).checked));

$('grantAllCosmetic').addEventListener('click', async () => {
  try {
    const ready = await requestAllSitesCosmeticAccess();
    if (ready) { await send({ type: 'SET_FEATURE', feature: 'cosmeticEnabled', enabled: true }); toast(t(language, 'saved')); }
    else toast(language === 'fa' ? 'مجوز دسترسی صادر نشد.' : 'Permission was not granted.');
    await refresh();
  } catch (error) { toast(error instanceof Error ? error.message : t(language, 'error')); }
});
$('resumeProtection').addEventListener('click', async () => { await send({ type: 'PAUSE', minutes: 0 }); await refresh(); });
document.querySelectorAll<HTMLButtonElement>('[data-pause]').forEach((button) => button.addEventListener('click', async () => {
  const raw = button.dataset.pause ?? '10';
  await send({ type: 'PAUSE', minutes: raw === 'indefinite' ? 'indefinite' : Number(raw) });
  await refresh();
}));

$('addSite').addEventListener('click', async () => {
  const domainInput = $('siteDomainInput') as HTMLInputElement;
  try {
    const domain = normalizeDomain(domainInput.value);
    await send({ type: 'SET_SITE_MODE', domain, mode: ($('siteModeInput') as HTMLSelectElement).value as SiteMode });
    domainInput.value = '';
    $('siteMessage').textContent = t(language, 'saved');
    await refresh();
  } catch (error) { $('siteMessage').textContent = error instanceof Error ? error.message : t(language, 'error'); }
});
$('siteSearch').addEventListener('input', renderSites);
$('allowForm').addEventListener('submit', (event) => { event.preventDefault(); void addToList('allowlist', 'allowInput', 'allowMessage'); });
$('blockForm').addEventListener('submit', (event) => { event.preventDefault(); void addToList('blocklist', 'blockInput', 'blockMessage'); });

$('exportSettings').addEventListener('click', () => {
  if (!app) return;
  downloadJson('clearshield-settings-backup.json', { product: 'ClearShield', schemaVersion: 1, exportedAt: new Date().toISOString(), settings: app.state.settings });
  $('backupMessage').textContent = t(language, 'exportDone');
});
$('importFile').addEventListener('change', async (event) => {
  const input = event.currentTarget as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  try {
    const backup = await importJson(file);
    await send({ type: 'IMPORT_SETTINGS', settings: backup });
    $('backupMessage').textContent = t(language, 'importDone');
    await refresh();
  } catch (error) { $('backupMessage').textContent = error instanceof Error ? error.message : t(language, 'error'); }
  input.value = '';
});
$('retentionDays').addEventListener('change', async (event) => {
  await send({ type: 'SET_RETENTION', days: Number((event.currentTarget as HTMLSelectElement).value) });
  toast(t(language, 'saved'));
  await refresh();
});
$('resetSettings').addEventListener('click', async () => {
  const confirmed = window.confirm(t(language, 'resetConfirm'));
  if (!confirmed) return;
  await send({ type: 'RESET_SETTINGS' });
  toast(t(language, 'resetDone'));
  await refresh();
});
$('clearEvents').addEventListener('click', async () => { await send({ type: 'CLEAR_ACTIVITY' }); await refresh(); });
$('resetStats').addEventListener('click', async () => { await send({ type: 'RESET_STATS' }); await refresh(); });
$('requestFeedback').addEventListener('click', async () => {
  const granted = await chrome.permissions.request({ permissions: ['declarativeNetRequestFeedback'] });
  if (granted) toast(t(language, 'saved'));
  await refresh();
});
$('resetYoutube').addEventListener('click', async () => {
  await send({ type: 'SET_FEATURE', feature: 'youtubeEnabled', enabled: false });
  await send({ type: 'SET_FEATURE', feature: 'youtubeCosmeticEnabled', enabled: false });
  await refresh();
});
document.querySelectorAll<HTMLButtonElement>('[data-theme]').forEach((button) => button.addEventListener('click', async () => {
  await send({ type: 'SET_THEME', theme: button.dataset.theme as Theme });
  await refresh();
}));
document.querySelectorAll<HTMLButtonElement>('[data-language]').forEach((button) => button.addEventListener('click', async () => {
  await send({ type: 'SET_LANGUAGE', language: button.dataset.language as Language });
  await refresh();
}));

async function exportList(list: DomainList): Promise<void> {
  if (!app) return;
  downloadJson(`clearshield-${list}.json`, { product: 'ClearShield', list, domains: app.state.settings[list] });
}
async function importList(list: DomainList, file: File): Promise<void> {
  const raw = await importJson(file);
  const source = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {};
  const entries = Array.isArray(raw) ? raw : Array.isArray(source.domains) ? source.domains : [];
  if (entries.length > 200) throw new Error('A list can contain up to 200 domains.');
  for (const value of entries) {
    if (typeof value !== 'string') continue;
    const domain = normalizeDomain(value);
    await send({ type: 'ADD_DOMAIN', list, domain });
  }
  await refresh();
}
$('exportAllow').addEventListener('click', () => void exportList('allowlist'));
$('exportBlock').addEventListener('click', () => void exportList('blocklist'));
$('importAllow').addEventListener('change', async (event) => {
  const input = event.currentTarget as HTMLInputElement;
  const file = input.files?.[0]; if (!file) return;
  try { await importList('allowlist', file); toast(t(language, 'importDone')); } catch (error) { toast(error instanceof Error ? error.message : t(language, 'error')); }
  input.value = '';
});
$('importBlock').addEventListener('change', async (event) => {
  const input = event.currentTarget as HTMLInputElement;
  const file = input.files?.[0]; if (!file) return;
  try { await importList('blocklist', file); toast(t(language, 'importDone')); } catch (error) { toast(error instanceof Error ? error.message : t(language, 'error')); }
  input.value = '';
});

void refresh().catch((error: unknown) => toast(error instanceof Error ? error.message : t('fa', 'error')));
