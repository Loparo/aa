import {
  CsvImportPreview,
  CsvPreviewRow,
  ITEM_TYPES,
  ItemType,
  MuralItem,
  MuralItemDraft,
  SUBJECTS,
  Subject,
} from '../types/muralia';
import { getDateKey, pad2, parseLocalDateTime } from './dateUtils';

const REQUIRED_HEADERS = ['titulo', 'disciplina', 'tipo', 'data', 'origem'] as const;

export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

const SUBJECT_LOOKUP: Record<string, Subject> = {
  calculo: 'Cálculo',
  'calculo i': 'Cálculo',
  'calculo 1': 'Cálculo',
  'geometria analitica': 'Geometria Analítica',
  ga: 'Geometria Analítica',
  'programacao em c': 'Programação em C',
  'programacao c': 'Programação em C',
  'algebra linear': 'Álgebra Linear',
  icc: 'ICC',
  'introducao a ciencia da computacao': 'ICC',
};

const TYPE_LOOKUP: Record<string, ItemType> = {
  atividade: 'atividade',
  entrega: 'atividade',
  lista: 'atividade',
  trabalho: 'atividade',
  prova: 'prova',
  avaliacao: 'prova',
  exame: 'prova',
  aviso: 'aviso',
  comunicado: 'aviso',
  material: 'material',
  slides: 'material',
  apostila: 'material',
};

/**
 * Converte datas nos formatos YYYY-MM-DD, YYYY-MM-DD HH:mm, YYYY-MM-DDTHH:mm ou DD/MM/YYYY [HH:mm]
 * para ISO local fixo (YYYY-MM-DDTHH:mm).
 */
export function normalizeCsvDate(rawDate: string): string | null {
  const value = rawDate.trim();
  if (!value) return null;

  // Formato ISO: YYYY-MM-DD ou YYYY-MM-DD HH:mm ou YYYY-MM-DDTHH:mm
  const isoMatch = value.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?$/);
  if (isoMatch) {
    const formatted = `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}T${isoMatch[4] ?? '23'}:${
      isoMatch[5] ?? '59'
    }`;
    return parseLocalDateTime(formatted) ? formatted : null;
  }

  // Formato brasileiro: DD/MM/YYYY ou DD/MM/YYYY HH:mm
  const brMatch = value.match(/^(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{2}):(\d{2}))?$/);
  if (brMatch) {
    const formatted = `${brMatch[3]}-${brMatch[2]}-${brMatch[1]}T${brMatch[4] ?? '23'}:${
      brMatch[5] ?? '59'
    }`;
    return parseLocalDateTime(formatted) ? formatted : null;
  }

  return null;
}

function detectDelimiter(headerLine: string): string {
  const commaCount = (headerLine.match(/,/g) || []).length;
  const semicolonCount = (headerLine.match(/;/g) || []).length;
  return semicolonCount > commaCount ? ';' : ',';
}

/**
 * Faz o parse de uma linha CSV respeitando aspas duplas.
 */
