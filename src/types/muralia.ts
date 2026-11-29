export const SUBJECTS = [
  'Cálculo',
  'Geometria Analítica',
  'Programação em C',
  'Álgebra Linear',
  'ICC',
] as const;

export type Subject = (typeof SUBJECTS)[number];

export const ITEM_TYPES = ['atividade', 'prova', 'aviso', 'material'] as const;

export type ItemType = (typeof ITEM_TYPES)[number];

export type CanvasSection =
  | 'semana'
  | 'avisos'
  | 'atividades'
  | 'materiais'
  | 'grade'
  | 'calendario'
  | 'representante';

export interface RoomChangeInfo {
  fromRoom: string;
  toRoom: string;
  scheduleSlotId?: string;
}

export interface MuralItem {
  id: string;
  title: string;
  subject: Subject;
  type: ItemType;
  /** Data e hora fixas no formato ISO local (YYYY-MM-DDTHH:mm). Nunca recalculadas após salvas. */
  dueDate: string;
  origin: string;
  materialUrl?: string;
  materialLabel?: string;
  description?: string;
  roomChange?: RoomChangeInfo;
  /** Timestamp ISO da última atualização registrada. */
  updatedAt: string;
  updatedBy?: string;
}

export interface MuralItemDraft {
  title: string;
  subject: Subject;
  type: ItemType;
  dueDate: string;
  origin: string;
  materialUrl?: string;
  materialLabel?: string;
  description?: string;
}

export interface ScheduleSlot {
  id: string;
  /** 1 = Segunda, 2 = Terça, 3 = Quarta, 4 = Quinta, 5 = Sexta */
  dayOfWeek: 1 | 2 | 3 | 4 | 5;
  startTime: string;
  endTime: string;
  subject: Subject;
  professor: string;
  room: string;
  originalRoom?: string;
  roomChangeNote?: string;
}

export interface NextClassResult {
  slot: ScheduleSlot;
  date: Date;
  dayLabel: string;
  isToday: boolean;
  isOngoing: boolean;
  hasRoomChange: boolean;
}

export type UrgencyTone = 'overdue' | 'urgent' | 'soon' | 'normal';

export interface UrgencyInfo {
  label: string;
  tone: UrgencyTone;
  daysDiff: number;
}

export interface CsvPreviewRow {
  lineNumber: number;
  raw: {
    titulo: string;
    disciplina: string;
    tipo: string;
    data: string;
    origem: string;
    material_url: string;
    descricao: string;
  };
  parsed?: MuralItemDraft;
  status: 'valid' | 'invalid' | 'duplicate';
  reasons: string[];
}

export interface CsvImportPreview {
  rows: CsvPreviewRow[];
  validCount: number;
  invalidCount: number;
  duplicateCount: number;
  missingHeaders: string[];
}
