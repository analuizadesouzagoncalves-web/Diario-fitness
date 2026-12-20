export type MuscleGroup =
  | 'Peitoral'
  | 'Costas'
  | 'Ombros'
  | 'Bíceps'
  | 'Tríceps'
  | 'Antebraço'
  | 'Quadríceps e pernas anteriores'
  | 'Posteriores de coxa e glúteos'
  | 'Panturrilhas'
  | 'Abdômen e core';

export const MUSCLE_GROUPS: MuscleGroup[] = [
  'Peitoral',
  'Costas',
  'Ombros',
  'Bíceps',
  'Tríceps',
  'Antebraço',
  'Quadríceps e pernas anteriores',
  'Posteriores de coxa e glúteos',
  'Panturrilhas',
  'Abdômen e core',
];

export type CardioType = 'corrida' | 'caminhada';

export type RoutePoint = {
  lat: number;
  lng: number;
  timestamp: number;
};

export interface CardioActivity {
  id: string;
  type: CardioType;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  durationSeconds: number;
  distanceKm: number;
  avgSpeedKmh: number;
  notes?: string;
  mode: 'manual' | 'gps';
  route?: RoutePoint[];
  createdAt: string;
}

export interface ExerciseDefinition {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  description: string;
  tip?: string;
  equipment?: string;
  requiresLoad: boolean;
  isCustom: boolean;
}

export interface ExerciseOverride {
  name?: string;
  muscleGroup?: MuscleGroup;
  description?: string;
  tip?: string;
  equipment?: string;
  requiresLoad?: boolean;
  personalNotes?: string;
}

export interface ExerciseSet {
  id: string;
  setNumber: number;
  reps: number;
  loadKg?: number;
}

export interface WorkoutExerciseEntry {
  id: string;
  exerciseId: string;
  exerciseName: string;
  muscleGroup: MuscleGroup;
  requiresLoad: boolean;
  sets: ExerciseSet[];
  notes?: string;
}

export interface StrengthWorkout {
  id: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime?: string;
  exercises: WorkoutExerciseEntry[];
  notes?: string;
  createdAt: string;
}

export interface UserPreferences {
  remindersEnabled: boolean;
  softContrast: 'blush' | 'lilac';
  gentleAnimations: boolean;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: string;
  preferences: UserPreferences;
}

export interface UserFitnessData {
  cardioActivities: CardioActivity[];
  strengthWorkouts: StrengthWorkout[];
  customExercises: ExerciseDefinition[];
  exerciseOverrides: Record<string, ExerciseOverride>;
}

export type MainTab = 'home' | 'calendar' | 'history' | 'profile';
export type AppSection =
  | { view: 'home' }
  | { view: 'cardio'; initialMode?: 'menu' | 'manual' | 'gps' | 'history' | 'stats' }
  | { view: 'strength'; initialMode?: 'menu' | 'workout' | 'library' | 'history'; exerciseId?: string }
  | { view: 'garden' }
  | { view: 'calendar'; selectedDate?: string }
  | { view: 'history' }
  | { view: 'profile' };

export type StatsPeriod = 'month' | 'semester' | 'year';

export type FlowerVariant = 'tulip_pink' | 'lavender' | 'daisy' | 'rose_blossom' | 'buttercup' | 'cosmos';

export interface GardenDay {
  date: string; // YYYY-MM-DD
  hasCardioRun: boolean;
  hasCardioWalk: boolean;
  hasStrength: boolean;
  totalActivities: number;
  flowerVariant: FlowerVariant;
}
