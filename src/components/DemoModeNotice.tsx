import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface DemoModeNoticeProps {
  isFirebaseConfigured: boolean;
  onOpenRepresentative: () => void;
}

export function DemoModeNotice({
  isFirebaseConfigured,
  onOpenRepresentative,
}: DemoModeNoticeProps) {
  const [expanded, setExpanded] = useState(false);

  if (isFirebaseConfigured) {
    return null;
  }

  return (
    <div
      role="status"
      className="bg-[#F2EDE4] border-b border-[#E5DFD3] text-[#1C2026]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-2">
        <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
          <p className="text-[#1C2026] min-w-0">
            <strong className="font-semibold text-[#92400E]">Demonstração local</strong>
            <span aria-hidden="true" className="mx-1.5 text-[#525B66]">
              ·
            </span>
            <span className="text-[#525B66] sm:hidden">
              Sem Firebase (só nesta aba)
            </span>
            <span className="hidden sm:inline text-[#525B66]">
              Firebase ainda não configurado; alterações ficam apenas nesta aba e não sincronizam entre aparelhos.
            </span>
          </p>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-[#1B437A] hover:underline whitespace-nowrap shrink-0 cursor-pointer py-1 min-h-[36px]"
          >
            {expanded ? 'Ocultar' : 'O que falta'}
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>

        {expanded && (
          <div className="mt-3 pt-3 border-t border-[#E5DFD3] text-xs sm:text-sm text-[#525B66] space-y-2">
            <p className="text-[#1C2026] font-medium">
              Para ativar a persistência compartilhada da turma em tempo real:
            </p>
            <ol className="list-decimal pl-5 space-y-1">
              <li>
                Crie um projeto gratuito no Firebase (plano Spark) com <strong>Authentication (Google)</strong> e{' '}
                <strong>Cloud Firestore</strong> ativados.
              </li>
              <li>
                Copie <code className="font-mono text-[#1C2026]">.env.example</code> para{' '}
                <code className="font-mono text-[#1C2026]">.env</code> e preencha as chaves{' '}
                <code className="font-mono text-[#1C2026]">VITE_FIREBASE_*</code> e{' '}
                <code className="font-mono text-[#1C2026]">VITE_REPRESENTATIVE_UID</code>.
              </li>
              <li>
                Publique o arquivo <code className="font-mono text-[#1C2026]">firestore.rules</code> substituindo{' '}
                <code className="font-mono text-[#1C2026]">SUBSTITUA_PELO_UID_DO_REPRESENTANTE</code> pelo UID real da
                conta Google do representante.
              </li>
            </ol>
            <div className="pt-1">
              <button
                type="button"
                onClick={onOpenRepresentative}
                className="text-[#1B437A] font-medium hover:underline cursor-pointer"
              >
                Abrir guia na Área do representante
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
