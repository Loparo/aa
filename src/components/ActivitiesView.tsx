import { MuralItem, Subject } from '../types/muralia';
import { sortItemsByDueDate } from '../utils/dateUtils';
import { filterMuralItems } from '../utils/filters';
import { DeliverableRow } from './DeliverableRow';
import { FilterBar } from './FilterBar';

interface ActivitiesViewProps {
  items: MuralItem[];
  now: Date;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  subjectFilter: Subject | 'todas';
  onSubjectChange: (subject: Subject | 'todas') => void;
  canEdit: boolean;
  onEditItem: (item: MuralItem) => void;
}

export function ActivitiesView({
  items,
  now,
  searchQuery,
  onSearchChange,
  subjectFilter,
  onSubjectChange,
  canEdit,
  onEditItem,
}: ActivitiesViewProps) {
  const activities = sortItemsByDueDate(
    items.filter((item) => item.type === 'atividade' || item.type === 'prova')
  );
  const filtered = filterMuralItems(activities, searchQuery, subjectFilter);

  return (
    <section
      aria-labelledby="atividades-heading"
      className="bg-white border border-[#E5DFD3] rounded-lg p-5 sm:p-6 space-y-5"
    >
      <div className="pb-4 border-b border-[#E5DFD3]">
        <h1 id="atividades-heading" className="text-2xl sm:text-[28px] font-bold text-[#1C2026]">
          Atividades e provas
        </h1>
        <p className="text-sm text-[#525B66] mt-1">
          Todas as entregas, listas e avaliações ordenadas do prazo mais próximo para o mais distante.
        </p>
      </div>

      <FilterBar
        searchQuery={searchQuery}
        onSearchChange={onSearchChange}
        subjectFilter={subjectFilter}
        onSubjectChange={onSubjectChange}
        resultCount={filtered.length}
        searchPlaceholder="Buscar atividade ou prova por título..."
      />

      {filtered.length === 0 ? (
        <div className="py-10 text-center text-sm text-[#525B66]">
          Nenhuma atividade encontrada para os filtros selecionados.
        </div>
      ) : (
        <div>
          {filtered.map((item) => (
            <DeliverableRow
              key={item.id}
              item={item}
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
