import {useEffect, useState} from 'react';
import {Check, RotateCcw} from 'lucide-react';
import {playStepCompleteChime} from '../lib/audio';
import {MICRO_STEP_PRESETS} from '../lib/studioData';

interface MicroStepSessionProps {
  isRunning: boolean;
  soundEnabled: boolean;
  onNoteChange: (note: string) => void;
  onStepLogged: (stepText: string) => void;
}

type Stage = 'pick' | 'countdown' | 'done';

const MICRO_DURATION = 20;

export function MicroStepSession({
  isRunning,
  soundEnabled,
  onNoteChange,
  onStepLogged,
}: MicroStepSessionProps) {
  const [stage, setStage] = useState<Stage>('pick');
  const [taskText, setTaskText] = useState('');
  const [tinyStep, setTinyStep] = useState('');
  const [microSec, setMicroSec] = useState(MICRO_DURATION);
  const [completedSteps, setCompletedSteps] = useState<string[]>([]);

  useEffect(() => {
    const trimmed = tinyStep.trim();
    if (trimmed) {
      onNoteChange(trimmed);
    } else if (taskText.trim()) {
      onNoteChange(taskText.trim());
    }
  }, [taskText, tinyStep, onNoteChange]);

  useEffect(() => {
    if (stage !== 'countdown' || !isRunning) return;
    const id = window.setInterval(() => {
      setMicroSec((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [stage, isRunning]);

  const handlePresetClick = (preset: {task: string; step: string}) => {
    setTaskText(preset.task);
    setTinyStep(preset.step);
  };

  const handleStartMicro = () => {
    if (!tinyStep.trim()) return;
    setMicroSec(MICRO_DURATION);
    setStage('countdown');
  };

  const handleCompleteMicro = () => {
    const label = tinyStep.trim() || taskText.trim() || 'Took a tiny first step';
    setCompletedSteps((prev) => [label, ...prev]);
    onStepLogged(label);
    if (soundEnabled) playStepCompleteChime();
    setStage('done');
  };

  const handleAnotherStep = () => {
    setTinyStep('');
    setMicroSec(MICRO_DURATION);
    setStage('pick');
  };

  const ringProgress = ((MICRO_DURATION - microSec) / MICRO_DURATION) * 100;
  const circumference = 2 * Math.PI * 34;
  const strokeDashoffset = circumference - (ringProgress / 100) * circumference;

  return (
    <div className="flex flex-col gap-5 animate-soft-fade">
      {stage === 'pick' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          <div className="md:col-span-7 flex flex-col gap-3">
            <div>
              <label
                htmlFor="micro-task-input"
                className="block text-xs font-mono uppercase tracking-wider text-flow-coral font-semibold mb-1.5"
              >
                1. What feels stuck right now?
              </label>
              <input
                id="micro-task-input"
                type="text"
                value={taskText}
                onChange={(e) => setTaskText(e.target.value)}
                placeholder="e.g., Write the project outline"
                className="w-full px-4 py-2.5 rounded-full bg-flow-soft text-flow-ink placeholder:text-flow-muted/70 text-sm focus:outline-none focus:ring-2 focus:ring-flow-coral/40"
              />
            </div>

            <div>
              <label
                htmlFor="micro-step-input"
                className="block text-xs font-mono uppercase tracking-wider text-flow-pine font-semibold mb-1.5"
              >
                2. Shrink it to a 20-second physical move
              </label>
              <input
                id="micro-step-input"
                type="text"
                value={tinyStep}
                onChange={(e) => setTinyStep(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && tinyStep.trim()) handleStartMicro();
                }}
                placeholder="e.g., Open the blank page and type one messy line"
                className="w-full px-4 py-2.5 rounded-full bg-flow-soft text-flow-ink placeholder:text-flow-muted/70 text-sm focus:outline-none focus:ring-2 focus:ring-flow-pine/40"
              />
            </div>

            <div className="pt-1 flex items-center gap-3">
              <button
                type="button"
                onClick={handleStartMicro}
                disabled={!tinyStep.trim()}
                className="px-6 py-2.5 rounded-full bg-flow-coral text-flow-on-coral font-body font-semibold text-sm hover:bg-flow-coral-dark transition-colors disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
              >
                Start 20s First Move
              </button>
              {completedSteps.length > 0 && (
                <span className="text-xs text-flow-muted font-mono tabular-nums">
                  {completedSteps.length} {completedSteps.length === 1 ? 'step' : 'steps'} done
                </span>
              )}
            </div>
          </div>

          <div className="md:col-span-5 flex flex-col gap-2">
            <span className="text-xs font-medium text-flow-muted">Or pick a gentle starter</span>
            <div className="flex flex-col gap-2">
              {MICRO_STEP_PRESETS.map((preset) => (
                <button
                  key={preset.task}
                  type="button"
                  onClick={() => handlePresetClick(preset)}
                  className={`text-left px-4 py-2.5 rounded-[16px] text-xs transition-colors ${
                    taskText === preset.task
                      ? 'bg-flow-coral-soft text-flow-coral font-medium'
                      : 'bg-flow-soft text-flow-ink hover:bg-flow-soft-hover'
                  }`}
                >
                  {preset.task}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {stage === 'countdown' && (
        <div className="rounded-[20px] bg-flow-coral-soft p-6 flex flex-col sm:flex-row items-center gap-6">
          <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
            <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
              <circle
                cx="40"
                cy="40"
                r="34"
                fill="none"
                stroke="#EBD6CE"
                strokeWidth="6"
              />
              <circle
                cx="40"
                cy="40"
                r="34"
                fill="none"
                stroke="#B44B32"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-[stroke-dashoffset] duration-700 ease-linear"
              />
            </svg>
            <span className="absolute font-mono font-semibold text-lg text-flow-coral tabular-nums">
              {microSec}s
            </span>
          </div>

          <div className="flex-1 text-center sm:text-left flex flex-col gap-1.5">
            <span className="text-xs font-mono uppercase tracking-wider text-flow-coral font-semibold">
              {microSec > 0 ? 'Just this one tiny move' : '20 seconds reached — take your time'}
            </span>
            <p className="font-display font-bold text-xl text-flow-ink text-balance">
              {tinyStep}
            </p>
            {taskText && (
              <p className="text-xs text-flow-muted">From: {taskText}</p>
            )}
          </div>

          <div className="flex flex-col gap-2 shrink-0 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleCompleteMicro}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-flow-coral text-flow-on-coral text-sm font-semibold hover:bg-flow-coral-dark transition-colors whitespace-nowrap"
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              I Did the Tiny Step
            </button>
            <button
              type="button"
              onClick={() => setStage('pick')}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-full text-xs text-flow-muted hover:text-flow-ink transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Edit step
            </button>
          </div>
        </div>
      )}

      {stage === 'done' && (
        <div className="rounded-[20px] bg-flow-soft p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 rounded-full bg-flow-pine text-flow-on-pine flex items-center justify-center shrink-0">
              <Check className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-0.5">
              <h3 className="font-display font-bold text-lg text-flow-ink">
                Momentum started. That counts.
              </h3>
              <p className="text-sm text-flow-muted">
                Saved &ldquo;{completedSteps[0]}&rdquo; to your gentle log. Keep going until the 90s chime or add one more tiny move.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleAnotherStep}
            className="px-5 py-2.5 rounded-full bg-flow-card text-flow-pine font-semibold text-sm hover:bg-flow-pine hover:text-flow-on-pine transition-colors whitespace-nowrap shrink-0"
          >
            Add Next Tiny Step
          </button>
        </div>
      )}
    </div>
  );
}
