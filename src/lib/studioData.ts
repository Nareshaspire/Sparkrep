export type EnergyPace = 'low' | 'restless' | 'sprint';

export type WorkoutKind = 'gentle_timer' | 'visual_anchor' | 'micro_step' | 'memory_sweep';

export interface PaceConfig {
  id: EnergyPace;
  label: string;
  headline: string;
  copy: string;
  startButtonLabel: string;
  breathPattern: {
    inhale: number;
    hold: number;
    exhale: number;
    summary: string;
  };
  anchorSpeed: number; // cycles speed multiplier
  anchorTolerance: number; // alignment px radius
  memoryGridSize: 2 | 3; // 2x2 or 3x3
  memoryStepMs: number;
}

export const PACE_CONFIGS: Record<EnergyPace, PaceConfig> = {
  low: {
    id: 'low',
    label: 'Low Energy',
    headline: 'Start soft: 90 seconds to gently unstick your next step.',
    copy: 'Matched to low energy: no rush, no loud timers. Just one tiny physical step to build quiet momentum.',
    startButtonLabel: 'Begin Gentle 90s',
    breathPattern: {
      inhale: 4,
      hold: 0,
      exhale: 4,
      summary: '4s in · 4s out',
    },
    anchorSpeed: 0.42,
    anchorTolerance: 42,
    memoryGridSize: 2,
    memoryStepMs: 760,
  },
  restless: {
    id: 'restless',
    label: 'Restless',
    headline: 'Channel restless energy into a 90-second visual anchor.',
    copy: 'Matched to restless energy: give your eyes one steady pattern so scattered attention settles.',
    startButtonLabel: 'Begin 90s Anchor',
    breathPattern: {
      inhale: 4,
      hold: 2,
      exhale: 6,
      summary: '4s in · 2s rest · 6s out',
    },
    anchorSpeed: 0.65,
    anchorTolerance: 34,
    memoryGridSize: 3,
    memoryStepMs: 600,
  },
  sprint: {
    id: 'sprint',
    label: 'Ready to Sprint',
    headline: 'Lock in fast: 90-second cognitive warm-up before deep work.',
    copy: 'Matched to sprint energy: clear working memory loops and launch straight into your block.',
    startButtonLabel: 'Begin 90s Warm-Up',
    breathPattern: {
      inhale: 3,
      hold: 3,
      exhale: 3,
      summary: '3s in · 3s hold · 3s out',
    },
    anchorSpeed: 0.88,
    anchorTolerance: 28,
    memoryGridSize: 3,
    memoryStepMs: 470,
  },
};

export interface WorkoutMeta {
  id: Exclude<WorkoutKind, 'gentle_timer'>;
  title: string;
  description: string;
  activePrompt: string;
  durationLabel: string;
  ctaLabel: string;
  tone: 'pine' | 'coral';
}

export const WORKOUTS: WorkoutMeta[] = [
  {
    id: 'visual_anchor',
    title: 'Visual Anchor',
    description: 'Settle scattered thoughts with a slow, steady target-tracking sprint.',
    activePrompt: 'Visual Anchor: Track one calm target pair for 90 seconds.',
    durationLabel: '01:30',
    ctaLabel: 'Try 90s Flow',
    tone: 'pine',
  },
  {
    id: 'micro_step',
    title: 'Micro-Step Unstick',
    description: 'Shrink one frozen task into a gentle 20-second first move.',
    activePrompt: 'Micro-Step Unstick: Take one 20-second first step on an open task.',
    durationLabel: '01:30',
    ctaLabel: 'Unstick Gently',
    tone: 'coral',
  },
  {
    id: 'memory_sweep',
    title: 'Memory Sweep',
    description: 'Clear open mental loops with a calm 4-step sequence recall.',
    activePrompt: 'Memory Sweep: Clear 3 open mental tabs and recall 4 tiles.',
    durationLabel: '01:30',
    ctaLabel: 'Try 90s Flow',
    tone: 'pine',
  },
];

export const WORKOUT_LABELS: Record<WorkoutKind, string> = {
  gentle_timer: 'Gentle 90s Breath',
  visual_anchor: 'Visual Anchor',
  micro_step: 'Micro-Step Unstick',
  memory_sweep: 'Memory Sweep',
};

export const MICRO_STEP_PRESETS = [
  {
    task: 'Reply to one waiting message',
    step: 'Open the thread and type a single warm opening line.',
  },
  {
    task: 'Start a frozen document',
    step: 'Create the blank page and write one messy title.',
  },
  {
    task: 'Reset my workspace',
    step: 'Move just 3 stray items off the desk surface.',
  },
  {
    task: 'Refocus my body',
    step: 'Drink one glass of water and roll both shoulders back.',
  },
];

export const SESSION_DURATION_SECONDS = 90;

export function formatSeconds(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatShortTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

export function getLastSevenDayKeys(): Array<{key: string; label: string; isToday: boolean}> {
  const today = new Date();
  const result: Array<{key: string; label: string; isToday: boolean}> = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    result.push({
      key: getLocalDateKey(d),
      label: d.toLocaleDateString(undefined, {weekday: 'short'}).slice(0, 1),
      isToday: i === 0,
    });
  }
  return result;
}
