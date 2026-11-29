import test from 'node:test';
import assert from 'node:assert/strict';
import {
  findNextClass,
  formatExactDateTime,
  getDeadlineUrgency,
  parseLocalDateTime,
  sortItemsByDueDate,
} from './dateUtils';
import { INITIAL_WEEKLY_SCHEDULE, createInitialDemoRecords } from '../data/seedData';

test('parseLocalDateTime parses valid dates and rejects invalid calendar days', () => {
  const valid = parseLocalDateTime('2026-11-26T23:59');
  assert.ok(valid);
  assert.equal(valid.getFullYear(), 2026);
  assert.equal(valid.getMonth(), 10); // November is 0-indexed
  assert.equal(valid.getDate(), 26);
  assert.equal(valid.getHours(), 23);
  assert.equal(valid.getMinutes(), 59);

  assert.equal(parseLocalDateTime('2026-02-31T10:00'), null);
  assert.equal(parseLocalDateTime('invalid'), null);
});

test('getDeadlineUrgency returns accurate PT-BR urgency labels', () => {
  const now = new Date(2026, 10, 25, 9, 0, 0); // 25 Nov 2026 09:00

  assert.equal(getDeadlineUrgency('2026-11-25T23:59', now).label, 'vence hoje');
  assert.equal(getDeadlineUrgency('2026-11-25T23:59', now).tone, 'urgent');

  assert.equal(getDeadlineUrgency('2026-11-26T18:00', now).label, 'vence amanhã');
  assert.equal(getDeadlineUrgency('2026-11-26T18:00', now).tone, 'urgent');

  assert.equal(getDeadlineUrgency('2026-11-28T18:00', now).label, 'em 3 dias');
  assert.equal(getDeadlineUrgency('2026-11-28T18:00', now).tone, 'soon');

  assert.equal(getDeadlineUrgency('2026-11-24T23:59', now).label, 'venceu ontem');
  assert.equal(getDeadlineUrgency('2026-11-24T23:59', now).tone, 'overdue');
});

test('sortItemsByDueDate moves Geometria Analítica list to top when deadline is anticipated', () => {
  const ref = new Date(2026, 10, 25, 9, 0, 0);
  const items = createInitialDemoRecords(ref);
  assert.equal(items.length, 15);

  const deliverables = sortItemsByDueDate(
    items.filter((item) => item.type === 'atividade' || item.type === 'prova')
  );
  assert.equal(deliverables[0].id, 'item-01-lab-c-ponteiros');
  assert.equal(deliverables[2].id, 'item-03-lista-ga-vetores');

  // Representative moves Geometria Analítica list earlier (tomorrow at 18:00, before Lab 03 at 23:59)
  const updated = deliverables.map((item) =>
    item.id === 'item-03-lista-ga-vetores'
      ? { ...item, dueDate: '2026-11-26T18:00' }
      : item
  );
  const resorted = sortItemsByDueDate(updated);
  assert.equal(resorted[0].id, 'item-03-lista-ga-vetores');
  assert.equal(formatExactDateTime(resorted[0].dueDate), 'Qui, 26 nov · 18:00');
});

test('findNextClass detects ongoing class, next day class, and room change on Thursday Calculus', () => {
  // Wednesday 25 Nov 2026 at 13:00 -> next class is Thursday 08:00 Cálculo (with room change!)
  const wedAfternoon = new Date(2026, 10, 25, 13, 0, 0);
  const nextFromWed = findNextClass(INITIAL_WEEKLY_SCHEDULE, wedAfternoon);
  assert.ok(nextFromWed);
  assert.equal(nextFromWed.slot.id, 'qui-0800');
  assert.equal(nextFromWed.slot.subject, 'Cálculo');
  assert.equal(nextFromWed.slot.room, 'Bloco A · Auditório 102');
  assert.equal(nextFromWed.hasRoomChange, true);
  assert.equal(nextFromWed.dayLabel, 'Amanhã (Qui)');

  // Wednesday 25 Nov 2026 at 08:30 -> ongoing Álgebra Linear
  const wedMorning = new Date(2026, 10, 25, 8, 30, 0);
  const ongoing = findNextClass(INITIAL_WEEKLY_SCHEDULE, wedMorning);
  assert.ok(ongoing);
  assert.equal(ongoing.slot.subject, 'Álgebra Linear');
  assert.equal(ongoing.isOngoing, true);
  assert.equal(ongoing.dayLabel, 'Agora');
});
