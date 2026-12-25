import {useCallback, useEffect, useRef, useState} from 'react';
import {Eye, Hand} from 'lucide-react';
import {playSoftLockTone} from '../lib/audio';
import {type PaceConfig} from '../lib/studioData';

interface VisualAnchorSessionProps {
  pace: PaceConfig;
  isRunning: boolean;
  soundEnabled: boolean;
  onStatsChange: (locks: number) => void;
}

type AnchorMode = 'track' | 'gaze';

export function VisualAnchorSession({
  pace,
  isRunning,
  soundEnabled,
  onStatsChange,
}: VisualAnchorSessionProps) {
  const [mode, setMode] = useState<AnchorMode>('track');
  const [locks, setLocks] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'aligned' | 'soft'>('idle');
  const [rippleKey, setRippleKey] = useState(0);
  const [positions, setPositions] = useState({
    anchorX: 50,
    anchorY: 50,
    orbX: 50,
    orbY: 50,
    isAligned: false,
  });

  const phaseRef = useRef(0);
  const lastFrameRef = useRef<number | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);
  const posRef = useRef(positions);
  posRef.current = positions;

  useEffect(() => {
    onStatsChange(locks);
  }, [locks, onStatsChange]);

  useEffect(() => {
    let rafId = 0;
    const speed = pace.anchorSpeed;

    const tick = (now: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const dt = Math.min(0.05, (now - lastFrameRef.current) / 1000);
      lastFrameRef.current = now;

      if (isRunning) {
        phaseRef.current += dt * speed;
      }

      const t = phaseRef.current;
      // Anchor target glides gently in a wide figure-eight.
      const anchorX = 50 + Math.sin(t * 0.9) * 28;
      const anchorY = 50 + Math.sin(t * 1.8) * 18;

      // Companion orb orbits gently and regularly crosses the anchor ring.
      const orbX = 50 + Math.sin(t * 0.9 + Math.cos(t * 0.55) * 0.9) * 28;
      const orbY = 50 + Math.sin(t * 1.8 + Math.sin(t * 0.45) * 0.55) * 18;

      const stageWidth = stageRef.current?.clientWidth ?? 560;
      const stageHeight = stageRef.current?.clientHeight ?? 240;
      const dx = ((anchorX - orbX) / 100) * stageWidth;
      const dy = ((anchorY - orbY) / 100) * stageHeight;
      const distance = Math.hypot(dx, dy);

      setPositions({
        anchorX,
        anchorY,
        orbX,
        orbY,
        isAligned: distance <= pace.anchorTolerance,
      });

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      lastFrameRef.current = null;
    };
  }, [isRunning, pace.anchorSpeed, pace.anchorTolerance]);

  const handleTap = useCallback(() => {
    if (!isRunning || mode !== 'track') return;
    if (feedbackTimerRef.current) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    if (posRef.current.isAligned) {
      setLocks((prev) => prev + 1);
      setRippleKey((prev) => prev + 1);
      setFeedback('aligned');
      if (soundEnabled) playSoftLockTone();
    } else {
      setFeedback('soft');
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setFeedback('idle');
    }, 650);
  }, [isRunning, mode, soundEnabled]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'Space' && mode === 'track' && isRunning) {
        const target = event.target as HTMLElement | null;
        if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
        event.preventDefault();
        handleTap();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTap, isRunning, mode]);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
    };
  }, []);

  return (
    <div className="flex flex-col gap-4 animate-soft-fade">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-full bg-flow-soft" role="group" aria-label="Tracking mode">
          <button
            type="button"
            onClick={() => setMode('track')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              mode === 'track'
                ? 'bg-flow-card text-flow-pine shadow-xs'
                : 'text-flow-muted hover:text-flow-ink'
            }`}
          >
            <Hand className="w-3.5 h-3.5" aria-hidden="true" />
            Soft Track
          </button>
          <button
            type="button"
            onClick={() => setMode('gaze')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              mode === 'gaze'
                ? 'bg-flow-card text-flow-pine shadow-xs'
                : 'text-flow-muted hover:text-flow-ink'
            }`}
          >
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            Quiet Gaze
          </button>
        </div>

        <div className="flex items-center gap-3 text-xs text-flow-muted">
          {mode === 'track' ? (
            <>
              <span className="hidden sm:inline">Tap stage or press Space when rings overlap</span>
              <span className="font-mono font-semibold text-flow-pine tabular-nums">
                {locks} {locks === 1 ? 'calm lock' : 'calm locks'}
              </span>
            </>
          ) : (
            <span>Follow the pine ring gently with your eyes only</span>
          )}
        </div>
      </div>

      <div
        ref={stageRef}
        role={mode === 'track' ? 'button' : undefined}
        tabIndex={mode === 'track' ? 0 : undefined}
        aria-label={
          mode === 'track'
            ? 'Visual anchor tracking area. Press Space or click when the moving rings overlap.'
            : 'Quiet visual gaze canvas'
        }
        onClick={handleTap}
        onKeyDown={(e) => {
          if (e.key === 'Enter') handleTap();
        }}
        className={`relative h-56 sm:h-64 rounded-[20px] bg-flow-soft overflow-hidden select-none transition-colors ${
          mode === 'track' ? 'cursor-pointer hover:bg-flow-soft-hover/70' : ''
        }`}
      >
        {/* Subtle botanical crosshair lines */}
        <div
          className="absolute inset-x-0 top-1/2 h-px bg-flow-pine/10 pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute inset-y-0 left-1/2 w-px bg-flow-pine/10 pointer-events-none"
          aria-hidden="true"
        />

        {/* Subtle elliptical track guide */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none text-flow-pine/12"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M 50 50 C 78 32, 78 68, 50 50 C 22 32, 22 68, 50 50"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.6"
            strokeDasharray="2 2"
          />
        </svg>

        {/* Soft ripple on successful alignment */}
        {rippleKey > 0 && (
          <div
            key={rippleKey}
            className="absolute w-16 h-16 -ml-8 -mt-8 rounded-full border-2 border-flow-pine pointer-events-none animate-soft-ripple"
            style={{
              left: `${positions.anchorX}%`,
              top: `${positions.anchorY}%`,
            }}
            aria-hidden="true"
          />
        )}

        {/* Primary Anchor Ring */}
        <div
          className={`absolute w-16 h-16 -ml-8 -mt-8 rounded-full border-2 flex items-center justify-center transition-colors duration-200 pointer-events-none ${
            positions.isAligned
              ? 'border-flow-pine bg-flow-pine/15'
              : 'border-flow-pine/55 bg-flow-card/55'
          }`}
          style={{
            left: `${positions.anchorX}%`,
            top: `${positions.anchorY}%`,
          }}
          aria-hidden="true"
        >
          <div className="w-2.5 h-2.5 rounded-full bg-flow-pine" />
        </div>

        {/* Companion Orbiting Orb */}
        {mode === 'track' && (
          <div
            className={`absolute w-9 h-9 -ml-[18px] -mt-[18px] rounded-full transition-colors duration-200 pointer-events-none ${
              positions.isAligned
                ? 'bg-flow-coral/85 shadow-sm'
                : 'bg-flow-coral/55'
            }`}
            style={{
              left: `${positions.orbX}%`,
              top: `${positions.orbY}%`,
            }}
            aria-hidden="true"
          />
        )}

        {/* Subtle status cue at bottom */}
        <div className="absolute bottom-3 left-0 right-0 flex justify-center pointer-events-none">
          <span className="text-xs font-medium text-flow-muted/90">
            {!isRunning
              ? 'Session paused'
              : feedback === 'aligned'
                ? 'Steady lock — nice and calm'
                : feedback === 'soft'
                  ? 'Wait for the coral orb to settle inside the ring'
                  : mode === 'track' && positions.isAligned
                    ? 'Rings aligned — tap gently'
                    : mode === 'gaze'
                      ? 'Unclench your jaw and let your eyes ride the circle'
                      : 'Let the pair drift together'}
          </span>
        </div>
      </div>
    </div>
  );
}
