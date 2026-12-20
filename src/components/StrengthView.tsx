import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  FileDown,
  History,
  Play,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ExerciseDefinition,
  ExerciseOverride,
  ExerciseSet,
  MUSCLE_GROUPS,
  MuscleGroup,
  StrengthWorkout,
  WorkoutExerciseEntry,
} from '../types/fitness';
import {
  formatDateLongPt,
  formatDateShortPt,
  formatMonthYearPt,
  getCurrentTimeHHMM,
  getDaysInMonthMatrix,
  getTodayKey,
  uid,
} from '../utils/format';
import { ExerciseDetailView } from './ExerciseDetailView';

interface StrengthViewProps {
  exercises: ExerciseDefinition[];
  overrides: Record<string, ExerciseOverride>;
  workouts: StrengthWorkout[];
  initialSubView?: 'menu' | 'workout' | 'library' | 'history';
  initialExerciseId?: string;
  onSaveWorkout: (workout: StrengthWorkout) => void;
  onDeleteWorkout: (id: string) => void;
  onAddCustomExercise: (exercise: ExerciseDefinition) => void;
  onUpdateExerciseOverride: (exerciseId: string, patch: ExerciseOverride) => void;
  onOpenPdfExport: () => void;
  onBackHome: () => void;
}

type StrengthSubView = 'menu' | 'workout' | 'library' | 'history' | 'detail' | 'summary';
const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export const StrengthView: React.FC<StrengthViewProps> = ({
  exercises,
  overrides,
  workouts,
  initialSubView = 'menu',
  initialExerciseId,
  onSaveWorkout,
  onDeleteWorkout,
  onAddCustomExercise,
  onUpdateExerciseOverride,
  onOpenPdfExport,
  onBackHome,
}) => {
  const [subView, setSubView] = useState<StrengthSubView>(
    initialExerciseId ? 'detail' : initialSubView
  );
  const [activeExerciseId, setActiveExerciseId] = useState<string | null>(
    initialExerciseId ?? null
  );

  // Active Workout State
  const [workoutDate, setWorkoutDate] = useState(getTodayKey());
  const [workoutStartTime, setWorkoutStartTime] = useState(getCurrentTimeHHMM());
  const [workoutNotes, setWorkoutNotes] = useState('');
  const [entries, setEntries] = useState<WorkoutExerciseEntry[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [finishedWorkout, setFinishedWorkout] = useState<StrengthWorkout | null>(null);

  // Batch set helper state per entry
  const [batchCount, setBatchCount] = useState<Record<string, string>>({});
  const [batchReps, setBatchReps] = useState<Record<string, string>>({});
  const [batchLoad, setBatchLoad] = useState<Record<string, string>>({});

  // Library Filter State
  const [search, setSearch] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<string>('Todos');

  // Custom Exercise Modal
  const [customOpen, setCustomOpen] = useState(false);
  const [cName, setCName] = useState('');
  const [cGroup, setCGroup] = useState<MuscleGroup>('Peitoral');
  const [cDesc, setCDesc] = useState('');
  const [cTip, setCTip] = useState('');
  const [cEquipment, setCEquipment] = useState('');
  const [cRequiresLoad, setCRequiresLoad] = useState(true);

  // History calendar/chart state
  const today = new Date();
  const [histYear, setHistYear] = useState(today.getFullYear());
  const [histMonth, setHistMonth] = useState(today.getMonth());
  const [selectedHistWorkoutId, setSelectedHistWorkoutId] = useState<string | null>(null);

  const filteredExercises = useMemo(() => {
    const q = search.trim().toLowerCase();
    return exercises.filter((ex) => {
      if (selectedGroup === 'Personalizados' && !ex.isCustom) return false;
      if (
        selectedGroup !== 'Todos' &&
        selectedGroup !== 'Personalizados' &&
        ex.muscleGroup !== selectedGroup
      ) {
        return false;
      }
      if (!q) return true;
      return (
        ex.name.toLowerCase().includes(q) ||
        ex.muscleGroup.toLowerCase().includes(q) ||
        ex.description.toLowerCase().includes(q)
      );
    });
  }, [exercises, search, selectedGroup]);

  const activeExercise = useMemo(
    () => exercises.find((e) => e.id === activeExerciseId) ?? null,
    [exercises, activeExerciseId]
  );

  const startNewWorkout = () => {
    setWorkoutDate(getTodayKey());
    setWorkoutStartTime(getCurrentTimeHHMM());
    setWorkoutNotes('');
    setEntries([]);
    setSubView('workout');
  };

  const addExerciseToWorkout = (ex: ExerciseDefinition) => {
    const newEntry: WorkoutExerciseEntry = {
      id: uid('ent'),
      exerciseId: ex.id,
      exerciseName: ex.name,
      muscleGroup: ex.muscleGroup,
      requiresLoad: ex.requiresLoad,
      sets: [
        {
          id: uid('set'),
          setNumber: 1,
          reps: 12,
          loadKg: ex.requiresLoad ? 10 : undefined,
        },
      ],
      notes: '',
    };
    setEntries((prev) => [...prev, newEntry]);
    setPickerOpen(false);
    if (subView !== 'workout') {
      setSubView('workout');
    }
  };

  const addSingleSet = (entryId: string) => {
    setEntries((prev) =>
      prev.map((ent) => {
        if (ent.id !== entryId) return ent;
        const last = ent.sets[ent.sets.length - 1];
        const next: ExerciseSet = {
          id: uid('set'),
          setNumber: ent.sets.length + 1,
          reps: last?.reps ?? 12,
          loadKg: ent.requiresLoad ? (last?.loadKg ?? 0) : undefined,
        };
        return { ...ent, sets: [...ent.sets, next] };
      })
    );
  };

  const addBatchSets = (entryId: string) => {
    const count = Math.min(12, Math.max(1, parseInt(batchCount[entryId] || '3', 10)));
    const reps = Math.max(1, parseInt(batchReps[entryId] || '12', 10));
    const load = parseFloat((batchLoad[entryId] || '0').replace(',', '.'));
    setEntries((prev) =>
      prev.map((ent) => {
        if (ent.id !== entryId) return ent;
        const startNum = ent.sets.length;
        const added: ExerciseSet[] = Array.from({ length: count }).map((_, i) => ({
          id: uid('set'),
          setNumber: startNum + i + 1,
          reps,
          loadKg: ent.requiresLoad ? (Number.isNaN(load) ? 0 : load) : undefined,
        }));
        return { ...ent, sets: [...ent.sets, ...added] };
      })
    );
  };

  const updateSetField = (
    entryId: string,
    setId: string,
    field: 'reps' | 'loadKg',
    val: string
  ) => {
    setEntries((prev) =>
      prev.map((ent) => {
        if (ent.id !== entryId) return ent;
        return {
          ...ent,
          sets: ent.sets.map((s) => {
            if (s.id !== setId) return s;
            if (field === 'reps') return { ...s, reps: Math.max(0, parseInt(val, 10) || 0) };
            const parsed = val === '' ? undefined : Math.max(0, parseFloat(val.replace(',', '.')) || 0);
            return { ...s, loadKg: parsed };
          }),
        };
      })
    );
  };

  const removeSet = (entryId: string, setId: string) => {
    setEntries((prev) =>
      prev.map((ent) => {
        if (ent.id !== entryId) return ent;
        const nextSets = ent.sets
          .filter((s) => s.id !== setId)
          .map((s, idx) => ({ ...s, setNumber: idx + 1 }));
        return { ...ent, sets: nextSets };
      })
    );
  };

  const handleFinishWorkout = () => {
    if (entries.length === 0) return;
    const saved: StrengthWorkout = {
      id: uid('wrk'),
      date: workoutDate,
      startTime: workoutStartTime,
      endTime: getCurrentTimeHHMM(),
      exercises: entries,
      notes: workoutNotes.trim() || undefined,
      createdAt: new Date().toISOString(),
    };
    onSaveWorkout(saved);
    setFinishedWorkout(saved);
    setEntries([]);
    setWorkoutNotes('');
    setSubView('summary');
  };

  const handleCreateCustomExercise = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cName.trim()) return;
    const created: ExerciseDefinition = {
      id: uid('cust'),
      name: cName.trim(),
      muscleGroup: cGroup,
      description: cDesc.trim() || 'Exercício personalizado cadastrado pela usuária.',
      tip: cTip.trim() || undefined,
      equipment: cEquipment.trim() || undefined,
      requiresLoad: cRequiresLoad,
      isCustom: true,
    };
    onAddCustomExercise(created);
    setCName('');
    setCDesc('');
    setCTip('');
    setCEquipment('');
    setCRequiresLoad(true);
    setCustomOpen(false);
    if (subView === 'workout') {
      addExerciseToWorkout(created);
    }
  };

  // History calendar & frequency chart data
  const sortedWorkouts = useMemo(
    () => [...workouts].sort((a, b) => (b.date + b.startTime).localeCompare(a.date + a.startTime)),
    [workouts]
  );

  const histMatrix = useMemo(() => getDaysInMonthMatrix(histYear, histMonth), [histYear, histMonth]);
  const workoutDatesSet = useMemo(() => new Set(workouts.map((w) => w.date)), [workouts]);

  const frequencyChartData = useMemo(() => {
    const map = new Map<string, { month: string; treinos: number }>();
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      map.set(key, {
        month: d.toLocaleDateString('pt-BR', { month: 'short' }),
        treinos: 0,
      });
    }
    for (const w of workouts) {
      const key = w.date.slice(0, 7);
      const entry = map.get(key);
      if (entry) entry.treinos += 1;
    }
    return Array.from(map.values());
  }, [workouts]);

  const baseCount = exercises.filter((e) => !e.isCustom).length;
  const customCount = exercises.filter((e) => e.isCustom).length;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-6 pb-10">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button
          type="button"
          onClick={() => {
            if (subView === 'detail') {
              setSubView('library');
            } else if (subView !== 'menu') {
              setSubView('menu');
            } else {
              onBackHome();
            }
          }}
          className="w-10 h-10 rounded-full bg-white border border-[#EFE3EA] flex items-center justify-center text-[#5E4E5B] hover:border-[#B79CED] transition-colors shrink-0"
          aria-label="Voltar"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#3B2D39]">
            Musculação
          </h1>
          <p className="text-xs sm:text-sm text-[#6E5D6B]">
            Treinos livres, biblioteca completa e evolução detalhada das suas séries.
          </p>
        </div>
      </div>

      {/* Main Menu: 3 actions */}
      {subView === 'menu' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={startNewWorkout}
            className="text-left bg-white rounded-3xl border border-[#EFE3EA] hover:border-[#E48BAE] p-6 transition-all hover:-translate-y-0.5"
          >
            <div className="w-12 h-12 rounded-2xl bg-[#FDF3F7] text-[#C95B84] flex items-center justify-center mb-4">
              <Play className="w-5 h-5" />
            </div>
            <h2 className="font-display text-xl font-semibold text-[#3B2D39]">
              Iniciar treino
            </h2>
            <p className="text-xs text-[#6E5D6B] mt-1.5 leading-relaxed">
              Monte sua sessão livre do dia e registre séries, repetições e cargas.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setSubView('library')}
            className="text-left bg-white rounded-3xl border border-[#EFE3EA] hover:border-[#B79CED] p-6 transition-all hover:-translate-y-0.5"
          >
            <div className="w-12 h-12 rounded-2xl bg-[#F6F2FD] text-[#7C5DB8] flex items-center justify-center mb-4">
              <BookOpen className="w-5 h-5" />
            </div>
            <h2 className="font-display text-xl font-semibold text-[#3B2D39]">
              Biblioteca de exercícios
            </h2>
            <p className="text-xs text-[#6E5D6B] mt-1.5 leading-relaxed">
              {baseCount} exercícios originais{customCount > 0 ? ` + ${customCount} personalizados` : ''}.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setSubView('history')}
            className="text-left bg-white rounded-3xl border border-[#EFE3EA] hover:border-[#9BC4AB] p-6 transition-all hover:-translate-y-0.5"
          >
            <div className="w-12 h-12 rounded-2xl bg-[#EFF7F2] text-[#4F7E63] flex items-center justify-center mb-4">
              <History className="w-5 h-5" />
            </div>
            <h2 className="font-display text-xl font-semibold text-[#3B2D39]">
              Histórico
            </h2>
            <p className="text-xs text-[#6E5D6B] mt-1.5 leading-relaxed">
              Consulte treinos anteriores, frequência e exporte seu PDF completo.
            </p>
          </button>
        </div>
      )}

      {/* Active Workout Logger */}
      {subView === 'workout' && (
        <div className="space-y-5">
          <div className="bg-white rounded-3xl border border-[#EFE3EA] p-5 sm:p-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#5E4E5B] mb-1">Data do treino</label>
                <input
                  type="date"
                  value={workoutDate}
                  onChange={(e) => setWorkoutDate(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-[#FFFBFD] border border-[#E7D8E2] text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5E4E5B] mb-1">Horário de início</label>
                <input
                  type="time"
                  value={workoutStartTime}
                  onChange={(e) => setWorkoutStartTime(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-[#FFFBFD] border border-[#E7D8E2] text-sm tabular-nums"
                />
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="inline-flex items-center gap-2 px-4 h-11 rounded-xl bg-[#C95B84] hover:bg-[#B1466F] text-white text-sm font-medium"
              >
                <Plus className="w-4 h-4" />
                Adicionar exercício
              </button>
              <button
                type="button"
                onClick={() => setCustomOpen(true)}
                className="inline-flex items-center gap-2 px-4 h-11 rounded-xl bg-[#F6F2FD] hover:bg-[#EAE2FA] text-[#7C5DB8] text-sm font-medium"
              >
                <Dumbbell className="w-4 h-4" />
                Exercício personalizado
              </button>
            </div>
          </div>

          {entries.length === 0 ? (
            <div className="bg-white rounded-3xl border border-dashed border-[#E2CED9] p-10 text-center">
              <Dumbbell className="w-8 h-8 text-[#C5A7B8] mx-auto mb-3" />
              <p className="text-sm font-medium text-[#3B2D39]">Seu treino está pronto para começar</p>
              <p className="text-xs text-[#6E5D6B] mt-1">
                Escolha livremente os exercícios que vai fazer hoje — sem precisar seguir fichas fixas.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {entries.map((entry) => (
                <div
                  key={entry.id}
                  className="bg-white rounded-3xl border border-[#EFE3EA] p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-medium text-[#7C5DB8]">{entry.muscleGroup}</p>
                      <h3 className="font-display text-lg font-semibold text-[#3B2D39]">
                        {entry.exerciseName}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEntries((prev) => prev.filter((x) => x.id !== entry.id))}
                      className="w-9 h-9 rounded-lg flex items-center justify-center text-[#9E8B9B] hover:text-[#B1466F] hover:bg-[#FDF3F7]"
                      aria-label="Remover exercício"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Sets List */}
                  <div className="space-y-2">
                    <div
                      className={`grid ${
                        entry.requiresLoad
                          ? 'grid-cols-[54px_1fr_1fr_36px]'
                          : 'grid-cols-[54px_1fr_36px]'
                      } gap-2 text-[11px] font-medium text-[#7E6D7B] px-1`}
                    >
                      <span>Série</span>
                      <span>Repetições</span>
                      {entry.requiresLoad && <span>Carga (kg)</span>}
                      <span />
                    </div>
                    {entry.sets.map((s) => (
                      <div
                        key={s.id}
                        className={`grid ${
                          entry.requiresLoad
                            ? 'grid-cols-[54px_1fr_1fr_36px]'
                            : 'grid-cols-[54px_1fr_36px]'
                        } gap-2 items-center`}
                      >
                        <span className="text-xs font-mono font-medium text-[#6E5D6B] pl-2 tabular-nums">
                          #{s.setNumber}
                        </span>
                        <input
                          type="number"
                          min={0}
                          value={s.reps}
                          onChange={(e) => updateSetField(entry.id, s.id, 'reps', e.target.value)}
                          className="h-10 px-3 rounded-xl bg-[#FFFBFD] border border-[#E7D8E2] text-sm font-mono tabular-nums"
                        />
                        {entry.requiresLoad && (
                          <input
                            type="number"
                            step="0.5"
                            min={0}
                            value={s.loadKg ?? ''}
                            placeholder="0"
                            onChange={(e) => updateSetField(entry.id, s.id, 'loadKg', e.target.value)}
                            className="h-10 px-3 rounded-xl bg-[#FFFBFD] border border-[#E7D8E2] text-sm font-mono tabular-nums"
                          />
                        )}
                        <button
                          type="button"
                          onClick={() => removeSet(entry.id, s.id)}
                          className="w-9 h-9 rounded-lg flex items-center justify-center text-[#9E8B9B] hover:text-[#B1466F]"
                          aria-label="Remover série"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Quick Single & Batch Add Sets */}
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#F5EEF2]">
                    <button
                      type="button"
                      onClick={() => addSingleSet(entry.id)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#FDF3F7] text-[#C95B84] text-xs font-medium min-h-[38px]"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      1 série
                    </button>

                    <div className="flex items-center gap-1.5 bg-[#F6F2FD] rounded-xl px-2 py-1">
                      <input
                        type="number"
                        min={1}
                        max={12}
                        placeholder="3"
                        value={batchCount[entry.id] ?? ''}
                        onChange={(e) =>
                          setBatchCount((p) => ({ ...p, [entry.id]: e.target.value }))
                        }
                        className="w-11 h-7 px-1.5 rounded-lg bg-white text-xs font-mono text-center"
                        aria-label="Quantidade de séries"
                      />
                      <span className="text-[11px] text-[#6E5D6B]">×</span>
                      <input
                        type="number"
                        min={1}
                        placeholder="12"
                        value={batchReps[entry.id] ?? ''}
                        onChange={(e) =>
                          setBatchReps((p) => ({ ...p, [entry.id]: e.target.value }))
                        }
                        className="w-11 h-7 px-1.5 rounded-lg bg-white text-xs font-mono text-center"
                        aria-label="Repetições"
                      />
                      {entry.requiresLoad && (
                        <>
                          <span className="text-[11px] text-[#6E5D6B]">@</span>
                          <input
                            type="number"
                            step="0.5"
                            min={0}
                            placeholder="kg"
                            value={batchLoad[entry.id] ?? ''}
                            onChange={(e) =>
                              setBatchLoad((p) => ({ ...p, [entry.id]: e.target.value }))
                            }
                            className="w-14 h-7 px-1.5 rounded-lg bg-white text-xs font-mono text-center"
                            aria-label="Carga em kg"
                          />
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => addBatchSets(entry.id)}
                        className="px-2.5 h-7 rounded-lg bg-[#7C5DB8] text-white text-[11px] font-medium whitespace-nowrap"
                      >
                        Preencher várias
                      </button>
                    </div>
                  </div>

                  <input
                    type="text"
                    value={entry.notes ?? ''}
                    onChange={(e) =>
                      setEntries((prev) =>
                        prev.map((x) => (x.id === entry.id ? { ...x, notes: e.target.value } : x))
                      )
                    }
                    placeholder="Observação opcional deste exercício..."
                    className="w-full h-10 px-3 rounded-xl bg-[#FAF6F8] text-xs text-[#3B2D39] placeholder:text-[#968392] focus:outline-none focus:ring-2 focus:ring-[#FBE6EE]"
                  />
                </div>
              ))}
            </div>
          )}

          {entries.length > 0 && (
            <div className="bg-white rounded-3xl border border-[#EFE3EA] p-5 space-y-3">
              <textarea
                rows={2}
                value={workoutNotes}
                onChange={(e) => setWorkoutNotes(e.target.value)}
                placeholder="Observações gerais do treino (opcional)..."
                className="w-full p-3 rounded-xl bg-[#FFFBFD] border border-[#E7D8E2] text-sm"
              />
              <button
                type="button"
                onClick={handleFinishWorkout}
                className="w-full h-12 rounded-2xl bg-[#C95B84] hover:bg-[#B1466F] text-white font-medium text-sm transition-colors inline-flex items-center justify-center gap-2"
              >
                <Check className="w-4 h-4" />
                Finalizar treino
              </button>
            </div>
          )}
        </div>
      )}

      {/* Finished Workout Summary & Gentle Celebration */}
      {subView === 'summary' && finishedWorkout && (
        <div className="bg-white rounded-3xl border border-[#EFE3EA] p-6 sm:p-8 space-y-5">
          <div className="text-center py-2">
            <div className="w-14 h-14 mx-auto rounded-full bg-[#FDF3F7] text-[#C95B84] flex items-center justify-center mb-3">
              <Sparkles className="w-7 h-7" />
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#3B2D39]">
              Treino concluído com carinho
            </h2>
            <p className="text-sm text-[#6E5D6B] mt-1.5">
              Mais um passo gentil na sua rotina. Seu registro foi salvo e seu jardim ganhou uma flor para {formatDateShortPt(finishedWorkout.date)}.
            </p>
          </div>

          <div className="divide-y divide-[#F3EBF0] border-t border-b border-[#F3EBF0]">
            {finishedWorkout.exercises.map((ex) => (
              <div key={ex.id} className="py-3.5">
                <p className="text-sm font-semibold text-[#3B2D39]">
                  {ex.exerciseName}{' '}
                  <span className="font-normal text-xs text-[#7C5DB8]">· {ex.muscleGroup}</span>
                </p>
                <p className="text-xs text-[#5E4E5B] font-mono tabular-nums mt-1">
                  {ex.sets
                    .map((s) =>
                      ex.requiresLoad
                        ? `S${s.setNumber}: ${s.reps}x${s.loadKg ?? 0}kg`
                        : `S${s.setNumber}: ${s.reps} reps`
                    )
                    .join('  ·  ')}
                </p>
                {ex.notes && <p className="text-xs text-[#6E5D6B] italic mt-1">{ex.notes}</p>}
              </div>
            ))}
          </div>

          {finishedWorkout.notes && (
            <p className="text-xs text-[#6E5D6B] bg-[#FAF6F8] rounded-xl p-3">
              {finishedWorkout.notes}
            </p>
          )}

          <div className="flex flex-col sm:flex-row gap-3 justify-end">
            <button
              type="button"
              onClick={() => setSubView('history')}
              className="h-11 px-5 rounded-xl bg-[#F6F2FD] text-[#7C5DB8] text-sm font-medium"
            >
              Ver no histórico
            </button>
            <button
              type="button"
              onClick={() => setSubView('menu')}
              className="h-11 px-6 rounded-xl bg-[#C95B84] text-white text-sm font-medium"
            >
              Concluir
            </button>
          </div>
        </div>
      )}

      {/* Exercise Library */}
      {subView === 'library' && (
        <div className="space-y-4">
          <div className="bg-white rounded-3xl border border-[#EFE3EA] p-4 sm:p-5 space-y-3">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#9E8B9B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar exercício por nome ou descrição..."
                  className="w-full h-11 pl-10 pr-4 rounded-xl bg-[#FFFBFD] border border-[#E7D8E2] text-sm focus:outline-none focus:border-[#7C5DB8]"
                />
              </div>
              <button
                type="button"
                onClick={() => setCustomOpen(true)}
                className="inline-flex items-center justify-center gap-2 px-4 h-11 rounded-xl bg-[#7C5DB8] hover:bg-[#6A4CA3] text-white text-sm font-medium whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                Adicionar exercício personalizado
              </button>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {['Todos', 'Personalizados', ...MUSCLE_GROUPS].map((grp) => (
                <button
                  key={grp}
                  type="button"
                  onClick={() => setSelectedGroup(grp)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 min-h-[34px] transition-colors ${
                    selectedGroup === grp
                      ? 'bg-[#EAE2FA] text-[#6A4CA3]'
                      : 'bg-[#FAF6F8] text-[#6E5D6B] hover:text-[#3B2D39]'
                  }`}
                >
                  {grp}
                </button>
              ))}
            </div>
            <p className="text-xs text-[#6E5D6B] tabular-nums">
              Exibindo {filteredExercises.length} de {exercises.length} exercícios
            </p>
          </div>

          <div className="bg-white rounded-3xl border border-[#EFE3EA] divide-y divide-[#F3EBF0] overflow-hidden">
            {filteredExercises.length === 0 ? (
              <p className="p-8 text-center text-sm text-[#6E5D6B]">
                Nenhum exercício encontrado com esse filtro.
              </p>
            ) : (
              filteredExercises.map((ex) => (
                <div
                  key={ex.id}
                  className="p-4 sm:px-5 flex items-center justify-between gap-3 hover:bg-[#FFF9FB] transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveExerciseId(ex.id);
                      setSubView('detail');
                    }}
                    className="text-left min-w-0 flex-1"
                  >
                    <p className="text-sm font-semibold text-[#3B2D39] truncate">{ex.name}</p>
                    <p className="text-xs text-[#7C5DB8] mt-0.5">
                      {ex.muscleGroup}
                      {ex.isCustom ? ' · Personalizado' : ''}
                      {!ex.requiresLoad ? ' · Peso corporal' : ''}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => addExerciseToWorkout(ex)}
                    className="px-3.5 py-2 rounded-xl bg-[#FDF3F7] hover:bg-[#FBE6EE] text-[#C95B84] text-xs font-medium whitespace-nowrap shrink-0 min-h-[38px]"
                  >
                    + Treino
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Individual Exercise Page */}
      {subView === 'detail' && activeExercise && (
        <ExerciseDetailView
          exercise={activeExercise}
          override={overrides[activeExercise.id]}
          workouts={workouts}
          onBack={() => setSubView('library')}
          onUpdateOverride={onUpdateExerciseOverride}
          onOpenNewCustom={() => setCustomOpen(true)}
          onAddToWorkout={addExerciseToWorkout}
        />
      )}

      {/* Strength History Tab */}
      {subView === 'history' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-[#FDF3F7] rounded-3xl border border-[#F2D3DF] p-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#3B2D39]">
                Exportar histórico completo
              </h2>
              <p className="text-xs text-[#6E5D6B]">
                Gere um PDF com todos os seus treinos, exercícios personalizados e detalhes de cada série.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenPdfExport}
              className="inline-flex items-center justify-center gap-2 px-5 h-11 rounded-2xl bg-[#C95B84] hover:bg-[#B1466F] text-white text-sm font-medium whitespace-nowrap shrink-0"
            >
              <FileDown className="w-4 h-4" />
              Exportar histórico em PDF
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Frequency Calendar */}
            <div className="bg-white rounded-3xl border border-[#EFE3EA] p-5">
              <div className="flex items-center justify-between mb-3">
                <button
                  type="button"
                  onClick={() => {
                    if (histMonth === 0) {
                      setHistMonth(11);
                      setHistYear((y) => y - 1);
                    } else setHistMonth((m) => m - 1);
                  }}
                  className="w-9 h-9 rounded-full hover:bg-[#FAF6F8] flex items-center justify-center"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <h3 className="font-display text-base font-semibold text-[#3B2D39]">
                  {formatMonthYearPt(histYear, histMonth)}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    if (histMonth === 11) {
                      setHistMonth(0);
                      setHistYear((y) => y + 1);
                    } else setHistMonth((m) => m + 1);
                  }}
                  className="w-9 h-9 rounded-full hover:bg-[#FAF6F8] flex items-center justify-center"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-[#7E6D7B] mb-1.5">
                {WEEKDAYS.map((d) => (
                  <div key={d}>{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {histMatrix.map((dk, i) => {
                  if (!dk) return <div key={`e-${i}`} />;
                  const trained = workoutDatesSet.has(dk);
                  return (
                    <div
                      key={dk}
                      className={`h-8 rounded-lg flex items-center justify-center text-xs tabular-nums ${
                        trained
                          ? 'bg-[#EAE2FA] text-[#6A4CA3] font-semibold'
                          : 'text-[#8B7888]'
                      }`}
                    >
                      {Number(dk.slice(8, 10))}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Frequency Chart */}
            <div className="bg-white rounded-3xl border border-[#EFE3EA] p-5">
              <h3 className="font-display text-base font-semibold text-[#3B2D39] mb-3">
                Frequência nos últimos 6 meses
              </h3>
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={frequencyChartData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1E6EC" />
                    <XAxis dataKey="month" tick={{ fill: '#6E5D6B', fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fill: '#6E5D6B', fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{ borderRadius: 12, border: '1px solid #EFE3EA', fontSize: 12 }}
                    />
                    <Bar dataKey="treinos" name="Treinos" fill="#A990DE" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Sessions List */}
          <div className="bg-white rounded-3xl border border-[#EFE3EA] p-5 sm:p-6">
            <h3 className="font-display text-lg font-semibold text-[#3B2D39] mb-4">
              Sessões registradas
            </h3>
            {sortedWorkouts.length === 0 ? (
              <p className="text-sm text-[#6E5D6B]">
                Você ainda não registrou nenhum treino de musculação.
              </p>
            ) : (
              <div className="space-y-3">
                {sortedWorkouts.map((w) => {
                  const expanded = selectedHistWorkoutId === w.id;
                  return (
                    <div
                      key={w.id}
                      className="rounded-2xl border border-[#EFE3EA] overflow-hidden"
                    >
                      <div className="p-4 flex items-center justify-between gap-3 bg-[#FFFBFD]">
                        <button
                          type="button"
                          onClick={() => setSelectedHistWorkoutId(expanded ? null : w.id)}
                          className="text-left min-w-0 flex-1"
                        >
                          <p className="text-sm font-semibold text-[#3B2D39]">
                            {formatDateLongPt(w.date)}
                          </p>
                          <p className="text-xs text-[#6E5D6B] tabular-nums mt-0.5">
                            {w.startTime} · {w.exercises.length} {w.exercises.length === 1 ? 'exercício' : 'exercícios'}
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteWorkout(w.id)}
                          className="w-9 h-9 rounded-lg flex items-center justify-center text-[#9E8B9B] hover:text-[#B1466F] hover:bg-[#FDF3F7]"
                          aria-label="Excluir treino"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      {expanded && (
                        <div className="p-4 border-t border-[#F3EBF0] divide-y divide-[#F5EEF2]">
                          {w.exercises.map((ex) => (
                            <div key={ex.id} className="py-2.5">
                              <p className="text-sm font-medium text-[#3B2D39]">
                                {ex.exerciseName}{' '}
                                <span className="text-xs text-[#7C5DB8]">· {ex.muscleGroup}</span>
                              </p>
                              <div className="mt-1 space-y-0.5 text-xs font-mono text-[#5E4E5B] tabular-nums">
                                {ex.sets.map((s) => (
                                  <div key={s.id}>
                                    Série {s.setNumber}: {s.reps} reps
                                    {ex.requiresLoad
                                      ? ` · ${s.loadKg ?? 0} kg`
                                      : ' · Peso corporal'}
                                  </div>
                                ))}
                              </div>
                              {ex.notes && (
                                <p className="text-xs text-[#6E5D6B] italic mt-1">{ex.notes}</p>
                              )}
                            </div>
                          ))}
                          {w.notes && (
                            <p className="pt-2.5 text-xs text-[#6E5D6B]">
                              Observação geral: {w.notes}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Exercise Picker Modal */}
      {pickerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#3B2D39]/40 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-3xl w-full max-w-xl max-h-[85vh] flex flex-col border border-[#EFE3EA] overflow-hidden shadow-xl">
            <div className="px-5 py-4 border-b border-[#EFE3EA] flex items-center justify-between gap-3">
              <h3 className="font-display text-lg font-semibold text-[#3B2D39]">
                Escolher exercício
              </h3>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="w-9 h-9 rounded-full hover:bg-[#FAF6F8] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 border-b border-[#F3EBF0] space-y-2.5">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar exercício..."
                className="w-full h-10 px-3.5 rounded-xl bg-[#FFFBFD] border border-[#E7D8E2] text-sm"
              />
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {['Todos', 'Personalizados', ...MUSCLE_GROUPS].map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setSelectedGroup(g)}
                    className={`px-3 py-1 rounded-lg text-xs whitespace-nowrap shrink-0 ${
                      selectedGroup === g ? 'bg-[#EAE2FA] text-[#6A4CA3] font-medium' : 'bg-[#FAF6F8] text-[#6E5D6B]'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>
            <div className="overflow-y-auto divide-y divide-[#F5EEF2] flex-1">
              {filteredExercises.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => addExerciseToWorkout(ex)}
                  className="w-full px-5 py-3 text-left hover:bg-[#FDF3F7] transition-colors flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#3B2D39] truncate">{ex.name}</p>
                    <p className="text-xs text-[#7C5DB8]">{ex.muscleGroup}</p>
                  </div>
                  <Plus className="w-4 h-4 text-[#C95B84] shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Custom Exercise Modal */}
      {customOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#3B2D39]/40 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleCreateCustomExercise}
            className="bg-white rounded-3xl w-full max-w-lg border border-[#EFE3EA] p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-semibold text-[#3B2D39]">
                Adicionar exercício personalizado
              </h3>
              <button
                type="button"
                onClick={() => setCustomOpen(false)}
                className="w-9 h-9 rounded-full hover:bg-[#FAF6F8] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5E4E5B] mb-1">Nome do exercício</label>
              <input
                required
                value={cName}
                onChange={(e) => setCName(e.target.value)}
                placeholder="Ex.: Elevação pélvica com pausa"
                className="w-full h-11 px-3 rounded-xl bg-[#FFFBFD] border border-[#E7D8E2] text-sm"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#5E4E5B] mb-1">Grupo muscular</label>
                <select
                  value={cGroup}
                  onChange={(e) => setCGroup(e.target.value as MuscleGroup)}
                  className="w-full h-11 px-3 rounded-xl bg-[#FFFBFD] border border-[#E7D8E2] text-sm"
                >
                  {MUSCLE_GROUPS.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5E4E5B] mb-1">Equipamento (opcional)</label>
                <input
                  value={cEquipment}
                  onChange={(e) => setCEquipment(e.target.value)}
                  placeholder="Ex.: Halteres, elástico..."
                  className="w-full h-11 px-3 rounded-xl bg-[#FFFBFD] border border-[#E7D8E2] text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5E4E5B] mb-1">Descrição de execução</label>
              <textarea
                rows={2}
                value={cDesc}
                onChange={(e) => setCDesc(e.target.value)}
                placeholder="Explique como executar o movimento..."
                className="w-full p-3 rounded-xl bg-[#FFFBFD] border border-[#E7D8E2] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5E4E5B] mb-1">Dica opcional</label>
              <input
                value={cTip}
                onChange={(e) => setCTip(e.target.value)}
                placeholder="Lembrete postural ou de respiração..."
                className="w-full h-11 px-3 rounded-xl bg-[#FFFBFD] border border-[#E7D8E2] text-sm"
              />
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-[#5E4E5B]">
              <input
                type="checkbox"
                checked={cRequiresLoad}
                onChange={(e) => setCRequiresLoad(e.target.checked)}
                className="rounded accent-[#C95B84]"
              />
              Utiliza carga externa (kg)
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCustomOpen(false)}
                className="h-10 px-4 rounded-xl text-sm text-[#6E5D6B]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="h-10 px-5 rounded-xl bg-[#7C5DB8] hover:bg-[#6A4CA3] text-white text-sm font-medium"
              >
                Salvar exercício
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
