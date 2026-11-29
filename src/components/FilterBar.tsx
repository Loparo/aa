import { Search, X } from 'lucide-react';
import { SUBJECTS, Subject } from '../types/muralia';

interface FilterBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  subjectFilter: Subject | 'todas';
  onSubjectChange: (subject: Subject | 'todas') => void;
  resultCount: number;
  searchPlaceholder?: string;
}

export function FilterBar({
  searchQuery,
  onSearchChange,
  subjectFilter,
  onSubjectChange,
  resultCount,
  searchPlaceholder = 'Buscar por título...',
}: FilterBarProps) {
  const hasFilters = Boolean(searchQuery.trim()) || subjectFilter !== 'todas';

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
        <div className="relative flex-1 min-w-0">
          <label htmlFor="mural-search-input" className="sr-only">
            Buscar por título
          </label>
          <Search
            aria-hidden="true"
            className="w-4 h-4 text-[#525B66] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            id="mural-search-input"
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full min-h-[44px] pl-9 pr-9 py-2 bg-white border border-[#E5DFD3] rounded-md text-sm text-[#1C2026] placeholder:text-[#525B66] focus:border-[#1B437A] transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Limpar busca"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 p-2 text-[#525B66] hover:text-[#1C2026] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label htmlFor="mural-subject-select" className="sr-only">
            Filtrar por disciplina
          </label>
          <select
            id="mural-subject-select"
            value={subjectFilter}
            onChange={(e) => onSubjectChange(e.target.value as Subject | 'todas')}
            className="w-full sm:w-52 min-h-[44px] px-3 py-2 bg-white border border-[#E5DFD3] rounded-md text-sm text-[#1C2026] focus:border-[#1B437A] transition-colors cursor-pointer"
          >
            <option value="todas">Todas as disciplinas</option>
            {SUBJECTS.map((subject) => (
              <option key={subject} value={subject}>
                {subject}
              </option>
            ))}
          </select>
        </div>
      </div>

      {hasFilters && (
        <div className="flex items-center justify-between gap-2 text-xs text-[#525B66]">
          <span className="tabular-nums">
            {resultCount === 1
              ? '1 registro encontrado'
              : `${resultCount} registros encontrados`}
          </span>
          <button
            type="button"
            onClick={() => {
              onSearchChange('');
              onSubjectChange('todas');
            }}
            className="text-[#1B437A] font-medium hover:underline cursor-pointer py-1"
          >
            Limpar filtros
          </button>
        </div>
      )}
    </div>
  );
}
