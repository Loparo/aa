import { ExternalLink, Pencil } from 'lucide-react';
import { MuralItem } from '../types/muralia';
import {
  formatExactDateTime,
  formatUpdatedAt,
  getDeadlineUrgency,
} from '../utils/dateUtils';

interface DeliverableRowProps {
  item: MuralItem;
  now: Date;
  canEdit?: boolean;
  onEdit?: (item: MuralItem) => void;
  showDescription?: boolean;
}

const TYPE_LABEL: Record<MuralItem['type'], string> = {
  atividade: 'Entrega',
  prova: 'Prova',
  aviso: 'Aviso',
  material: 'Material',
};

export function DeliverableRow({
  item,
  now,
  canEdit = false,
  onEdit,
  showDescription = false,
}: DeliverableRowProps) {
  const urgency = getDeadlineUrgency(item.dueDate, now);
  const isDeadlineItem = item.type === 'atividade' || item.type === 'prova';

  const urgencyClass =
    urgency.tone === 'overdue'
      ? 'bg-[#FEE2E2] text-[#991B1B] border border-[#F8B4B4]'
      : urgency.tone === 'urgent'
        ? 'bg-[#FEF3C7] text-[#92400E] border border-[#F2CC7E]'
        : urgency.tone === 'soon'
          ? 'text-[#92400E] font-semibold'
          : 'text-[#525B66]';

  const isHighlightedUrgency = urgency.tone === 'urgent' || urgency.tone === 'overdue';

  return (
    <article className="py-4 first:pt-2 last:pb-2 border-b border-[#E5DFD3] last:border-b-0">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 sm:gap-6">
        {/* Coluna principal: título, metadados limpos e link do material */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs text-[#525B66]">
            <span className="font-semibold text-[#1B437A]">{item.subject}</span>
            <span aria-hidden="true">·</span>
            <span>{TYPE_LABEL[item.type]}</span>
            <span aria-hidden="true">·</span>
            <span>Origem: {item.origin}</span>
          </div>

          <h3 className="mt-1 text-base font-semibold text-[#1C2026] leading-snug">
            {item.title}
          </h3>

          {showDescription && item.description && (
            <p className="mt-1 text-sm text-[#525B66] leading-relaxed">{item.description}</p>
          )}

          {item.roomChange && (
            <p className="mt-1.5 text-xs sm:text-sm text-[#92400E] font-medium">
              Troca de sala: {item.roomChange.fromRoom} → {item.roomChange.toRoom}
            </p>
          )}

          <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
            {item.materialUrl ? (
              <a
                href={item.materialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-semibold text-[#1B437A] hover:underline py-1 min-h-[36px]"
              >
                <span>{item.materialLabel || 'Abrir material'}</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </a>
            ) : (
              <span className="text-[#525B66]">Sem material anexado</span>
            )}

            <span className="text-[#525B66] tabular-nums">
              Atualizado em {formatUpdatedAt(item.updatedAt)}
            </span>

            {canEdit && onEdit && (
              <button
                type="button"
                onClick={() => onEdit(item)}
                aria-label={`Editar "${item.title}"`}
                className="inline-flex items-center gap-1 font-medium text-[#1B437A] hover:underline cursor-pointer py-1 min-h-[36px]"
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                Editar
              </button>
            )}
          </div>
        </div>

        {/* Coluna de prazo alinhada à direita no desktop */}
        <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-1.5 shrink-0 sm:text-right pt-0.5">
          <time
            dateTime={item.dueDate}
            className="font-mono text-xs sm:text-sm font-medium text-[#1C2026] tabular-nums whitespace-nowrap"
          >
            {formatExactDateTime(item.dueDate)}
          </time>

          {isDeadlineItem && (
            <span
              className={`text-xs whitespace-nowrap ${
                isHighlightedUrgency ? `px-2 py-0.5 rounded font-semibold ${urgencyClass}` : urgencyClass
              }`}
            >
              {urgency.label}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
