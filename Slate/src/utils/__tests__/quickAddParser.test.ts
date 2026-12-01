import { describe, it, expect } from 'vitest';
import { parseQuickAddInput } from '../quickAddParser';

describe('quickAddParser', () => {
  it('parses grocery items from natural language prefixes', () => {
    const res = parseQuickAddInput('Buy milk');
    expect(res).not.toBeNull();
    expect(res?.kind).toBe('grocery');
    expect(res?.title).toBe('Milk');
  });

  it('parses calendar events with day and time', () => {
    const res = parseQuickAddInput('Dentist Friday at 2pm');
    expect(res).not.toBeNull();
    expect(res?.kind).toBe('event');
    expect(res?.title).toBe('Dentist');
    expect(res?.startDate).toBeInstanceOf(Date);
    expect(res?.startDate?.getHours()).toBe(14);
  });

  it('parses tasks with explicit prefix and optional due date', () => {
    const res = parseQuickAddInput('Todo pay water bill tomorrow');
    expect(res).not.toBeNull();
    expect(res?.kind).toBe('task');
    expect(res?.title.toLowerCase()).toContain('pay water bill');
    expect(res?.dueDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('returns null for single short words without keywords', () => {
    expect(parseQuickAddInput('a')).toBeNull();
    expect(parseQuickAddInput('calendar')).toBeNull();
  });
});
