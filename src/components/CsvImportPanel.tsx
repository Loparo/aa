import { ChangeEvent, useMemo, useState } from 'react';
import { Download, FileSpreadsheet, Upload } from 'lucide-react';
import { MuralItem, MuralItemDraft } from '../types/muralia';
import {
  buildSampleCsvContent,
  buildValidationDemoCsv,
  previewCsvImport,
} from '../utils/csvImport';
import { formatExactDateTime } from '../utils/dateUtils';

interface CsvImportPanelProps {
  existingItems: MuralItem[];
  canImport: boolean;
  isFirebaseConfigured: boolean;
  onImportValidRows: (drafts: MuralItemDraft[]) => Promise<void>;
}

export function CsvImportPanel({
  existingItems,
  canImport,
  isFirebaseConfigured,
  onImportValidRows,
}: CsvImportPanelProps) {
  const [csvText, setCsvText] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const preview = useMemo(() => {
    if (!csvText.trim()) return null;
    return previewCsvImport(csvText, existingItems);
  }, [csvText, existingItems]);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setFeedback(null);
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setCsvText(String(reader.result ?? ''));
    };
    reader.readAsText(file, 'utf-8');
    event.target.value = '';
  }

  function handleDownloadTemplate() {
    const content = buildSampleCsvContent(new Date());
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'modelo-muralia.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function handleLoadValidationExample() {
    setFeedback(null);
    setFileName('exemplo-validacao.csv');
    setCsvText(buildValidationDemoCsv(existingItems, new Date()));
  }

  async function handleConfirmImport() {
    if (!preview || !canImport) return;
    const validDrafts = preview.rows
      .filter((row) => row.status === 'valid' && row.parsed)
      .map((row) => row.parsed as MuralItemDraft);

    if (validDrafts.length === 0) return;

    setIsSaving(true);
    setFeedback(null);
    try {
      await onImportValidRows(validDrafts);
      setCsvText('');
      setFileName(null);
      setFeedback(
        isFirebaseConfigured
          ? `${validDrafts.length} registro(s) importado(s) e salvo(s) no Firestore.`
          : `${validDrafts.length} registro(s) importado(s) apenas na prévia local (Demonstração local — sem sincronização entre aparelhos).`
      );
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Erro ao importar planilha.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section
      aria-labelledby="importar-planilha-heading"
      className="bg-white border border-[#E5DFD3] rounded-lg p-5 sm:p-6 space-y-5"
    >
      <div className="pb-4 border-b border-[#E5DFD3]">
        <h2 id="importar-planilha-heading" className="text-xl font-bold text-[#1C2026]">
          Importar planilha
        </h2>
        <p className="text-sm text-[#525B66] mt-1">
          Envie um CSV com as colunas <code className="font-mono text-[#1C2026]">titulo, disciplina, tipo, data, origem</code>{' '}
          (e opcionalmente <code className="font-mono text-[#1C2026]">material_url</code> e{' '}
          <code className="font-mono text-[#1C2026]">descricao</code>). A Muralia é independente da
          universidade e não solicita login institucional.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#1B437A] text-white hover:bg-[#14325C] rounded-md transition-colors cursor-pointer min-h-[44px]">
          <Upload className="w-4 h-4" aria-hidden="true" />
          <span>Selecionar arquivo CSV</span>
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChange}
            className="sr-only"
          />
        </label>

        <button
          type="button"
          onClick={handleDownloadTemplate}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#1B437A] bg-[#EDF2F9] hover:bg-[#E1EAF6] rounded-md transition-colors cursor-pointer min-h-[44px]"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>Baixar arquivo modelo</span>
        </button>

        <button
          type="button"
          onClick={handleLoadValidationExample}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#1C2026] bg-[#FAF8F4] border border-[#E5DFD3] hover:bg-[#F2EDE4] rounded-md transition-colors cursor-pointer min-h-[44px]"
        >
          <FileSpreadsheet className="w-4 h-4 text-[#1B437A]" aria-hidden="true" />
          <span>Testar exemplo com erros e duplicatas</span>
        </button>
      </div>

      {feedback && (
        <div
          role="status"
          className="p-3.5 rounded-md text-sm bg-[#EDF2F9] text-[#1B437A] border border-[#1B437A]/20"
        >
          {feedback}
        </div>
      )}

      {preview && (
        <div className="space-y-4 pt-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm text-[#1C2026]">
              <strong className="font-semibold">Prévia antes de salvar</strong>
              {fileName && <span className="text-[#525B66]"> · {fileName}</span>}
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm tabular-nums">
              <span className="font-semibold text-[#1B437A]">
                {preview.validCount} válida(s)
              </span>
              <span className="font-semibold text-[#92400E]">
                {preview.duplicateCount} repetida(s)
              </span>
              <span className="font-semibold text-[#991B1B]">
                {preview.invalidCount} inválida(s)
              </span>
            </div>
          </div>

          {preview.missingHeaders.length > 0 ? (
            <div
              role="alert"
              className="p-3.5 rounded-md bg-[#FEE2E2] text-[#991B1B] border border-[#F8B4B4] text-sm"
            >
              Cabeçalhos obrigatórios ausentes no CSV:{' '}
              <strong className="font-mono">{preview.missingHeaders.join(', ')}</strong>.
            </div>
          ) : (
            <>
              <div className="overflow-x-auto border border-[#E5DFD3] rounded-md">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-[#FAF8F4] border-b border-[#E5DFD3] text-[#525B66]">
                      <th className="py-2.5 px-3 font-semibold">Linha</th>
                      <th className="py-2.5 px-3 font-semibold">Situação</th>
                      <th className="py-2.5 px-3 font-semibold">Título</th>
                      <th className="py-2.5 px-3 font-semibold">Disciplina</th>
                      <th className="py-2.5 px-3 font-semibold">Data</th>
                      <th className="py-2.5 px-3 font-semibold">Origem</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5DFD3]">
                    {preview.rows.map((row) => {
                      const statusLabel =
                        row.status === 'valid'
                          ? 'Válida'
                          : row.status === 'duplicate'
                            ? 'Repetida'
                            : 'Inválida';

                      const statusClass =
                        row.status === 'valid'
                          ? 'text-[#1B437A] font-semibold'
                          : row.status === 'duplicate'
                            ? 'text-[#92400E] bg-[#FEF3C7] px-2 py-0.5 rounded font-semibold'
                            : 'text-[#991B1B] bg-[#FEE2E2] px-2 py-0.5 rounded font-semibold';

                      return (
                        <tr key={row.lineNumber} className="align-top">
                          <td className="py-2.5 px-3 font-mono tabular-nums text-[#525B66]">
                            {row.lineNumber}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <span className={statusClass}>{statusLabel}</span>
                          </td>
                          <td className="py-2.5 px-3">
                            <p className="font-medium text-[#1C2026]">
                              {row.raw.titulo || '(sem título)'}
                            </p>
                            {row.reasons.length > 0 && (
                              <ul
                                className={`mt-1 space-y-0.5 text-xs ${
                                  row.status === 'duplicate'
                                    ? 'text-[#92400E]'
                                    : 'text-[#991B1B]'
                                }`}
                              >
                                {row.reasons.map((reason, idx) => (
                                  <li key={idx}>{reason}</li>
                                ))}
                              </ul>
                            )}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap text-[#1C2026]">
                            {row.parsed?.subject || row.raw.disciplina || '—'}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap font-mono tabular-nums text-[#1C2026]">
                            {row.parsed?.dueDate
                              ? formatExactDateTime(row.parsed.dueDate)
                              : row.raw.data || '—'}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap text-[#525B66]">
                            {row.raw.origem || '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <p className="text-xs text-[#525B66]">
                  Somente linhas marcadas como <strong>Válida</strong> serão gravadas. Linhas repetidas e inválidas são ignoradas.
                </p>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setCsvText('');
                      setFileName(null);
                    }}
                    className="px-4 py-2 text-sm font-medium text-[#525B66] hover:text-[#1C2026] cursor-pointer min-h-[44px]"
                  >
                    Cancelar prévia
                  </button>
                  <button
                    type="button"
                    disabled={!canImport || preview.validCount === 0 || isSaving}
                    onClick={handleConfirmImport}
                    className="px-4 py-2 text-sm font-medium bg-[#1B437A] text-white hover:bg-[#14325C] disabled:opacity-50 disabled:cursor-not-allowed rounded-md transition-colors cursor-pointer min-h-[44px]"
                  >
                    {isSaving
                      ? 'Importando...'
                      : `Importar ${preview.validCount} linha(s) válida(s)`}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
