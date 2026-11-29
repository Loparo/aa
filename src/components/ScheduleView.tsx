import { SUBJECTS, ScheduleSlot, Subject } from '../types/muralia';
import { getWeekdayName } from '../utils/dateUtils';

interface ScheduleViewProps {
  schedule: ScheduleSlot[];
  now: Date;
  subjectFilter: Subject | 'todas';
  onSubjectChange: (subject: Subject | 'todas') => void;
}

const WEEKDAYS: (1 | 2 | 3 | 4 | 5)[] = [1, 2, 3, 4, 5];

export function ScheduleView({
  schedule,
  now,
  subjectFilter,
  onSubjectChange,
}: ScheduleViewProps) {
  const todayDayOfWeek = now.getDay();

  return (
    <section
      aria-labelledby="grade-heading"
      className="bg-white border border-[#E5DFD3] rounded-lg p-5 sm:p-6 space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#E5DFD3]">
        <div>
          <h1 id="grade-heading" className="text-2xl sm:text-[28px] font-bold text-[#1C2026]">
            Grade de horários
          </h1>
          <p className="text-sm text-[#525B66] mt-1">
            Aulas regulares de segunda a sexta-feira, com destaque para alterações temporárias de sala.
          </p>
        </div>

        <div className="shrink-0">
          <label htmlFor="schedule-subject-filter" className="sr-only">
            Filtrar grade por disciplina
          </label>
          <select
            id="schedule-subject-filter"
            value={subjectFilter}
            onChange={(e) => onSubjectChange(e.target.value as Subject | 'todas')}
            className="w-full sm:w-52 min-h-[44px] px-3 py-2 bg-white border border-[#E5DFD3] rounded-md text-sm text-[#1C2026] focus:border-[#1B437A] cursor-pointer"
          >
            <option value="todas">Todas as disciplinas</option>
            {SUBJECTS.map((subj) => (
              <option key={subj} value={subj}>
                {subj}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="divide-y divide-[#E5DFD3]">
        {WEEKDAYS.map((day) => {
          const slots = schedule
            .filter(
              (slot) =>
                slot.dayOfWeek === day &&
                (subjectFilter === 'todas' || slot.subject === subjectFilter)
            )
            .sort((a, b) => a.startTime.localeCompare(b.startTime));

          if (slots.length === 0) return null;
          const isToday = todayDayOfWeek === day;

          return (
            <div key={day} className="py-5 first:pt-1 last:pb-1">
              <div className="flex items-baseline gap-2 mb-3">
                <h2 className="font-sans text-base font-bold text-[#1C2026]">
                  {getWeekdayName(day)}
                </h2>
                {isToday && (
                  <span className="text-xs font-semibold text-[#1B437A]">Hoje</span>
                )}
              </div>

              <div className="space-y-3">
                {slots.map((slot) => (
                  <div
                    key={slot.id}
                    className={`p-3.5 rounded-md border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                      slot.originalRoom
                        ? 'bg-[#FEF3C7]/60 border-[#F2CC7E]'
                        : 'bg-[#FAF8F4] border-[#E5DFD3]'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-5 min-w-0">
                      <span className="font-mono text-sm font-medium text-[#1B437A] tabular-nums shrink-0">
                        {slot.startTime}–{slot.endTime}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm sm:text-base font-semibold text-[#1C2026]">
                          {slot.subject}
                        </p>
                        <p className="text-xs text-[#525B66]">{slot.professor}</p>
                      </div>
                    </div>

                    <div className="sm:text-right shrink-0">
                      <p className="text-sm font-semibold text-[#1C2026]">{slot.room}</p>
                      {slot.originalRoom && (
                        <p className="text-xs font-medium text-[#92400E] mt-0.5">
                          Troca de sala · antes: <span className="line-through">{slot.originalRoom}</span>
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
