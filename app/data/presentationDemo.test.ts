import { describe, expect, it } from 'vitest';
import { getTreeProgress } from '../../assets/roomie-tree-stages/roomie-tree-stages/treeStages';
import { memberId, monthKey, pairwiseTransfers, residentExpenses } from '../features/settlement/ledger';
import { getPersonalChorePoints, LEAF_HAT_POINTS, POINTS_PER_CHORE } from './choreRewards';
import { countCompletedChores } from './householdTree';
import { presentationSeed } from './presentationDemo';
import { getPetMood } from './roomiePetMood';

const now = new Date(2026, 11, 1, 12);

describe('Temi presentation seed', () => {
  it.each([['happy', 'Happy'], ['annoyed', 'Annoyed'], ['stressed', 'Stressed']] as const)(
    'starts in the %s presentation state',
    (preset, mood) => expect(getPetMood(presentationSeed(now, preset).data, now)).toBe(mood),
  );

  it('uses recorded chore completions for tree growth and the accessory threshold', () => {
    const { data } = presentationSeed(now, 'annoyed');
    const tree = () => getTreeProgress(countCompletedChores(data.chores) * POINTS_PER_CHORE);
    expect(tree().stage).toBe(3);
    expect(getPersonalChorePoints(data)).toBe(LEAF_HAT_POINTS - POINTS_PER_CHORE);
    data.chores.find(chore => chore.id === 'temi-demo-trash')!.completed = true;
    expect(tree().stage).toBe(4);
    expect(getPersonalChorePoints(data)).toBe(LEAF_HAT_POINTS);
    expect(getPetMood(data, now)).toBe('Annoyed');
    data.chores.find(chore => chore.id === 'temi-demo-dishes')!.completed = true;
    expect(tree().stage).toBe(5);
    expect(getPetMood(data, now)).toBe('Happy');
  });

  it('keeps the settled supplies and outstanding groceries accurate on the first day of a month', () => {
    const { data, ledger } = presentationSeed(now, 'annoyed');
    const month = monthKey(data.events[0].date);
    const temi = memberId('Temi');
    const jenah = memberId('Jenah');
    expect(residentExpenses(ledger, temi, month)).toMatchObject([
      { title: 'Cleaning supplies', settled: true, amount: 6 },
      { title: 'Shared groceries', settled: false, amount: 15 },
    ]);
    expect(pairwiseTransfers(ledger, month).filter(item => item.from === temi)).toEqual([
      { from: temi, to: jenah, cents: 1500 },
    ]);
  });
});
