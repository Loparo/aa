import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSampleCsvContent,
  buildValidationDemoCsv,
  normalizeCsvDate,
  previewCsvImport,
} from './csvImport';
import { createInitialDemoRecords } from '../data/seedData';

test('normalizeCsvDate supports ISO and Brazilian DD/MM/YYYY formats', () => {
  assert.equal(normalizeCsvDate('2026-11-30 18:00'), '2026-11-30T18:00');
  assert.equal(normalizeCsvDate('2026-11-30'), '2026-11-30T23:59');
  assert.equal(normalizeCsvDate('05/12/2026 14:30'), '2026-12-05T14:30');
  assert.equal(normalizeCsvDate('32/13/2026'), null);
});

test('previewCsvImport validates clean sample CSV with zero errors', () => {
  const ref = new Date(2026, 10, 25, 9, 0, 0);
  const existing = createInitialDemoRecords(ref);
  const sampleCsv = buildSampleCsvContent(ref);
  const preview = previewCsvImport(sampleCsv, existing);

  assert.equal(preview.missingHeaders.length, 0);
  assert.equal(preview.validCount, 3);
  assert.equal(preview.invalidCount, 0);
  assert.equal(preview.duplicateCount, 0);
});

test('previewCsvImport flags invalid rows, existing duplicates, and internal file duplicates', () => {
  const ref = new Date(2026, 10, 25, 9, 0, 0);
  const existing = createInitialDemoRecords(ref);
  const demoCsv = buildValidationDemoCsv(existing, ref);
  const preview = previewCsvImport(demoCsv, existing);

  assert.equal(preview.validCount, 2);
  assert.equal(preview.duplicateCount, 1);
  assert.equal(preview.invalidCount, 2);

  // Also test internal duplicate inside CSV
  const withInternalDup = [
    'titulo,disciplina,tipo,data,origem',
    'Lista Extra 1,Cálculo,atividade,2026-12-10 23:59,Planilha da turma',
    'Lista Extra 1,Cálculo,atividade,2026-12-10 18:00,Planilha da turma',
  ].join('\n');
  const dupPreview = previewCsvImport(withInternalDup, existing);
  assert.equal(dupPreview.validCount, 1);
  assert.equal(dupPreview.duplicateCount, 1);
});

test('previewCsvImport detects missing required headers', () => {
  const preview = previewCsvImport('titulo,disciplina\nLista 1,Cálculo', []);
  assert.deepEqual(preview.missingHeaders, ['tipo', 'data', 'origem']);
});
