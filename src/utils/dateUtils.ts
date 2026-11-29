import {
  MuralItem,
  NextClassResult,
  ScheduleSlot,
  UrgencyInfo,
} from '../types/muralia';

const SHORT_MONTHS_PT = [
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
];

const WEEKDAYS_LONG_PT = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
];

const WEEKDAYS_SHORT_PT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * Interpreta uma string ISO local (YYYY-MM-DD ou YYYY-MM-DDTHH:mm) sem deslocar o fuso horário.
 */
export function parseLocalDateTime(value: string): Date | null {
  if (!value || typeof value !== 'string') return null;
  const trimmed = value.trim();
  const match = trimmed.match(
    /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?$/
  );
  if (!match) {
    const parsed = new Date(trimmed);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = match[4] !== undefined ? Number(match[4]) : 23;
  const minute = match[5] !== undefined ? Number(match[5]) : 59;
  const second = match[6] !== undefined ? Number(match[6]) : 0;

  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59) {
    return null;
  }

  const date = new Date(year, month - 1, day, hour, minute, second, 0);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

export function toLocalDateTimeInputValue(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}T${pad2(
    date.getHours()
  )}:${pad2(date.getMinutes())}`;
}

export function getDateKey(value: string | Date): string {
  const date = typeof value === 'string' ? parseLocalDateTime(value) : value;
  if (!date) return '';
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function addDaysWithTime(
  baseDate: Date,
  offsetDays: number,
  hour: number,
  minute: number
): string {
  const result = new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate() + offsetDays,
    hour,
    minute,
    0,
    0
  );
  return toLocalDateTimeInputValue(result);
}

/**
 * Formata data exata legível em português do Brasil: ex. "Qui, 26 nov · 23:59".
 */
export function formatExactDateTime(isoValue: string): string {
  const date = parseLocalDateTime(isoValue);
  if (!date) return isoValue;
  const weekday = WEEKDAYS_SHORT_PT[date.getDay()];
  const day = pad2(date.getDate());
  const month = SHORT_MONTHS_PT[date.getMonth()];
  const time = `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
  return `${weekday}, ${day} ${month} · ${time}`;
}

/**
 * Formata cabeçalho de dia para o Calendário (agenda por dia): ex. "Quinta-feira, 26 de nov".
 */
export function formatCalendarDayHeading(dateKey: string, now: Date = new Date()): string {
  const date = parseLocalDateTime(`${dateKey}T12:00`);
  if (!date) return dateKey;
  const todayKey = getDateKey(now);
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const tomorrowKey = getDateKey(tomorrow);

  const base = `${WEEKDAYS_LONG_PT[date.getDay()]}, ${pad2(date.getDate())} de ${
    SHORT_MONTHS_PT[date.getMonth()]
  }`;

  if (dateKey === todayKey) return `Hoje — ${base}`;
  if (dateKey === tomorrowKey) return `Amanhã — ${base}`;
  return base;
}

/**
 * Formata timestamp de última atualização: ex. "25 nov às 08:30".
 */
export function formatUpdatedAt(isoValue: string): string {
  const date = parseLocalDateTime(isoValue);
  if (!date) return 'agora';
  return `${pad2(date.getDate())} ${SHORT_MONTHS_PT[date.getMonth()]} às ${pad2(
    date.getHours()
  )}:${pad2(date.getMinutes())}`;
}

/**
 * Calcula indicação relativa de urgência ("vence hoje", "vence amanhã", "em 3 dias", "venceu há 1 dia").
 */
