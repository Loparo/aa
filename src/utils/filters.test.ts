import test from 'node:test';
import assert from 'node:assert/strict';
import { filterMuralItems, groupItemsByDay } from './filters';
import { createInitialDemoRecords } from '../data/seedData';

test('filterMuralItems searches accent-insensitively and filters by subject', () => {
  const ref = new Date(2026, 10, 25, 9, 0, 0);
  const items = createInitialDemoRecords(ref);

  const gaOnly = filterMuralItems(items, '', 'Geometria Analítica');
  assert.ok(gaOnly.length >= 3);
  assert.ok(gaOnly.every((item) => item.subject === 'Geometria Analítica'));

  // Search without accents matches "Cálculo" / "Limites"
  const calcSearch = filterMuralItems(items, 'limites', 'todas');
  assert.ok(calcSearch.length >= 2);
  assert.ok(calcSearch.some((item) => item.id === 'item-02-lista-calculo-limites'));

  const vetoresGa = filterMuralItems(items, 'vetores', 'Geometria Analítica');
  assert.ok(vetoresGa.some((item) => item.id === 'item-03-lista-ga-vetores'));
});

test('groupItemsByDay produces chronological day-by-day agenda groups', () => {
  const ref = new Date(2026, 10, 25, 9, 0, 0);
  const items = createInitialDemoRecords(ref);
  const groups = groupItemsByDay(items);

  assert.ok(groups.length > 0);
  for (let i = 1; i < groups.length; i += 1) {
    assert.ok(groups[i - 1].dateKey < groups[i].dateKey);
  }
});
