import React, { useState, useMemo } from 'react';
import { addDays, addWeeks, format, startOfWeek, isSameDay } from 'date-fns';
import {
  UtensilsCrossed,
  ShoppingCart,
  ChevronLeft,
  ChevronRight,
  Check,
  Trash2,
  Edit3,
  Plus
} from 'lucide-react';
import { useMealPlanStore, MEAL_DAYS, getWeekKey } from '../../store/mealPlanStore';
import type { DayKey } from '../../store/mealPlanStore';
import { useToast } from '../Toast';
import { hapticLight, hapticMedium, hapticSuccess } from '../../utils/haptics';

export const MealPlanner: React.FC = () => {
  const { plans, setDayMeal, clearDayMeal, addIngredientsToGroceryList } = useMealPlanStore();
  const { showToast } = useToast();

  const [weekOffset, setWeekOffset] = useState(0);
  const [editingDay, setEditingDay] = useState<DayKey | null>(null);
  const [mealInput, setMealInput] = useState('');
  const [ingredientsInput, setIngredientsInput] = useState('');
  const [isAddingAll, setIsAddingAll] = useState(false);

  const weekStart = useMemo(() => {
    const base = startOfWeek(new Date(), { weekStartsOn: 1 });
    return addWeeks(base, weekOffset);
  }, [weekOffset]);

  const weekKey = useMemo(() => getWeekKey(weekStart), [weekStart]);
  const currentPlan = plans[weekKey];

  const weekRangeLabel = useMemo(() => {
    const end = addDays(weekStart, 6);
    return `${format(weekStart, 'MMM d')} – ${format(end, 'MMM d')}`;
  }, [weekStart]);

  const allWeekIngredients = useMemo(() => {
    if (!currentPlan?.days) return [];
    const list: string[] = [];
    for (const day of MEAL_DAYS) {
      const entry = currentPlan.days[day.key];
      if (entry?.ingredients?.length) {
        list.push(...entry.ingredients);
      }
    }
    return list;
  }, [currentPlan]);

  const startEditing = (day: DayKey) => {
    hapticLight();
    const existing = currentPlan?.days?.[day];
    setEditingDay(day);
    setMealInput(existing?.meal || '');
    setIngredientsInput(existing?.ingredients?.join(', ') || '');
  };

  const handleSaveDay = async (e: React.FormEvent, day: DayKey) => {
    e.preventDefault();
    if (!mealInput.trim()) {
      await clearDayMeal(weekKey, day);
      setEditingDay(null);
      return;
    }

    hapticMedium();
    const ingredients = ingredientsInput
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);

    await setDayMeal(weekKey, day, {
      meal: mealInput.trim(),
      ingredients
    });

    setEditingDay(null);
    showToast(`Saved dinner for ${MEAL_DAYS.find(d => d.key === day)?.label}`, 'success');
  };

  const handleAddDayIngredients = async (ingredients: string[], mealName: string) => {
    if (ingredients.length === 0) return;
    hapticSuccess();
    const { added, skipped } = await addIngredientsToGroceryList(ingredients);
    if (added > 0) {
      showToast(
        `Added ${added} ingredient${added === 1 ? '' : 's'} for ${mealName}${skipped > 0 ? ` (${skipped} already on list)` : ''}`,
        'success'
      );
    } else {
      showToast('All ingredients are already on your grocery list!', 'info');
    }
  };

  const handleAddAllWeekIngredients = async () => {
    if (allWeekIngredients.length === 0) return;
    setIsAddingAll(true);
    hapticSuccess();
    try {
      const { added, skipped } = await addIngredientsToGroceryList(allWeekIngredients);
      if (added > 0) {
        showToast(
          `Added ${added} item${added === 1 ? '' : 's'} to Grocery List${skipped > 0 ? ` (${skipped} already on list)` : ''}`,
          'success'
        );
      } else {
        showToast('All ingredients for this week are already on your grocery list!', 'info');
      }
    } finally {
      setIsAddingAll(false);
    }
  };

  const today = new Date();

  return (
    <div className="space-y-4">
      {/* Week Header & Bulk Grocery Action */}
      <div className="bg-white dark:bg-brand-900 border border-slate-200 dark:border-brand-800 rounded-3xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center justify-between sm:justify-start gap-2">
          <button
            type="button"
            onClick={() => {
              hapticLight();
              setWeekOffset(w => w - 1);
            }}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-brand-850 dark:hover:bg-brand-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
            aria-label="Previous week"
          >
            <ChevronLeft size={16} />
          </button>

          <div className="text-center sm:text-left px-1">
            <div className="flex items-center gap-1.5 justify-center sm:justify-start">
              <UtensilsCrossed size={14} className="text-amber-500" />
              <span className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
                {weekOffset === 0 ? 'This Week' : weekOffset === 1 ? 'Next Week' : weekOffset === -1 ? 'Last Week' : 'Meal Plan'}
              </span>
            </div>
            <p className="text-[11px] font-semibold text-slate-400">{weekRangeLabel}</p>
          </div>

          <button
            type="button"
            onClick={() => {
              hapticLight();
              setWeekOffset(w => w + 1);
            }}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-brand-850 dark:hover:bg-brand-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
            aria-label="Next week"
          >
            <ChevronRight size={16} />
          </button>

          {weekOffset !== 0 && (
            <button
              type="button"
              onClick={() => setWeekOffset(0)}
              className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400 cursor-pointer"
            >
              Today
            </button>
          )}
        </div>

        <button
          type="button"
          disabled={allWeekIngredients.length === 0 || isAddingAll}
          onClick={handleAddAllWeekIngredients}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-extrabold transition-all shadow-xs cursor-pointer"
        >
          <ShoppingCart size={14} />
          <span>Add Week's Ingredients ({allWeekIngredients.length})</span>
        </button>
      </div>

      {/* 7-Day Dinner Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {MEAL_DAYS.map((day, idx) => {
          const dayDate = addDays(weekStart, idx);
          const isToday = isSameDay(dayDate, today);
          const entry = currentPlan?.days?.[day.key];
          const isEditing = editingDay === day.key;

          return (
            <div
              key={day.key}
              className={`rounded-3xl p-4 border transition-all ${
                isToday
                  ? 'bg-gradient-to-br from-amber-50/60 to-white dark:from-amber-950/20 dark:to-brand-900 border-amber-300/70 dark:border-amber-700/50 shadow-sm'
                  : 'bg-white dark:bg-brand-900 border-slate-200/80 dark:border-brand-800 shadow-2xs'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-200">
                    {day.label}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-400">
                    {format(dayDate, 'MMM d')}
                  </span>
                  {isToday && (
                    <span className="px-1.5 py-0.5 rounded-full text-[9px] font-black uppercase bg-amber-500 text-white">
                      Today
                    </span>
                  )}
                </div>

                {!isEditing && entry && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => startEditing(day.key)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-500 hover:bg-slate-100 dark:hover:bg-brand-800 cursor-pointer"
                      title="Edit meal"
                    >
                      <Edit3 size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        hapticLight();
                        clearDayMeal(weekKey, day.key);
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                      title="Clear meal"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                )}
              </div>

              {isEditing ? (
                <form onSubmit={(e) => handleSaveDay(e, day.key)} className="space-y-2.5">
                  <input
                    type="text"
                    autoFocus
                    placeholder="Dinner (e.g. Grilled Salmon & Asparagus)"
                    value={mealInput}
                    onChange={(e) => setMealInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-brand-950 border border-slate-200 dark:border-brand-800 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                  />
                  <input
                    type="text"
                    placeholder="Ingredients (comma-separated: salmon, asparagus, lemon)"
                    value={ingredientsInput}
                    onChange={(e) => setIngredientsInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-brand-950 border border-slate-200 dark:border-brand-800 text-xs text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingDay(null)}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-black text-xs font-bold cursor-pointer"
                    >
                      <Check size={13} /> Save
                    </button>
                  </div>
                </form>
              ) : entry ? (
                <div className="space-y-2.5">
                  <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {entry.meal}
                  </p>
                  {entry.ingredients.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {entry.ingredients.map((ing, i) => (
                        <span
                          key={`${ing}-${i}`}
                          className="px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-brand-850 text-slate-600 dark:text-slate-300"
                        >
                          {ing}
                        </span>
                      ))}
                    </div>
                  )}
                  {entry.ingredients.length > 0 && (
                    <button
                      type="button"
                      onClick={() => handleAddDayIngredients(entry.ingredients, entry.meal)}
                      className="inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer pt-0.5"
                    >
                      <ShoppingCart size={12} /> Add ingredients to Grocery List
                    </button>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => startEditing(day.key)}
                  className="w-full py-3 rounded-2xl border border-dashed border-slate-200 dark:border-brand-800 text-xs font-bold text-slate-400 hover:text-amber-600 hover:border-amber-400 dark:hover:text-amber-400 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus size={14} /> Plan dinner
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
