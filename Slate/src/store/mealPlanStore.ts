import { create } from 'zustand';
import { format, startOfWeek } from 'date-fns';
import { dbService } from '../firebase/db';
import { useAuthStore } from './authStore';
import { useListsStore } from './listsStore';

export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export const MEAL_DAYS: { key: DayKey; label: string; short: string }[] = [
  { key: 'mon', label: 'Monday', short: 'Mon' },
  { key: 'tue', label: 'Tuesday', short: 'Tue' },
  { key: 'wed', label: 'Wednesday', short: 'Wed' },
  { key: 'thu', label: 'Thursday', short: 'Thu' },
  { key: 'fri', label: 'Friday', short: 'Fri' },
  { key: 'sat', label: 'Saturday', short: 'Sat' },
  { key: 'sun', label: 'Sunday', short: 'Sun' }
];

export interface MealEntry {
  meal: string;
  ingredients: string[];
  notes?: string;
  updatedBy?: string;
}

export interface WeekMealPlan {
  id: string; // YYYY-MM-DD of Monday for that week
  days: Partial<Record<DayKey, MealEntry>>;
  updatedAt?: string;
}

export function getWeekKey(date: Date = new Date()): string {
  const monday = startOfWeek(date, { weekStartsOn: 1 });
  return format(monday, 'yyyy-MM-dd');
}

interface MealPlanState {
  plans: Record<string, WeekMealPlan>;
  loading: boolean;
  subscribeMealPlans: () => () => void;
  setDayMeal: (weekKey: string, day: DayKey, entry: MealEntry) => Promise<void>;
  clearDayMeal: (weekKey: string, day: DayKey) => Promise<void>;
  addIngredientsToGroceryList: (ingredients: string[]) => Promise<{ added: number; skipped: number }>;
}

export const useMealPlanStore = create<MealPlanState>((set, get) => ({
  plans: {},
  loading: true,

  subscribeMealPlans: () => {
    set({ loading: true });
    return dbService.subscribe<WeekMealPlan>('mealPlans', (items) => {
      const map: Record<string, WeekMealPlan> = {};
      for (const item of items) {
        if (item.id) {
          map[item.id] = item;
        }
      }
      set({ plans: map, loading: false });
    });
  },

  setDayMeal: async (weekKey, day, entry) => {
    const user = useAuthStore.getState().user;
    const existing = get().plans[weekKey] || { id: weekKey, days: {} };
    const updatedPlan: WeekMealPlan = {
      id: weekKey,
      days: {
        ...existing.days,
        [day]: {
          ...entry,
          meal: entry.meal.trim(),
          ingredients: entry.ingredients.map(i => i.trim()).filter(Boolean),
          updatedBy: user?.name || 'Partner'
        }
      },
      updatedAt: new Date().toISOString()
    };

    // Optimistic update
    set((state) => ({
      plans: { ...state.plans, [weekKey]: updatedPlan }
    }));

    await dbService.set('mealPlans', weekKey, updatedPlan);
  },

  clearDayMeal: async (weekKey, day) => {
    const existing = get().plans[weekKey];
    if (!existing) return;

    const nextDays = { ...existing.days };
    delete nextDays[day];

    const updatedPlan: WeekMealPlan = {
      ...existing,
      days: nextDays,
      updatedAt: new Date().toISOString()
    };

    set((state) => ({
      plans: { ...state.plans, [weekKey]: updatedPlan }
    }));

    await dbService.set('mealPlans', weekKey, updatedPlan);
  },

  addIngredientsToGroceryList: async (ingredients) => {
    const listsStore = useListsStore.getState();
    const existingActiveNames = new Set(
      listsStore.items
        .filter(i => !i.completed)
        .map(i => i.name.trim().toLowerCase())
    );

    let added = 0;
    let skipped = 0;

    for (const raw of ingredients) {
      const clean = raw.trim();
      if (!clean) continue;

      if (existingActiveNames.has(clean.toLowerCase())) {
        skipped++;
        continue;
      }

      existingActiveNames.add(clean.toLowerCase());
      await listsStore.addItem(clean, 'Pantry');
      added++;
    }

    return { added, skipped };
  }
}));
