import {type EnergyPace, type WorkoutKind, getLocalDateKey} from './studioData';

export interface RepLogEntry {
  id: string;
  kind: WorkoutKind;
  pace: EnergyPace;
  completedAt: string; // ISO string
  dateKey: string; // YYYY-MM-DD local
  durationSec: number;
  note?: string;
}

export interface MentalTab {
  id: string;
  text: string;
  createdAt: string;
  done: boolean;
}

export interface SparkRepState {
  pace: EnergyPace;
  soundEnabled: boolean;
  reps: RepLogEntry[];
  mentalTabs: MentalTab[];
}

const STORAGE_KEY = 'sparkrep_studio_state_v1';

export const DEFAULT_STATE: SparkRepState = {
  pace: 'low',
  soundEnabled: true,
  reps: [],
  mentalTabs: [],
};

export function loadStudioState(): SparkRepState {
  if (typeof window === 'undefined') return DEFAULT_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<SparkRepState>;
    const validPace: EnergyPace =
      parsed.pace === 'low' || parsed.pace === 'restless' || parsed.pace === 'sprint'
        ? parsed.pace
        : 'low';
    return {
      pace: validPace,
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      reps: Array.isArray(parsed.reps) ? parsed.reps : [],
      mentalTabs: Array.isArray(parsed.mentalTabs) ? parsed.mentalTabs : [],
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function saveStudioState(state: SparkRepState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or privacy mode errors gracefully.
  }
}

export function calculateStreakDays(reps: RepLogEntry[]): number {
  if (reps.length === 0) return 0;
  const activeDates = new Set(reps.map((r) => r.dateKey));
  const todayKey = getLocalDateKey(new Date());
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = getLocalDateKey(yesterday);

  // If neither today nor yesterday has a rep, streak resets to 0.
  if (!activeDates.has(todayKey) && !activeDates.has(yesterdayKey)) {
    return 0;
  }

  let streak = 0;
  const cursor = new Date();
  if (!activeDates.has(todayKey)) {
    cursor.setDate(cursor.getDate() - 1);
  }

  while (activeDates.has(getLocalDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function getTodayReps(reps: RepLogEntry[]): RepLogEntry[] {
  const todayKey = getLocalDateKey(new Date());
  return reps.filter((r) => r.dateKey === todayKey);
}
