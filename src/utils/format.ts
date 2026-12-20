import { FlowerVariant, GardenDay, StatsPeriod, UserFitnessData } from '../types/fitness';

export function getTodayKey(): string {
  const now = new Date();
  return toDateKey(now);
}

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function getCurrentTimeHHMM(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export function formatDateLongPt(dateKey: string): string {
  const date = parseDateKey(dateKey);
  const formatted = date.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function formatDateShortPt(dateKey: string): string {
  const date = parseDateKey(dateKey);
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatDateCompactPt(dateKey: string): string {
  const date = parseDateKey(dateKey);
  return date.toLocaleDateString('pt-BR', {
    day: 'numeric',
    month: 'short',
  });
}

export function formatMonthYearPt(year: number, monthIndex: number): string {
  const d = new Date(year, monthIndex, 1);
  const s = d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  if (h > 0) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function formatDurationHuman(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  if (h > 0) return `${h}h ${m}min`;
  if (m > 0) return `${m} min`;
  return `${safe}s`;
}

export function formatPace(distanceKm: number, durationSeconds: number): string {
  if (distanceKm <= 0.01 || durationSeconds <= 0) return '--:--';
  const secPerKm = durationSeconds / distanceKm;
  const m = Math.floor(secPerKm / 60);
  const s = Math.round(secPerKm % 60);
  return `${m}:${String(s === 60 ? 0 : s).padStart(2, '0')}`;
}

export function formatDecimal(val: number, digits = 2): string {
  return val.toLocaleString('pt-BR', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

const FLOWER_VARIANTS: FlowerVariant[] = [
  'tulip_pink',
  'lavender',
  'daisy',
  'rose_blossom',
  'buttercup',
  'cosmos',
];

export function flowerForDate(dateKey: string): FlowerVariant {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) % 997;
  }
  return FLOWER_VARIANTS[hash % FLOWER_VARIANTS.length];
}

export function buildGardenDays(data: UserFitnessData): GardenDay[] {
  const map = new Map<string, GardenDay>();

  const ensure = (date: string) => {
    let entry = map.get(date);
    if (!entry) {
      entry = {
        date,
        hasCardioRun: false,
        hasCardioWalk: false,
        hasStrength: false,
        totalActivities: 0,
        flowerVariant: flowerForDate(date),
      };
      map.set(date, entry);
    }
    return entry;
  };

  for (const c of data.cardioActivities) {
    const entry = ensure(c.date);
    if (c.type === 'corrida') entry.hasCardioRun = true;
    else entry.hasCardioWalk = true;
    entry.totalActivities += 1;
  }

  for (const w of data.strengthWorkouts) {
    const entry = ensure(w.date);
    entry.hasStrength = true;
    entry.totalActivities += 1;
  }

  return Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date));
}

export function getPeriodStartKey(period: StatsPeriod, referenceDate = new Date()): string {
  const d = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
  if (period === 'month') {
    d.setDate(1);
  } else if (period === 'semester') {
    d.setMonth(d.getMonth() - 5);
    d.setDate(1);
  } else {
    d.setMonth(d.getMonth() - 11);
    d.setDate(1);
  }
  return toDateKey(d);
}

export function uid(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function getDaysInMonthMatrix(year: number, monthIndex: number): Array<string | null> {
  const firstDay = new Date(year, monthIndex, 1);
  const startWeekday = firstDay.getDay(); // 0 = Sun
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells: Array<string | null> = [];
  for (let i = 0; i < startWeekday; i++) cells.push(null);
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(`${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`);
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}
