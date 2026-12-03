import type { ResidentData } from '../hooks/useResidentData';

export type PetMood = 'Happy' | 'Annoyed' | 'Stressed';

export function getPetMood(data: ResidentData, now: Date): PetMood {
  const today = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
  const overdue = new Set(data.chores.filter(chore => !chore.completed && chore.due && chore.due < today).map(chore => chore.id));
  if (overdue.size > 5) return 'Stressed';
  if (overdue.size > 0) return 'Annoyed';
  return 'Happy';
}
