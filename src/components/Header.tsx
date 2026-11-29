import { CanvasSection } from '../types/muralia';

interface HeaderProps {
  activeSection: CanvasSection;
  onSelectSection: (section: CanvasSection) => void;
  isRepresentativeAuthenticated: boolean;
  isLocalDemoEditMode: boolean;
}

const NAV_ITEMS: { id: CanvasSection; label: string; shortLabel: string }[] = [
  { id: 'semana', label: 'Minha semana', shortLabel: 'Semana' },
  { id: 'avisos', label: 'Mural de avisos', shortLabel: 'Avisos' },
  { id: 'atividades', label: 'Atividades', shortLabel: 'Atividades' },
  { id: 'materiais', label: 'Materiais', shortLabel: 'Materiais' },
  { id: 'grade', label: 'Grade de horários', shortLabel: 'Horários' },
  { id: 'calendario', label: 'Calendário', shortLabel: 'Calendário' },
];

export function Header({
  activeSection,
  onSelectSection,
  isRepresentativeAuthenticated,
  isLocalDemoEditMode,
}: HeaderProps) {
  const isRepActive = activeSection === 'representante';

  return (
    <header className="bg-[#FAF8F4] border-b border-[#E5DFD3]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4 sm:gap-8 h-16">
          {/* Zona 1: Marca (elemento único, uma linha) */}
          <button
            type="button"
            onClick={() => onSelectSection('semana')}
            className="font-display text-2xl font-bold tracking-tight text-[#1B437A] whitespace-nowrap shrink-0 cursor-pointer hover:text-[#14325C] transition-colors min-h-[44px] flex items-center"
            aria-label="Muralia — voltar para Minha semana"
          >
            Muralia
          </button>

          {/* Zona 2: Navegação desktop (uma linha, sem cápsulas) */}
          <nav
            aria-label="Seções principais da turma"
            className="hidden lg:flex items-center gap-6 overflow-x-auto"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectSection(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer min-h-[44px] flex items-center ${
                    active
                      ? 'text-[#1B437A] font-semibold'
                      : 'text-[#525B66] hover:text-[#1C2026]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#1B437A]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zona 3: Ação única (Área do representante) */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onSelectSection('representante')}
              aria-current={isRepActive ? 'page' : undefined}
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px] flex items-center ${
                isRepActive
                  ? 'bg-[#14325C] text-white'
                  : isRepresentativeAuthenticated || isLocalDemoEditMode
                    ? 'bg-[#EDF2F9] text-[#1B437A] border border-[#1B437A]/30 hover:bg-[#E1EAF6]'
                    : 'bg-[#1B437A] text-white hover:bg-[#14325C]'
              }`}
            >
              Representante
            </button>
          </div>
        </div>

        {/* Navegação móvel/tablet: todas as 6 áreas visíveis sem corte lateral */}
        <nav
          aria-label="Navegação entre seções"
          className="lg:hidden border-t border-[#E5DFD3] py-1"
        >
          <div className="grid grid-cols-3 sm:flex sm:items-center sm:gap-5 gap-x-2">
            {NAV_ITEMS.map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectSection(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative py-2 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer min-h-[40px] flex items-center justify-center sm:justify-start ${
                    active
                      ? 'text-[#1B437A] font-semibold'
                      : 'text-[#525B66] hover:text-[#1C2026]'
                  }`}
                >
                  <span className="sm:hidden">{item.shortLabel}</span>
                  <span className="hidden sm:inline">{item.label}</span>
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-2 right-2 sm:left-0 sm:right-0 h-0.5 bg-[#1B437A]"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </header>
  );
}
