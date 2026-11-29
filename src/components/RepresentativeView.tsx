import { FormEvent, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  CheckCircle2,
  Database,
  LogIn,
  LogOut,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  ITEM_TYPES,
  ItemType,
  MuralItem,
  MuralItemDraft,
  SUBJECTS,
  Subject,
} from '../types/muralia';
import {
  formatExactDateTime,
  parseLocalDateTime,
  sortItemsByDueDate,
  toLocalDateTimeInputValue,
} from '../utils/dateUtils';
import { CsvImportPanel } from './CsvImportPanel';

interface RepresentativeViewProps {
  items: MuralItem[];
  isFirebaseConfigured: boolean;
  firebaseProjectId: string;
  bootstrappedEmail: string;
  user: User | null;
  isAuthorizedUser: boolean;
  isCheckingAuth: boolean;
  isLocalDemoEditMode: boolean;
  onEnableLocalDemoEdit: () => void;
  onSignInGoogle: () => Promise<void>;
  onSignOut: () => Promise<void>;
  editingItem: MuralItem | null;
  onSelectEditItem: (item: MuralItem | null) => void;
  onSaveItem: (draft: MuralItemDraft, existingId?: string) => Promise<void>;
  onDeleteItem: (id: string) => Promise<void>;
  onImportValidRows: (drafts: MuralItemDraft[]) => Promise<void>;
  onSeedFirestoreExamples: () => Promise<void>;
  onAuthorizeRepresentativeUid: (uid: string, label: string) => Promise<void>;
  onBackToWeek: () => void;
}

const DEFAULT_ORIGINS = [
  'E-mail do professor',
  'Aviso em sala',
  'Grupo da turma',
  'Mural do departamento',
  'Planilha da turma',
];

function getDefaultDueDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 2);
  d.setHours(23, 59, 0, 0);
  return toLocalDateTimeInputValue(d);
}