export function getDeadlineUrgency(dueDateIso: string, now: Date = new Date()): UrgencyInfo {
  const due = parseLocalDateTime(dueDateIso);
  if (!due) {
    return { label: 'data a confirmar', tone: 'normal', daysDiff: 999 };
  }

  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfDueDay = new Date(due.getFullYear(), due.getMonth(), due.getDate());
  const msPerDay = 24 * 60 * 60 * 1000;
  const daysDiff = Math.round((startOfDueDay.getTime() - startOfToday.getTime()) / msPerDay);

  if (daysDiff < 0) {
    const absDays = Math.abs(daysDiff);
    return {
      label: absDays === 1 ? 'venceu ontem' : `atrasada há ${absDays} dias`,
      tone: 'overdue',
      daysDiff,
    };
  }

  if (daysDiff === 0) {
    if (due.getTime() < now.getTime()) {
      return { label: 'prazo encerrado hoje', tone: 'overdue', daysDiff: 0 };
    }
    return { label: 'vence hoje', tone: 'urgent', daysDiff: 0 };
  }

  if (daysDiff === 1) {
    return { label: 'vence amanhã', tone: 'urgent', daysDiff: 1 };
  }

  if (daysDiff <= 3) {
    return { label: `em ${daysDiff} dias`, tone: 'soon', daysDiff };
  }

  return { label: `em ${daysDiff} dias`, tone: 'normal', daysDiff };
}

/**
 * Ordena itens cronologicamente pelo prazo (mais próximo primeiro).
 */
export function sortItemsByDueDate(items: MuralItem[]): MuralItem[] {
  return [...items].sort((a, b) => {
    const timeA = parseLocalDateTime(a.dueDate)?.getTime() ?? Number.MAX_SAFE_INTEGER;
    const timeB = parseLocalDateTime(b.dueDate)?.getTime() ?? Number.MAX_SAFE_INTEGER;
    if (timeA !== timeB) return timeA - timeB;
    return a.title.localeCompare(b.title, 'pt-BR');
  });
}

function parseTimeToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

/**
 * Encontra a aula em andamento ou a próxima aula futura na grade semanal da turma.
 */
export function findNextClass(
  schedule: ScheduleSlot[],
  now: Date = new Date()
): NextClassResult | null {
  if (schedule.length === 0) return null;

  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  for (let offset = 0; offset < 7; offset += 1) {
    const candidateDate = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + offset,
      0,
      0,
      0,
      0
    );
    const dayOfWeek = candidateDate.getDay();
    if (dayOfWeek === 0 || dayOfWeek === 6) continue;

    const daySlots = schedule
      .filter((slot) => slot.dayOfWeek === dayOfWeek)
      .sort((a, b) => parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime));

    for (const slot of daySlots) {
      const startMin = parseTimeToMinutes(slot.startTime);
      const endMin = parseTimeToMinutes(slot.endTime);

      if (offset === 0) {
        if (currentMinutes >= startMin && currentMinutes < endMin) {
          return {
            slot,
            date: candidateDate,
            dayLabel: 'Agora',
            isToday: true,
            isOngoing: true,
            hasRoomChange: Boolean(slot.originalRoom),
          };
        }
        if (currentMinutes < startMin) {
          return {
            slot,
            date: candidateDate,
            dayLabel: 'Hoje',
            isToday: true,
            isOngoing: false,
            hasRoomChange: Boolean(slot.originalRoom),
          };
        }
      } else {
        const label =
          offset === 1
            ? `Amanhã (${WEEKDAYS_SHORT_PT[dayOfWeek]})`
            : `${WEEKDAYS_LONG_PT[dayOfWeek]}, ${pad2(candidateDate.getDate())} ${
                SHORT_MONTHS_PT[candidateDate.getMonth()]
              }`;

        return {
          slot,
          date: candidateDate,
          dayLabel: label,
          isToday: false,
          isOngoing: false,
          hasRoomChange: Boolean(slot.originalRoom),
        };
      }
    }
  }

  return null;
}

export function getTodaySchedule(
  schedule: ScheduleSlot[],
  now: Date = new Date()
): { dayLabel: string; slots: ScheduleSlot[] } {
  const day = now.getDay();
  const targetDay: 1 | 2 | 3 | 4 | 5 =
    day >= 1 && day <= 5 ? (day as 1 | 2 | 3 | 4 | 5) : 1;

  const slots = schedule
    .filter((slot) => slot.dayOfWeek === targetDay)
    .sort((a, b) => parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime));

  const dayLabel =
    day >= 1 && day <= 5
      ? `Hoje (${WEEKDAYS_LONG_PT[day]})`
      : 'Próximo dia letivo (Segunda-feira)';

  return { dayLabel, slots };
}

export function getWeekdayName(dayOfWeek: 1 | 2 | 3 | 4 | 5): string {
  return WEEKDAYS_LONG_PT[dayOfWeek];
}
