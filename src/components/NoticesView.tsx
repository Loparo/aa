import { MuralItem, Subject } from '../types/muralia';
import { sortItemsByDueDate } from '../utils/dateUtils';
import { filterMuralItems } from '../utils/filters';
import { DeliverableRow } from './DeliverableRow';
import { FilterBar } from './FilterBar';

interface NoticesViewProps {
  items: MuralItem[];
  now: Date;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  subjectFilter: Subject | 'todas';
  onSubjectChange: (subject: Subject | 'todas') => void;
  canEdit: boolean;
  onEditItem: (item: MuralItem) => void;
}

export function NoticesView({
  items,
  now,
  searchQuery,
  onSearchChange,
  subjectFilter,
  onSubjectChange,
  canEdit,
  onEditItem,
}: NoticesViewProps) {
  const notices = sortItemsByDueDate(items.filter((item) => item.type === 'aviso'));
  const filtered = filterMuralItems(notices, searchQuery, subjectFilter);

  return (
    <section
      aria-labelledby="mural-avisos-heading"
      className="bg-white border border-[#E5DFD3] rounded-lg p-5 sm:p-6 space-y-5"
    >
      <div className="pb-4 border-b border-[#E5DFD3]">
        <h1 id="mural-avisos-heading" className="text-2xl sm:text-[28px] font-bold text-[#1C2026]">
          Mural de avisos
        </h1>
        <p className="text-sm text-[#525B66] mt-1">
          Comunicados consolidados de e-mails, sala de aula, departamento e grupo da turma.
        </p>
      </div>

      <FilterBar
        searchQuery={searchQuery}
        onSearchChange={onSearchChange}
        subjectFilter={subjectFilter}
        onSubjectChange={onSubjectChange}
        resultCount={filtered.length}
        searchPlaceholder="Buscar aviso por título ou assunto..."
      />

      {filtered.length === 0 ? (
        <div className="py-10 text-center text-sm text-[#525B66]">
          Nenhum aviso encontrado para os filtros selecionados.
        </div>
      ) : (
        <div>
          {filtered.map((notice) => (
            <DeliverableRow
              key={notice.id}
              item={notice}
              now={now}
              canEdit={canEdit}
              onEdit={onEditItem}
              showDescription
            />
          ))}
        </div>
      )}
    </section>
  );
}
