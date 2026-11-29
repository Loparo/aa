import { ArrowRight, Clock, MapPin } from 'lucide-react';
import { NextClassResult } from '../types/muralia';

interface NextClassCardProps {
  nextClass: NextClassResult | null;
  onViewSchedule: () => void;
}

export function NextClassCard({ nextClass, onViewSchedule }: NextClassCardProps) {
  if (!nextClass) {
    return (
      <section
        aria-labelledby="proxima-aula-heading"
        className="bg-white border border-[#E5DFD3] rounded-lg p-5 sm:p-6"
      >
        <p className="text-xs font-medium text-[#525B66]">Próxima aula</p>
        <h2 id="proxima-aula-heading" className="text-xl font-semibold text-[#1C2026] mt-1">
          Nenhuma aula cadastrada na grade
        </h2>
      </section>
    );
  }

  const { slot, dayLabel, isOngoing, hasRoomChange } = nextClass;

  return (
    <section
      aria-labelledby="proxima-aula-heading"
      className="bg-white border border-[#E5DFD3] rounded-lg p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-xs font-semibold text-[#1B437A]">
          {isOngoing ? 'Aula em andamento' : 'Próxima aula'}
        </p>
        <button
          type="button"
          onClick={onViewSchedule}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#1B437A] hover:underline cursor-pointer py-1"
        >
          Ver grade completa
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-1.5 flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4">
        <div className="min-w-0">
          <h1
            id="proxima-aula-heading"
            className="text-xl sm:text-[28px] font-bold tracking-tight text-[#1C2026] leading-tight"
          >
            {slot.subject}
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm text-[#525B66]">{slot.professor}</p>
        </div>

        <div className="flex flex-col sm:items-end gap-1 shrink-0">
          <div className="inline-flex items-center gap-2 text-sm sm:text-base font-medium text-[#1C2026]">
            <Clock className="w-4 h-4 text-[#1B437A] shrink-0" aria-hidden="true" />
            <span>{dayLabel}</span>
            <span aria-hidden="true" className="text-[#D2C9B8]">
              ·
            </span>
            <span className="font-mono tabular-nums">
              {slot.startTime}–{slot.endTime}
            </span>
          </div>

          <div className="inline-flex items-center gap-2 text-sm sm:text-base font-semibold text-[#1B437A]">
            <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{slot.room}</span>
          </div>
        </div>
      </div>

      {hasRoomChange && (
        <div className="mt-3 text-xs sm:text-sm bg-[#FEF3C7] text-[#92400E] px-3 py-2 rounded-md border border-[#F2CC7E]">
          <strong className="font-semibold">Troca de sala:</strong>{' '}
          <span className="line-through">{slot.originalRoom}</span> →{' '}
          <strong className="font-semibold">{slot.room}</strong>.
          {slot.roomChangeNote && (
            <span className="hidden sm:inline ml-1">{slot.roomChangeNote}</span>
          )}
        </div>
      )}
    </section>
  );
}
