import { format } from 'date-fns';
import { parseNaturalLanguageEvent } from './calendarParser';

export type QuickAddKind = 'event' | 'task' | 'grocery';

export interface ParsedQuickAdd {
  kind: QuickAddKind;
  title: string;
  subtitle: string;
  startDate?: Date;
  duration?: number;
  dueDate?: string; // YYYY-MM-DD
  groceryCategory?: string;
}

const GROCERY_PREFIX_RE = /^(?:buy|get|pick\s+up|grab|grocery|groceries|shop(?:\s+for)?)\s+(.+)$/i;
const TASK_PREFIX_RE = /^(?:todo|task|remind\s+me\s+to|remember\s+to)\s+(.+)$/i;
const EVENT_PREFIX_RE = /^(?:event|schedule|book|meet(?:ing)?(?:\s+with)?)\s+(.+)$/i;

const DATE_OR_TIME_HINT_RE =
  /\b(today|tomorrow|sunday|monday|tuesday|wednesday|thursday|friday|saturday|at\s+\d{1,2}(?::\d{2})?\s*(?:am|pm)?|\d{1,2}(?::\d{2})?\s*(?:am|pm)|\d{1,2}[/-]\d{1,2})\b/i;

/**
 * Parses a natural-language quick-add string into a structured Event, Task, or Grocery item.
 * Examples:
 * - "Buy milk" -> Grocery ("milk")
 * - "Dentist Friday at 2pm" -> Event ("Dentist", Friday 2:00 PM)
 * - "Todo pay water bill tomorrow" -> Task ("pay water bill", due tomorrow)
 */
export function parseQuickAddInput(rawInput: string): ParsedQuickAdd | null {
  const trimmed = rawInput.trim();
  if (trimmed.length < 2) return null;

  // 1. Explicit Grocery prefix
  const groceryMatch = trimmed.match(GROCERY_PREFIX_RE);
  if (groceryMatch) {
    const item = groceryMatch[1].trim();
    if (!item) return null;
    return {
      kind: 'grocery',
      title: item.charAt(0).toUpperCase() + item.slice(1),
      subtitle: 'Add to Grocery List',
      groceryCategory: 'Other'
    };
  }

  // 2. Explicit Task prefix
  const taskMatch = trimmed.match(TASK_PREFIX_RE);
  if (taskMatch) {
    const body = taskMatch[1].trim();
    if (!body) return null;
    const hasDate = DATE_OR_TIME_HINT_RE.test(body);
    if (hasDate) {
      const parsed = parseNaturalLanguageEvent(body);
      if (parsed) {
        return {
          kind: 'task',
          title: parsed.title,
          dueDate: format(parsed.startDate, 'yyyy-MM-dd'),
          subtitle: `Add Task • Due ${format(parsed.startDate, 'EEE, MMM d')}`
        };
      }
    }
    return {
      kind: 'task',
      title: body.charAt(0).toUpperCase() + body.slice(1),
      subtitle: 'Add to Tasks'
    };
  }

  // 3. Explicit Event prefix OR contains date/time phrase (e.g. "Dentist Friday at 2pm")
  const eventPrefixMatch = trimmed.match(EVENT_PREFIX_RE);
  if (eventPrefixMatch || DATE_OR_TIME_HINT_RE.test(trimmed)) {
    const textToParse = eventPrefixMatch ? eventPrefixMatch[1].trim() : trimmed;
    const parsed = parseNaturalLanguageEvent(textToParse);
    if (parsed) {
      return {
        kind: 'event',
        title: parsed.title,
        startDate: parsed.startDate,
        duration: parsed.duration,
        subtitle: `Add Event • ${format(parsed.startDate, 'EEE, MMM d')} at ${format(parsed.startDate, 'h:mm a')}`
      };
    }
  }

  // 4. Fallback: offer as a quick Task if it has at least 2 words
  if (trimmed.split(/\s+/).length >= 2) {
    return {
      kind: 'task',
      title: trimmed.charAt(0).toUpperCase() + trimmed.slice(1),
      subtitle: 'Quick-add as Task'
    };
  }

  return null;
}
