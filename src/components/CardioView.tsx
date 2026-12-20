import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Footprints,
  MapPin,
  Navigation,
  Pause,
  Play,
  Plus,
  Square,
  Trash2,
  Wind,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CardioActivity, CardioType, RoutePoint, StatsPeriod } from '../types/fitness';
import {
  formatDateCompactPt,
  formatDateLongPt,
  formatDecimal,
  formatDuration,
  formatDurationHuman,
  formatMonthYearPt,
  formatPace,
  getCurrentTimeHHMM,
  getDaysInMonthMatrix,
  getPeriodStartKey,
  getTodayKey,
  haversineDistanceKm,
  uid,
} from '../utils/format';
import { GpsMap } from './GpsMap';

interface CardioViewProps {
  activities: CardioActivity[];
  onSaveActivity: (activity: CardioActivity) => void;
  onDeleteActivity: (id: string) => void;
  onBackHome: () => void;
  onOpenGardenDate?: (date: string) => void;
}

type CardioSubView = 'home' | 'choose-type' | 'choose-method' | 'manual' | 'gps' | 'gps-review';
type CardioTab = 'overview' | 'calendar' | 'stats';

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export const CardioView: React.FC<CardioViewProps> = ({
  activities,
  onSaveActivity,
  onDeleteActivity,
  onBackHome,
}) => {
  const [tab, setTab] = useState<CardioTab>('overview');
  const [subView, setSubView] = useState<CardioSubView>('home');
  const [selectedType, setSelectedType] = useState<CardioType>('corrida');
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  // Manual form state
  const [mDate, setMDate] = useState(getTodayKey());
  const [mTime, setMTime] = useState(getCurrentTimeHHMM());
  const [mMinutes, setMMinutes] = useState('30');
  const [mSeconds, setMSeconds] = useState('00');
  const [mDistance, setMDistance] = useState('4.5');
  const [mSpeed, setMSpeed] = useState('9.0');
  const [mNotes, setMNotes] = useState('');
  const [mSpeedTouched, setMSpeedTouched] = useState(false);

  // GPS tracking state
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'running' | 'paused'>('idle');
  const [gpsStartTime, setGpsStartTime] = useState<string>(getCurrentTimeHHMM());
  const [gpsElapsed, setGpsElapsed] = useState(0);
  const [gpsDistance, setGpsDistance] = useState(0);
  const [gpsCurrentSpeed, setGpsCurrentSpeed] = useState(0);
  const [gpsPoints, setGpsPoints] = useState<RoutePoint[]>([]);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [simulating, setSimulating] = useState(false);

  // GPS Review editable state
  const [revDate, setRevDate] = useState(getTodayKey());
  const [revTime, setRevTime] = useState(getCurrentTimeHHMM());
  const [revDurationMin, setRevDurationMin] = useState('0');
  const [revDurationSec, setRevDurationSec] = useState('0');
  const [revDistance, setRevDistance] = useState('0');
  const [revSpeed, setRevSpeed] = useState('0');
  const [revNotes, setRevNotes] = useState('');

  // Calendar tab state
  const todayObj = new Date();
  const [calYear, setCalYear] = useState(todayObj.getFullYear());
  const [calMonth, setCalMonth] = useState(todayObj.getMonth());
  const [selectedCalDate, setSelectedCalDate] = useState<string>(getTodayKey());

  // Stats tab state
  const [statsPeriod, setStatsPeriod] = useState<StatsPeriod>('month');

  const watchIdRef = useRef<number | null>(null);
  const simAngleRef = useRef(0);
  const lastGpsPointRef = useRef<RoutePoint | null>(null);

  // Auto-calculate manual average speed when distance/duration change
  useEffect(() => {
    if (mSpeedTouched) return;
    const dist = parseFloat(mDistance.replace(',', '.')) || 0;
    const totalSec = (parseInt(mMinutes, 10) || 0) * 60 + (parseInt(mSeconds, 10) || 0);
    if (dist > 0 && totalSec > 0) {
      const spd = dist / (totalSec / 3600);
      setMSpeed(spd.toFixed(1));
    }
  }, [mDistance, mMinutes, mSeconds, mSpeedTouched]);

  // Timer tick when GPS running
  useEffect(() => {
    if (gpsStatus !== 'running') return;
    const interval = window.setInterval(() => {
      setGpsElapsed((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [gpsStatus]);

  // Simulated route helper for desktop/indoor use
  useEffect(() => {
    if (gpsStatus !== 'running' || !simulating) return;
    const interval = window.setInterval(() => {
      simAngleRef.current += 0.14;
      const baseLat = -23.5874;
      const baseLng = -46.6576;
      const radius = selectedType === 'corrida' ? 0.0028 : 0.0018;
      const lat = baseLat + Math.sin(simAngleRef.current) * radius * 0.72;
      const lng = baseLng + Math.cos(simAngleRef.current) * radius;
      const nextPt: RoutePoint = { lat, lng, timestamp: Date.now() };
      const prev = lastGpsPointRef.current;
      if (prev) {
        const deltaKm = haversineDistanceKm(prev.lat, prev.lng, nextPt.lat, nextPt.lng);
        const deltaHr = Math.max(0.0002, (nextPt.timestamp - prev.timestamp) / 3600000);
        setGpsDistance((d) => d + deltaKm);
        setGpsCurrentSpeed(Math.min(22, Math.max(2, deltaKm / deltaHr)));
      }
      lastGpsPointRef.current = nextPt;
      setGpsPoints((pts) => [...pts, nextPt]);
    }, 1500);
    return () => window.clearInterval(interval);
  }, [gpsStatus, simulating, selectedType]);

  // Stop geolocation on unmount
  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  const stopGpsWatch = () => {
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  };

  const startRealGps = () => {
    setGpsError(null);
    setSimulating(false);
    if (!navigator.geolocation) {
      setGpsError('Geolocalização não disponível neste navegador. Você pode usar o modo Simular percurso.');
      return;
    }
    const id = navigator.geolocation.watchPosition(
      (pos) => {
        const nextPt: RoutePoint = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          timestamp: Date.now(),
        };
        const prev = lastGpsPointRef.current;
        if (prev) {
          const deltaKm = haversineDistanceKm(prev.lat, prev.lng, nextPt.lat, nextPt.lng);
          if (deltaKm >= 0.003) {
            const deltaHr = Math.max(0.0002, (nextPt.timestamp - prev.timestamp) / 3600000);
            setGpsDistance((d) => d + deltaKm);
            setGpsCurrentSpeed(
              pos.coords.speed && pos.coords.speed >= 0
                ? pos.coords.speed * 3.6
                : Math.min(35, deltaKm / deltaHr)
            );
            lastGpsPointRef.current = nextPt;
            setGpsPoints((pts) => [...pts, nextPt]);
          }
        } else {
          lastGpsPointRef.current = nextPt;
          setGpsPoints([nextPt]);
        }
      },
      () => {
        setGpsError(
          'Não foi possível obter a localização agora. Verifique a permissão de GPS ou toque em Simular percurso.'
        );
      },
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 10000 }
    );
    watchIdRef.current = id;
  };

  const handleGpsStart = (useSimulation = false) => {
    setGpsElapsed(0);
    setGpsDistance(0);
    setGpsCurrentSpeed(0);
    setGpsPoints([]);
    lastGpsPointRef.current = null;
    simAngleRef.current = 0;
    setGpsStartTime(getCurrentTimeHHMM());
    setGpsStatus('running');
    if (useSimulation) {
      setGpsError(null);
      setSimulating(true);
      const startPt: RoutePoint = {
        lat: -23.5874,
        lng: -46.6576 + (selectedType === 'corrida' ? 0.0028 : 0.0018),
        timestamp: Date.now(),
      };
      lastGpsPointRef.current = startPt;
      setGpsPoints([startPt]);
    } else {
      startRealGps();
    }
  };

  const handleGpsPause = () => {
    setGpsStatus('paused');
    stopGpsWatch();
  };

  const handleGpsResume = () => {
    setGpsStatus('running');
    if (!simulating) startRealGps();
  };

  const handleGpsFinish = () => {
    stopGpsWatch();
    setGpsStatus('idle');
    const avgSpd = gpsElapsed > 0 ? gpsDistance / (gpsElapsed / 3600) : 0;
    setRevDate(getTodayKey());
    setRevTime(gpsStartTime);
    setRevDurationMin(String(Math.floor(gpsElapsed / 60)));
    setRevDurationSec(String(gpsElapsed % 60).padStart(2, '0'));
    setRevDistance(gpsDistance.toFixed(2));
    setRevSpeed(avgSpd.toFixed(1));
    setRevNotes('');
    setSubView('gps-review');
  };

  const showToast = (msg: string) => {
    setSavedMessage(msg);
    window.setTimeout(() => setSavedMessage(null), 3500);
  };

  const handleManualSave = (e: React.FormEvent) => {
    e.preventDefault();
    const durationSeconds = Math.max(
      1,
      (parseInt(mMinutes, 10) || 0) * 60 + (parseInt(mSeconds, 10) || 0)
    );
    const distanceKm = Math.max(0, parseFloat(mDistance.replace(',', '.')) || 0);
    const avgSpeedKmh = Math.max(
      0,
      parseFloat(mSpeed.replace(',', '.')) ||
        (durationSeconds > 0 ? distanceKm / (durationSeconds / 3600) : 0)
    );
    onSaveActivity({
      id: uid('crd'),
      type: selectedType,
      date: mDate,
      startTime: mTime,
      durationSeconds,
      distanceKm: Number(distanceKm.toFixed(2)),
      avgSpeedKmh: Number(avgSpeedKmh.toFixed(1)),
      notes: mNotes.trim() || undefined,
      mode: 'manual',
      createdAt: new Date().toISOString(),
    });
    setMNotes('');
    setMSpeedTouched(false);
    setSubView('home');
    showToast(
      `${selectedType === 'corrida' ? 'Corrida' : 'Caminhada'} salva. Uma flor floresceu no seu jardim.`
    );
  };

  const handleGpsReviewSave = (e: React.FormEvent) => {
    e.preventDefault();
    const durationSeconds = Math.max(
      1,
      (parseInt(revDurationMin, 10) || 0) * 60 + (parseInt(revDurationSec, 10) || 0)
    );
    const distanceKm = Math.max(0, parseFloat(revDistance.replace(',', '.')) || 0);
    const avgSpeedKmh = Math.max(
      0,
      parseFloat(revSpeed.replace(',', '.')) ||
        (durationSeconds > 0 ? distanceKm / (durationSeconds / 3600) : 0)
    );
    onSaveActivity({
      id: uid('crd'),
      type: selectedType,
      date: revDate,
      startTime: revTime,
      durationSeconds,
      distanceKm: Number(distanceKm.toFixed(2)),
      avgSpeedKmh: Number(avgSpeedKmh.toFixed(1)),
      notes: revNotes.trim() || undefined,
      mode: 'gps',
      route: gpsPoints,
      createdAt: new Date().toISOString(),
    });
    setSimulating(false);
    setGpsPoints([]);
    setSubView('home');
    showToast(
      `${selectedType === 'corrida' ? 'Corrida' : 'Caminhada'} por GPS salva no seu histórico.`
    );
  };

  // Calendar memo
  const monthMatrix = useMemo(() => getDaysInMonthMatrix(calYear, calMonth), [calYear, calMonth]);
  const activitiesByDate = useMemo(() => {
    const map = new Map<string, CardioActivity[]>();
    for (const a of activities) {
      const list = map.get(a.date) ?? [];
      list.push(a);
      map.set(a.date, list);
    }
    return map;
  }, [activities]);

  const selectedDayActivities = activitiesByDate.get(selectedCalDate) ?? [];

  // Stats memo
  const statsStartKey = getPeriodStartKey(statsPeriod);
  const filteredStatsActivities = useMemo(
    () =>
      activities
        .filter((a) => a.date >= statsStartKey)
        .sort((a, b) => a.date.localeCompare(b.date)),
    [activities, statsStartKey]
  );

  const statsSummary = useMemo(() => {
    const totalDist = filteredStatsActivities.reduce((s, a) => s + a.distanceKm, 0);
    const totalTime = filteredStatsActivities.reduce((s, a) => s + a.durationSeconds, 0);
    const avgSpd = totalTime > 0 ? totalDist / (totalTime / 3600) : 0;
    return {
      totalDist,
      count: filteredStatsActivities.length,
      totalTime,
      avgSpd,
    };
  }, [filteredStatsActivities]);

  const chartData = useMemo(() => {
    const bucket = new Map<string, { label: string; distance: number; count: number }>();
    for (const a of filteredStatsActivities) {
      const key = statsPeriod === 'month' ? a.date : a.date.slice(0, 7);
      const label =
        statsPeriod === 'month'
          ? formatDateCompactPt(a.date)
          : new Date(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1, 1).toLocaleDateString(
              'pt-BR',
              { month: 'short' }
            );
      const prev = bucket.get(key) ?? { label, distance: 0, count: 0 };
      prev.distance = Number((prev.distance + a.distanceKm).toFixed(2));
      prev.count += 1;
      bucket.set(key, prev);
    }
    return Array.from(bucket.values());
  }, [filteredStatsActivities, statsPeriod]);

  const gpsAvgSpeed = gpsElapsed > 0 ? gpsDistance / (gpsElapsed / 3600) : 0;

  const recentActivities = useMemo(
    () => [...activities].sort((a, b) => (b.date + b.startTime).localeCompare(a.date + a.startTime)),
    [activities]
  );

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-6 pb-10">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button
          type="button"
          onClick={() => {
            if (subView !== 'home') {
              stopGpsWatch();
              setGpsStatus('idle');
              setSimulating(false);
              setSubView('home');
            } else {
              onBackHome();
            }
          }}
          className="w-10 h-10 rounded-full bg-white border border-[#EFE3EA] flex items-center justify-center text-[#5E4E5B] hover:border-[#E48BAE] transition-colors shrink-0"
          aria-label="Voltar"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#3B2D39]">
            Corrida e caminhada
          </h1>
          <p className="text-xs sm:text-sm text-[#6E5D6B]">
            Registre seu ritmo no seu tempo, manualmente ou por GPS.
          </p>
        </div>
      </div>

      {savedMessage && (
        <div className="mb-5 px-4 py-3 rounded-2xl bg-[#EFF7F2] border border-[#CBE2D3] text-sm text-[#3F6B51]">
          {savedMessage}
        </div>
      )}

      {/* Sub-tabs when in main cardio view */}
      {subView === 'home' && (
        <>
          <div className="flex items-center gap-1 p-1 bg-[#FDF3F7] rounded-2xl mb-6">
            {[
              { id: 'overview' as const, label: 'Registrar', icon: Plus },
              { id: 'calendar' as const, label: 'Histórico', icon: CalendarIcon },
              { id: 'stats' as const, label: 'Estatísticas', icon: BarChart3 },
            ].map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-sm font-medium transition-colors min-h-[44px] whitespace-nowrap ${
                    active ? 'bg-white text-[#C95B84] shadow-sm' : 'text-[#6E5D6B] hover:text-[#3B2D39]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {t.label}
                </button>
              );
            })}
          </div>

          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="bg-white rounded-3xl border border-[#EFE3EA] p-6 sm:p-8 text-center">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FDF3F7] text-[#C95B84] flex items-center justify-center mb-4">
                  <Wind className="w-7 h-7" />
                </div>
                <h2 className="font-display text-2xl font-semibold text-[#3B2D39]">
                  Vamos nos movimentar?
                </h2>
                <p className="mt-2 text-sm text-[#6E5D6B] max-w-md mx-auto">
                  Escolha entre corrida ou caminhada e decida se prefere preencher manualmente ou acompanhar ao vivo com o GPS.
                </p>
                <button
                  type="button"
                  onClick={() => setSubView('choose-type')}
                  className="mt-6 inline-flex items-center justify-center gap-2 px-7 h-12 rounded-2xl bg-[#C95B84] hover:bg-[#B1466F] text-white text-sm font-medium transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Registrar atividade
                </button>
              </div>

              {recentActivities.length > 0 && (
                <div className="bg-white rounded-3xl border border-[#EFE3EA] p-5 sm:p-6">
                  <h3 className="text-sm font-semibold text-[#3B2D39] mb-3">
                    Registros recentes
                  </h3>
                  <div className="divide-y divide-[#F3EBF0]">
                    {recentActivities.slice(0, 5).map((act) => (
                      <div key={act.id} className="py-3.5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                              act.type === 'corrida'
                                ? 'bg-[#FDF3F7] text-[#C95B84]'
                                : 'bg-[#F6F2FD] text-[#7C5DB8]'
                            }`}
                          >
                            {act.type === 'corrida' ? (
                              <Wind className="w-4 h-4" />
                            ) : (
                              <Footprints className="w-4 h-4" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[#3B2D39] capitalize">
                              {act.type}
                            </p>
                            <p className="text-xs text-[#6E5D6B] tabular-nums">
                              {formatDateCompactPt(act.date)} · {act.startTime} · {act.mode === 'gps' ? 'GPS' : 'Manual'}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <div className="text-right tabular-nums">
                            <p className="text-sm font-semibold text-[#3B2D39]">
                              {formatDecimal(act.distanceKm)} km
                            </p>
                            <p className="text-xs text-[#6E5D6B]">
                              {formatDurationHuman(act.durationSeconds)} · {formatDecimal(act.avgSpeedKmh, 1)} km/h
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onDeleteActivity(act.id)}
                            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#9E8B9B] hover:text-[#B1466F] hover:bg-[#FDF3F7] transition-colors"
                            aria-label="Excluir atividade"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'calendar' && (
            <div className="space-y-5">
              <div className="bg-white rounded-3xl border border-[#EFE3EA] p-5 sm:p-6">
                <div className="flex items-center justify-between mb-4">
                  <button
                    type="button"
                    onClick={() => {
                      if (calMonth === 0) {
                        setCalMonth(11);
                        setCalYear((y) => y - 1);
                      } else {
                        setCalMonth((m) => m - 1);
                      }
                    }}
                    className="w-10 h-10 rounded-full hover:bg-[#FDF3F7] flex items-center justify-center text-[#5E4E5B]"
                    aria-label="Mês anterior"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <h2 className="font-display text-lg font-semibold text-[#3B2D39]">
                    {formatMonthYearPt(calYear, calMonth)}
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      if (calMonth === 11) {
                        setCalMonth(0);
                        setCalYear((y) => y + 1);
                      } else {
                        setCalMonth((m) => m + 1);
                      }
                    }}
                    className="w-10 h-10 rounded-full hover:bg-[#FDF3F7] flex items-center justify-center text-[#5E4E5B]"
                    aria-label="Próximo mês"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>

                <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-[#7E6D7B] mb-2">
                  {WEEKDAYS.map((d) => (
                    <div key={d}>{d}</div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1.5">
                  {monthMatrix.map((dateKey, idx) => {
                    if (!dateKey) return <div key={`empty-${idx}`} />;
                    const dayActs = activitiesByDate.get(dateKey) ?? [];
                    const hasRun = dayActs.some((a) => a.type === 'corrida');
                    const hasWalk = dayActs.some((a) => a.type === 'caminhada');
                    const isSelected = selectedCalDate === dateKey;
                    const dayNum = Number(dateKey.slice(8, 10));

                    return (
                      <button
                        key={dateKey}
                        type="button"
                        onClick={() => setSelectedCalDate(dateKey)}
                        className={`min-h-[48px] rounded-2xl flex flex-col items-center justify-center gap-1 transition-colors border ${
                          isSelected
                            ? 'bg-[#FDF3F7] border-[#C95B84] text-[#C95B84]'
                            : dayActs.length > 0
                            ? 'bg-[#FAF6FB] border-[#EFE3EA] text-[#3B2D39] hover:border-[#D6C7F7]'
                            : 'bg-transparent border-transparent text-[#6E5D6B] hover:bg-[#FAF6F8]'
                        }`}
                      >
                        <span className="text-xs font-medium tabular-nums">{dayNum}</span>
                        {(hasRun || hasWalk) && (
                          <div className="flex items-center gap-0.5">
                            {hasRun && <Wind className="w-3 h-3 text-[#C95B84]" />}
                            {hasWalk && <Footprints className="w-3 h-3 text-[#7C5DB8]" />}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="bg-white rounded-3xl border border-[#EFE3EA] p-5 sm:p-6">
                <h3 className="font-display text-lg font-semibold text-[#3B2D39] mb-3">
                  {formatDateLongPt(selectedCalDate)}
                </h3>
                {selectedDayActivities.length === 0 ? (
                  <p className="text-sm text-[#6E5D6B]">
                    Nenhuma corrida ou caminhada registrada neste dia.
                  </p>
                ) : (
                  <div className="divide-y divide-[#F3EBF0]">
                    {selectedDayActivities.map((act) => (
                      <div key={act.id} className="py-3.5 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-[#3B2D39] capitalize">
                            {act.type} · {act.startTime}
                          </span>
                          <span className="text-xs text-[#6E5D6B] tabular-nums">
                            {act.mode === 'gps' ? 'Registro por GPS' : 'Registro manual'}
                          </span>
                        </div>
                        <p className="text-sm text-[#5E4E5B] tabular-nums">
                          {formatDecimal(act.distanceKm)} km · {formatDuration(act.durationSeconds)} · {formatDecimal(act.avgSpeedKmh, 1)} km/h
                        </p>
                        {act.notes && (
                          <p className="text-xs text-[#6E5D6B] italic">{act.notes}</p>
                        )}
                        {act.route && act.route.length >= 2 && (
                          <div className="pt-2">
                            <GpsMap
                              points={act.route}
                              accentColor={act.type === 'corrida' ? '#C95B84' : '#7C5DB8'}
                              heightClass="h-36"
                            />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'stats' && (
            <div className="space-y-5">
              <div className="flex items-center gap-1 p-1 bg-[#F6F2FD] rounded-xl w-fit">
                {[
                  { id: 'month' as const, label: 'Mês' },
                  { id: 'semester' as const, label: 'Semestre' },
                  { id: 'year' as const, label: 'Ano' },
                ].map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setStatsPeriod(p.id)}
                    className={`px-4 py-2 rounded-lg text-xs font-medium transition-colors min-h-[38px] whitespace-nowrap ${
                      statsPeriod === p.id
                        ? 'bg-white text-[#7C5DB8] shadow-sm'
                        : 'text-[#6E5D6B] hover:text-[#3B2D39]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                {[
                  { label: 'Distância total', value: `${formatDecimal(statsSummary.totalDist)} km` },
                  { label: 'Atividades', value: String(statsSummary.count) },
                  { label: 'Tempo total', value: formatDurationHuman(statsSummary.totalTime) },
                  { label: 'Velocidade média', value: `${formatDecimal(statsSummary.avgSpd, 1)} km/h` },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="bg-white rounded-2xl border border-[#EFE3EA] p-4"
                  >
                    <p className="text-xs text-[#6E5D6B]">{kpi.label}</p>
                    <p className="mt-1 font-mono text-lg sm:text-xl font-semibold text-[#3B2D39] tabular-nums">
                      {kpi.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="bg-white rounded-3xl border border-[#EFE3EA] p-5 sm:p-6">
                <h3 className="font-display text-lg font-semibold text-[#3B2D39] mb-4">
                  Evolução da distância percorrida
                </h3>
                {chartData.length === 0 ? (
                  <p className="text-sm text-[#6E5D6B] py-10 text-center">
                    Ainda não há atividades registradas neste período para gerar o gráfico.
                  </p>
                ) : (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                        <defs>
                          <linearGradient id="cardioGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#E48BAE" stopOpacity={0.45} />
                            <stop offset="95%" stopColor="#E48BAE" stopOpacity={0.04} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#F1E6EC" />
                        <XAxis dataKey="label" tick={{ fill: '#6E5D6B', fontSize: 11 }} />
                        <YAxis tick={{ fill: '#6E5D6B', fontSize: 11 }} unit=" km" />
                        <Tooltip
                          contentStyle={{
                            borderRadius: 14,
                            border: '1px solid #EFE3EA',
                            background: '#FFFFFF',
                            fontSize: 12,
                          }}
                          formatter={(val: unknown) => [`${formatDecimal(Number(val))} km`, 'Distância']}
                        />
                        <Area
                          type="monotone"
                          dataKey="distance"
                          stroke="#C95B84"
                          strokeWidth={2.5}
                          fill="url(#cardioGrad)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* Step 1: Choose type */}
      {subView === 'choose-type' && (
        <div className="bg-white rounded-3xl border border-[#EFE3EA] p-6 sm:p-8">
          <h2 className="font-display text-2xl font-semibold text-[#3B2D39] mb-2">
            Qual atividade você vai registrar?
          </h2>
          <p className="text-sm text-[#6E5D6B] mb-6">Escolha uma das opções abaixo.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => {
                setSelectedType('corrida');
                setSubView('choose-method');
              }}
              className="p-6 rounded-2xl bg-[#FDF3F7] hover:bg-[#FBE6EE] border border-[#F2D3DF] text-left transition-colors"
            >
              <Wind className="w-7 h-7 text-[#C95B84] mb-3" />
              <p className="font-display text-xl font-semibold text-[#3B2D39]">Corrida</p>
              <p className="text-xs text-[#6E5D6B] mt-1">
                Acompanhe distância, ritmo médio e velocidade da sua corrida.
              </p>
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedType('caminhada');
                setSubView('choose-method');
              }}
              className="p-6 rounded-2xl bg-[#F6F2FD] hover:bg-[#EAE2FA] border border-[#DDD1F5] text-left transition-colors"
            >
              <Footprints className="w-7 h-7 text-[#7C5DB8] mb-3" />
              <p className="font-display text-xl font-semibold text-[#3B2D39]">Caminhada</p>
              <p className="text-xs text-[#6E5D6B] mt-1">
                Registre passeios, caminhadas leves ou ao ar livre.
              </p>
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Choose method */}
      {subView === 'choose-method' && (
        <div className="bg-white rounded-3xl border border-[#EFE3EA] p-6 sm:p-8">
          <p className="text-xs font-medium text-[#C95B84] capitalize mb-1">{selectedType}</p>
          <h2 className="font-display text-2xl font-semibold text-[#3B2D39] mb-2">
            Como deseja registrar?
          </h2>
          <p className="text-sm text-[#6E5D6B] mb-6">
            Preencha os dados manualmente ou acompanhe o percurso em tempo real pelo GPS.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => {
                setMDate(getTodayKey());
                setMTime(getCurrentTimeHHMM());
                setMSpeedTouched(false);
                setSubView('manual');
              }}
              className="p-6 rounded-2xl bg-[#FFFBFD] hover:bg-[#FDF3F7] border border-[#EFE3EA] hover:border-[#E48BAE] text-left transition-colors"
            >
              <CalendarIcon className="w-6 h-6 text-[#C95B84] mb-3" />
              <p className="text-base font-semibold text-[#3B2D39]">Registro manual</p>
              <p className="text-xs text-[#6E5D6B] mt-1">
                Informe data, horário, duração, distância e observações.
              </p>
            </button>
            <button
              type="button"
              onClick={() => {
                setGpsError(null);
                setGpsPoints([]);
                setGpsElapsed(0);
                setGpsDistance(0);
                setGpsCurrentSpeed(0);
                setSubView('gps');
              }}
              className="p-6 rounded-2xl bg-[#FFFBFD] hover:bg-[#F6F2FD] border border-[#EFE3EA] hover:border-[#B79CED] text-left transition-colors"
            >
              <Navigation className="w-6 h-6 text-[#7C5DB8] mb-3" />
              <p className="text-base font-semibold text-[#3B2D39]">Registro por GPS</p>
              <p className="text-xs text-[#6E5D6B] mt-1">
                Cronômetro ao vivo, velocidade, ritmo e mapa do percurso.
              </p>
            </button>
          </div>
        </div>
      )}

      {/* Manual form */}
      {subView === 'manual' && (
        <form
          onSubmit={handleManualSave}
          className="bg-white rounded-3xl border border-[#EFE3EA] p-6 sm:p-8 space-y-5"
        >
          <h2 className="font-display text-2xl font-semibold text-[#3B2D39]">
            Registro manual · <span className="capitalize text-[#C95B84]">{selectedType}</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#5E4E5B] mb-1.5">Tipo de atividade</label>
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value as CardioType)}
                className="w-full h-11 px-3 rounded-xl bg-[#FFFBFD] border border-[#E7D8E2] text-sm focus:outline-none focus:border-[#C95B84]"
              >
                <option value="corrida">Corrida</option>
                <option value="caminhada">Caminhada</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#5E4E5B] mb-1.5">Data</label>
                <input
                  type="date"
                  required
                  value={mDate}
                  onChange={(e) => setMDate(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-[#FFFBFD] border border-[#E7D8E2] text-sm tabular-nums focus:outline-none focus:border-[#C95B84]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5E4E5B] mb-1.5">Início</label>
                <input
                  type="time"
                  required
                  value={mTime}
                  onChange={(e) => setMTime(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-[#FFFBFD] border border-[#E7D8E2] text-sm tabular-nums focus:outline-none focus:border-[#C95B84]"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#5E4E5B] mb-1.5">
                Duração (min : seg)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  max={999}
                  value={mMinutes}
                  onChange={(e) => setMMinutes(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-[#FFFBFD] border border-[#E7D8E2] text-sm font-mono tabular-nums focus:outline-none focus:border-[#C95B84]"
                />
                <span className="text-[#6E5D6B] font-mono">:</span>
                <input
                  type="number"
                  min={0}
                  max={59}
                  value={mSeconds}
                  onChange={(e) => setMSeconds(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-[#FFFBFD] border border-[#E7D8E2] text-sm font-mono tabular-nums focus:outline-none focus:border-[#C95B84]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5E4E5B] mb-1.5">
                Distância percorrida (km)
              </label>
              <input
                type="number"
                step="0.01"
                min={0}
                required
                value={mDistance}
                onChange={(e) => setMDistance(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#FFFBFD] border border-[#E7D8E2] text-sm font-mono tabular-nums focus:outline-none focus:border-[#C95B84]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5E4E5B] mb-1.5">
                Velocidade média (km/h)
              </label>
              <input
                type="number"
                step="0.1"
                min={0}
                value={mSpeed}
                onChange={(e) => {
                  setMSpeedTouched(true);
                  setMSpeed(e.target.value);
                }}
                className="w-full h-11 px-3 rounded-xl bg-[#FFFBFD] border border-[#E7D8E2] text-sm font-mono tabular-nums focus:outline-none focus:border-[#C95B84]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5E4E5B] mb-1.5">
              Observações (opcional)
            </label>
            <textarea
              rows={3}
              value={mNotes}
              onChange={(e) => setMNotes(e.target.value)}
              placeholder="Como você se sentiu, clima, percurso..."
              className="w-full p-3.5 rounded-xl bg-[#FFFBFD] border border-[#E7D8E2] text-sm focus:outline-none focus:border-[#C95B84]"
            />
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setSubView('home')}
              className="h-11 px-5 rounded-xl border border-[#E7D8E2] text-sm font-medium text-[#6E5D6B] hover:bg-[#FAF6F8]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="h-11 px-6 rounded-xl bg-[#C95B84] hover:bg-[#B1466F] text-white text-sm font-medium transition-colors"
            >
              Salvar registro
            </button>
          </div>
        </form>
      )}

      {/* GPS Live Tracking */}
      {subView === 'gps' && (
        <div className="space-y-4">
          <div className="bg-white rounded-3xl border border-[#EFE3EA] p-6 sm:p-8">
            <div className="text-center mb-6">
              <p className="text-xs font-medium text-[#7C5DB8] capitalize mb-1">
                {selectedType} · Acompanhamento por GPS
              </p>
              <p className="text-xs text-[#6E5D6B]">Tempo decorrido</p>
              <p className="font-mono text-5xl sm:text-6xl font-semibold text-[#3B2D39] tracking-tight tabular-nums mt-1">
                {formatDuration(gpsElapsed)}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
              <div className="rounded-2xl bg-[#FDF3F7] p-4 text-center">
                <p className="text-[11px] text-[#6E5D6B]">Distância</p>
                <p className="font-mono text-2xl font-semibold text-[#C95B84] tabular-nums mt-0.5">
                  {formatDecimal(gpsDistance)}
                </p>
                <p className="text-[11px] text-[#6E5D6B]">km</p>
              </div>
              <div className="rounded-2xl bg-[#F6F2FD] p-4 text-center">
                <p className="text-[11px] text-[#6E5D6B]">Velocidade atual</p>
                <p className="font-mono text-2xl font-semibold text-[#7C5DB8] tabular-nums mt-0.5">
                  {formatDecimal(gpsCurrentSpeed, 1)}
                </p>
                <p className="text-[11px] text-[#6E5D6B]">km/h</p>
              </div>
              <div className="rounded-2xl bg-[#FAF6F8] p-4 text-center">
                <p className="text-[11px] text-[#6E5D6B]">Velocidade média</p>
                <p className="font-mono text-2xl font-semibold text-[#3B2D39] tabular-nums mt-0.5">
                  {formatDecimal(gpsAvgSpeed, 1)}
                </p>
                <p className="text-[11px] text-[#6E5D6B]">km/h</p>
              </div>
              <div className="rounded-2xl bg-[#EFF7F2] p-4 text-center">
                <p className="text-[11px] text-[#6E5D6B]">Ritmo médio</p>
                <p className="font-mono text-2xl font-semibold text-[#4F7E63] tabular-nums mt-0.5">
                  {formatPace(gpsDistance, gpsElapsed)}
                </p>
                <p className="text-[11px] text-[#6E5D6B]">min/km</p>
              </div>
            </div>

            {gpsError && (
              <p className="mb-4 text-xs text-[#A33058] bg-[#FDF0F4] border border-[#F2C6D6] rounded-xl px-4 py-2.5">
                {gpsError}
              </p>
            )}

            {/* Compact Map Area */}
            <GpsMap
              points={gpsPoints}
              accentColor={selectedType === 'corrida' ? '#C95B84' : '#7C5DB8'}
              heightClass="h-44 sm:h-48"
            />

            {/* Controls */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {gpsStatus === 'idle' && (
                <>
                  <button
                    type="button"
                    onClick={() => handleGpsStart(false)}
                    className="inline-flex items-center gap-2 px-7 h-12 rounded-2xl bg-[#C95B84] hover:bg-[#B1466F] text-white text-sm font-medium transition-colors"
                  >
                    <Play className="w-4 h-4" />
                    Iniciar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGpsStart(true)}
                    className="inline-flex items-center gap-2 px-5 h-12 rounded-2xl bg-[#F6F2FD] hover:bg-[#EAE2FA] text-[#7C5DB8] text-sm font-medium transition-colors"
                  >
                    <MapPin className="w-4 h-4" />
                    Simular trajeto
                  </button>
                </>
              )}

              {gpsStatus === 'running' && (
                <>
                  <button
                    type="button"
                    onClick={handleGpsPause}
                    className="inline-flex items-center gap-2 px-6 h-12 rounded-2xl bg-[#F6F2FD] hover:bg-[#EAE2FA] text-[#7C5DB8] text-sm font-medium transition-colors"
                  >
                    <Pause className="w-4 h-4" />
                    Pausar
                  </button>
                  <button
                    type="button"
                    onClick={handleGpsFinish}
                    className="inline-flex items-center gap-2 px-6 h-12 rounded-2xl bg-[#C95B84] hover:bg-[#B1466F] text-white text-sm font-medium transition-colors"
                  >
                    <Square className="w-4 h-4" />
                    Finalizar
                  </button>
                </>
              )}

              {gpsStatus === 'paused' && (
                <>
                  <button
                    type="button"
                    onClick={handleGpsResume}
                    className="inline-flex items-center gap-2 px-6 h-12 rounded-2xl bg-[#7C5DB8] hover:bg-[#6A4CA3] text-white text-sm font-medium transition-colors"
                  >
                    <Play className="w-4 h-4" />
                    Retomar
                  </button>
                  <button
                    type="button"
                    onClick={handleGpsFinish}
                    className="inline-flex items-center gap-2 px-6 h-12 rounded-2xl bg-[#C95B84] hover:bg-[#B1466F] text-white text-sm font-medium transition-colors"
                  >
                    <Square className="w-4 h-4" />
                    Finalizar
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* GPS Finish Review & Edit */}
      {subView === 'gps-review' && (
        <form
          onSubmit={handleGpsReviewSave}
          className="bg-white rounded-3xl border border-[#EFE3EA] p-6 sm:p-8 space-y-5"
        >
          <div>
            <p className="text-xs font-medium text-[#4F7E63]">Atividade finalizada</p>
            <h2 className="font-display text-2xl font-semibold text-[#3B2D39] mt-0.5">
              Revise antes de salvar
            </h2>
            <p className="text-sm text-[#6E5D6B] mt-1">
              Você pode ajustar qualquer informação do resumo abaixo.
            </p>
          </div>

          {gpsPoints.length >= 2 && (
            <GpsMap
              points={gpsPoints}
              accentColor={selectedType === 'corrida' ? '#C95B84' : '#7C5DB8'}
              heightClass="h-44"
            />
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#5E4E5B] mb-1">Data</label>
              <input
                type="date"
                value={revDate}
                onChange={(e) => setRevDate(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#FFFBFD] border border-[#E7D8E2] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5E4E5B] mb-1">Início</label>
              <input
                type="time"
                value={revTime}
                onChange={(e) => setRevTime(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#FFFBFD] border border-[#E7D8E2] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5E4E5B] mb-1">Distância (km)</label>
              <input
                type="number"
                step="0.01"
                value={revDistance}
                onChange={(e) => setRevDistance(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#FFFBFD] border border-[#E7D8E2] text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5E4E5B] mb-1">Vel. média (km/h)</label>
              <input
                type="number"
                step="0.1"
                value={revSpeed}
                onChange={(e) => setRevSpeed(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#FFFBFD] border border-[#E7D8E2] text-sm font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 max-w-xs">
            <div>
              <label className="block text-xs font-medium text-[#5E4E5B] mb-1">Minutos</label>
              <input
                type="number"
                min={0}
                value={revDurationMin}
                onChange={(e) => setRevDurationMin(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#FFFBFD] border border-[#E7D8E2] text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5E4E5B] mb-1">Segundos</label>
              <input
                type="number"
                min={0}
                max={59}
                value={revDurationSec}
                onChange={(e) => setRevDurationSec(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#FFFBFD] border border-[#E7D8E2] text-sm font-mono tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5E4E5B] mb-1">Observações (opcional)</label>
            <textarea
              rows={2}
              value={revNotes}
              onChange={(e) => setRevNotes(e.target.value)}
              placeholder="Adicione uma lembrança sobre o percurso..."
              className="w-full p-3 rounded-xl bg-[#FFFBFD] border border-[#E7D8E2] text-sm"
            />
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
            <button
              type="button"
              onClick={() => setSubView('home')}
              className="h-11 px-5 rounded-xl border border-[#E7D8E2] text-sm text-[#6E5D6B]"
            >
              Descartar
            </button>
            <button
              type="submit"
              className="h-11 px-6 rounded-xl bg-[#C95B84] hover:bg-[#B1466F] text-white text-sm font-medium"
            >
              Salvar atividade
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
