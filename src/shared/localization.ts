import type { Language } from './types';

const messages = {
  fa: {
    appSubtitle: 'فیلتر تبلیغات و ردیاب‌ها', globalProtection: 'محافظت کلی', protectionOn: 'محافظت فعال است', protectionOff: 'محافظت خاموش است',
    currentWebsite: 'وب‌سایت فعلی', siteProtection: 'محافظت این وب‌سایت', youtube: 'محافظت یوتیوب', pause: 'توقف موقت', resume: 'ادامه محافظت',
    settings: 'تنظیمات', openDashboard: 'باز کردن داشبورد', blocked: 'عناصر تبلیغاتی پنهان‌شده', networkMatches: 'تطبیق‌های شبکه در دسترس',
    siteUnavailable: 'این صفحه قابل مدیریت نیست', enable: 'فعال', disable: 'خاموش', inherit: 'پیروی از تنظیم کلی', enabled: 'فعال', disabled: 'غیرفعال',
    pause10: '۱۰ دقیقه', pause30: '۳۰ دقیقه', pause60: '۱ ساعت', pause24: '۲۴ ساعت', pauseForever: 'تا فعال‌سازی دستی', cancelPause: 'لغو توقف',
    saved: 'ذخیره شد', error: 'خطا', dashboard: 'داشبورد', websiteProtection: 'محافظت وب‌سایت‌ها', youtubeProtection: 'محافظت یوتیوب', filteringRules: 'قوانین فیلتر',
    lists: 'فهرست مجاز و مسدود', statistics: 'آمار و فعالیت', appearance: 'ظاهر و زبان', advanced: 'تنظیمات پیشرفته', about: 'درباره ClearShield',
    overview: 'نمای کلی', globalStatus: 'وضعیت کلی', active: 'روشن', inactive: 'خاموش', networkFiltering: 'فیلتر شبکه', cosmeticFiltering: 'فیلتر ظاهری',
    trackingProtection: 'محافظت در برابر ردیاب‌ها', youtubeCosmetic: 'پنهان‌سازی عناصر تبلیغاتی یوتیوب', grantCosmetic: 'اعطای دسترسی برای فیلتر ظاهری همه سایت‌ها',
    permissionsNote: 'پاک‌سازی دستی فقط هنگام کلیک و روی تب فعلی اجرا می‌شود؛ فیلتر شبکه بدون مجوز دسترسی گسترده به سایت‌ها کار می‌کند.',
    addDomain: 'افزودن دامنه', domainPlaceholder: 'مثلاً example.com', allowlist: 'فهرست مجاز', blocklist: 'فهرست مسدود', add: 'افزودن', remove: 'حذف',
    noEntries: 'هنوز موردی ثبت نشده است.', siteMode: 'وضعیت این سایت', search: 'جست‌وجو',
    youtubeNote: 'فیلتر یوتیوب محدود و محافظه‌کارانه است و ممکن است همه تبلیغات را حذف نکند. در صورت اختلال پخش، همین گزینه را خاموش کنید.',
    preservePlayback: 'پخش ویدئو، ورود به حساب، جست‌وجو و کنترل‌های پخش دست‌کاری نمی‌شوند.',
    statsNote: 'آمار عناصر ظاهری از خود صفحه گزارش می‌شود. شمارش شبکه فقط با مجوز بازخورد Chrome و برای تطبیق‌های اخیر قابل مشاهده است؛ عدد ساختگی نمایش داده نمی‌شود.',
    requestFeedback: 'فعال‌سازی مشاهده تطبیق‌های اخیر شبکه', feedbackOn: 'مجوز آمار شبکه فعال است', feedbackOff: 'مجوز آمار شبکه فعال نیست',
    cosmeticCount: 'عناصر پنهان‌شده (محلی)', networkCount: 'تطبیق‌های اخیر قوانین شبکه', events: 'رویدادهای اخیر', clearEvents: 'پاک‌کردن رویدادها', resetStats: 'بازنشانی آمار',
    theme: 'پوسته', dark: 'تیره', light: 'روشن', system: 'سیستم', language: 'زبان', persian: 'فارسی', english: 'English',
    export: 'پشتیبان‌گیری تنظیمات', import: 'بازیابی تنظیمات', reset: 'بازنشانی تنظیمات', resetConfirm: 'همه تنظیمات ClearShield به حالت اولیه برگردد؟',
    exportDone: 'فایل پشتیبان آماده شد.', importDone: 'تنظیمات بازیابی شد.', resetDone: 'تنظیمات بازنشانی شد.',
    aboutText: 'ClearShield یک افزونه محلی و شفاف برای کنترل بخشی از تبلیغات، مزاحمت‌ها و درخواست‌های ردیابی است. هیچ حساب کاربری یا سرور تحلیلی ندارد.',
    version: 'نسخه ۱.۱.۰', statusProtected: 'این سایت تحت محافظت است', statusUnprotected: 'محافظت این سایت خاموش است',
    pauseRemaining: 'زمان باقی‌مانده توقف', noPause: 'توقف فعالی وجود ندارد', save: 'ذخیره', done: 'انجام شد',
    allowed: 'مجاز', blockedDomain: 'مسدود', activityCosmetic: 'فیلتر ظاهری', activitySettings: 'تنظیمات', activityPause: 'توقف', activityError: 'خطا',
    resetSite: 'بازنشانی وضعیت سایت', sitePermission: 'اعطای دسترسی این سایت', noSitePermission: 'برای فیلتر ظاهری به مجوز این سایت نیاز است.',
    globalNote: 'همه فیلترها با یک کلید کنترل می‌شوند.',
    allowAdsHere: 'اجازه تبلیغات این سایت', removeSiteException: 'حذف استثنای سایت', adsAllowedForSite: 'تبلیغات برای این سایت مجاز شد.', exceptionRemoved: 'استثنای این سایت حذف شد.', cleanPageAds: 'پاک‌سازی صفحه', cleanedCount: '{count} جایگاه تبلیغاتی حذف شد.', noAdsFound: 'جایگاه تبلیغاتی شناخته‌شده‌ای پیدا نشد.', pageActionUnavailable: 'اجرای ابزار روی این صفحه مجاز نیست.', siteActionNote: 'فقط جایگاه تبلیغاتی؛ پیام‌های اشتراک دست‌نخورده می‌مانند.',
    notAvailable: 'در دسترس نیست', noNetworkData: 'داده شبکه در دسترس نیست', refresh: 'به‌روزرسانی', status: 'وضعیت',
    errors: 'خطاها', activityRetention: 'مدت نگهداری فعالیت', privacy: 'حریم خصوصی', noTelemetry: 'بدون تله‌متری، بدون ارسال سابقه مرور و بدون سرور خارجی.'
  },
  en: {
    appSubtitle: 'A clear way to protect your browsing', globalProtection: 'Global protection', protectionOn: 'Protection is on', protectionOff: 'Protection is off',
    currentWebsite: 'Current website', siteProtection: 'This website', youtube: 'YouTube protection', pause: 'Pause protection', resume: 'Resume protection',
    settings: 'Settings', openDashboard: 'Open dashboard', blocked: 'Cosmetic elements hidden', networkMatches: 'Network matches available',
    siteUnavailable: 'This page cannot be managed', enable: 'Enable', disable: 'Disable', inherit: 'Use global setting', enabled: 'Enabled', disabled: 'Disabled',
    pause10: '10 minutes', pause30: '30 minutes', pause60: '1 hour', pause24: '24 hours', pauseForever: 'Until resumed', cancelPause: 'Cancel pause',
    saved: 'Saved', error: 'Error', dashboard: 'Dashboard', websiteProtection: 'Website protection', youtubeProtection: 'YouTube protection', filteringRules: 'Filtering rules',
    lists: 'Allowlist & blocklist', statistics: 'Statistics & activity', appearance: 'Appearance & language', advanced: 'Advanced settings', about: 'About ClearShield',
    overview: 'Overview', globalStatus: 'Global status', active: 'On', inactive: 'Off', networkFiltering: 'Network filtering', cosmeticFiltering: 'Cosmetic filtering',
    trackingProtection: 'Tracking protection', youtubeCosmetic: 'Hide YouTube ad elements', grantCosmetic: 'Grant access for cosmetic filtering on all sites',
    permissionsNote: 'Manual cleanup runs only when clicked and only on the active tab; network filtering works without broad website access.',
    addDomain: 'Add domain', domainPlaceholder: 'e.g. example.com', allowlist: 'Allowlist', blocklist: 'Blocklist', add: 'Add', remove: 'Remove',
    noEntries: 'No entries yet.', siteMode: 'Website mode', search: 'Search',
    youtubeNote: 'YouTube filtering is conservative and may not remove every ad. Turn it off independently if playback is affected.',
    preservePlayback: 'Video playback, sign-in, search, and player controls are not intentionally modified.',
    statsNote: 'Cosmetic counts are reported by the page. Network matches require Chrome feedback permission and cover recent matches only; no fabricated totals are shown.',
    requestFeedback: 'Enable recent network-match inspection', feedbackOn: 'Network feedback permission is enabled', feedbackOff: 'Network feedback permission is off',
    cosmeticCount: 'Elements hidden (local)', networkCount: 'Recent network-rule matches', events: 'Recent activity', clearEvents: 'Clear activity', resetStats: 'Reset statistics',
    theme: 'Theme', dark: 'Dark', light: 'Light', system: 'System', language: 'Language', persian: 'فارسی', english: 'English',
    export: 'Export settings backup', import: 'Import settings backup', reset: 'Reset settings', resetConfirm: 'Restore all ClearShield settings to defaults?',
    exportDone: 'Backup file is ready.', importDone: 'Settings restored.', resetDone: 'Settings reset.',
    aboutText: 'ClearShield is a local, transparent extension for controlling selected ads, annoyances, and tracking requests. It has no account or analytics server.',
    version: 'Version 1.1.0', statusProtected: 'This website is protected', statusUnprotected: 'Protection is off for this website',
    pauseRemaining: 'Pause remaining', noPause: 'No active pause', save: 'Save', done: 'Done',
    allowed: 'Allowed', blockedDomain: 'Blocked', activityCosmetic: 'Cosmetic filter', activitySettings: 'Settings', activityPause: 'Pause', activityError: 'Error',
    resetSite: 'Reset website mode', sitePermission: 'Grant access for this site', noSitePermission: 'This site permission is required for cosmetic filtering.',
    globalNote: 'Control all ClearShield filters with one switch.',
    allowAdsHere: 'Allow ads on this site', removeSiteException: 'Remove site exception', adsAllowedForSite: 'Ads are allowed for this site.', exceptionRemoved: 'The site exception was removed.', cleanPageAds: 'Clean this page', cleanedCount: 'Removed {count} recognized ad slots.', noAdsFound: 'No recognized ad slots found.', pageActionUnavailable: 'Chrome does not allow this action on the current page.', siteActionNote: 'Only ad slots; subscription prompts are left untouched.',
    notAvailable: 'Not available', noNetworkData: 'Network data unavailable', refresh: 'Refresh', status: 'Status',
    errors: 'Errors', activityRetention: 'Activity retention', privacy: 'Privacy', noTelemetry: 'No telemetry, no browsing-history uploads, and no external server.'
  }
} as const;

export type MessageKey = keyof typeof messages.fa;
export function t(language: Language, key: MessageKey): string {
  return messages[language][key] ?? messages.fa[key];
}
