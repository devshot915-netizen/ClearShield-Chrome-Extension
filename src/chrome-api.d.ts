/* Minimal Chrome extension API surface used by ClearShield. */
declare namespace chrome {
  interface ChromeEvent<T extends (...args: never[]) => unknown> { addListener(callback: T): void; }
  namespace runtime {
    interface MessageSender { id?: string; url?: string; tab?: { id?: number; url?: string }; }
    const id: string;
    const onInstalled: ChromeEvent<() => void>;
    const onStartup: ChromeEvent<() => void>;
    const onMessage: ChromeEvent<(message: unknown, sender: MessageSender, sendResponse: (response?: unknown) => void) => boolean | void>;
    function sendMessage(message: unknown): Promise<unknown>;
    function openOptionsPage(): Promise<void>;
  }
  namespace storage {
    interface Change { oldValue?: unknown; newValue?: unknown; }
    const onChanged: ChromeEvent<(changes: Record<string, Change>, areaName: string) => void>;
    namespace local {
      function get(keys: string[]): Promise<Record<string, unknown>>;
      function set(items: Record<string, unknown>): Promise<void>;
    }
  }
  namespace tabs {
    interface Tab { id?: number; url?: string; }
    function query(queryInfo: { active?: boolean; currentWindow?: boolean }): Promise<Tab[]>;
    function query(queryInfo: Record<string, unknown>): Promise<Tab[]>;
    function sendMessage(tabId: number, message: unknown): Promise<unknown>;
  }
  namespace alarms {
    interface Alarm { name: string; scheduledTime: number; }
    const onAlarm: ChromeEvent<(alarm: Alarm) => void>;
    function create(name: string, alarmInfo: { when?: number; delayInMinutes?: number; periodInMinutes?: number }): Promise<void>;
    function clear(name: string): Promise<boolean>;
    function clearAll(): Promise<boolean>;
    function getAll(): Promise<Alarm[]>;
  }
  namespace permissions {
    interface Permissions { permissions?: string[]; origins?: string[]; }
    const onAdded: ChromeEvent<(permissions: Permissions) => void>;
    const onRemoved: ChromeEvent<(permissions: Permissions) => void>;
    function contains(permissions: Permissions): Promise<boolean>;
    function request(permissions: Permissions): Promise<boolean>;
  }
  namespace scripting {
    interface RegisteredContentScript {
      id: string; matches: string[]; js: string[]; runAt?: 'document_start' | 'document_end' | 'document_idle';
      persistAcrossSessions?: boolean; world?: 'ISOLATED' | 'MAIN';
    }
    function getRegisteredContentScripts(filter?: { ids?: string[] }): Promise<RegisteredContentScript[]>;
    function registerContentScripts(scripts: RegisteredContentScript[]): Promise<void>;
    function updateContentScripts(scripts: RegisteredContentScript[]): Promise<void>;
    function executeScript<Result>(injection: { target: { tabId: number }; func: () => Result }): Promise<Array<{ result?: Result }>>;
  }
  namespace declarativeNetRequest {
    interface Rule {
      id: number; priority: number; action: { type: string; [key: string]: unknown }; condition: { [key: string]: unknown };
    }
    interface MatchedRuleInfo { [key: string]: unknown; }
    function getEnabledRulesets(): Promise<string[]>;
    function updateEnabledRulesets(options: { disableRulesetIds?: string[]; enableRulesetIds?: string[] }): Promise<void>;
    function getDynamicRules(): Promise<Rule[]>;
    function updateDynamicRules(options: { removeRuleIds?: number[]; addRules?: Rule[] }): Promise<void>;
    function getMatchedRules(filter?: Record<string, unknown>): Promise<{ rulesMatchedInfo: MatchedRuleInfo[] }>;
  }
}
