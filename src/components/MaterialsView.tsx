import { ExternalLink, FileText } from 'lucide-react';
import { MuralItem, Subject } from '../types/muralia';
import { formatUpdatedAt, sortItemsByDueDate } from '../utils/dateUtils';
import { filterMuralItems } from '../utils/filters';
import { FilterBar } from './FilterBar';

interface MaterialsViewProps {
  items: MuralItem[];
  searchQuery: string;
  onSearchChange: (value: string) => void;
  subjectFilter: Subject | 'todas';
  onSubjectChange: (subject: Subject | 'todas') => void;
}

export function MaterialsView({
  items,
  searchQuery,
  onSearchChange,
  subjectFilter,
  onSubjectChange,
}: MaterialsViewProps) {
  const withMaterials = sortItemsByDueDate(
    items.filter((item) => item.type === 'material' || Boolean(item.materialUrl))
  );
  const filtered = filterMuralItems(withMaterials, searchQuery, subjectFilter);

  return (
    <section
      aria-labelledby="materiais-heading"
      className="bg-white border border-[#E5DFD3] rounded-lg p-5 sm:p-6 space-y-5"
    >
      <div className="pb-4 border-b border-[#E5DFD3]">
        <h1 id="materiais-heading" className="text-2xl sm:text-[28px] font-bold text-[#1C2026]">
          Materiais de estudo
        </h1>
        <p className="text-sm text-[#525B66] mt-1">
          Listas, resumos, roteiros de laboratório e slides reunidos por disciplina.
        </p>
      </div>

      <FilterBar
        searchQuery={searchQuery}
        onSearchChange={onSearchChange}
        subjectFilter={subjectFilter}
        onSubjectChange={onSubjectChange}
        resultCount={filtered.length}
        searchPlaceholder="Buscar material por título..."
      />

      {filtered.length === 0 ? (
        <div className="py-10 text-center text-sm text-[#525B66]">
          Nenhum material encontrado para os filtros selecionados.
        </div>
      ) : (
        <ul className="divide-y divide-[#E5DFD3]">
          {filtered.map((item) => (
            <li
              key={item.id}
              className="py-4 first:pt-2 last:pb-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#525B66]">
                  <span className="font-semibold text-[#1B437A]">{item.subject}</span>
                  <span aria-hidden="true">·</span>
                  <span>Origem: {item.origin}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    Atualizado em {formatUpdatedAt(item.updatedAt)}
                  </span>
                </div>
                <h2 className="font-sans text-base font-semibold text-[#1C2026] leading-snug">
                  {item.title}
                </h2>
                {item.description && (
                  <p className="text-sm text-[#525B66] leading-relaxed">{item.description}</p>
                )}
              </div>

              {item.materialUrl && (
                <a
                  href={item.materialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-[#1B437A] bg-[#EDF2F9] hover:bg-[#E1EAF6] rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
                >
                  <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Abrir material</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
