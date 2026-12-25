import {useMemo} from 'react';
import {type PaceConfig} from '../lib/studioData';

interface BreathingPacerProps {
  elapsedSec: number;
  isRunning: boolean;
  pace: PaceConfig;
}

export function BreathingPacer({elapsedSec, isRunning, pace}: BreathingPacerProps) {
  const {inhale, hold, exhale, summary} = pace.breathPattern;
  const cycleLength = inhale + hold + exhale;

  const phaseInfo = useMemo(() => {
    const pos = elapsedSec % cycleLength;
    if (pos < inhale) {
      return {
        label: 'Breathe in softly',
        secondsLeft: Math.ceil(inhale - pos),
        scale: 0.78 + (pos / inhale) * 0.28,
      };
    }
    if (hold > 0 && pos < inhale + hold) {
      return {
        label: 'Rest gently',
        secondsLeft: Math.ceil(inhale + hold - pos),
        scale: 1.06,
      };
    }
    const exhalePos = pos - inhale - hold;
    return {
      label: 'Exhale slowly',
      secondsLeft: Math.ceil(exhale - exhalePos),
      scale: 1.06 - (exhalePos / exhale) * 0.28,
    };
  }, [elapsedSec, cycleLength, inhale, hold, exhale]);

  return (
    <div className="mt-2 pt-5 border-t border-flow-line flex flex-col sm:flex-row items-center gap-5 animate-soft-fade">
      <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
        <div
          className="absolute inset-0 rounded-full bg-flow-soft transition-transform duration-700 ease-out"
          style={{transform: `scale(${isRunning ? phaseInfo.scale : 0.9})`}}
          aria-hidden="true"
        />
        <div
          className="relative w-12 h-12 rounded-full bg-flow-pine/15 border border-flow-pine/30 flex items-center justify-center font-mono text-sm font-semibold text-flow-pine tabular-nums transition-transform duration-700 ease-out"
          style={{transform: `scale(${isRunning ? phaseInfo.scale * 0.98 : 0.94})`}}
        >
          {isRunning ? phaseInfo.secondsLeft : '—'}
        </div>
      </div>

      <div className="flex flex-col gap-1 text-center sm:text-left">
        <span className="font-display font-bold text-lg text-flow-ink">
          {isRunning ? phaseInfo.label : 'Breath paused'}
        </span>
        <span className="font-body text-sm text-flow-muted">
          Follow the soft ring at your pace · <span className="font-mono text-xs tabular-nums">{summary}</span>
        </span>
      </div>
    </div>
  );
}
