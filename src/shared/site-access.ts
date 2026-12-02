export async function registerCosmeticScript(id: string, matches: string[]): Promise<void> {
  const existing = await chrome.scripting.getRegisteredContentScripts({ ids: [id] });
  const config: chrome.scripting.RegisteredContentScript = {
    id, matches, js: ['content/content-script.js'], runAt: 'document_idle', persistAcrossSessions: true, world: 'ISOLATED'
  };
  if (existing.length) await chrome.scripting.updateContentScripts([config]);
  else await chrome.scripting.registerContentScripts([config]);
}

export async function requestCurrentSiteCosmeticAccess(urlValue: string): Promise<boolean> {
  const url = new URL(urlValue);
  if (!['http:', 'https:'].includes(url.protocol)) return false;
  const originPattern = `${url.protocol}//${url.hostname}/*`;
  const granted = await chrome.permissions.request({ origins: [originPattern] });
  if (!granted) return false;
  const safeId = `clearshield-cosmetic-${url.protocol.slice(0, -1)}-${url.hostname.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;
  await registerCosmeticScript(safeId, [originPattern]);
  return true;
}

export async function requestAllSitesCosmeticAccess(): Promise<boolean> {
  const origins = ['http://*/*', 'https://*/*'];
  const granted = await chrome.permissions.request({ origins });
  if (!granted) return false;
  await registerCosmeticScript('clearshield-cosmetic-all', origins);
  return true;
}
