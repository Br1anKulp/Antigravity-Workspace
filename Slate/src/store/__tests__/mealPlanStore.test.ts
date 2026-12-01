import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getWeekKey, useMealPlanStore } from '../mealPlanStore';
import { useListsStore } from '../listsStore';

describe('mealPlanStore', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useListsStore.setState({
      items: [
        {
          id: 'existing-1',
          name: 'Milk',
          category: 'Dairy',
          completed: false,
          addedBy: 'Brian',
          addedById: 'user-brian',
          timestamp: new Date().toISOString()
        }
      ],
      loading: false
    });
  });

  it('computes Monday week key consistently', () => {
    // 2026-12-03 is a Thursday; Monday of that week is 2026-11-30
    const key = getWeekKey(new Date(2026, 11, 3));
    expect(key).toBe('2026-11-30');
  });

  it('skips ingredients already on the active grocery list and adds new ones', async () => {
    const addItemSpy = vi.spyOn(useListsStore.getState(), 'addItem').mockResolvedValue();

    const result = await useMealPlanStore
      .getState()
      .addIngredientsToGroceryList(['milk', 'Salmon', 'Asparagus']);

    expect(result.skipped).toBe(1);
    expect(result.added).toBe(2);
    expect(addItemSpy).toHaveBeenCalledTimes(2);
    expect(addItemSpy).toHaveBeenCalledWith('Salmon', 'Pantry');
    expect(addItemSpy).toHaveBeenCalledWith('Asparagus', 'Pantry');
  });
});
