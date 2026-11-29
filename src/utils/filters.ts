import { MuralItem, Subject } from '../types/muralia';
import { getDateKey, sortItemsByDueDate } from './dateUtils';
import { normalizeText } from './csvImport';

export function filterMuralItems(
  items: MuralItem[],
  searchQuery: string,
  subjectFilter: Subject | 'todas'
): MuralItem[] {
  const normalizedQuery = normalizeText(searchQuery);

  return items.filter((item) => {
    if (subjectFilter !== 'todas' && item.subject !== subjectFilter) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    const haystack = normalizeText(
      `${item.title} ${item.subject} ${item.origin} ${item.description ?? ''}`
    );
    return haystack.includes(normalizedQuery);
  });
}

export interface CalendarDayGroup {
  dateKey: string;
  items: MuralItem[];
}

export function groupItemsByDay(items: MuralItem[]): CalendarDayGroup[] {
  const sorted = sortItemsByDueDate(items);
  const map = new Map<string, MuralItem[]>();

  for (const item of sorted) {
    const key = getDateKey(item.dueDate);
    if (!key) continue;
    const list = map.get(key) ?? [];
    list.push(item);
    map.set(key, list);
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([dateKey, dayItems]) => ({ dateKey, items: dayItems }));
}
