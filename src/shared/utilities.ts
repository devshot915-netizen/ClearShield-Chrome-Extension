export function localDayKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatRemaining(until: number, language: 'fa' | 'en'): string {
  if (until === -1) return language === 'fa' ? 'تا زمان فعال‌سازی دستی' : 'Until manually resumed';
  const seconds = Math.max(0, Math.ceil((until - Date.now()) / 1000));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  if (language === 'fa') {
    if (hours) return `${hours} ساعت و ${minutes} دقیقه`;
    if (minutes) return `${minutes} دقیقه`;
    return `${remainingSeconds} ثانیه`;
  }
  if (hours) return `${hours}h ${minutes}m`;
  if (minutes) return `${minutes}m`;
  return `${remainingSeconds}s`;
}

export function safeError(error: unknown): string {
  return error instanceof Error ? error.message : 'An unexpected error occurred.';
}
