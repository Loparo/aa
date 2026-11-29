import { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  CanvasSection,
  MuralItem,
  MuralItemDraft,
  ScheduleSlot,
  Subject,
} from './types/muralia';
import { INITIAL_WEEKLY_SCHEDULE, createInitialDemoRecords } from './data/seedData';
import { findNextClass, toLocalDateTimeInputValue } from './utils/dateUtils';
import {
  BOOTSTRAPPED_REPRESENTATIVE_EMAIL,
  authorizeRepresentativeUidInFirestore,
  checkRepresentativeAuthorization,
  createMuralItemInFirestore,
  deleteMuralItemFromFirestore,
  firebaseProjectId,
  isFirebaseConfigured,
  saveBatchToFirestore,
  signInRepresentativeWithGoogle,
  signOutRepresentative,
  subscribeToMuralItems,
  subscribeToRepresentativeAuth,
  updateMuralItemInFirestore,
} from './services/firebase';
import { Header } from './components/Header';
import { DemoModeNotice } from './components/DemoModeNotice';
import { WeekView } from './components/WeekView';
import { NoticesView } from './components/NoticesView';
import { ActivitiesView } from './components/ActivitiesView';
import { MaterialsView } from './components/MaterialsView';
import { ScheduleView } from './components/ScheduleView';
import { CalendarView } from './components/CalendarView';
import { RepresentativeView } from './components/RepresentativeView';
import { ErrorBoundary } from './components/ErrorBoundary';

function createItemId(title: string): string {
  const slug = title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  const suffix = Math.random().toString(36).slice(2, 8);
  return `item-${slug || 'registro'}-${suffix}`;
}

