import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Edit3,
  GitCompare,
  Plus,
  StickyNote,
  X,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ExerciseDefinition,
  ExerciseOverride,
  MUSCLE_GROUPS,
  MuscleGroup,
  StatsPeriod,
  StrengthWorkout,
  WorkoutExerciseEntry,
} from '../types/fitness';
import {
  formatDateCompactPt,
  formatDateShortPt,
  getPeriodStartKey,
} from '../utils/format';

interface ExerciseDetailViewProps {
  exercise: ExerciseDefinition;
  override?: ExerciseOverride;
  workouts: StrengthWorkout[];
  onBack: () => void;
  onUpdateOverride: (exerciseId: string, patch: ExerciseOverride) => void;
  onOpenNewCustom: () => void;
  onAddToWorkout?: (exercise: ExerciseDefinition) => void;
}

interface SessionRow {
  workoutId: string;
  date: string;
  startTime: string;
  entry: WorkoutExerciseEntry;
  maxLoad: number;
  totalReps: number;
  setCount: number;
}

export const ExerciseDetailView: React.FC<ExerciseDetailViewProps> = ({
  exercise,
  override,
  workouts,
  onBack,
  onUpdateOverride,
  onOpenNewCustom,
  onAddToWorkout,
}) => {
  const [period, setPeriod] = useState<StatsPeriod>('year');
  const [compareMode, setCompareMode] = useState(false);
  const [compareAStart, setCompareAStart] = useState(() => getPeriodStartKey('month'));
  const [compareAEnd, setCompareAEnd] = useState(() => new Date().toISOString().slice(0, 10));
  const [compareBStart, setCompareBStart] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    d.setDate(1);
    return d.toISOString().slice(0, 10);
  });
  const [compareBEnd, setCompareBEnd] = useState(() => {
    const d = new Date();
    d.setDate(0);
    return d.toISOString().slice(0, 10);
  });

  const [selectedSession, setSelectedSession] = useState<SessionRow | null>(null);
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(exercise.name);
  const [editGroup, setEditGroup] = useState<MuscleGroup>(exercise.muscleGroup);
  const [editDesc, setEditDesc] = useState(exercise.description);
  const [editTip, setEditTip] = useState(exercise.tip ?? '');
  const [editRequiresLoad, setEditRequiresLoad] = useState(exercise.requiresLoad);

  const [noteOpen, setNoteOpen] = useState(false);
  const [personalNote, setPersonalNote] = useState(override?.personalNotes ?? '');

  // All sessions where this exercise appeared
  const allSessions = useMemo<SessionRow[]>(() => {
    const rows: SessionRow[] = [];
    for (const w of workouts) {
      for (const entry of w.exercises) {
        if (entry.exerciseId === exercise.id) {
          const maxLoad = entry.sets.reduce((m, s) => Math.max(m, s.loadKg ?? 0), 0);
          const totalReps = entry.sets.reduce((sum, s) => sum + (s.reps || 0), 0);
          rows.push({
            workoutId: w.id,
            date: w.date,
            startTime: w.startTime,
            entry,
            maxLoad,
            totalReps,
            setCount: entry.sets.length,
          });
        }
      }
    }
    return rows.sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime));
  }, [workouts, exercise.id]);

  const startKey = getPeriodStartKey(period);
  const filteredSessions = useMemo(
    () => allSessions.filter((s) => s.date >= startKey),
    [allSessions, startKey]
  );

  const chartData = useMemo(
    () =>
      filteredSessions.map((s) => ({
        dateLabel: formatDateCompactPt(s.date),
        fullDate: formatDateShortPt(s.date),
        value: exercise.requiresLoad ? s.maxLoad : s.totalReps,
        sets: s.setCount,
      })),
    [filteredSessions, exercise.requiresLoad]
  );

  const compareStats = useMemo(() => {
    const calc = (start: string, end: string) => {
      const list = allSessions.filter((s) => s.date >= start && s.date <= end);
      const maxVal = list.reduce(
        (m, s) => Math.max(m, exercise.requiresLoad ? s.maxLoad : s.totalReps),
        0
      );
      const totalReps = list.reduce((sum, s) => sum + s.totalReps, 0);
      return { count: list.length, maxVal, totalReps };
    };
    return {
      a: calc(compareAStart, compareAEnd),
      b: calc(compareBStart, compareBEnd),
    };
  }, [allSessions, compareAStart, compareAEnd, compareBStart, compareBEnd, exercise.requiresLoad]);

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateOverride(exercise.id, {
      ...override,
      name: editName.trim() || exercise.name,
      muscleGroup: editGroup,
      description: editDesc.trim() || exercise.description,
      tip: editTip.trim(),
      requiresLoad: editRequiresLoad,
    });
    setEditing(false);
  };

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateOverride(exercise.id, {
      ...override,
      personalNotes: personalNote.trim(),
    });
    setNoteOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Compact Header / Intro */}
      <div className="bg-white rounded-3xl border border-[#EFE3EA] p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={onBack}
            className="w-10 h-10 rounded-full bg-[#FAF6F8] flex items-center justify-center text-[#5E4E5B] hover:bg-[#FDF3F7] shrink-0"
            aria-label="Voltar à biblioteca"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-[#7C5DB8] font-medium">
              {exercise.muscleGroup}
              {exercise.isCustom ? ' · Personalizado' : ''}
              {exercise.equipment ? ` · ${exercise.equipment}` : ''}
            </p>
            <h2 className="font-display text-2xl font-semibold text-[#3B2D39] mt-0.5">
              {exercise.name}
            </h2>
            <p className="text-sm leading-relaxed text-[#5E4E5B] mt-2">
              {exercise.description}
            </p>
            {exercise.tip && (
              <p className="text-xs text-[#6E5D6B] mt-2 bg-[#F6F2FD] rounded-xl px-3.5 py-2.5">
                Dica de execução: {exercise.tip}
              </p>
            )}
            {override?.personalNotes && (
              <p className="text-xs text-[#6E5D6B] mt-2 bg-[#FDF3F7] rounded-xl px-3.5 py-2.5">
                Minhas observações: {override.personalNotes}
              </p>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="mt-5 pt-4 border-t border-[#F3EBF0] flex flex-wrap gap-2">
          {onAddToWorkout && (
            <button
              type="button"
              onClick={() => onAddToWorkout(exercise)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C95B84] hover:bg-[#B1466F] text-white text-xs font-medium min-h-[40px]"
            >
              <Plus className="w-3.5 h-3.5" />
              Adicionar ao treino
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setEditName(exercise.name);
              setEditGroup(exercise.muscleGroup);
              setEditDesc(exercise.description);
              setEditTip(exercise.tip ?? '');
              setEditRequiresLoad(exercise.requiresLoad);
              setEditing((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAF6F8] hover:bg-[#F3EBF0] text-[#5E4E5B] text-xs font-medium min-h-[40px]"
          >
            <Edit3 className="w-3.5 h-3.5" />
            Editar informações
          </button>
          <button
            type="button"
            onClick={() => {
              setPersonalNote(override?.personalNotes ?? '');
              setNoteOpen((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAF6F8] hover:bg-[#F3EBF0] text-[#5E4E5B] text-xs font-medium min-h-[40px]"
          >
            <StickyNote className="w-3.5 h-3.5" />
            Observações pessoais
          </button>
          <button
            type="button"
            onClick={() => setCompareMode((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium min-h-[40px] ${
              compareMode
                ? 'bg-[#EAE2FA] text-[#7C5DB8]'
                : 'bg-[#FAF6F8] hover:bg-[#F3EBF0] text-[#5E4E5B]'
            }`}
          >
            <GitCompare className="w-3.5 h-3.5" />
            Comparar períodos
          </button>
          <button
            type="button"
            onClick={onOpenNewCustom}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAF6F8] hover:bg-[#F3EBF0] text-[#5E4E5B] text-xs font-medium min-h-[40px]"
          >
            <Plus className="w-3.5 h-3.5" />
            Exercício personalizado
          </button>
        </div>

        {/* Inline Edit Form */}
        {editing && (
          <form onSubmit={handleSaveEdit} className="mt-4 pt-4 border-t border-[#F3EBF0] space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#5E4E5B] mb-1">Nome</label>
                <input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-[#FFFBFD] border border-[#E7D8E2] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-[#5E4E5B] mb-1">Grupo muscular</label>
                <select
                  value={editGroup}
                  onChange={(e) => setEditGroup(e.target.value as MuscleGroup)}
                  className="w-full h-10 px-3 rounded-xl bg-[#FFFBFD] border border-[#E7D8E2] text-sm"
                >
                  {MUSCLE_GROUPS.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs text-[#5E4E5B] mb-1">Descrição</label>
              <textarea
                rows={2}
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                className="w-full p-3 rounded-xl bg-[#FFFBFD] border border-[#E7D8E2] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[#5E4E5B] mb-1">Dica de execução</label>
              <input
                value={editTip}
                onChange={(e) => setEditTip(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[#FFFBFD] border border-[#E7D8E2] text-sm"
              />
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-[#5E4E5B]">
              <input
                type="checkbox"
                checked={editRequiresLoad}
                onChange={(e) => setEditRequiresLoad(e.target.checked)}
                className="rounded accent-[#C95B84]"
              />
              Utiliza carga externa (kg)
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="px-4 py-2 rounded-xl text-xs text-[#6E5D6B] hover:bg-[#FAF6F8]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#C95B84] text-white text-xs font-medium"
              >
                Salvar alterações
              </button>
            </div>
          </form>
        )}

        {/* Inline Personal Notes Form */}
        {noteOpen && (
          <form onSubmit={handleSaveNote} className="mt-4 pt-4 border-t border-[#F3EBF0] space-y-3">
            <label className="block text-xs text-[#5E4E5B]">Observações pessoais sobre este exercício</label>
            <textarea
              rows={2}
              value={personalNote}
              onChange={(e) => setPersonalNote(e.target.value)}
              placeholder="Ajuste de banco, pegada preferida, sensações..."
              className="w-full p-3 rounded-xl bg-[#FFFBFD] border border-[#E7D8E2] text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNoteOpen(false)}
                className="px-4 py-2 rounded-xl text-xs text-[#6E5D6B]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#7C5DB8] text-white text-xs font-medium"
              >
                Salvar observação
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Compare Two Periods Panel */}
      {compareMode && (
        <div className="bg-white rounded-3xl border border-[#DDD1F5] p-5 sm:p-6 space-y-4">
          <h3 className="font-display text-lg font-semibold text-[#3B2D39]">
            Comparação entre dois períodos
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-[#FDF3F7] space-y-2.5">
              <p className="text-xs font-semibold text-[#C95B84]">Período A</p>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={compareAStart}
                  onChange={(e) => setCompareAStart(e.target.value)}
                  className="h-9 px-2 rounded-lg bg-white border border-[#E7D8E2] text-xs tabular-nums"
                />
                <input
                  type="date"
                  value={compareAEnd}
                  onChange={(e) => setCompareAEnd(e.target.value)}
                  className="h-9 px-2 rounded-lg bg-white border border-[#E7D8E2] text-xs tabular-nums"
                />
              </div>
              <p className="text-xs text-[#5E4E5B] tabular-nums">
                Sessões: <strong>{compareStats.a.count}</strong> · {exercise.requiresLoad ? 'Maior carga' : 'Máx. reps'}:{' '}
                <strong>{compareStats.a.maxVal}{exercise.requiresLoad ? ' kg' : ''}</strong> · Total reps:{' '}
                <strong>{compareStats.a.totalReps}</strong>
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-[#F6F2FD] space-y-2.5">
              <p className="text-xs font-semibold text-[#7C5DB8]">Período B</p>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={compareBStart}
                  onChange={(e) => setCompareBStart(e.target.value)}
                  className="h-9 px-2 rounded-lg bg-white border border-[#E7D8E2] text-xs tabular-nums"
                />
                <input
                  type="date"
                  value={compareBEnd}
                  onChange={(e) => setCompareBEnd(e.target.value)}
                  className="h-9 px-2 rounded-lg bg-white border border-[#E7D8E2] text-xs tabular-nums"
                />
              </div>
              <p className="text-xs text-[#5E4E5B] tabular-nums">
                Sessões: <strong>{compareStats.b.count}</strong> · {exercise.requiresLoad ? 'Maior carga' : 'Máx. reps'}:{' '}
                <strong>{compareStats.b.maxVal}{exercise.requiresLoad ? ' kg' : ''}</strong> · Total reps:{' '}
                <strong>{compareStats.b.totalReps}</strong>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Evolution Line Chart */}
      <div className="bg-white rounded-3xl border border-[#EFE3EA] p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <h3 className="font-display text-lg font-semibold text-[#3B2D39]">
              {exercise.requiresLoad ? 'Evolução da maior carga' : 'Evolução das repetições'}
            </h3>
            <p className="text-xs text-[#6E5D6B]">
              {exercise.requiresLoad
                ? 'Maior carga registrada em cada sessão realizada.'
                : 'Exercício sem carga externa — acompanhando frequência e total de repetições.'}
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-[#F6F2FD] rounded-xl w-fit">
            {[
              { id: 'month' as const, label: 'Mês' },
              { id: 'semester' as const, label: 'Semestre' },
              { id: 'year' as const, label: 'Ano' },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPeriod(p.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium min-h-[34px] whitespace-nowrap ${
                  period === p.id ? 'bg-white text-[#7C5DB8] shadow-sm' : 'text-[#6E5D6B]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {chartData.length === 0 ? (
          <p className="text-sm text-[#6E5D6B] py-10 text-center">
            Ainda não há registros deste exercício no período selecionado.
          </p>
        ) : (
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 14, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1E6EC" />
                <XAxis dataKey="dateLabel" tick={{ fill: '#6E5D6B', fontSize: 11 }} />
                <YAxis
                  tick={{ fill: '#6E5D6B', fontSize: 11 }}
                  unit={exercise.requiresLoad ? ' kg' : ''}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 14,
                    border: '1px solid #EFE3EA',
                    fontSize: 12,
                  }}
                  formatter={(v: unknown) => [
                    exercise.requiresLoad ? `${v} kg` : `${v} reps`,
                    exercise.requiresLoad ? 'Maior carga' : 'Total de reps',
                  ]}
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.fullDate ?? ''}
                />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke={exercise.requiresLoad ? '#C95B84' : '#7C5DB8'}
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: exercise.requiresLoad ? '#C95B84' : '#7C5DB8' }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Complete History Table */}
      <div className="bg-white rounded-3xl border border-[#EFE3EA] p-5 sm:p-6">
        <h3 className="font-display text-lg font-semibold text-[#3B2D39] mb-1">
          Histórico completo
        </h3>
        <p className="text-xs text-[#6E5D6B] mb-4">
          Toque em uma linha para visualizar todas as séries, repetições e cargas daquela sessão.
        </p>

        {filteredSessions.length === 0 ? (
          <p className="text-sm text-[#6E5D6B]">Nenhuma sessão encontrada neste período.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#EFE3EA] text-left text-xs text-[#7E6D7B]">
                  <th className="py-2.5 pr-4 font-medium">Data</th>
                  <th className="py-2.5 pr-4 font-medium">Séries</th>
                  <th className="py-2.5 pr-4 font-medium">Total reps</th>
                  <th className="py-2.5 font-medium">
                    {exercise.requiresLoad ? 'Maior carga' : 'Tipo'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5EEF2]">
                {[...filteredSessions].reverse().map((row) => (
                  <tr
                    key={`${row.workoutId}-${row.entry.id}`}
                    onClick={() => setSelectedSession(row)}
                    className="cursor-pointer hover:bg-[#FDF3F7] transition-colors"
                  >
                    <td className="py-3 pr-4 font-medium text-[#3B2D39] tabular-nums whitespace-nowrap">
                      {formatDateShortPt(row.date)}
                    </td>
                    <td className="py-3 pr-4 text-[#5E4E5B] font-mono tabular-nums">
                      {row.setCount}
                    </td>
                    <td className="py-3 pr-4 text-[#5E4E5B] font-mono tabular-nums">
                      {row.totalReps}
                    </td>
                    <td className="py-3 font-mono tabular-nums text-[#C95B84] font-medium whitespace-nowrap">
                      {exercise.requiresLoad ? `${row.maxLoad} kg` : 'Peso corporal'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Session Detail Modal */}
      {selectedSession && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#3B2D39]/40 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-3xl w-full max-w-md border border-[#EFE3EA] p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <p className="text-xs text-[#7C5DB8] font-medium">
                  Sessão de {formatDateShortPt(selectedSession.date)} · {selectedSession.startTime}
                </p>
                <h4 className="font-display text-xl font-semibold text-[#3B2D39] mt-0.5">
                  {exercise.name}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSession(null)}
                className="w-9 h-9 rounded-full hover:bg-[#FAF6F8] flex items-center justify-center text-[#6E5D6B]"
                aria-label="Fechar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="divide-y divide-[#F3EBF0]">
              {selectedSession.entry.sets.map((s) => (
                <div key={s.id} className="py-2.5 flex items-center justify-between text-sm tabular-nums">
                  <span className="text-[#6E5D6B]">Série {s.setNumber}</span>
                  <span className="font-mono text-[#3B2D39]">
                    {s.reps} reps
                    {exercise.requiresLoad
                      ? s.loadKg !== undefined
                        ? ` · ${s.loadKg} kg`
                        : ' · —'
                      : ' · Peso corporal'}
                  </span>
                </div>
              ))}
            </div>

            {selectedSession.entry.notes && (
              <p className="mt-4 text-xs text-[#6E5D6B] bg-[#FDF3F7] rounded-xl p-3">
                {selectedSession.entry.notes}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
