import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  Brain,
  Check,
  Focus,
  Leaf,
  RotateCcw,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {BreathingPacer} from './components/BreathingPacer';
import {MemorySweepSession} from './components/MemorySweepSession';
import {MicroStepSession} from './components/MicroStepSession';
import {RhythmDrawer} from './components/RhythmDrawer';
import {VisualAnchorSession} from './components/VisualAnchorSession';
import {playSessionCompleteChime, playStartChime} from './lib/audio';
import {
  type RepLogEntry,
  type SparkRepState,
  calculateStreakDays,
  getTodayReps,
  loadStudioState,
  saveStudioState,
} from './lib/storage';
import {
  type EnergyPace,
  PACE_CONFIGS,
  SESSION_DURATION_SECONDS,
  WORKOUTS,
  WORKOUT_LABELS,
  type WorkoutKind,
  formatSeconds,
  getLocalDateKey,
} from './lib/studioData';

const PACE_ORDER: EnergyPace[] = ['low', 'restless', 'sprint'];

function createId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function App() {
  const [studio, setStudio] = useState<SparkRepState>(() => loadStudioState());
  const [activeWorkout, setActiveWorkout] = useState<WorkoutKind>('gentle_timer');
  const [sessionOpen, setSessionOpen] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(SESSION_DURATION_SECONDS);
  const [isRunning, setIsRunning] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [sessionKey, setSessionKey] = useState(0);

  // Per-session contextual metadata saved into the rep log on completion.
  const visualLocksRef = useRef(0);
  const memoryRoundsRef = useRef(0);
  const microNoteRef = useRef('');
  const loggedThisSessionRef = useRef(false);
  const heroRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    saveStudioState(studio);
  }, [studio]);

  const paceConfig = PACE_CONFIGS[studio.pace];
  const todayReps = useMemo(() => getTodayReps(studio.reps), [studio.reps]);
  const streakDays = useMemo(() => calculateStreakDays(studio.reps), [studio.reps]);
  const openTabsCount = useMemo(
    () => studio.mentalTabs.filter((t) => !t.done).length,
    [studio.mentalTabs],
  );

  const elapsedSec = SESSION_DURATION_SECONDS - secondsLeft;
  const progressRatio = elapsedSec / SESSION_DURATION_SECONDS;

  const logCompletedRep = useCallback(
    (kind: WorkoutKind, durationSec: number, explicitNote?: string) => {
      if (loggedThisSessionRef.current) return;
      loggedThisSessionRef.current = true;

      let note = explicitNote;
      if (!note) {
        if (kind === 'visual_anchor' && visualLocksRef.current > 0) {
          note = `${visualLocksRef.current} calm ${visualLocksRef.current === 1 ? 'lock' : 'locks'}`;
        } else if (kind === 'memory_sweep' && memoryRoundsRef.current > 0) {
          note = `${memoryRoundsRef.current} ${memoryRoundsRef.current === 1 ? 'sequence' : 'sequences'} cleared`;
        } else if (kind === 'micro_step' && microNoteRef.current) {
          note = microNoteRef.current;
        }
      }

      const entry: RepLogEntry = {
        id: createId(),
        kind,
        pace: studio.pace,
        completedAt: new Date().toISOString(),
        dateKey: getLocalDateKey(new Date()),
        durationSec: Math.max(10, Math.min(SESSION_DURATION_SECONDS, durationSec)),
        note,
      };

      setStudio((prev) => ({
        ...prev,
        reps: [entry, ...prev.reps].slice(0, 120),
      }));
    },
    [studio.pace],
  );

  // Main 90-second timer interval.
  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setIsRunning(false);
          setIsComplete(true);
          setStatusBanner('90 seconds complete — carry this calm momentum forward.');
          if (studio.soundEnabled) playSessionCompleteChime();
          logCompletedRep(activeWorkout, SESSION_DURATION_SECONDS);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRunning, activeWorkout, logCompletedRep, studio.soundEnabled]);

  const resetSessionMeta = () => {
    visualLocksRef.current = 0;
    memoryRoundsRef.current = 0;
    microNoteRef.current = '';
    loggedThisSessionRef.current = false;
  };

  const handleSelectPace = (pace: EnergyPace) => {
    setStudio((prev) => ({...prev, pace}));
    if (!sessionOpen && !isRunning) {
      setStatusBanner(null);
      setIsComplete(false);
      setSecondsLeft(SESSION_DURATION_SECONDS);
    }
  };

  const handleHeroToggle = () => {
    if (isComplete) {
      resetSessionMeta();
      setSecondsLeft(SESSION_DURATION_SECONDS);
      setIsComplete(false);
      setStatusBanner(null);
      setIsRunning(true);
      setSessionKey((k) => k + 1);
      if (studio.soundEnabled) playStartChime();
      return;
    }

    if (isRunning) {
      setIsRunning(false);
      return;
    }

    if (secondsLeft === SESSION_DURATION_SECONDS) {
      resetSessionMeta();
      if (studio.soundEnabled) playStartChime();
    }
    setStatusBanner(null);
    setIsRunning(true);
  };

  const handleResetTimer = () => {
    setIsRunning(false);
    setIsComplete(false);
    setSecondsLeft(SESSION_DURATION_SECONDS);
    setStatusBanner(null);
    resetSessionMeta();
    setSessionKey((k) => k + 1);
  };

  const handlePickWorkout = (kind: Exclude<WorkoutKind, 'gentle_timer'>) => {
    const workoutMeta = WORKOUTS.find((w) => w.id === kind);
    resetSessionMeta();
    setActiveWorkout(kind);
    setSessionOpen(true);
    setSecondsLeft(SESSION_DURATION_SECONDS);
    setIsComplete(false);
    setStatusBanner(workoutMeta?.activePrompt ?? null);
    setIsRunning(true);
    setSessionKey((k) => k + 1);
    if (studio.soundEnabled) playStartChime();
    heroRef.current?.scrollIntoView({behavior: 'smooth', block: 'nearest'});
  };

  const handleBackToStudio = () => {
    setIsRunning(false);
    setSessionOpen(false);
    setActiveWorkout('gentle_timer');
    setSecondsLeft(SESSION_DURATION_SECONDS);
    setIsComplete(false);
    setStatusBanner(null);
    resetSessionMeta();
  };

  const handleFinishEarly = () => {
    if (elapsedSec < 10) return;
    setIsRunning(false);
    setIsComplete(true);
    setStatusBanner('Gentle rep logged — carry this calm momentum forward.');
    if (studio.soundEnabled) playSessionCompleteChime();
    logCompletedRep(activeWorkout, elapsedSec);
  };

  const handleToggleSound = () => {
    setStudio((prev) => ({...prev, soundEnabled: !prev.soundEnabled}));
  };

  const handleTuckTabs = useCallback((texts: string[]) => {
    const now = new Date().toISOString();
    const newItems = texts.map((text) => ({
      id: createId(),
      text,
      createdAt: now,
      done: false,
    }));
    setStudio((prev) => ({
      ...prev,
      mentalTabs: [...newItems, ...prev.mentalTabs],
    }));
  }, []);

  const handleAddMentalTab = (text: string) => {
    setStudio((prev) => ({
      ...prev,
      mentalTabs: [
        {id: createId(), text, createdAt: new Date().toISOString(), done: false},
        ...prev.mentalTabs,
      ],
    }));
  };

  const handleToggleMentalTab = (id: string) => {
    setStudio((prev) => ({
      ...prev,
      mentalTabs: prev.mentalTabs.map((t) =>
        t.id === id ? {...t, done: !t.done} : t,
      ),
    }));
  };

  const handleDeleteMentalTab = (id: string) => {
    setStudio((prev) => ({
      ...prev,
      mentalTabs: prev.mentalTabs.filter((t) => t.id !== id),
    }));
  };

  const handleClearHistory = () => {
    setStudio((prev) => ({
      ...prev,
      reps: [],
      mentalTabs: [],
    }));
  };

  const handleMicroStepLogged = useCallback((stepText: string) => {
    microNoteRef.current = stepText;
  }, []);

  const handleVisualLocksChange = useCallback((locks: number) => {
    visualLocksRef.current = locks;
  }, []);

  const handleMemoryRoundsChange = useCallback((rounds: number) => {
    memoryRoundsRef.current = rounds;
  }, []);

  const handleMicroNoteChange = useCallback((note: string) => {
    microNoteRef.current = note;
  }, []);

  const ringRadius = 46;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - progressRatio);

  const badgeDayLabel = streakDays > 0 ? `Day ${streakDays}` : 'Day 1';
  const badgeRepLabel = `${todayReps.length} gentle ${todayReps.length === 1 ? 'rep' : 'reps'} today`;

  const primaryBtnLabel = isComplete
    ? 'Start Another 90s'
    : isRunning
      ? 'Pause 90s'
      : elapsedSec > 0
        ? 'Resume 90s'
        : paceConfig.startButtonLabel;

  const isCoralSession = activeWorkout === 'micro_step';

  const renderWorkoutIcon = (id: Exclude<WorkoutKind, 'gentle_timer'>) => {
    if (id === 'visual_anchor') return <Focus className="w-5 h-5" aria-hidden="true" />;
    if (id === 'micro_step') return <Zap className="w-5 h-5" aria-hidden="true" />;
    return <Brain className="w-5 h-5" aria-hidden="true" />;
  };

  return (
    <div className="min-h-screen flex flex-col bg-flow-bg text-flow-ink font-body">
      {/* Airy Top Bar */}
      <header className="max-w-5xl w-full mx-auto px-6 sm:px-8 py-6 flex items-center justify-between gap-6">
        <button
          type="button"
          onClick={handleBackToStudio}
          className="flex items-center gap-3 group whitespace-nowrap shrink-0"
          aria-label="SparkRep home"
        >
          <div className="w-9 h-9 rounded-full bg-flow-pine text-flow-on-pine flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
            <Leaf className="w-[18px] h-[18px]" aria-hidden="true" />
          </div>
          <span className="font-display font-bold text-xl text-flow-ink tracking-tight">
            SparkRep
          </span>
        </button>

        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="px-4 py-1.5 rounded-full bg-flow-card text-flow-muted font-body text-sm shadow-xs hover:text-flow-ink transition-colors whitespace-nowrap shrink-0 tabular-nums"
        >
          {badgeDayLabel} &middot; {badgeRepLabel}
        </button>
      </header>

      {/* Main Studio Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-6 sm:px-8 py-4 pb-14 flex flex-col gap-10">
        {/* Energy Pace Selector + Gentle Hero / Active Session Card */}
        <section
          ref={heroRef}
          className="bg-flow-card rounded-[24px] p-7 sm:p-10 shadow-sm flex flex-col gap-6"
        >
          {!sessionOpen ? (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <span className="font-mono text-xs uppercase tracking-wider text-flow-pine font-semibold">
                  PICK YOUR PACE
                </span>
                <div
                  className="flex flex-wrap items-center gap-2"
                  role="group"
                  aria-label="Energy level"
                >
                  {PACE_ORDER.map((paceId) => {
                    const cfg = PACE_CONFIGS[paceId];
                    const isActive = studio.pace === paceId;
                    return (
                      <button
                        key={paceId}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => handleSelectPace(paceId)}
                        className={`px-4 py-1.5 rounded-full font-body text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                          isActive
                            ? 'bg-flow-pine text-flow-on-pine'
                            : 'bg-flow-soft text-flow-muted hover:text-flow-ink'
                        }`}
                      >
                        {cfg.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-8 flex flex-col gap-3">
                  <h1 className="font-display font-bold text-3xl sm:text-[32px] leading-snug text-flow-ink text-balance">
                    {paceConfig.headline}
                  </h1>
                  <p className="font-body text-base text-flow-muted max-w-prose leading-relaxed">
                    {statusBanner ?? paceConfig.copy}
                  </p>
                </div>

                <div className="lg:col-span-4 bg-flow-soft rounded-[24px] p-6 flex flex-col items-center gap-3.5">
                  <div className="relative flex items-center justify-center">
                    <svg
                      className="w-[104px] h-[104px] -rotate-90"
                      viewBox="0 0 104 104"
                      aria-hidden="true"
                    >
                      <circle
                        cx="52"
                        cy="52"
                        r={ringRadius}
                        fill="none"
                        stroke="#D3E2DA"
                        strokeWidth="4"
                      />
                      <circle
                        cx="52"
                        cy="52"
                        r={ringRadius}
                        fill="none"
                        stroke="#115E59"
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeDasharray={ringCircumference}
                        strokeDashoffset={ringOffset}
                        className="transition-[stroke-dashoffset] duration-700 ease-linear"
                      />
                    </svg>
                    <span className="absolute font-mono font-semibold text-2xl text-flow-pine tabular-nums">
                      {formatSeconds(secondsLeft)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleHeroToggle}
                    className="w-full py-3 px-6 rounded-full bg-flow-pine text-flow-on-pine font-body font-semibold text-sm hover:bg-flow-pine-dark transition-colors whitespace-nowrap"
                  >
                    {primaryBtnLabel}
                  </button>

                  {(elapsedSec > 0 || isComplete) && (
                    <div className="flex items-center gap-4 pt-0.5">
                      <button
                        type="button"
                        onClick={handleResetTimer}
                        className="inline-flex items-center gap-1 text-xs font-medium text-flow-muted hover:text-flow-ink transition-colors whitespace-nowrap"
                      >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        Reset
                      </button>
                      {elapsedSec >= 10 && !isComplete && (
                        <button
                          type="button"
                          onClick={handleFinishEarly}
                          className="inline-flex items-center gap-1 text-xs font-medium text-flow-pine hover:underline whitespace-nowrap"
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          Log rep
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {(isRunning || (elapsedSec > 0 && !isComplete)) && (
                <BreathingPacer
                  elapsedSec={elapsedSec}
                  isRunning={isRunning}
                  pace={paceConfig}
                />
              )}
            </>
          ) : (
            /* Active Interactive Workout Workspace */
            <div className="flex flex-col gap-6 animate-soft-fade">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-flow-line">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={handleBackToStudio}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-flow-soft text-xs font-medium text-flow-muted hover:text-flow-ink transition-colors whitespace-nowrap shrink-0"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    Studio
                  </button>
                  <div className="min-w-0">
                    <h1 className="font-display font-bold text-xl sm:text-2xl text-flow-ink truncate">
                      {WORKOUT_LABELS[activeWorkout]}
                    </h1>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleToggleSound}
                    aria-label={studio.soundEnabled ? 'Mute chimes' : 'Enable chimes'}
                    className="w-9 h-9 rounded-full bg-flow-soft text-flow-muted hover:text-flow-ink flex items-center justify-center transition-colors"
                  >
                    {studio.soundEnabled ? (
                      <Volume2 className="w-4 h-4 text-flow-pine" aria-hidden="true" />
                    ) : (
                      <VolumeX className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>

                  <span
                    className={`font-mono font-semibold text-lg px-3.5 py-1 rounded-full tabular-nums ${
                      isCoralSession
                        ? 'bg-flow-coral-soft text-flow-coral'
                        : 'bg-flow-soft text-flow-pine'
                    }`}
                  >
                    {formatSeconds(secondsLeft)}
                  </span>

                  <button
                    type="button"
                    onClick={handleHeroToggle}
                    className={`px-4 py-1.5 rounded-full text-sm font-semibold transition-colors whitespace-nowrap ${
                      isCoralSession
                        ? 'bg-flow-coral text-flow-on-coral hover:bg-flow-coral-dark'
                        : 'bg-flow-pine text-flow-on-pine hover:bg-flow-pine-dark'
                    }`}
                  >
                    {isComplete ? 'Again' : isRunning ? 'Pause' : 'Resume'}
                  </button>
                </div>
              </div>

              {isComplete ? (
                <div className="rounded-[20px] bg-flow-soft p-8 flex flex-col items-center text-center gap-4 animate-soft-fade">
                  <div className="w-12 h-12 rounded-full bg-flow-pine text-flow-on-pine flex items-center justify-center">
                    <Check className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <div className="flex flex-col gap-1.5 max-w-md">
                    <h2 className="font-display font-bold text-2xl text-flow-ink text-balance">
                      90 seconds complete
                    </h2>
                    <p className="text-sm text-flow-muted leading-relaxed">
                      Carry this calm momentum forward. Your rep is recorded in your Rhythm log.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={handleHeroToggle}
                      className="px-6 py-2.5 rounded-full bg-flow-pine text-flow-on-pine text-sm font-semibold hover:bg-flow-pine-dark transition-colors whitespace-nowrap"
                    >
                      Run Another 90s
                    </button>
                    <button
                      type="button"
                      onClick={() => setDrawerOpen(true)}
                      className="px-5 py-2.5 rounded-full bg-flow-card text-flow-ink text-sm font-medium hover:bg-flow-soft-hover transition-colors whitespace-nowrap"
                    >
                      View Rhythm Log
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {activeWorkout === 'visual_anchor' && (
                    <VisualAnchorSession
                      key={sessionKey}
                      pace={paceConfig}
                      isRunning={isRunning}
                      soundEnabled={studio.soundEnabled}
                      onStatsChange={handleVisualLocksChange}
                    />
                  )}
                  {activeWorkout === 'micro_step' && (
                    <MicroStepSession
                      key={sessionKey}
                      isRunning={isRunning}
                      soundEnabled={studio.soundEnabled}
                      onNoteChange={handleMicroNoteChange}
                      onStepLogged={handleMicroStepLogged}
                    />
                  )}
                  {activeWorkout === 'memory_sweep' && (
                    <MemorySweepSession
                      key={sessionKey}
                      pace={paceConfig}
                      isRunning={isRunning}
                      soundEnabled={studio.soundEnabled}
                      onTuckTabs={handleTuckTabs}
                      onRoundsChange={handleMemoryRoundsChange}
                    />
                  )}

                  {elapsedSec >= 10 && (
                    <div className="flex items-center justify-between pt-2 border-t border-flow-line text-xs text-flow-muted">
                      <span>Pace: {paceConfig.label}</span>
                      <button
                        type="button"
                        onClick={handleFinishEarly}
                        className="font-medium text-flow-pine hover:underline whitespace-nowrap"
                      >
                        Finish early &amp; log rep
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </section>

        {/* 3 Soft Workout Pebbles */}
        <section
          className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch"
          aria-label="90-second workout flows"
        >
          {WORKOUTS.map((workout) => {
            const isSelected = sessionOpen && activeWorkout === workout.id;
            const isCoral = workout.tone === 'coral';
            return (
              <article
                key={workout.id}
                className={`h-full bg-flow-card rounded-[24px] p-7 shadow-sm flex flex-col justify-between gap-6 transition-shadow ${
                  isSelected
                    ? isCoral
                      ? 'ring-2 ring-flow-coral/35'
                      : 'ring-2 ring-flow-pine/35'
                    : ''
                }`}
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span
                      className={`w-10 h-10 rounded-full bg-flow-soft flex items-center justify-center ${
                        isCoral ? 'text-flow-coral' : 'text-flow-pine'
                      }`}
                    >
                      {renderWorkoutIcon(workout.id)}
                    </span>
                    <span className="font-mono text-xs text-flow-muted tabular-nums">
                      {workout.durationLabel}
                    </span>
                  </div>
                  <h2 className="font-display font-bold text-xl text-flow-ink">
                    {workout.title}
                  </h2>
                  <p className="font-body text-sm text-flow-muted leading-relaxed">
                    {workout.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handlePickWorkout(workout.id)}
                  className={`w-full py-2.5 rounded-full font-body font-semibold text-sm transition-colors whitespace-nowrap ${
                    isCoral
                      ? 'bg-flow-coral text-flow-on-coral hover:bg-flow-coral-dark'
                      : 'bg-flow-soft text-flow-pine hover:bg-flow-pine hover:text-flow-on-pine'
                  }`}
                >
                  {isSelected ? 'Restart 90s Flow' : workout.ctaLabel}
                </button>
              </article>
            );
          })}
        </section>

        {/* Quiet Utility Footer Strip */}
        <footer className="pt-2 border-t border-flow-line flex flex-wrap items-center justify-between gap-4 text-xs text-flow-muted">
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={handleToggleSound}
              className="inline-flex items-center gap-1.5 hover:text-flow-ink transition-colors whitespace-nowrap"
            >
              {studio.soundEnabled ? (
                <>
                  <Volume2 className="w-3.5 h-3.5 text-flow-pine" aria-hidden="true" />
                  Soft chime on
                </>
              ) : (
                <>
                  <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                  Chime muted
                </>
              )}
            </button>
            <span aria-hidden="true">&middot;</span>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="hover:text-flow-pine transition-colors whitespace-nowrap"
            >
              {openTabsCount > 0
                ? `${openTabsCount} tucked mental ${openTabsCount === 1 ? 'tab' : 'tabs'}`
                : 'Open Rhythm log'}
            </button>
          </div>
          <span className="whitespace-nowrap">SparkRep · Local botanical flow studio</span>
        </footer>
      </main>

      <RhythmDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        streakDays={streakDays}
        todayReps={todayReps}
        allReps={studio.reps}
        mentalTabs={studio.mentalTabs}
        soundEnabled={studio.soundEnabled}
        onToggleSound={handleToggleSound}
        onAddMentalTab={handleAddMentalTab}
        onToggleMentalTab={handleToggleMentalTab}
        onDeleteMentalTab={handleDeleteMentalTab}
        onClearHistory={handleClearHistory}
      />
    </div>
  );
}
