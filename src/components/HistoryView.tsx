import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Dumbbell,
  FileDown,
  Footprints,
  Wind,
} from 'lucide-react';
import { CardioActivity, StrengthWorkout, UserFitnessData } from '../types/fitness';
import {
  formatDateLongPt,
  formatDecimal,
  formatDuration,
} from '../utils/format';

interface HistoryViewProps {
  data: UserFitnessData;
  onOpenPdfExport: () => void;
}

type UnifiedRecord =
  | { kind: 'cardio'; date: string; time: string; item: CardioActivity }
  | { kind: 'strength'; date: string; time: string; item: StrengthWorkout };

export const HistoryView: React.FC<HistoryViewProps> = ({
  data,
  onOpenPdfExport,
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const groupedByDate = useMemo(() => {
    const records: UnifiedRecord[] = [];
    for (const c of data.cardioActivities) {
      records.push({ kind: 'cardio', date: c.date, time: c.startTime, item: c });
    }
    for (const w of data.strengthWorkouts) {
      records.push({ kind: 'strength', date: w.date, time: w.startTime, item: w });
    }
    records.sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));

    const groups: Array<{ date: string; records: UnifiedRecord[] }> = [];
    for (const r of records) {
      const last = groups[groups.length - 1];
      if (last && last.date === r.date) last.records.push(r);
      else groups.push({ date: r.date, records: [r] });
    }
    return groups;
  }, [data]);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-8 pb-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#3B2D39]">
            Histórico
          </h1>
          <p className="text-sm text-[#6E5D6B] mt-1">
            Reunindo todas as suas corridas, caminhadas e sessões de musculação.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenPdfExport}
          className="inline-flex items-center justify-center gap-2 px-5 h-11 rounded-2xl bg-[#C95B84] hover:bg-[#B1466F] text-white text-sm font-medium whitespace-nowrap shrink-0 transition-colors"
        >
          <FileDown className="w-4 h-4" />
          Exportar histórico em PDF
        </button>
      </div>

      {groupedByDate.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#EFE3EA] p-10 text-center">
          <p className="font-display text-xl text-[#3B2D39]">
            Sua trajetória começa no primeiro registro
          </p>
          <p className="text-sm text-[#6E5D6B] mt-1.5">
            Assim que você registrar uma corrida, caminhada ou treino, tudo aparecerá organizado por data aqui.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {groupedByDate.map((group) => (
            <section key={group.date} className="space-y-2.5">
              <h2 className="font-display text-base font-semibold text-[#5E4E5B] pl-1">
                {formatDateLongPt(group.date)}
              </h2>
              <div className="space-y-2.5">
                {group.records.map((rec) => {
                  const id = rec.item.id;
                  const isOpen = expandedId === id;

                  if (rec.kind === 'cardio') {
                    const c = rec.item;
                    const isRun = c.type === 'corrida';
                    return (
                      <div
                        key={id}
                        className="bg-white rounded-2xl border border-[#EFE3EA] overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => setExpandedId(isOpen ? null : id)}
                          className="w-full p-4 flex items-center justify-between gap-3 text-left"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                                isRun
                                  ? 'bg-[#FDF3F7] text-[#C95B84]'
                                  : 'bg-[#EFF7F2] text-[#4F7E63]'
                              }`}
                            >
                              {isRun ? (
                                <Wind className="w-4 h-4" />
                              ) : (
                                <Footprints className="w-4 h-4" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#3B2D39] capitalize">
                                {c.type}
                              </p>
                              <p className="text-xs text-[#6E5D6B] tabular-nums">
                                {c.startTime} · {formatDecimal(c.distanceKm)} km · {formatDuration(c.durationSeconds)}
                              </p>
                            </div>
                          </div>
                          {isOpen ? (
                            <ChevronUp className="w-4 h-4 text-[#8B7888] shrink-0" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-[#8B7888] shrink-0" />
                          )}
                        </button>
                        {isOpen && (
                          <div className="px-4 pb-4 pt-2 border-t border-[#F5EEF2] text-xs text-[#5E4E5B] space-y-1">
                            <p className="font-mono tabular-nums">
                              Velocidade média: {formatDecimal(c.avgSpeedKmh, 1)} km/h · Registro: {c.mode === 'gps' ? 'GPS' : 'Manual'}
                            </p>
                            {c.notes && <p className="italic text-[#6E5D6B]">{c.notes}</p>}
                          </div>
                        )}
                      </div>
                    );
                  }

                  const w = rec.item;
                  return (
                    <div
                      key={id}
                      className="bg-white rounded-2xl border border-[#EFE3EA] overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedId(isOpen ? null : id)}
                        className="w-full p-4 flex items-center justify-between gap-3 text-left"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-[#F6F2FD] text-[#7C5DB8] flex items-center justify-center shrink-0">
                            <Dumbbell className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#3B2D39]">
                              Musculação
                            </p>
                            <p className="text-xs text-[#6E5D6B] tabular-nums">
                              {w.startTime} · {w.exercises.length} {w.exercises.length === 1 ? 'exercício' : 'exercícios'}
                            </p>
                          </div>
                        </div>
                        {isOpen ? (
                          <ChevronUp className="w-4 h-4 text-[#8B7888] shrink-0" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-[#8B7888] shrink-0" />
                        )}
                      </button>
                      {isOpen && (
                        <div className="px-4 pb-4 pt-2 border-t border-[#F5EEF2] divide-y divide-[#F5EEF2]">
                          {w.exercises.map((ex) => (
                            <div key={ex.id} className="py-2">
                              <p className="text-xs font-semibold text-[#3B2D39]">
                                {ex.exerciseName}{' '}
                                <span className="font-normal text-[#7C5DB8]">· {ex.muscleGroup}</span>
                              </p>
                              <p className="text-xs font-mono text-[#5E4E5B] tabular-nums mt-0.5">
                                {ex.sets
                                  .map((s) =>
                                    ex.requiresLoad
                                      ? `S${s.setNumber}: ${s.reps}x${s.loadKg ?? 0}kg`
                                      : `S${s.setNumber}: ${s.reps} reps`
                                  )
                                  .join(' · ')}
                              </p>
                              {ex.notes && (
                                <p className="text-[11px] italic text-[#6E5D6B] mt-0.5">{ex.notes}</p>
                              )}
                            </div>
                          ))}
                          {w.notes && (
                            <p className="pt-2 text-xs italic text-[#6E5D6B]">{w.notes}</p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
