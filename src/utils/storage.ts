import { UserAccount, UserFitnessData, UserPreferences } from '../types/fitness';
import { uid } from './format';

const USERS_KEY = 'florescer_users_v1';
const SESSION_KEY = 'florescer_session_v1';
const dataKeyForUser = (userId: string) => `florescer_data_${userId}_v1`;

export const DEFAULT_PREFERENCES: UserPreferences = {
  remindersEnabled: true,
  softContrast: 'blush',
  gentleAnimations: true,
};

export function createEmptyFitnessData(): UserFitnessData {
  return {
    cardioActivities: [],
    strengthWorkouts: [],
    customExercises: [],
    exerciseOverrides: {},
  };
}

export async function hashPassword(password: string, salt = 'florescer_v1'): Promise<string> {
  const input = `${salt}:${password}`;
  try {
    if (window.crypto?.subtle) {
      const enc = new TextEncoder().encode(input);
      const buf = await window.crypto.subtle.digest('SHA-256', enc);
      return Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // fallback below
  }
  let hash = 5381;
  for (let i = 0; i < input.length; i++) {
    hash = ((hash << 5) + hash + input.charCodeAt(i)) >>> 0;
  }
  return `fb_${hash.toString(16)}`;
}

export function loadUsers(): UserAccount[] {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveUsers(users: UserAccount[]): void {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function getSessionUserId(): string | null {
  try {
    return localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function setSessionUserId(userId: string | null): void {
  if (userId) localStorage.setItem(SESSION_KEY, userId);
  else localStorage.removeItem(SESSION_KEY);
}

export function getCurrentUser(): UserAccount | null {
  const sessionId = getSessionUserId();
  if (!sessionId) return null;
  return loadUsers().find((u) => u.id === sessionId) ?? null;
}

export async function registerUser(
  name: string,
  email: string,
  password: string
): Promise<{ ok: true; user: UserAccount } | { ok: false; error: string }> {
  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();

  if (cleanName.length < 2) {
    return { ok: false, error: 'Informe um nome ou apelido com pelo menos 2 caracteres.' };
  }
  if (!cleanEmail.includes('@') || !cleanEmail.includes('.')) {
    return { ok: false, error: 'Informe um e-mail válido.' };
  }
  if (password.length < 6) {
    return { ok: false, error: 'A senha precisa ter pelo menos 6 caracteres.' };
  }

  const users = loadUsers();
  if (users.some((u) => u.email === cleanEmail)) {
    return { ok: false, error: 'Já existe uma conta cadastrada com esse e-mail neste dispositivo.' };
  }

  const passwordHash = await hashPassword(password, cleanEmail);
  const newUser: UserAccount = {
    id: uid('usr'),
    name: cleanName,
    email: cleanEmail,
    passwordHash,
    createdAt: new Date().toISOString(),
    preferences: { ...DEFAULT_PREFERENCES },
  };

  saveUsers([...users, newUser]);
  saveUserData(newUser.id, createEmptyFitnessData());
  setSessionUserId(newUser.id);
  return { ok: true, user: newUser };
}

export async function loginUser(
  email: string,
  password: string
): Promise<{ ok: true; user: UserAccount } | { ok: false; error: string }> {
  const cleanEmail = email.trim().toLowerCase();
  const users = loadUsers();
  const found = users.find((u) => u.email === cleanEmail);
  if (!found) {
    return { ok: false, error: 'E-mail ou senha incorretos.' };
  }
  const passwordHash = await hashPassword(password, cleanEmail);
  if (found.passwordHash !== passwordHash) {
    return { ok: false, error: 'E-mail ou senha incorretos.' };
  }
  setSessionUserId(found.id);
  return { ok: true, user: found };
}

export function logoutUser(): void {
  setSessionUserId(null);
}

export function updateUserAccount(updated: UserAccount): void {
  const users = loadUsers();
  const next = users.map((u) => (u.id === updated.id ? updated : u));
  saveUsers(next);
}

export function deleteUserAccount(userId: string): void {
  const users = loadUsers().filter((u) => u.id !== userId);
  saveUsers(users);
  localStorage.removeItem(dataKeyForUser(userId));
  if (getSessionUserId() === userId) {
    setSessionUserId(null);
  }
}

export function loadUserData(userId: string): UserFitnessData {
  try {
    const raw = localStorage.getItem(dataKeyForUser(userId));
    if (!raw) return createEmptyFitnessData();
    const parsed = JSON.parse(raw) as Partial<UserFitnessData>;
    return {
      cardioActivities: Array.isArray(parsed.cardioActivities) ? parsed.cardioActivities : [],
      strengthWorkouts: Array.isArray(parsed.strengthWorkouts) ? parsed.strengthWorkouts : [],
      customExercises: Array.isArray(parsed.customExercises) ? parsed.customExercises : [],
      exerciseOverrides:
        parsed.exerciseOverrides && typeof parsed.exerciseOverrides === 'object'
          ? parsed.exerciseOverrides
          : {},
    };
  } catch {
    return createEmptyFitnessData();
  }
}

export function saveUserData(userId: string, data: UserFitnessData): void {
  localStorage.setItem(dataKeyForUser(userId), JSON.stringify(data));
}

export function exportUserBackupJson(user: UserAccount, data: UserFitnessData): string {
  return JSON.stringify(
    {
      app: 'Florescer — Diário Fitness',
      version: 1,
      exportedAt: new Date().toISOString(),
      account: { name: user.name, email: user.email, preferences: user.preferences },
      data,
    },
    null,
    2
  );
}

export function parseUserBackupJson(raw: string): UserFitnessData | null {
  try {
    const parsed = JSON.parse(raw);
    const payload = parsed?.data ?? parsed;
    if (!payload || typeof payload !== 'object') return null;
    return {
      cardioActivities: Array.isArray(payload.cardioActivities) ? payload.cardioActivities : [],
      strengthWorkouts: Array.isArray(payload.strengthWorkouts) ? payload.strengthWorkouts : [],
      customExercises: Array.isArray(payload.customExercises) ? payload.customExercises : [],
      exerciseOverrides:
        payload.exerciseOverrides && typeof payload.exerciseOverrides === 'object'
          ? payload.exerciseOverrides
          : {},
    };
  } catch {
    return null;
  }
}