export function parseCsvLine(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function buildDuplicateSignature(title: string, subject: Subject, dueDate: string): string {
  return `${normalizeText(title)}|${normalizeText(subject)}|${getDateKey(dueDate)}`;
}

function isValidOptionalUrl(url: string): boolean {
  if (!url) return true;
  if (url.startsWith('/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function previewCsvImport(
  csvText: string,
  existingItems: MuralItem[]
): CsvImportPreview {
  const cleanText = csvText.replace(/^\uFEFF/, '').trim();
  if (!cleanText) {
    return {
      rows: [],
      validCount: 0,
      invalidCount: 0,
      duplicateCount: 0,
      missingHeaders: [...REQUIRED_HEADERS],
    };
  }

  const lines = cleanText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length === 0) {
    return {
      rows: [],
      validCount: 0,
      invalidCount: 0,
      duplicateCount: 0,
      missingHeaders: [...REQUIRED_HEADERS],
    };
  }

  const delimiter = detectDelimiter(lines[0]);
  const rawHeaders = parseCsvLine(lines[0], delimiter).map((h) => normalizeText(h));
  const headerIndex = new Map<string, number>();
  rawHeaders.forEach((h, idx) => {
    headerIndex.set(h, idx);
  });

  const missingHeaders = REQUIRED_HEADERS.filter((req) => !headerIndex.has(req));
  if (missingHeaders.length > 0) {
    return {
      rows: [],
      validCount: 0,
      invalidCount: 0,
      duplicateCount: 0,
      missingHeaders: [...missingHeaders],
    };
  }

  const existingSignatures = new Set(
    existingItems.map((item) => buildDuplicateSignature(item.title, item.subject, item.dueDate))
  );
  const seenInFile = new Set<string>();

  const rows: CsvPreviewRow[] = [];
  let validCount = 0;
  let invalidCount = 0;
  let duplicateCount = 0;

  for (let i = 1; i < lines.length; i += 1) {
    const cells = parseCsvLine(lines[i], delimiter);
    const getCell = (key: string) => {
      const idx = headerIndex.get(key);
      return idx !== undefined && idx < cells.length ? cells[idx].trim() : '';
    };

    const raw = {
      titulo: getCell('titulo'),
      disciplina: getCell('disciplina'),
      tipo: getCell('tipo'),
      data: getCell('data'),
      origem: getCell('origem'),
      material_url: getCell('material_url'),
      descricao: getCell('descricao'),
    };

    const reasons: string[] = [];

    if (!raw.titulo || raw.titulo.length < 3) {
      reasons.push('Título obrigatório (mínimo 3 caracteres).');
    } else if (raw.titulo.length > 160) {
      reasons.push('Título excede o limite de 160 caracteres.');
    }

    const matchedSubject = SUBJECT_LOOKUP[normalizeText(raw.disciplina)];
    if (!matchedSubject) {
      reasons.push(`Disciplina inválida ("${raw.disciplina || 'vazio'}"). Use: ${SUBJECTS.join(', ')}.`);
    }

    const matchedType = TYPE_LOOKUP[normalizeText(raw.tipo)];
    if (!matchedType) {
      reasons.push(`Tipo inválido ("${raw.tipo || 'vazio'}"). Use: ${ITEM_TYPES.join(', ')}.`);
    }

    const normalizedDate = normalizeCsvDate(raw.data);
    if (!normalizedDate) {
      reasons.push('Data inválida. Use AAAA-MM-DD HH:mm ou DD/MM/AAAA.');
    }

    if (!raw.origem || raw.origem.length < 2) {
      reasons.push('Origem obrigatória (ex.: E-mail do professor, Planilha da turma).');
    }

    if (raw.material_url && !isValidOptionalUrl(raw.material_url)) {
      reasons.push('Link do material deve começar com https://, http:// ou /.');
    }

    if (reasons.length > 0) {
      invalidCount += 1;
      rows.push({
        lineNumber: i + 1,
        raw,
        status: 'invalid',
        reasons,
      });
      continue;
    }

    const draft: MuralItemDraft = {
      title: raw.titulo,
      subject: matchedSubject,
      type: matchedType,
      dueDate: normalizedDate!,
      origin: raw.origem,
      materialUrl: raw.material_url || undefined,
      materialLabel: raw.material_url ? `Material — ${raw.titulo}` : undefined,
      description: raw.descricao || undefined,
    };

    const signature = buildDuplicateSignature(draft.title, draft.subject, draft.dueDate);
    if (existingSignatures.has(signature)) {
      duplicateCount += 1;
      rows.push({
        lineNumber: i + 1,
        raw,
        parsed: draft,
        status: 'duplicate',
        reasons: ['Registro repetido: já existe no mural com mesmo título, disciplina e data.'],
      });
      continue;
    }

    if (seenInFile.has(signature)) {
      duplicateCount += 1;
      rows.push({
        lineNumber: i + 1,
        raw,
        parsed: draft,
        status: 'duplicate',
        reasons: ['Linha duplicada dentro da própria planilha importada.'],
      });
      continue;
    }

    seenInFile.add(signature);
    validCount += 1;
    rows.push({
      lineNumber: i + 1,
      raw,
      parsed: draft,
      status: 'valid',
      reasons: [],
    });
  }

  return {
    rows,
    validCount,
    invalidCount,
    duplicateCount,
    missingHeaders: [],
  };
}

/**
 * Gera o texto de um CSV modelo pronto para baixar ou testar a validação.
 */
export function buildSampleCsvContent(referenceDate: Date = new Date()): string {
  const formatOffsetDate = (days: number, time: string) => {
    const d = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth(),
      referenceDate.getDate() + days
    );
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${time}`;
  };

  return [
    'titulo,disciplina,tipo,data,origem,material_url,descricao',
    `Lista 5 — Planos e Distâncias,Geometria Analítica,atividade,${formatOffsetDate(7, '23:59')},Planilha da turma,/materiais/lista-04-geometria-analitica.html,Exercícios selecionados do capítulo 5.`,
    `Seminário Curto — História da Computação,ICC,atividade,${formatOffsetDate(10, '18:00')},E-mail do professor,/materiais/slides-icc-arquitetura.html,Apresentação de 5 minutos em dupla.`,
    `Aviso de revisão de matrizes antes da prova,Álgebra Linear,aviso,${formatOffsetDate(3, '16:00')},Grupo da turma,,Revisão aberta com monitor na Sala B-201.`,
  ].join('\n');
}

/**
 * Gera um CSV de teste que contém propositalmente linhas válidas, repetidas e inválidas
 * para demonstrar a prévia com validação.
 */
export function buildValidationDemoCsv(
  existingItems: MuralItem[],
  referenceDate: Date = new Date()
): string {
  const existingFirst = existingItems[0];
  const formatOffsetDate = (days: number, time: string) => {
    const d = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth(),
      referenceDate.getDate() + days
    );
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${time}`;
  };

  const duplicateDate = existingFirst
    ? existingFirst.dueDate.replace('T', ' ')
    : formatOffsetDate(1, '23:59');
  const duplicateTitle = existingFirst
    ? existingFirst.title
    : 'Lab 03 — Ponteiros e Passagem por Referência';
  const duplicateSubject = existingFirst ? existingFirst.subject : 'Programação em C';

  return [
    'titulo,disciplina,tipo,data,origem,material_url,descricao',
    `Lista 5 — Planos e Distâncias,Geometria Analítica,atividade,${formatOffsetDate(7, '23:59')},Planilha da turma,/materiais/lista-04-geometria-analitica.html,Entrega individual em PDF.`,
    `${duplicateTitle},${duplicateSubject},atividade,${duplicateDate},Planilha da turma,,Linha repetida em relação ao mural atual.`,
    `Entrega sem disciplina válida,Física Quântica,atividade,${formatOffsetDate(5, '18:00')},E-mail do professor,,Exemplo de disciplina fora da turma piloto.`,
    `Exercício com data quebrada,Cálculo,atividade,32/13/2026,Aviso em sala,,Exemplo de data inválida.`,
    `Seminário Curto — História da Computação,ICC,atividade,${formatOffsetDate(10, '18:00')},E-mail do professor,/materiais/slides-icc-arquitetura.html,Apresentação em dupla.`,
  ].join('\n');
}
