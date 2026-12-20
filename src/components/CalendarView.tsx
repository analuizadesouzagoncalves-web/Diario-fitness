import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Footprints,
  Wind,
} from 'lucide-react';
import { CardioActivity, StrengthWorkout, UserFitnessData } from '../types/fitness';
import {
  formatDateLongPt,
  formatDecimal,
  formatDuration,
  formatMonthYearPt,
  getDaysInMonthMatrix,
  getTodayKey,
  parseDateKey,
} from '../utils/format';

interface CalendarViewProps {
  data: UserFitnessData;
  initialSelectedDate?: string;
}

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export const CalendarView: React.FC<CalendarViewProps> = ({
  data,
  initialSelectedDate,
}) => {
  const initialDate = initialSelectedDate ?? getTodayKey();
  const parsed = parseDateKey(initialDate);

  const [year, setYear] = useState(parsed.getFullYear());
  const [month, setMonth] = useState(parsed.getMonth());
  const [selectedDate, setSelectedDate] = useState(initialDate);

  useEffect(() => {
    if (initialSelectedDate) {
      const p = parseDateKey(initialSelectedDate);
      setYear(p.getFullYear());
      setMonth(p.getMonth());
      setSelectedDate(initialSelectedDate);
    }
  }, [initialSelectedDate]);

  const monthMatrix = useMemo(() => getDaysInMonthMatrix(year, month), [year, month]);
  const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;

  const byDate = useMemo(() => {
    const map = new Map<
      string,
      { runs: CardioActivity[]; walks: CardioActivity[]; strengths: StrengthWorkout[] }
    >();
    const ensure = (d: string) => {
      let item = map.get(d);
      if (!item) {
        item = { runs: [], walks: [], strengths: [] };
        map.set(d, item);
      }
      return item;
    };
    for (const c of data.cardioActivities) {
      const item = ensure(c.date);
      if (c.type === 'corrida') item.runs.push(c);
      else item.walks.push(c);
    }
    for (const w of data.strengthWorkouts) {
      ensure(w.date).strengths.push(w);
    }
    return map;
  }, [data]);

  const monthlySummary = useMemo(() => {
    let activeDays = 0;
    let runs = 0;
    let walks = 0;
    let strengths = 0;
    byDate.forEach((val, key) => {
      if (!key.startsWith(monthPrefix)) return;
      activeDays += 1;
      runs += val.runs.length;
      walks += val.walks.length;
      strengths += val.strengths.length;
    });
    return { activeDays, runs, walks, strengths };
  }, [byDate, monthPrefix]);

  const selectedDay = byDate.get(selectedDate) ?? {
    runs: [],
    walks: [],
    strengths: [],
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-8 pb-10 space-y-5">
      <div>
        <h1 className="font-display text-3xl font-semibold text-[#3B2D39]">
          Calendário
        </h1>
        <p className="text-sm text-[#6E5D6B] mt-1">
          Todas as suas corridas, caminhadas e treinos reunidos em um só lugar.
        </p>
      </div>

      {/* Monthly Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-[#EFE3EA] p-4">
          <p className="text-xs text-[#6E5D6B]">Dias ativos</p>
          <p className="font-mono text-2xl font-semibold text-[#3B2D39] tabular-nums mt-0.5">
            {monthlySummary.activeDays}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#EFE3EA] p-4">
          <p className="text-xs text-[#6E5D6B]">Corridas</p>
          <p className="font-mono text-2xl font-semibold text-[#C95B84] tabular-nums mt-0.5">
            {monthlySummary.runs}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#EFE3EA] p-4">
          <p className="text-xs text-[#6E5D6B]">Caminhadas</p>
          <p className="font-mono text-2xl font-semibold text-[#4F7E63] tabular-nums mt-0.5">
            {monthlySummary.walks}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#EFE3EA] p-4">
          <p className="text-xs text-[#6E5D6B]">Musculação</p>
          <p className="font-mono text-2xl font-semibold text-[#7C5DB8] tabular-nums mt-0.5">
            {monthlySummary.strengths}
          </p>
        </div>
      </div>

      {/* Classic Monthly Grid */}
      <div className="bg-white rounded-3xl border border-[#EFE3EA] p-5 sm:p-6">
        <div className="flex items-center justify-between mb-5">
          <button
            type="button"
            onClick={() => {
              if (month === 0) {
                setMonth(11);
                setYear((y) => y - 1);
              } else setMonth((m) => m - 1);
            }}
            className="w-10 h-10 rounded-full hover:bg-[#FDF3F7] flex items-center justify-center text-[#5E4E5B]"
            aria-label="Mês anterior"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h2 className="font-display text-xl font-semibold text-[#3B2D39]">
            {formatMonthYearPt(year, month)}
          </h2>
          <button
            type="button"
            onClick={() => {
              if (month === 11) {
                setMonth(0);
                setYear((y) => y + 1);
              } else setMonth((m) => m + 1);
            }}
            className="w-10 h-10 rounded-full hover:bg-[#FDF3F7] flex items-center justify-center text-[#5E4E5B]"
            aria-label="Próximo mês"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-[#7E6D7B] mb-2">
          {WEEKDAYS.map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {monthMatrix.map((dk, idx) => {
            if (!dk) return <div key={`empty-${idx}`} />;
            const entry = byDate.get(dk);
            const hasRun = (entry?.runs.length ?? 0) > 0;
            const hasWalk = (entry?.walks.length ?? 0) > 0;
            const hasStrength = (entry?.strengths.length ?? 0) > 0;
            const hasAny = hasRun || hasWalk || hasStrength;
            const isSelected = selectedDate === dk;

            return (
              <button
                key={dk}
                type="button"
                onClick={() => setSelectedDate(dk)}
                className={`min-h-[54px] sm:min-h-[60px] rounded-2xl border flex flex-col items-center justify-center gap-1 transition-colors ${
                  isSelected
                    ? 'bg-[#FDF3F7] border-[#C95B84] text-[#C95B84]'
                    : hasAny
                    ? 'bg-[#FAF7FB] border-[#ECE1EC] text-[#3B2D39] hover:border-[#C9B7F2]'
                    : 'bg-transparent border-transparent text-[#6E5D6B] hover:bg-[#FAF6F8]'
                }`}
              >
                <span className="text-xs font-medium tabular-nums">
                  {Number(dk.slice(8, 10))}
                </span>
                {hasAny && (
                  <div className="flex items-center justify-center gap-1">
                    {hasRun && <Wind className="w-3 h-3 text-[#C95B84]" aria-label="Corrida" />}
                    {hasWalk && <Footprints className="w-3 h-3 text-[#4F7E63]" aria-label="Caminhada" />}
                    {hasStrength && <Dumbbell className="w-3 h-3 text-[#7C5DB8]" aria-label="Musculação" />}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-5 pt-4 border-t border-[#F3EBF0] flex flex-wrap items-center gap-5 text-xs text-[#6E5D6B]">
          <span className="inline-flex items-center gap-1.5">
            <Wind className="w-3.5 h-3.5 text-[#C95B84]" /> Corrida
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Footprints className="w-3.5 h-3.5 text-[#4F7E63]" /> Caminhada
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Dumbbell className="w-3.5 h-3.5 text-[#7C5DB8]" /> Musculação
          </span>
        </div>
      </div>

      {/* Selected Day Bottom Details Panel */}
      <div className="bg-white rounded-3xl border border-[#EFE3EA] p-5 sm:p-6">
        <h3 className="font-display text-xl font-semibold text-[#3B2D39] mb-4">
          {formatDateLongPt(selectedDate)}
        </h3>

        {selectedDay.runs.length === 0 &&
        selectedDay.walks.length === 0 &&
        selectedDay.strengths.length === 0 ? (
          <p className="text-sm text-[#6E5D6B]">
            Nenhuma atividade registrada nesta data.
          </p>
        ) : (
          <div className="space-y-4">
            {selectedDay.runs.map((r) => (
              <div key={r.id} className="p-4 rounded-2xl bg-[#FDF3F7]">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#C95B84]">
                  <Wind className="w-4 h-4" />
                  Corrida · {r.startTime}
                </div>
                <p className="text-sm text-[#3B2D39] font-mono tabular-nums mt-1">
                  {formatDecimal(r.distanceKm)} km · {formatDuration(r.durationSeconds)} · {formatDecimal(r.avgSpeedKmh, 1)} km/h
                </p>
                {r.notes && <p className="text-xs text-[#6E5D6B] italic mt-1">{r.notes}</p>}
              </div>
            ))}

            {selectedDay.walks.map((w) => (
              <div key={w.id} className="p-4 rounded-2xl bg-[#EFF7F2]">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#4F7E63]">
                  <Footprints className="w-4 h-4" />
                  Caminhada · {w.startTime}
                </div>
                <p className="text-sm text-[#3B2D39] font-mono tabular-nums mt-1">
                  {formatDecimal(w.distanceKm)} km · {formatDuration(w.durationSeconds)} · {formatDecimal(w.avgSpeedKmh, 1)} km/h
                </p>
                {w.notes && <p className="text-xs text-[#6E5D6B] italic mt-1">{w.notes}</p>}
              </div>
            ))}

            {selectedDay.strengths.map((st) => (
              <div key={st.id} className="p-4 rounded-2xl bg-[#F6F2FD] space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#7C5DB8]">
                  <Dumbbell className="w-4 h-4" />
                  Treino de musculação · {st.startTime}
                  {st.endTime ? ` - ${st.endTime}` : ''}
                </div>
                <div className="space-y-1.5">
                  {st.exercises.map((ex) => (
                    <div key={ex.id} className="text-xs text-[#3B2D39]">
                      <span className="font-semibold">{ex.exerciseName}</span>
                      <span className="text-[#6E5D6B] font-mono tabular-nums">
                        {' '}
                        —{' '}
                        {ex.sets
                          .map((s) =>
                            ex.requiresLoad
                              ? `${s.reps}x${s.loadKg ?? 0}kg`
                              : `${s.reps} reps`
                          )
                          .join(', ')}
                      </span>
                    </div>
                  ))}
                </div>
                {st.notes && <p className="text-xs text-[#6E5D6B] italic">{st.notes}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
