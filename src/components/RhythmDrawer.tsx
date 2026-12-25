import {useEffect, useState} from 'react';
import {Check, Plus, Trash2, Volume2, VolumeX, X} from 'lucide-react';
import {type MentalTab, type RepLogEntry} from '../lib/storage';
import {
  WORKOUT_LABELS,
  formatShortTime,
  getLastSevenDayKeys,
} from '../lib/studioData';

interface RhythmDrawerProps {
  open: boolean;
  onClose: () => void;
  streakDays: number;
  todayReps: RepLogEntry[];
  allReps: RepLogEntry[];
  mentalTabs: MentalTab[];
  soundEnabled: boolean;
  onToggleSound: () => void;
  onAddMentalTab: (text: string) => void;
  onToggleMentalTab: (id: string) => void;
  onDeleteMentalTab: (id: string) => void;
  onClearHistory: () => void;
}

export function RhythmDrawer({
  open,
  onClose,
  streakDays,
  todayReps,
  allReps,
  mentalTabs,
  soundEnabled,
  onToggleSound,
  onAddMentalTab,
  onToggleMentalTab,
  onDeleteMentalTab,
  onClearHistory,
}: RhythmDrawerProps) {
  const [newTab, setNewTab] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    if (!open) {
      setConfirmClear(false);
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const totalMinutes = Math.round(
    allReps.reduce((sum, r) => sum + r.durationSec, 0) / 60,
  );
  const weekDays = getLastSevenDayKeys();
  const repsByDate = new Map<string, number>();
  allReps.forEach((rep) => {
    repsByDate.set(rep.dateKey, (repsByDate.get(rep.dateKey) ?? 0) + 1);
  });

  const handleSubmitTab = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = newTab.trim();
    if (!trimmed) return;
    onAddMentalTab(trimmed);
    setNewTab('');
  };

  const openTabsCount = mentalTabs.filter((t) => !t.done).length;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Rhythm log and tucked mental tabs"
    >
      <div
        className="fixed inset-0 bg-flow-ink/25 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className="relative z-10 w-full max-w-md bg-flow-bg h-full shadow-xl flex flex-col animate-drawer-in">
        {/* Drawer Header */}
        <div className="px-6 py-5 bg-flow-card border-b border-flow-line flex items-center justify-between gap-4">
          <div className="flex flex-col">
            <h2 className="font-display font-bold text-xl text-flow-ink">
              Your Gentle Rhythm
            </h2>
            <p className="text-xs text-flow-muted">
              Saved locally on this device
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close rhythm drawer"
            className="w-10 h-10 rounded-full bg-flow-soft text-flow-muted hover:text-flow-ink flex items-center justify-center transition-colors shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6 flex flex-col gap-6">
          {/* Calm Stats Trio */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-[20px] bg-flow-card p-4 shadow-xs flex flex-col gap-1">
              <span className="font-mono font-semibold text-2xl text-flow-pine tabular-nums">
                {streakDays}
              </span>
              <span className="text-xs text-flow-muted">Day streak</span>
            </div>
            <div className="rounded-[20px] bg-flow-card p-4 shadow-xs flex flex-col gap-1">
              <span className="font-mono font-semibold text-2xl text-flow-ink tabular-nums">
                {todayReps.length}
              </span>
              <span className="text-xs text-flow-muted">Today</span>
            </div>
            <div className="rounded-[20px] bg-flow-card p-4 shadow-xs flex flex-col gap-1">
              <span className="font-mono font-semibold text-2xl text-flow-ink tabular-nums">
                {totalMinutes}m
              </span>
              <span className="text-xs text-flow-muted">Calm total</span>
            </div>
          </div>

          {/* 7-Day Rhythm Strip */}
          <section className="rounded-[20px] bg-flow-card p-5 shadow-xs flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-flow-ink">
                Past 7 Days
              </h3>
              <span className="font-mono text-xs text-flow-muted tabular-nums">
                {allReps.length} total {allReps.length === 1 ? 'rep' : 'reps'}
              </span>
            </div>
            <div className="grid grid-cols-7 gap-2">
              {weekDays.map((day) => {
                const count = repsByDate.get(day.key) ?? 0;
                return (
                  <div key={day.key} className="flex flex-col items-center gap-2">
                    <div
                      title={`${count} ${count === 1 ? 'rep' : 'reps'}`}
                      className={`w-9 h-9 rounded-full flex items-center justify-center font-mono text-xs font-semibold tabular-nums transition-colors ${
                        count > 0
                          ? 'bg-flow-pine text-flow-on-pine'
                          : day.isToday
                            ? 'bg-flow-soft text-flow-pine ring-1 ring-flow-pine/30'
                            : 'bg-flow-soft text-flow-muted/60'
                      }`}
                    >
                      {count > 0 ? count : '·'}
                    </div>
                    <span
                      className={`text-[11px] font-medium ${
                        day.isToday ? 'text-flow-pine' : 'text-flow-muted'
                      }`}
                    >
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Tucked Mental Tabs */}
          <section className="rounded-[20px] bg-flow-card p-5 shadow-xs flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-flow-ink">
                Tucked Mental Tabs
              </h3>
              <span className="text-xs text-flow-muted font-mono tabular-nums">
                {openTabsCount} open
              </span>
            </div>

            <form onSubmit={handleSubmitTab} className="flex gap-2">
              <input
                type="text"
                value={newTab}
                onChange={(e) => setNewTab(e.target.value)}
                placeholder="Park a thought for later..."
                className="flex-1 min-w-0 px-3.5 py-2 rounded-full bg-flow-soft text-sm text-flow-ink placeholder:text-flow-muted/70 focus:outline-none focus:ring-2 focus:ring-flow-pine/35"
              />
              <button
                type="submit"
                disabled={!newTab.trim()}
                aria-label="Park thought"
                className="w-9 h-9 rounded-full bg-flow-pine text-flow-on-pine flex items-center justify-center hover:bg-flow-pine-dark disabled:opacity-40 transition-colors shrink-0"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>

            {mentalTabs.length === 0 ? (
              <p className="text-xs text-flow-muted leading-relaxed">
                Thoughts you clear during Memory Sweep appear here so your mind can let them rest.
              </p>
            ) : (
              <ul className="flex flex-col divide-y divide-flow-line">
                {mentalTabs.map((tab) => (
                  <li key={tab.id} className="py-2.5 flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => onToggleMentalTab(tab.id)}
                      aria-label={tab.done ? `Reopen ${tab.text}` : `Complete ${tab.text}`}
                      className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                        tab.done
                          ? 'bg-flow-pine text-flow-on-pine'
                          : 'border border-flow-muted/40 hover:border-flow-pine'
                      }`}
                    >
                      {tab.done && <Check className="w-3 h-3" aria-hidden="true" />}
                    </button>
                    <span
                      className={`flex-1 text-sm leading-snug break-words ${
                        tab.done ? 'line-through text-flow-muted' : 'text-flow-ink'
                      }`}
                    >
                      {tab.text}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteMentalTab(tab.id)}
                      aria-label={`Delete ${tab.text}`}
                      className="text-flow-muted/70 hover:text-flow-coral transition-colors p-0.5 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Recent Completed Reps */}
          <section className="rounded-[20px] bg-flow-card p-5 shadow-xs flex flex-col gap-3">
            <h3 className="font-display font-bold text-base text-flow-ink">
              Recent Reps
            </h3>
            {allReps.length === 0 ? (
              <p className="text-xs text-flow-muted leading-relaxed">
                Complete your first 90-second flow to begin your calm momentum log.
              </p>
            ) : (
              <ul className="flex flex-col divide-y divide-flow-line">
                {allReps.slice(0, 12).map((rep) => (
                  <li key={rep.id} className="py-2.5 flex flex-col gap-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-flow-ink">
                        {WORKOUT_LABELS[rep.kind]}
                      </span>
                      <span className="font-mono text-[11px] text-flow-muted tabular-nums whitespace-nowrap">
                        {formatShortTime(rep.completedAt)}
                      </span>
                    </div>
                    {rep.note && (
                      <p className="text-xs text-flow-muted truncate">{rep.note}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Drawer Footer Controls */}
        <div className="px-6 py-4 bg-flow-card border-t border-flow-line flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onToggleSound}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-flow-soft text-xs font-medium text-flow-ink hover:bg-flow-soft-hover transition-colors whitespace-nowrap"
          >
            {soundEnabled ? (
              <>
                <Volume2 className="w-3.5 h-3.5 text-flow-pine" aria-hidden="true" />
                Soft chime on
              </>
            ) : (
              <>
                <VolumeX className="w-3.5 h-3.5 text-flow-muted" aria-hidden="true" />
                Chime muted
              </>
            )}
          </button>

          {allReps.length > 0 || mentalTabs.length > 0 ? (
            confirmClear ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClearHistory();
                    setConfirmClear(false);
                  }}
                  className="px-3.5 py-2 rounded-full bg-flow-coral text-flow-on-coral text-xs font-medium whitespace-nowrap"
                >
                  Confirm clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="text-xs text-flow-muted hover:text-flow-ink whitespace-nowrap"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="text-xs text-flow-muted hover:text-flow-coral transition-colors whitespace-nowrap"
              >
                Clear log
              </button>
            )
          ) : null}
        </div>
      </aside>
    </div>
  );
}