export function RepresentativeView({
  items,
  isFirebaseConfigured,
  firebaseProjectId,
  bootstrappedEmail,
  user,
  isAuthorizedUser,
  isCheckingAuth,
  isLocalDemoEditMode,
  onEnableLocalDemoEdit,
  onSignInGoogle,
  onSignOut,
  editingItem,
  onSelectEditItem,
  onSaveItem,
  onDeleteItem,
  onImportValidRows,
  onSeedFirestoreExamples,
  onAuthorizeRepresentativeUid,
  onBackToWeek,
}: RepresentativeViewProps) {
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState<Subject>('Geometria Analítica');
  const [type, setType] = useState<ItemType>('atividade');
  const [dueDate, setDueDate] = useState(getDefaultDueDate());
  const [origin, setOrigin] = useState('E-mail do professor');
  const [materialUrl, setMaterialUrl] = useState('');
  const [materialLabel, setMaterialLabel] = useState('');
  const [description, setDescription] = useState('');

  const [formError, setFormError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isSeeding, setIsSeeding] = useState(false);
  const [delegateUid, setDelegateUid] = useState('');
  const [delegateLabel, setDelegateLabel] = useState('');
  const [delegateMessage, setDelegateMessage] = useState<string | null>(null);
  const [delegateError, setDelegateError] = useState<string | null>(null);

  const canWrite = isFirebaseConfigured ? isAuthorizedUser : isLocalDemoEditMode;

  useEffect(() => {
    if (editingItem) {
      setTitle(editingItem.title);
      setSubject(editingItem.subject);
      setType(editingItem.type);
      setDueDate(editingItem.dueDate.slice(0, 16));
      setOrigin(editingItem.origin);
      setMaterialUrl(editingItem.materialUrl ?? '');
      setMaterialLabel(editingItem.materialLabel ?? '');
      setDescription(editingItem.description ?? '');
      setFormError(null);
      setStatusMessage(null);
    }
  }, [editingItem]);

  function resetForm() {
    onSelectEditItem(null);
    setTitle('');
    setSubject('Geometria Analítica');
    setType('atividade');
    setDueDate(getDefaultDueDate());
    setOrigin('E-mail do professor');
    setMaterialUrl('');
    setMaterialLabel('');
    setDescription('');
    setFormError(null);
  }

  async function handleGoogleLogin() {
    setAuthError(null);
    try {
      await onSignInGoogle();
    } catch (error) {
      setAuthError(
        error instanceof Error ? error.message : 'Não foi possível iniciar o login com Google.'
      );
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    setStatusMessage(null);

    const trimmedTitle = title.trim();
    const trimmedOrigin = origin.trim();
    const trimmedMaterialUrl = materialUrl.trim();

    if (trimmedTitle.length < 3) {
      setFormError('Informe um título com pelo menos 3 caracteres.');
      return;
    }
    if (trimmedTitle.length > 160) {
      setFormError('O título deve ter no máximo 160 caracteres.');
      return;
    }
    if (!parseLocalDateTime(dueDate)) {
      setFormError('Informe uma data e horário válidos.');
      return;
    }
    if (trimmedOrigin.length < 2) {
      setFormError('Informe a origem do aviso ou atividade.');
      return;
    }
    if (
      trimmedMaterialUrl &&
      !trimmedMaterialUrl.startsWith('/') &&
      !trimmedMaterialUrl.startsWith('https://') &&
      !trimmedMaterialUrl.startsWith('http://')
    ) {
      setFormError('O link do material deve começar com https://, http:// ou /.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSaveItem(
        {
          title: trimmedTitle,
          subject,
          type,
          dueDate,
          origin: trimmedOrigin,
          materialUrl: trimmedMaterialUrl || undefined,
          materialLabel: materialLabel.trim() || undefined,
          description: description.trim() || undefined,
        },
        editingItem?.id
      );

      const actionWord = editingItem ? 'atualizada' : 'cadastrada';
      setStatusMessage(
        isFirebaseConfigured
          ? `Atividade "${trimmedTitle}" ${actionWord} e sincronizada no Firestore.`
          : `Atividade "${trimmedTitle}" ${actionWord} apenas na prévia local (Demonstração local — sem Firebase configurado, não sincroniza com outros aparelhos).`
      );
      resetForm();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Erro ao salvar registro.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleConfirmDelete(id: string, itemTitle: string) {
    setFormError(null);
    setStatusMessage(null);
    try {
      await onDeleteItem(id);
      if (editingItem?.id === id) {
        resetForm();
      }
      setConfirmDeleteId(null);
      setStatusMessage(
        isFirebaseConfigured
          ? `"${itemTitle}" removido do Firestore.`
          : `"${itemTitle}" removido apenas da prévia local.`
      );
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Erro ao remover registro.');
    }
  }

  async function handleSeedFirestore() {
    setIsSeeding(true);
    setFormError(null);
    setStatusMessage(null);
    try {
      await onSeedFirestoreExamples();
      setStatusMessage(
        'Os 15 registros iniciais foram gravados no Firestore com prazos fixos.'
      );
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Erro ao carregar exemplos.');
    } finally {
      setIsSeeding(false);
    }
  }

  async function handleAuthorizeDelegate(event: FormEvent) {
    event.preventDefault();
    setDelegateError(null);
    setDelegateMessage(null);
    try {
      await onAuthorizeRepresentativeUid(delegateUid, delegateLabel);
      setDelegateMessage(`UID ${delegateUid.trim()} autorizado como representante no Firestore.`);
      setDelegateUid('');
      setDelegateLabel('');
    } catch (error) {
      setDelegateError(error instanceof Error ? error.message : 'Erro ao autorizar UID.');
    }
  }

  const orderedItems = sortItemsByDueDate(items);

  return (
    <div className="space-y-8">
      {/* Cabeçalho e painel de autenticação */}
      <section
        aria-labelledby="representante-heading"
        className="bg-white border border-[#E5DFD3] rounded-lg p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#E5DFD3]">
          <div>
            <h1
              id="representante-heading"
              className="text-2xl sm:text-[28px] font-bold text-[#1C2026]"
            >
              Área do representante
            </h1>
            <p className="text-sm text-[#525B66] mt-1">
              Espaço restrito para cadastrar entregas, corrigir prazos, atualizar materiais e importar planilhas da turma.
            </p>
          </div>

          <button
            type="button"
            onClick={onBackToWeek}
            className="px-4 py-2 text-sm font-medium text-[#1B437A] bg-[#EDF2F9] hover:bg-[#E1EAF6] rounded-md transition-colors cursor-pointer min-h-[44px] whitespace-nowrap"
          >
            Voltar para Minha semana
          </button>
        </div>

        {/* Estado 1: Firebase configurado -> Login Google real */}
        {isFirebaseConfigured ? (
          <div className="space-y-4">
            {!user ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-md bg-[#FAF8F4] border border-[#E5DFD3]">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[#1C2026]">
                    Firebase Firestore conectado ({firebaseProjectId})
                  </p>
                  <p className="text-xs sm:text-sm text-[#525B66]">
                    Entre com a conta Google autorizada (<code className="font-mono text-[#1C2026]">{bootstrappedEmail}</code>{' '}
                    ou outro UID liberado em <code className="font-mono text-[#1C2026]">representatives</code>) para publicar e editar atividades.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#1B437A] text-white hover:bg-[#14325C] rounded-md transition-colors cursor-pointer whitespace-nowrap min-h-[44px]"
                >
                  <LogIn className="w-4 h-4" aria-hidden="true" />
                  Entrar com Google
                </button>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-md bg-[#FAF8F4] border border-[#E5DFD3]">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#1C2026]">
                    <ShieldCheck className="w-4 h-4 text-[#1B437A] shrink-0" aria-hidden="true" />
                    <span className="truncate">{user.displayName || user.email}</span>
                  </div>
                  <p className="text-xs text-[#525B66] break-all">
                    E-mail: {user.email} · UID:{' '}
                    <code className="font-mono text-[#1C2026]">{user.uid}</code>
                  </p>
                  {isCheckingAuth ? (
                    <p className="text-xs text-[#525B66]">Verificando permissão de representante...</p>
                  ) : !isAuthorizedUser ? (
                    <p className="text-xs font-medium text-[#991B1B]">
                      Esta conta não está autorizada nas regras do Firestore. As escritas serão
                      recusadas pelo servidor até que este UID seja liberado em{' '}
                      <code className="font-mono">representatives/{'{uid}'}</code>.
                    </p>
                  ) : (
                    <p className="text-xs font-medium text-[#1B437A]">
                      Conta autorizada para gravar no banco compartilhado da turma.
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {isAuthorizedUser && items.length === 0 && (
                    <button
                      type="button"
                      disabled={isSeeding}
                      onClick={handleSeedFirestore}
                      className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#1B437A] text-white hover:bg-[#14325C] disabled:opacity-50 rounded-md cursor-pointer min-h-[44px]"
                    >
                      <Database className="w-4 h-4" aria-hidden="true" />
                      {isSeeding ? 'Carregando...' : 'Carregar 15 exemplos no Firestore'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#525B66] bg-white border border-[#E5DFD3] hover:text-[#1C2026] rounded-md cursor-pointer min-h-[44px]"
                  >
                    <LogOut className="w-4 h-4" aria-hidden="true" />
                    Sair
                  </button>
                </div>
              </div>
            )}

            {authError && (
              <div
                role="alert"
                className="p-3.5 rounded-md bg-[#FEE2E2] text-[#991B1B] border border-[#F8B4B4] text-sm"
              >
                {authError}
              </div>
            )}
          </div>
        ) : (
          /* Estado 2: Demonstração local — honesto, explica o que falta e não simula sincronização */
          <div className="space-y-4">
            <div className="p-4 rounded-md bg-[#FEF3C7] border border-[#F2CC7E] text-[#92400E] space-y-2 text-sm">
              <p className="font-semibold">
                Demonstração local — Firebase Authentication e Firestore ainda não configurados
              </p>
              <p>
                O login real com Google e a sincronização entre aparelhos dependem das variáveis{' '}
                <code className="font-mono">VITE_FIREBASE_*</code> no arquivo{' '}
                <code className="font-mono">.env</code> e das regras publicadas em{' '}
                <code className="font-mono">firestore.rules</code>. Nenhum dado é gravado em{' '}
                <code className="font-mono">localStorage</code> como banco da turma.
              </p>
            </div>

            {!isLocalDemoEditMode ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-md bg-[#FAF8F4] border border-[#E5DFD3]">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[#1C2026]">
                    Deseja testar o fluxo do representante nesta prévia local?
                  </p>
                  <p className="text-xs sm:text-sm text-[#525B66]">
                    Você pode simular o cadastro, antecipar o prazo de Geometria Analítica e testar a
                    importação CSV em memória. Ao recarregar a página ou abrir outro aparelho, os
                    dados voltam ao estado inicial até que o Firebase seja configurado.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onEnableLocalDemoEdit}
                  className="px-4 py-2.5 text-sm font-medium bg-[#1B437A] text-white hover:bg-[#14325C] rounded-md transition-colors cursor-pointer whitespace-nowrap min-h-[44px]"
                >
                  Testar editor na demonstração local
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 rounded-md bg-[#EDF2F9] border border-[#1B437A]/20 text-xs sm:text-sm text-[#1B437A]">
                <span className="font-medium">
                  Modo de teste local ativo — edições valem apenas nesta aba (sem sincronização com outros aparelhos).
                </span>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Formulário de cadastro/edição + lista de registros editáveis */}
      {canWrite && (
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-8 items-start">
          {/* Formulário */}
          <section
            aria-labelledby="form-atividade-heading"
            className="bg-white border border-[#E5DFD3] rounded-lg p-5 sm:p-6 space-y-5"
          >
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#E5DFD3]">
              <h2 id="form-atividade-heading" className="text-xl font-bold text-[#1C2026]">
                {editingItem ? 'Editar registro' : 'Cadastrar nova atividade ou aviso'}
              </h2>
              {editingItem && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs font-medium text-[#1B437A] hover:underline cursor-pointer py-1"
                >
                  Novo cadastro
                </button>
              )}
            </div>

            {statusMessage && (
              <div
                role="status"
                className="flex items-start gap-2 p-3.5 rounded-md bg-[#EDF2F9] text-[#1B437A] border border-[#1B437A]/20 text-sm"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{statusMessage}</span>
              </div>
            )}

            {formError && (
              <div
                role="alert"
                className="p-3.5 rounded-md bg-[#FEE2E2] text-[#991B1B] border border-[#F8B4B4] text-sm"
              >
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label htmlFor="rep-title" className="block text-sm font-medium text-[#1C2026] mb-1">
                  Título
                </label>
                <input
                  id="rep-title"
                  type="text"
                  required
                  maxLength={160}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex.: Lista 4 — Vetores, Produto Escalar e Retas"
                  className="w-full min-h-[44px] px-3 py-2 bg-white border border-[#E5DFD3] rounded-md text-sm text-[#1C2026] focus:border-[#1B437A]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="rep-subject" className="block text-sm font-medium text-[#1C2026] mb-1">
                    Disciplina
                  </label>
                  <select
                    id="rep-subject"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value as Subject)}
                    className="w-full min-h-[44px] px-3 py-2 bg-white border border-[#E5DFD3] rounded-md text-sm text-[#1C2026] focus:border-[#1B437A]"
                  >
                    {SUBJECTS.map((subj) => (
                      <option key={subj} value={subj}>
                        {subj}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="rep-type" className="block text-sm font-medium text-[#1C2026] mb-1">
                    Tipo
                  </label>
                  <select
                    id="rep-type"
                    value={type}
                    onChange={(e) => setType(e.target.value as ItemType)}
                    className="w-full min-h-[44px] px-3 py-2 bg-white border border-[#E5DFD3] rounded-md text-sm text-[#1C2026] focus:border-[#1B437A]"
                  >
                    {ITEM_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t === 'atividade'
                          ? 'Atividade / Entrega'
                          : t === 'prova'
                            ? 'Prova / Avaliação'
                            : t === 'aviso'
                              ? 'Aviso'
                              : 'Material'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="rep-due-date" className="block text-sm font-medium text-[#1C2026] mb-1">
                    Data e hora do prazo
                  </label>
                  <input
                    id="rep-due-date"
                    type="datetime-local"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 bg-white border border-[#E5DFD3] rounded-md text-sm font-mono tabular-nums text-[#1C2026] focus:border-[#1B437A]"
                  />
                </div>

                <div>
                  <label htmlFor="rep-origin" className="block text-sm font-medium text-[#1C2026] mb-1">
                    Origem da informação
                  </label>
                  <input
                    id="rep-origin"
                    type="text"
                    list="muralia-origins-list"
                    required
                    maxLength={80}
                    value={origin}
                    onChange={(e) => setOrigin(e.target.value)}
                    placeholder="Ex.: E-mail do professor"
                    className="w-full min-h-[44px] px-3 py-2 bg-white border border-[#E5DFD3] rounded-md text-sm text-[#1C2026] focus:border-[#1B437A]"
                  />
                  <datalist id="muralia-origins-list">
                    {DEFAULT_ORIGINS.map((opt) => (
                      <option key={opt} value={opt} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="rep-material-url" className="block text-sm font-medium text-[#1C2026] mb-1">
                    Link do material (opcional)
                  </label>
                  <input
                    id="rep-material-url"
                    type="text"
                    maxLength={500}
                    value={materialUrl}
                    onChange={(e) => setMaterialUrl(e.target.value)}
                    placeholder="/materiais/lista-04-geometria-analitica.html"
                    className="w-full min-h-[44px] px-3 py-2 bg-white border border-[#E5DFD3] rounded-md text-sm text-[#1C2026] focus:border-[#1B437A]"
                  />
                </div>

                <div>
                  <label htmlFor="rep-material-label" className="block text-sm font-medium text-[#1C2026] mb-1">
                    Rótulo do link (opcional)
                  </label>
                  <input
                    id="rep-material-label"
                    type="text"
                    maxLength={140}
                    value={materialLabel}
                    onChange={(e) => setMaterialLabel(e.target.value)}
                    placeholder="Ex.: Enunciado da Lista 4"
                    className="w-full min-h-[44px] px-3 py-2 bg-white border border-[#E5DFD3] rounded-md text-sm text-[#1C2026] focus:border-[#1B437A]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="rep-description" className="block text-sm font-medium text-[#1C2026] mb-1">
                  Observações (opcional)
                </label>
                <textarea
                  id="rep-description"
                  rows={3}
                  maxLength={1000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Detalhes de entrega, formato aceito ou instruções do professor."
                  className="w-full px-3 py-2 bg-white border border-[#E5DFD3] rounded-md text-sm text-[#1C2026] focus:border-[#1B437A]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#1B437A] text-white hover:bg-[#14325C] disabled:opacity-50 rounded-md transition-colors cursor-pointer min-h-[44px]"
                >
                  {editingItem ? (
                    <>
                      <Pencil className="w-4 h-4" aria-hidden="true" />
                      {isSubmitting ? 'Salvando...' : 'Salvar alterações'}
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      {isSubmitting ? 'Cadastrando...' : 'Cadastrar no mural'}
                    </>
                  )}
                </button>

                {editingItem && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-4 py-2.5 text-sm font-medium text-[#525B66] hover:text-[#1C2026] cursor-pointer min-h-[44px]"
                  >
                    Cancelar edição
                  </button>
                )}
              </div>
            </form>
          </section>

          {/* Lista rápida de registros para editar prazo ou material */}
          <section
            aria-labelledby="lista-gerenciar-heading"
            className="bg-white border border-[#E5DFD3] rounded-lg p-5 sm:p-6 space-y-4"
          >
            <div className="pb-4 border-b border-[#E5DFD3]">
              <h2 id="lista-gerenciar-heading" className="text-xl font-bold text-[#1C2026]">
                Registros publicados ({orderedItems.length})
              </h2>
              <p className="text-xs sm:text-sm text-[#525B66] mt-0.5">
                Selecione um item para alterar o prazo ou o link do material.
              </p>
            </div>

            <ul className="divide-y divide-[#E5DFD3] max-h-[540px] overflow-y-auto pr-1">
              {orderedItems.map((item) => {
                const isSelected = editingItem?.id === item.id;
                const isConfirmingDelete = confirmDeleteId === item.id;

                return (
                  <li
                    key={item.id}
                    className={`py-3 first:pt-1 last:pb-1 ${
                      isSelected ? 'bg-[#EDF2F9]/60 -mx-2 px-2 rounded-md' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs text-[#525B66]">
                          <span className="font-semibold text-[#1B437A]">{item.subject}</span>
                          <span aria-hidden="true"> · </span>
                          <span className="font-mono tabular-nums">
                            {formatExactDateTime(item.dueDate)}
                          </span>
                        </p>
                        <p className="text-sm font-semibold text-[#1C2026] mt-0.5 leading-snug">
                          {item.title}
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onSelectEditItem(item)}
                          aria-label={`Editar "${item.title}"`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#1B437A] hover:bg-[#EDF2F9] rounded cursor-pointer min-h-[36px]"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          Editar
                        </button>

                        {!isConfirmingDelete ? (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            aria-label={`Excluir "${item.title}"`}
                            className="p-2 text-[#525B66] hover:text-[#991B1B] rounded cursor-pointer min-h-[36px] min-w-[36px] flex items-center justify-center"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        ) : (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleConfirmDelete(item.id, item.title)}
                              className="px-2 py-1 text-xs font-semibold bg-[#FEE2E2] text-[#991B1B] rounded cursor-pointer min-h-[36px]"
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 text-xs text-[#525B66] cursor-pointer min-h-[36px]"
                            >
                              Não
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      )}

      {/* Importar planilha (CSV) */}
      <CsvImportPanel
        existingItems={items}
        canImport={canWrite}
        isFirebaseConfigured={isFirebaseConfigured}
        onImportValidRows={onImportValidRows}
      />

      {/* Autorização de representantes e regras do Firestore */}
      <section
        aria-labelledby="config-firebase-heading"
        className="bg-white border border-[#E5DFD3] rounded-lg p-5 sm:p-6 space-y-4"
      >
        <h2 id="config-firebase-heading" className="text-xl font-bold text-[#1C2026]">
          Controle de escrita no Firestore (regras do servidor)
        </h2>
        <p className="text-sm text-[#525B66] leading-relaxed">
          Esconder botões no navegador não protege os dados. As regras publicadas em{' '}
          <code className="font-mono text-[#1C2026]">firestore.rules</code> permitem leitura pública
          dos itens da turma, mas bloqueiam qualquer gravação que não venha de uma conta Google
          verificada autorizada (<code className="font-mono text-[#1C2026]">{bootstrappedEmail}</code>{' '}
          ou um UID presente em <code className="font-mono text-[#1C2026]">/representatives/{'{uid}'}</code>).
        </p>

        {isFirebaseConfigured && isAuthorizedUser && (
          <form
            onSubmit={handleAuthorizeDelegate}
            className="pt-3 border-t border-[#E5DFD3] space-y-3"
          >
            <p className="text-sm font-semibold text-[#1C2026]">
              Autorizar outro UID de representante (opcional)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="delegate-uid" className="block text-xs font-medium text-[#525B66] mb-1">
                  UID da conta Google
                </label>
                <input
                  id="delegate-uid"
                  type="text"
                  required
                  value={delegateUid}
                  onChange={(e) => setDelegateUid(e.target.value)}
                  placeholder="Ex.: aB3xYz9012..."
                  className="w-full min-h-[44px] px-3 py-2 bg-white border border-[#E5DFD3] rounded-md text-sm font-mono text-[#1C2026] focus:border-[#1B437A]"
                />
              </div>
              <div>
                <label htmlFor="delegate-label" className="block text-xs font-medium text-[#525B66] mb-1">
                  Identificação curta (sem e-mail)
                </label>
                <input
                  id="delegate-label"
                  type="text"
                  required
                  value={delegateLabel}
                  onChange={(e) => setDelegateLabel(e.target.value)}
                  placeholder="Ex.: Vice-representante"
                  className="w-full min-h-[44px] px-3 py-2 bg-white border border-[#E5DFD3] rounded-md text-sm text-[#1C2026] focus:border-[#1B437A]"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full px-4 py-2 text-sm font-medium bg-[#EDF2F9] text-[#1B437A] hover:bg-[#E1EAF6] rounded-md transition-colors cursor-pointer min-h-[44px]"
                >
                  Autorizar UID
                </button>
              </div>
            </div>
            {delegateMessage && (
              <p role="status" className="text-xs font-medium text-[#1B437A]">
                {delegateMessage}
              </p>
            )}
            {delegateError && (
              <p role="alert" className="text-xs font-medium text-[#991B1B]">
                {delegateError}
              </p>
            )}
          </form>
        )}
      </section>
    </div>
  );
}
