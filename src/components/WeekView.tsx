import { ArrowRight } from 'lucide-react';
import {
  CanvasSection,
  MuralItem,
  NextClassResult,
  ScheduleSlot,
  Subject,
} from '../types/muralia';
import {
  formatExactDateTime,
  formatUpdatedAt,
  getTodaySchedule,
  sortItemsByDueDate,
} from '../utils/dateUtils';
import { filterMuralItems } from '../utils/filters';
import { NextClassCard } from './NextClassCard';
import { DeliverableRow } from './DeliverableRow';
import { FilterBar } from './FilterBar';

interface WeekViewProps {
  items: MuralItem[];
  schedule: ScheduleSlot[];
  nextClass: NextClassResult | null;
  now: Date;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  subjectFilter: Subject | 'todas';
  onSubjectChange: (subject: Subject | 'todas') => void;
  canEdit: boolean;
  onEditItem: (item: MuralItem) => void;
  onNavigate: (section: CanvasSection) => void;
}

export function WeekView({
  items,
  schedule,
  nextClass,
  now,
  searchQuery,
  onSearchChange,
  subjectFilter,
  onSubjectChange,
  canEdit,
  onEditItem,
  onNavigate,
}: WeekViewProps) {
  const allDeliverables = sortItemsByDueDate(
    items.filter((item) => item.type === 'atividade' || item.type === 'prova')
  );
  const filteredDeliverables = filterMuralItems(allDeliverables, searchQuery, subjectFilter);

  const recentNotices = sortItemsByDueDate(
    items.filter((item) => item.type === 'aviso')
  ).slice(0, 4);

  const todaySchedule = getTodaySchedule(schedule, now);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_336px] gap-6 lg:gap-10 items-start">
      {/* Coluna principal: Próxima aula + Próximas entregas (aparecem primeiro no celular) */}
      <div className="space-y-5 sm:space-y-8 min-w-0">
        <NextClassCard
          nextClass={nextClass}
          onViewSchedule={() => onNavigate('grade')}
        />

        <section
          aria-labelledby="proximas-entregas-heading"
          className="bg-white border border-[#E5DFD3] rounded-lg p-4 sm:p-6"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 sm:pb-4 border-b border-[#E5DFD3]">
            <div>
              <h2
                id="proximas-entregas-heading"
                className="text-xl sm:text-2xl font-bold text-[#1C2026]"
              >
                Próximas entregas
              </h2>
              <p className="text-xs sm:text-sm text-[#525B66] mt-0.5">
                Ordenadas pelo prazo de todas as disciplinas
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('atividades')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1B437A] hover:underline cursor-pointer py-1"
            >
              Ver todas
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="py-3 sm:py-4 border-b border-[#E5DFD3]">
            <FilterBar
              searchQuery={searchQuery}
              onSearchChange={onSearchChange}
              subjectFilter={subjectFilter}
              onSubjectChange={onSubjectChange}
              resultCount={filteredDeliverables.length}
              searchPlaceholder="Buscar por título..."
            />
          </div>

          {filteredDeliverables.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              {allDeliverables.length === 0 ? (
                <>
                  <p className="text-sm font-medium text-[#1C2026]">
                    Nenhuma entrega publicada no banco da turma ainda.
                  </p>
                  <p className="text-xs sm:text-sm text-[#525B66] max-w-md mx-auto">
                    O representante autorizado pode entrar com Google na Área do representante para
                    carregar os 15 exemplos iniciais ou cadastrar a primeira atividade.
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('representante')}
                    className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium bg-[#1B437A] text-white hover:bg-[#14325C] rounded-md transition-colors cursor-pointer min-h-[44px]"
                  >
                    Abrir Área do representante
                  </button>
                </>
              ) : (
                <>
                  <p className="text-sm font-medium text-[#1C2026]">
                    Nenhuma entrega encontrada para esse filtro.
                  </p>
                  <p className="text-xs text-[#525B66]">
                    Limpe a busca ou troque a disciplina para ver todos os prazos da turma.
                  </p>
                </>
              )}
            </div>
          ) : (
            <div data-testid="week-deliverables-list" className="pt-2">
              {filteredDeliverables.map((item) => (
                <DeliverableRow
                  key={item.id}
                  item={item}
                  now={now}
                  canEdit={canEdit}
                  onEdit={onEditItem}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Coluna lateral no desktop (abaixo das entregas no celular): Grade do dia + Avisos recentes */}
      <aside aria-label="Resumo lateral da semana" className="space-y-6 min-w-0">
        {/* Grade de hoje */}
        <section
          aria-labelledby="grade-hoje-heading"
          className="bg-white border border-[#E5DFD3] rounded-lg p-5"
        >
          <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-[#E5DFD3]">
            <div>
              <h2 id="grade-hoje-heading" className="text-lg font-bold text-[#1C2026]">
                Grade do dia
              </h2>
              <p className="text-xs text-[#525B66] mt-0.5">{todaySchedule.dayLabel}</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('grade')}
              className="text-xs font-medium text-[#1B437A] hover:underline cursor-pointer min-h-[36px] flex items-center"
            >
              Semana toda
            </button>
          </div>

          <ul className="divide-y divide-[#E5DFD3] mt-1">
            {todaySchedule.slots.map((slot) => (
              <li key={slot.id} className="py-3 first:pt-2 last:pb-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-mono text-xs font-medium text-[#1B437A] tabular-nums">
                    {slot.startTime}–{slot.endTime}
                  </span>
                  <span className="text-xs text-[#525B66] truncate">{slot.room}</span>
                </div>
                <p className="text-sm font-semibold text-[#1C2026] mt-0.5">{slot.subject}</p>
                {slot.originalRoom && (
                  <p className="text-xs text-[#92400E] font-medium mt-1">
                    Troca de sala (antes: {slot.originalRoom})
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>

        {/* Avisos recentes */}
        <section
          aria-labelledby="avisos-recentes-heading"
          className="bg-white border border-[#E5DFD3] rounded-lg p-5"
        >
          <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-[#E5DFD3]">
            <h2 id="avisos-recentes-heading" className="text-lg font-bold text-[#1C2026]">
              Avisos recentes
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('avisos')}
              className="text-xs font-medium text-[#1B437A] hover:underline cursor-pointer min-h-[36px] flex items-center"
            >
              Ver mural
            </button>
          </div>

          {recentNotices.length === 0 ? (
            <p className="py-6 text-xs text-[#525B66]">Nenhum aviso publicado ainda.</p>
          ) : (
            <ul className="divide-y divide-[#E5DFD3] mt-1">
              {recentNotices.map((notice) => (
                <li key={notice.id} className="py-3 first:pt-2 last:pb-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-x-1.5 text-xs text-[#525B66]">
                    <span className="font-semibold text-[#1B437A]">{notice.subject}</span>
                    <span aria-hidden="true">·</span>
                    <span>{notice.origin}</span>
                  </div>
                  <p className="text-sm font-medium text-[#1C2026] leading-snug">
                    {notice.title}
                  </p>
                  {notice.roomChange && (
                    <p className="text-xs font-semibold text-[#92400E] bg-[#FEF3C7] border border-[#F2CC7E] px-2 py-1 rounded">
                      Sala alterada: {notice.roomChange.fromRoom} → {notice.roomChange.toRoom}
                    </p>
                  )}
                  <p className="text-xs text-[#525B66] font-mono tabular-nums">
                    {formatExactDateTime(notice.dueDate)} · Atualizado em{' '}
                    {formatUpdatedAt(notice.updatedAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </aside>
    </div>
  );
}