function MuraliaApp() {
  const [activeSection, setActiveSection] = useState<CanvasSection>('semana');
  const [now] = useState<Date>(() => new Date());

  const [items, setItems] = useState<MuralItem[]>(() =>
    isFirebaseConfigured ? [] : createInitialDemoRecords(new Date())
  );
  const [isLoadingFirestore, setIsLoadingFirestore] = useState<boolean>(isFirebaseConfigured);
  const [firestoreError, setFirestoreError] = useState<string | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [isAuthorizedUser, setIsAuthorizedUser] = useState<boolean>(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState<boolean>(false);
  const [isLocalDemoEditMode, setIsLocalDemoEditMode] = useState<boolean>(false);
  const [editingItem, setEditingItem] = useState<MuralItem | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState<Subject | 'todas'>('todas');

  useEffect(() => {
    if (!isFirebaseConfigured) return;

    const unsubscribeAuth = subscribeToRepresentativeAuth((authUser) => {
      setUser(authUser);
      if (!authUser) {
        setIsAuthorizedUser(false);
        setIsCheckingAuth(false);
        return;
      }
      setIsCheckingAuth(true);
      void checkRepresentativeAuthorization(authUser)
        .then((allowed) => {
          setIsAuthorizedUser(allowed);
        })
        .finally(() => {
          setIsCheckingAuth(false);
        });
    });

    const unsubscribeItems = subscribeToMuralItems(
      (firestoreItems) => {
        setItems(firestoreItems);
        setIsLoadingFirestore(false);
        setFirestoreError(null);
      },
      (errorMessage) => {
        setFirestoreError(errorMessage);
        setIsLoadingFirestore(false);
      }
    );

    return () => {
      unsubscribeAuth();
      unsubscribeItems();
    };
  }, []);

  const canEdit = isFirebaseConfigured ? isAuthorizedUser : isLocalDemoEditMode;

  const schedule: ScheduleSlot[] = useMemo(() => {
    const roomChangeBySlot = new Map<
      string,
      { fromRoom: string; toRoom: string; note?: string }
    >();
    for (const item of items) {
      if (item.roomChange?.scheduleSlotId) {
        roomChangeBySlot.set(item.roomChange.scheduleSlotId, {
          fromRoom: item.roomChange.fromRoom,
          toRoom: item.roomChange.toRoom,
          note: item.description,
        });
      }
    }

    return INITIAL_WEEKLY_SCHEDULE.map((slot) => {
      const override = roomChangeBySlot.get(slot.id);
      if (!override) return slot;
      return {
        ...slot,
        room: override.toRoom,
        originalRoom: override.fromRoom,
        roomChangeNote: override.note || slot.roomChangeNote,
      };
    });
  }, [items]);

  const nextClass = useMemo(() => findNextClass(schedule, now), [schedule, now]);

  function handleSelectSection(section: CanvasSection) {
    setActiveSection(section);
    if (section !== 'representante') {
      setEditingItem(null);
    }
  }

  function handleEditFromMural(item: MuralItem) {
    setEditingItem(item);
    setActiveSection('representante');
  }

  async function handleSaveItem(draft: MuralItemDraft, existingId?: string) {
    const actorLabel = user?.displayName || 'Representante da turma';

    if (isFirebaseConfigured) {
      if (existingId) {
        await updateMuralItemInFirestore(existingId, draft, actorLabel);
      } else {
        await createMuralItemInFirestore(createItemId(draft.title), draft, actorLabel);
      }
      return;
    }

    const timestamp = toLocalDateTimeInputValue(new Date());
    const existing = existingId ? items.find((item) => item.id === existingId) : undefined;
    const fullItem: MuralItem = {
      id: existingId || createItemId(draft.title),
      title: draft.title,
      subject: draft.subject,
      type: draft.type,
      dueDate: draft.dueDate,
      origin: draft.origin,
      materialUrl: draft.materialUrl,
      materialLabel: draft.materialLabel,
      description: draft.description,
      roomChange: existing?.roomChange,
      updatedAt: timestamp,
      updatedBy: actorLabel,
    };

    setItems((prev) => {
      if (existingId) {
        return prev.map((item) => (item.id === existingId ? fullItem : item));
      }
      return [...prev, fullItem];
    });
  }

  async function handleDeleteItem(id: string) {
    if (isFirebaseConfigured) {
      await deleteMuralItemFromFirestore(id);
      return;
    }
    setItems((prev) => prev.filter((item) => item.id !== id));
  }

  async function handleImportValidRows(drafts: MuralItemDraft[]) {
    const timestamp = toLocalDateTimeInputValue(new Date());
    const newItems: MuralItem[] = drafts.map((draft) => ({
      id: createItemId(draft.title),
      title: draft.title,
      subject: draft.subject,
      type: draft.type,
      dueDate: draft.dueDate,
      origin: draft.origin,
      materialUrl: draft.materialUrl,
      materialLabel: draft.materialLabel,
      description: draft.description,
      updatedAt: timestamp,
      updatedBy: user?.displayName || 'Importação de planilha',
    }));

    if (isFirebaseConfigured) {
      await saveBatchToFirestore(newItems);
      return;
    }
    setItems((prev) => [...prev, ...newItems]);
  }

  async function handleSeedFirestoreExamples() {
    const initialRecords = createInitialDemoRecords(new Date());
    await saveBatchToFirestore(initialRecords);
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4] text-[#1C2026]">
      <Header
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        isRepresentativeAuthenticated={isAuthorizedUser}
        isLocalDemoEditMode={isLocalDemoEditMode}
      />

      <DemoModeNotice
        isFirebaseConfigured={isFirebaseConfigured}
        onOpenRepresentative={() => handleSelectSection('representante')}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {firestoreError && (
          <div
            role="alert"
            className="mb-6 p-4 rounded-md bg-[#FEE2E2] text-[#991B1B] border border-[#F8B4B4] text-sm"
          >
            {firestoreError}
          </div>
        )}

        {isLoadingFirestore ? (
          <div
            aria-busy="true"
            className="bg-white border border-[#E5DFD3] rounded-lg p-6 space-y-4"
          >
            <div className="h-6 w-48 bg-[#F2EDE4] rounded" />
            <div className="h-4 w-72 bg-[#F2EDE4] rounded" />
            <div className="h-20 w-full bg-[#FAF8F4] rounded border border-[#E5DFD3]" />
            <div className="h-20 w-full bg-[#FAF8F4] rounded border border-[#E5DFD3]" />
          </div>
        ) : (
          <>
            {activeSection === 'semana' && (
              <WeekView
                items={items}
                schedule={schedule}
                nextClass={nextClass}
                now={now}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                subjectFilter={subjectFilter}
                onSubjectChange={setSubjectFilter}
                canEdit={canEdit}
                onEditItem={handleEditFromMural}
                onNavigate={handleSelectSection}
              />
            )}

            {activeSection === 'avisos' && (
              <NoticesView
                items={items}
                now={now}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                subjectFilter={subjectFilter}
                onSubjectChange={setSubjectFilter}
                canEdit={canEdit}
                onEditItem={handleEditFromMural}
              />
            )}

            {activeSection === 'atividades' && (
              <ActivitiesView
                items={items}
                now={now}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                subjectFilter={subjectFilter}
                onSubjectChange={setSubjectFilter}
                canEdit={canEdit}
                onEditItem={handleEditFromMural}
              />
            )}

            {activeSection === 'materiais' && (
              <MaterialsView
                items={items}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                subjectFilter={subjectFilter}
                onSubjectChange={setSubjectFilter}
              />
            )}

            {activeSection === 'grade' && (
              <ScheduleView
                schedule={schedule}
                now={now}
                subjectFilter={subjectFilter}
                onSubjectChange={setSubjectFilter}
              />
            )}

            {activeSection === 'calendario' && (
              <CalendarView
                items={items}
                now={now}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                subjectFilter={subjectFilter}
                onSubjectChange={setSubjectFilter}
              />
            )}

            {activeSection === 'representante' && (
              <RepresentativeView
                items={items}
                isFirebaseConfigured={isFirebaseConfigured}
                firebaseProjectId={firebaseProjectId}
                bootstrappedEmail={BOOTSTRAPPED_REPRESENTATIVE_EMAIL}
                user={user}
                isAuthorizedUser={isAuthorizedUser}
                isCheckingAuth={isCheckingAuth}
                isLocalDemoEditMode={isLocalDemoEditMode}
                onEnableLocalDemoEdit={() => setIsLocalDemoEditMode(true)}
                onSignInGoogle={async () => {
                  await signInRepresentativeWithGoogle();
                }}
                onSignOut={signOutRepresentative}
                editingItem={editingItem}
                onSelectEditItem={setEditingItem}
                onSaveItem={handleSaveItem}
                onDeleteItem={handleDeleteItem}
                onImportValidRows={handleImportValidRows}
                onSeedFirestoreExamples={handleSeedFirestoreExamples}
                onAuthorizeRepresentativeUid={authorizeRepresentativeUidInFirestore}
                onBackToWeek={() => handleSelectSection('semana')}
              />
            )}
          </>
        )}
      </main>

      <footer className="border-t border-[#E5DFD3] bg-[#FAF8F4] mt-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#525B66]">
          <p>
            <strong className="font-semibold text-[#1C2026]">Muralia</strong> · Turma piloto — 1º
            ano de Ciência da Computação (projeto independente da universidade)
          </p>
          <p>
            {isFirebaseConfigured
              ? 'Sincronização compartilhada via Firebase Firestore'
              : 'Prévia em Demonstração local · Dados fictícios'}
          </p>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MuraliaApp />
    </ErrorBoundary>
  );
}
