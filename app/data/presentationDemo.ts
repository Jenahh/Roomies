import type { ResidentUser } from './demoAccount';
import { householdLedgerKey } from '../hooks/useHouseholdLedger';
import type { Chore, ResidentData } from '../hooks/useResidentData';
import { memberId, type HouseholdLedger } from '../features/settlement/ledger';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { presentationLoginUrl } from './presentationLoginUrl';

export const presentationUser: ResidentUser = { name: 'Temi', email: 'temi@gmail.com', role: 'resident', presentationDemo: true };
export const presentationHousehold = {
  name: 'Maple Hall · 3B',
  roommates: ['Jenah', 'Nour', 'Alex', 'Madi'].map(name => ({ id: memberId(name), name })),
};

export type PresentationMood = 'happy' | 'annoyed' | 'stressed';
export const presentationLedgerName = 'presentation:temi:maple-hall-3b';

export function presentationAnnouncementTimestamp(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 8).toISOString();
}

export function presentationSeed(now: Date, mood: PresentationMood) {
  const date = (offset: number) => {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, 12);
    return [day.getFullYear(), String(day.getMonth() + 1).padStart(2, '0'), String(day.getDate()).padStart(2, '0')].join('-');
  };
  const chore = (id: string, title: string, assignee: string, offset: number, completed = false): Chore => ({
    id: 'temi-demo-' + id, title, assignee, due: date(offset), completed,
    memberId: assignee === 'Temi' ? 'resident-self' : memberId(assignee),
  });
  const overdue = mood === 'happy' ? 6 : -1;
  const later = mood === 'stressed' ? -1 : 3;
  const cleaningDate = date(-Math.min(3, now.getDate() - 1));
  const essentialsDate = date(-Math.min(1, now.getDate() - 1));
  const data: ResidentData = {
    name: 'Temi',
    household: presentationHousehold.name,
    pet: { name: 'Sprig', lastAttention: now.toISOString(), color: 'purple', accessories: ['round-glasses'] },
    chores: [
      chore('wipe', 'Wipe kitchen counters', 'Temi', 0, true),
      chore('sort', 'Sort recycling', 'Jenah', 0, true),
      chore('mirror', 'Clean bathroom mirror', 'Nour', 0, true),
      chore('trash', 'Take out kitchen trash', 'Temi', overdue < 0 ? -2 : overdue),
      chore('dishes', 'Unload the dishwasher', 'Temi', overdue),
      chore('vacuum', 'Vacuum the living room', 'Alex', later),
      chore('restock', 'Restock bathroom supplies', 'Madi', later),
      chore('sink', 'Scrub the kitchen sink', 'Jenah', later < 0 ? later : 4),
      chore('table', 'Wipe the dining table', 'Nour', later < 0 ? later : 5),
      chore('mop', 'Mop the hallway', 'Madi', 7),
    ],
    expenses: [],
    events: [
      { id: 'temi-demo-pizza', title: 'Hall pizza gathering', date: date(0), time: '7:00 PM', location: 'Maple Hall common room', organizer: 'Taylor (RA)', description: 'Free pizza and a chance to meet your neighbors.' },
      { id: 'temi-demo-study', title: 'Study session', date: date(1), time: '6:00 PM', location: 'Maple Hall study lounge', organizer: 'Nour', description: 'Bring your notes for a quiet study hour and a short group review.' },
      { id: 'temi-demo-movie', title: 'Movie night', date: date(2), time: '8:00 PM', location: 'Apartment 3B living room', organizer: 'Madi', description: 'Vote on a comedy and bring a snack to share.' },
    ],
    raAnnouncement: {
      author: 'Taylor (RA)',
      timestamp: presentationAnnouncementTimestamp(now),
      message: 'Free pizza in the hall! Stop by the common room tonight at 7 PM for pizza and a chance to hang out with your neighbors.',
    },
  };
  const members = ['Temi', 'Jenah', 'Nour', 'Alex', 'Madi'].map(name => ({ id: memberId(name), name }));
  const everyone = members.map(member => member.id);
  const ledger: HouseholdLedger = {
    version: 1,
    members,
    expenses: [
      { id: 'temi-demo-cleaning', title: 'Cleaning supplies', category: 'Other', amountCents: 3000, paidBy: memberId('Nour'), splitAmong: everyone, date: cleaningDate },
      { id: 'temi-demo-essentials', title: 'Household essentials', category: 'Other', amountCents: 1800, paidBy: memberId('Alex'), splitAmong: ['Alex', 'Madi'].map(memberId), date: essentialsDate },
      { id: 'temi-demo-groceries', title: 'Shared groceries', category: 'Groceries', amountCents: 7500, paidBy: memberId('Jenah'), splitAmong: everyone, date: date(0) },
    ],
    payments: everyone.filter(id => id !== memberId('Nour')).map(from => ({
      id: 'temi-demo-cleaning-' + from, from, to: memberId('Nour'), date: cleaningDate, amountCents: 600,
    })),
  };
  return { data, ledger };
}

export async function logInToPresentation(email: string, password: string): Promise<ResidentUser | null> {
  const web = Platform.OS === 'web';
  const response = await fetch(presentationLoginUrl(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error('Presentation login failed.');
  const { revision, mood } = await response.json() as { revision: string; mood: PresentationMood };
  const revisionKey = 'roomies:presentation:temi:revision';
  if ((web ? localStorage.getItem(revisionKey) : await AsyncStorage.getItem(revisionKey)) !== revision) {
    const { data, ledger } = presentationSeed(new Date(), mood);
    const records = [
      ['roomies:resident:' + presentationUser.email, JSON.stringify(data)],
      [householdLedgerKey(presentationLedgerName), JSON.stringify(ledger)],
    ] as const;
    if (web) {
      for (const [key, value] of records) localStorage.setItem(key, value);
      localStorage.setItem(revisionKey, revision);
    } else {
      await AsyncStorage.multiSet(records);
      await AsyncStorage.setItem(revisionKey, revision);
    }
  }
  return presentationUser;
}
