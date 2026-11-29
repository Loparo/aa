import { ExternalLink } from 'lucide-react';
import { MuralItem, Subject } from '../types/muralia';
import {
  formatCalendarDayHeading,
  getDeadlineUrgency,
  parseLocalDateTime,
  pad2,
} from '../utils/dateUtils';
import { filterMuralItems, groupItemsByDay } from '../utils/filters';
import { FilterBar } from './FilterBar';

interface CalendarViewProps {
  items: MuralItem[];
  now: Date;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  subjectFilter: Subject | 'todas';
  onSubjectChange: (subject: Subject | 'todas') => void;
}

const TYPE_LABEL: Record<MuralItem['type'], string> = {
  atividade: 'Entrega',
  prova: 'Prova',
  aviso: 'Aviso',
  material: 'Material',
};

export function CalendarView({
  items,
  now,
  searchQuery,
  onSearchChange,
  subjectFilter,
  onSubjectChange,
}: CalendarViewProps) {
  const filtered = filterMuralItems(items, searchQuery, subjectFilter);
  const dayGroups = groupItemsByDay(filtered);

  return (
    <section
      aria-labelledby="calendario-heading"
      className="bg-white border border-[#E5DFD3] rounded-lg p-5 sm:p-6 space-y-5"
    >
      <div className="pb-4 border-b border-[#E5DFD3]">
        <h1 id="calendario-heading" className="text-2xl sm:text-[28px] font-bold text-[#1C2026]">
          Calendário por dia
        </h1>
        <p className="text-sm text-[#525B66] mt-1">
          Agenda cronológica reunindo entregas, provas, avisos e materiais publicados.
        </p>
      </div>

      <FilterBar
        searchQuery={searchQuery}
        onSearchChange={onSearchChange}
        subjectFilter={subjectFilter}
        onSubjectChange={onSubjectChange}
        resultCount={filtered.length}
        searchPlaceholder="Buscar evento na agenda por título..."
      />

      {dayGroups.length === 0 ? (
        <div className="py-10 text-center text-sm text-[#525B66]">
          Nenhum compromisso encontrado para os filtros selecionados.
        </div>
      ) : (
        <div className="divide-y divide-[#E5DFD3]">
          {dayGroups.map((group) => (
            <div key={group.dateKey} className="py-5 first:pt-2 last:pb-1">
              <h2 className="font-sans text-sm font-bold text-[#1B437A] pb-2">
                {formatCalendarDayHeading(group.dateKey, now)}
              </h2>

              <ul className="space-y-3 mt-1">
                {group.items.map((item) => {
                  const dt = parseLocalDateTime(item.dueDate);
                  const hourLabel = dt ? `${pad2(dt.getHours())}:${pad2(dt.getMinutes())}` : '--:--';
                  const urgency = getDeadlineUrgency(item.dueDate, now);
                  const showUrgent =
                    (item.type === 'atividade' || item.type === 'prova') &&
                    (urgency.tone === 'urgent' || urgency.tone === 'overdue');

                  return (
                    <li
                      key={item.id}
                      className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1.5 sm:gap-6 py-2 px-3 rounded-md bg-[#FAF8F4] border border-[#E5DFD3]"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4 min-w-0">
                        <span className="font-mono text-xs font-medium text-[#525B66] tabular-nums shrink-0">
                          {hourLabel}
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#525B66]">
                            <span className="font-semibold text-[#1B437A]">{item.subject}</span>
                            <span aria-hidden="true">·</span>
                            <span>{TYPE_LABEL[item.type]}</span>
                            <span aria-hidden="true">·</span>
                            <span>{item.origin}</span>
                          </div>
                          <p className="text-sm font-semibold text-[#1C2026] mt-0.5">
                            {item.title}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {showUrgent && (
                          <span className="text-xs font-semibold text-[#92400E] bg-[#FEF3C7] border border-[#F2CC7E] px-2 py-0.5 rounded whitespace-nowrap">
                            {urgency.label}
                          </span>
                        )}
                        {item.materialUrl && (
                          <a
                            href={item.materialUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#1B437A] hover:underline whitespace-nowrap py-1"
                          >
                            Material
                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
