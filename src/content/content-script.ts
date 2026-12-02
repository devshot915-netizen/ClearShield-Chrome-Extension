type CosmeticConfig = { enabled: boolean; selectors: string[] };

let observer: MutationObserver | null = null;
let activeSelectors: string[] = [];
let pending = false;
const hiddenElements = new Set<HTMLElement>();
const originalDisplay = new WeakMap<HTMLElement, { value: string; priority: string }>();

function hideElement(element: Element): void {
  if (!(element instanceof HTMLElement) || hiddenElements.has(element)) return;
  originalDisplay.set(element, {
    value: element.style.getPropertyValue('display'),
    priority: element.style.getPropertyPriority('display')
  });
  element.dataset.clearshieldHidden = 'true';
  element.style.setProperty('display', 'none', 'important');
  hiddenElements.add(element);
}

function restoreElements(): void {
  for (const element of hiddenElements) {
    const original = originalDisplay.get(element);
    if (original?.value) element.style.setProperty('display', original.value, original.priority);
    else element.style.removeProperty('display');
    delete element.dataset.clearshieldHidden;
  }
  hiddenElements.clear();
  if (observer) observer.disconnect();
  observer = null;
}

function inspectNode(node: Node): number {
  if (!(node instanceof Element)) return 0;
  let found = 0;
  for (const selector of activeSelectors) {
    try {
      if (node.matches(selector) && !hiddenElements.has(node as HTMLElement)) {
        hideElement(node);
        found += 1;
      }
      for (const element of node.querySelectorAll(selector)) {
        if (!hiddenElements.has(element as HTMLElement)) {
          hideElement(element);
          found += 1;
        }
      }
    } catch {
      // Ignore invalid selectors without breaking the page.
    }
  }
  return found;
}

function releaseRemovedNode(node: Node): void {
  if (!(node instanceof Element) || node.isConnected) return;
  const candidates: Element[] = [node, ...node.querySelectorAll('[data-clearshield-hidden="true"]')];
  for (const candidate of candidates) {
    if (!(candidate instanceof HTMLElement) || !hiddenElements.has(candidate)) continue;
    const original = originalDisplay.get(candidate);
    if (original?.value) candidate.style.setProperty('display', original.value, original.priority);
    else candidate.style.removeProperty('display');
    delete candidate.dataset.clearshieldHidden;
    hiddenElements.delete(candidate);
  }
}

function scheduleScan(nodes: Node[]): void {
  if (pending) return;
  pending = true;
  requestAnimationFrame(() => {
    pending = false;
    let added = 0;
    for (const node of nodes) added += inspectNode(node);
    if (added) reportHidden(added);
  });
}

function reportHidden(count: number): void {
  void chrome.runtime.sendMessage({ type: 'COSMETIC_HIDDEN', count, domain: location.hostname }).catch(() => undefined);
}

function startObserver(): void {
  if (observer || !document.documentElement) return;
  observer = new MutationObserver((records) => {
    const additions: Node[] = [];
    for (const record of records) {
      for (const node of record.removedNodes) releaseRemovedNode(node);
      for (const node of record.addedNodes) additions.push(node);
    }
    if (additions.length) scheduleScan(additions);
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
}

function applyConfig(config: CosmeticConfig): void {
  if (!config.enabled || !config.selectors.length) {
    restoreElements();
    activeSelectors = [];
    return;
  }
  activeSelectors = config.selectors;
  const initial = inspectNode(document.documentElement);
  if (initial) reportHidden(initial);
  startObserver();
}

async function refreshConfig(): Promise<void> {
  try {
    const config = await chrome.runtime.sendMessage({ type: 'GET_COSMETIC_CONFIG', domain: location.hostname }) as CosmeticConfig;
    applyConfig(config);
  } catch {
    restoreElements();
  }
}

chrome.runtime.onMessage.addListener((message: unknown) => {
  if (message && typeof message === 'object' && 'type' in message && message.type === 'SYNC_COSMETIC') {
    void refreshConfig();
  }
});

void refreshConfig();
