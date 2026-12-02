import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SETTINGS } from '../dist/shared/constants.js';
import { domainMatches, isPauseActive, isProtectionActive, isSiteProtected, normalizeDomain, pauseExpiration } from '../dist/shared/validation.js';
import { buildDynamicRules, getDesiredStaticRulesets } from '../dist/background/rules-manager.js';
import { normalizeSettings, normalizeStats, parseSettingsBackup } from '../dist/background/storage-manager.js';

const now = 1_800_000_000_000;

test('domain validation normalizes URLs and rejects malformed domains', () => {
  assert.equal(normalizeDomain(' HTTPS://WWW.Example.com/path '), 'www.example.com');
  assert.equal(normalizeDomain('example.com.'), 'example.com');
  assert.throws(() => normalizeDomain('*.example.com'));
  assert.throws(() => normalizeDomain('example.com/path'));
  assert.throws(() => normalizeDomain('https://user:pass@example.com'));
  assert.throws(() => normalizeDomain('localhost'));
});

test('domain matching is exact or subdomain only', () => {
  assert.equal(domainMatches('shop.example.com', 'example.com'), true);
  assert.equal(domainMatches('example.com', 'example.com'), true);
  assert.equal(domainMatches('notexample.com', 'example.com'), false);
});

test('global protection off overrides a site enabled mode', () => {
  const settings = { ...DEFAULT_SETTINGS, globalEnabled: false, websites: { 'example.com': { mode: 'enabled', pausedUntil: null } } };
  assert.equal(isSiteProtected(settings, 'example.com', now), false);
});

test('allowlist overrides site enabled mode and covers subdomains', () => {
  const settings = { ...DEFAULT_SETTINGS, allowlist: ['example.com'], websites: { 'example.com': { mode: 'enabled', pausedUntil: null } } };
  assert.equal(isSiteProtected(settings, 'www.example.com', now), false);
});

test('disabled site applies to its subdomains only', () => {
  const settings = { ...DEFAULT_SETTINGS, websites: { 'example.com': { mode: 'disabled', pausedUntil: null } } };
  assert.equal(isSiteProtected(settings, 'news.example.com', now), false);
  assert.equal(isSiteProtected(settings, 'notexample.com', now), true);
});

test('timed and indefinite pauses are respected', () => {
  assert.equal(isPauseActive(-1, now), true);
  assert.equal(isPauseActive(now + 1000, now), true);
  assert.equal(isPauseActive(now - 1000, now), false);
  assert.equal(isProtectionActive(true, -1, now), false);
});

test('dynamic DNR allow exceptions outrank custom domain blocks', () => {
  const rules = buildDynamicRules({ ...DEFAULT_SETTINGS, allowlist: ['example.com'], blocklist: ['ads.example'] }, now);
  assert.equal(rules.length, 2);
  assert.equal(rules[0].priority, 100);
  assert.deepEqual(rules[0].condition, { initiatorDomains: ['example.com'] });
  assert.equal(rules[1].priority, 20);
  assert.equal(new Set(rules.map((rule) => rule.id)).size, rules.length);
});

test('global off and active pause remove all ClearShield-owned dynamic rules', () => {
  assert.deepEqual(buildDynamicRules({ ...DEFAULT_SETTINGS, globalEnabled: false, blocklist: ['ads.example'] }, now), []);
  assert.deepEqual(buildDynamicRules({ ...DEFAULT_SETTINGS, pauseUntil: now + 60_000, blocklist: ['ads.example'] }, now), []);
});

test('settings normalization migrates missing fields and discards malformed domains', () => {
  const migrated = normalizeSettings({ globalEnabled: false, allowlist: ['HTTPS://Example.com/path', '*.bad.example'] });
  assert.equal(migrated.schemaVersion, 1);
  assert.equal(migrated.globalEnabled, false);
  assert.deepEqual(migrated.allowlist, ['example.com']);
  assert.equal(migrated.youtubeEnabled, false);
});

test('corrupt statistic values recover to zeroed local statistics', () => {
  assert.deepEqual(normalizeStats({ cosmeticHiddenTotal: -5, activity: 'bad' }), {
    schemaVersion: 1, cosmeticHiddenTotal: 0, cosmeticByDay: {}, activity: []
  });
});

test('pause presets produce persistent expiration values and reject unsupported durations', () => {
  assert.equal(pauseExpiration(10, now), now + 10 * 60_000);
  assert.equal(pauseExpiration(30, now), now + 30 * 60_000);
  assert.equal(pauseExpiration(0, now), null);
  assert.equal(pauseExpiration('indefinite', now), -1);
  assert.throws(() => pauseExpiration(15, now));
});

test('static rulesets follow independent feature settings and global pause', () => {
  assert.deepEqual(getDesiredStaticRulesets(DEFAULT_SETTINGS, now), ['base_ads']);
  assert.deepEqual(getDesiredStaticRulesets({ ...DEFAULT_SETTINGS, trackingEnabled: true }, now), ['base_ads', 'tracking']);
  assert.deepEqual(getDesiredStaticRulesets({ ...DEFAULT_SETTINGS, youtubeEnabled: true }, now), ['base_ads', 'youtube_ads']);
  assert.deepEqual(getDesiredStaticRulesets({ ...DEFAULT_SETTINGS, globalEnabled: false, trackingEnabled: true, youtubeEnabled: true }, now), []);
  assert.deepEqual(getDesiredStaticRulesets({ ...DEFAULT_SETTINGS, pauseUntil: now + 60_000 }, now), []);
});

test('settings backup parser accepts the product envelope and rejects unknown future schemas', () => {
  const parsed = parseSettingsBackup({ product: 'ClearShield', settings: { globalEnabled: false, allowlist: ['example.com'] } });
  assert.equal(parsed.globalEnabled, false);
  assert.deepEqual(parsed.allowlist, ['example.com']);
  assert.throws(() => parseSettingsBackup(null));
  assert.throws(() => parseSettingsBackup({ product: 'Other', settings: {} }));
  assert.throws(() => parseSettingsBackup({ schemaVersion: 999, globalEnabled: true }));
});

test('a site allowlist does not exempt its domain as a destination on unrelated sites', () => {
  const rules = buildDynamicRules({ ...DEFAULT_SETTINGS, allowlist: ['trusted.example'] }, now);
  assert.equal(rules.length, 1);
  assert.deepEqual(rules[0].condition, { initiatorDomains: ['trusted.example'] });
  assert.equal('requestDomains' in rules[0].condition, false);
});
