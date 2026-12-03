import type { Announcement } from './demoPropertyManager';

const STORAGE_KEY = 'roomies:announcements';

export function formatAnnouncementTimestamp(timestamp: string, now = new Date()) {
  const published = new Date(timestamp);
  const isToday = published.toDateString() === now.toDateString();
  const date = isToday ? 'Today' : published.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const time = published.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
  return `${date}, ${time}`;
}

export function loadAnnouncements(): Announcement[] {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (!Array.isArray(stored)) return [];
    return stored.filter(item =>
      typeof item?.id === 'string' &&
      typeof item?.title === 'string' &&
      typeof item?.message === 'string'
     );
  } catch {
    return [];
  }
}

export function saveAnnouncements(announcements: Announcement[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(announcements));
    return true;
  } catch {
    return false;
  }
}
