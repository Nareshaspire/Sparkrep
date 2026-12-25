import {useCallback, useEffect, useRef, useState} from 'react';
import {ArrowRight, Plus, RotateCcw} from 'lucide-react';
import {playGentleReplayCue, playStepCompleteChime, playTileNote} from '../lib/audio';
import {type PaceConfig} from '../lib/studioData';

interface MemorySweepSessionProps {
  pace: PaceConfig;
  isRunning: boolean;
  soundEnabled: boolean;
  onTuckTabs: (tabs: string[]) => void;
  onRoundsChange: (rounds: number) => void;
}

type SweepPhase = 'dump' | 'showing' | 'input' | 'round_done';

const SEQUENCE_LENGTH = 4;

export function MemorySweepSession({
  pace,
  isRunning,
  soundEnabled,
  onTuckTabs,
  onRoundsChange,
}: MemorySweepSessionProps) {
  const [phase, setPhase] = useState<SweepPhase>('dump');
  const [draftTab, setDraftTab] = useState('');
  const [tabs, setTabs] = useState<string[]>([]);
  const [sequence, setSequence] = useState<number[]>([]);
  const [playerInput, setPlayerInput] = useState<number[]>([]);
  const [litTile, setLitTile] = useState<number | null>(null);
  const [rounds, setRounds] = useState(0);
  const [statusMessage, setStatusMessage] = useState('Watch the calm 4-tile sequence');

  const timeoutsRef = useRef<number[]>([]);
  const gridSize = pace.memoryGridSize;
  const tileCount = gridSize * gridSize;

  const clearScheduled = useCallback(() => {
    timeoutsRef.current.forEach((id) => window.clearTimeout(id));
    timeoutsRef.current = [];
  }, []);

  useEffect(() => {
    onRoundsChange(rounds);
  }, [rounds, onRoundsChange]);

  useEffect(() => {
    return () => clearScheduled();
  }, [clearScheduled]);

  const playSequence = useCallback(
    (seq: number[]) => {
      clearScheduled();
      setPhase('showing');
      setPlayerInput([]);
      setLitTile(null);
      setStatusMessage('Watch the calm 4-tile sequence');

      const stepMs = pace.memoryStepMs;
      seq.forEach((tileIdx, i) => {
        const startId = window.setTimeout(() => {
          setLitTile(tileIdx);
          if (soundEnabled) playTileNote(tileIdx);
        }, 380 + i * (stepMs + 180));

        const endId = window.setTimeout(() => {
          setLitTile(null);
        }, 380 + i * (stepMs + 180) + stepMs);

        timeoutsRef.current.push(startId, endId);
      });

      const doneId = window.setTimeout(() => {
        setPhase('input');
        setStatusMessage('Tap the 4 tiles in order');
      }, 380 + seq.length * (stepMs + 180) + 120);
      timeoutsRef.current.push(doneId);
    },
    [clearScheduled, pace.memoryStepMs, soundEnabled],
  );

  const startNewRound = useCallback(() => {
    const seq: number[] = [];
    for (let i = 0; i < SEQUENCE_LENGTH; i += 1) {
      let candidate = Math.floor(Math.random() * tileCount);
      // Avoid immediate identical consecutive tiles for gentler visual clarity.
      if (seq.length > 0 && candidate === seq[seq.length - 1]) {
        candidate = (candidate + 1) % tileCount;
      }
      seq.push(candidate);
    }
    setSequence(seq);
    playSequence(seq);
  }, [tileCount, playSequence]);

  const handleAddTab = () => {
    const trimmed = draftTab.trim();
    if (!trimmed || tabs.length >= 3) return;
    setTabs((prev) => [...prev, trimmed]);
    setDraftTab('');
  };

  const handleBeginRecall = () => {
    const pending = draftTab.trim();
    const allTabs = pending && tabs.length < 3 ? [...tabs, pending] : tabs;
    if (allTabs.length > 0) {
      onTuckTabs(allTabs);
      setTabs(allTabs);
      setDraftTab('');
    }
    startNewRound();
  };

  const handleTileTap = (tileIdx: number) => {
    if (phase !== 'input' || !isRunning) return;
    setLitTile(tileIdx);
    if (soundEnabled) playTileNote(tileIdx);
    const dimId = window.setTimeout(() => setLitTile(null), 220);
    timeoutsRef.current.push(dimId);

    const expected = sequence[playerInput.length];
    if (tileIdx !== expected) {
      setStatusMessage('Gentle replay — try watching once more');
      if (soundEnabled) playGentleReplayCue();
      const replayId = window.setTimeout(() => {
        playSequence(sequence);
      }, 750);
      timeoutsRef.current.push(replayId);
      return;
    }

    const nextInput = [...playerInput, tileIdx];
    setPlayerInput(nextInput);

    if (nextInput.length === sequence.length) {
      setRounds((prev) => prev + 1);
      setPhase('round_done');
      setStatusMessage('Loop cleared — quiet work');
      if (soundEnabled) playStepCompleteChime();
      const nextId = window.setTimeout(() => {
        startNewRound();
      }, 1150);
      timeoutsRef.current.push(nextId);
    }
  };

  if (phase === 'dump') {
    return (
      <div className="flex flex-col gap-4 animate-soft-fade">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-mono uppercase tracking-wider text-flow-pine font-semibold">
            Step 1 · Park up to 3 open mental tabs
          </span>
          <span className="text-xs text-flow-muted">Saved safely in your Rhythm drawer</span>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={draftTab}
            onChange={(e) => setDraftTab(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddTab();
              }
            }}
            disabled={tabs.length >= 3}
            placeholder={
              tabs.length >= 3
                ? 'Three tabs ready to tuck away'
                : 'Type a lingering thought or task...'
            }
            className="flex-1 px-4 py-2.5 rounded-full bg-flow-soft text-flow-ink placeholder:text-flow-muted/70 text-sm focus:outline-none focus:ring-2 focus:ring-flow-pine/35 disabled:opacity-60"
          />
          <button
            type="button"
            onClick={handleAddTab}
            disabled={!draftTab.trim() || tabs.length >= 3}
            aria-label="Add mental tab"
            className="w-11 h-11 rounded-full bg-flow-soft text-flow-pine flex items-center justify-center hover:bg-flow-pine hover:text-flow-on-pine transition-colors disabled:opacity-40 shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {tabs.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {tabs.map((tab, i) => (
              <li
                key={`${tab}-${i}`}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-flow-soft text-xs text-flow-ink"
              >
                <span>{tab}</span>
                <button
                  type="button"
                  onClick={() => setTabs((prev) => prev.filter((_, idx) => idx !== i))}
                  className="text-flow-muted hover:text-flow-coral"
                  aria-label={`Remove ${tab}`}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="pt-1 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleBeginRecall}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-flow-pine text-flow-on-pine text-sm font-semibold hover:bg-flow-pine-dark transition-colors whitespace-nowrap"
          >
            {tabs.length > 0 || draftTab.trim()
              ? 'Tuck Tabs & Start Recall'
              : 'Skip to 4-Tile Recall'}
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 animate-soft-fade">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium text-flow-ink">{statusMessage}</span>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => playSequence(sequence)}
            disabled={phase === 'showing' || phase === 'round_done'}
            className="inline-flex items-center gap-1 text-xs text-flow-muted hover:text-flow-pine disabled:opacity-40 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Replay
          </button>
          <span className="font-mono text-xs font-semibold text-flow-pine tabular-nums">
            {rounds} {rounds === 1 ? 'sequence' : 'sequences'} cleared
          </span>
        </div>
      </div>

      <div className="flex flex-col items-center gap-4 py-2">
        <div
          className={`grid gap-3 ${
            gridSize === 2 ? 'grid-cols-2 w-56 sm:w-64' : 'grid-cols-3 w-64 sm:w-72'
          }`}
        >
          {Array.from({length: tileCount}).map((_, idx) => {
            const isLit = litTile === idx;
            const isCorrectSoFar =
              phase === 'input' &&
              playerInput.some((v, pos) => v === idx && sequence[pos] === idx);

            return (
              <button
                key={idx}
                type="button"
                disabled={phase !== 'input' || !isRunning}
                onClick={() => handleTileTap(idx)}
                aria-label={`Recall tile ${idx + 1}`}
                className={`aspect-square rounded-[20px] transition-all duration-200 ${
                  isLit
                    ? 'bg-flow-pine scale-[0.97] shadow-sm'
                    : isCorrectSoFar
                      ? 'bg-flow-pine/20 hover:bg-flow-pine/30'
                      : 'bg-flow-soft hover:bg-flow-soft-hover'
                } disabled:cursor-default`}
              />
            );
          })}
        </div>

        <div className="flex items-center gap-2" aria-label="Sequence progress">
          {Array.from({length: SEQUENCE_LENGTH}).map((_, i) => (
            <span
              key={i}
              className={`w-2.5 h-2.5 rounded-full transition-colors ${
                i < playerInput.length
                  ? 'bg-flow-pine'
                  : phase === 'round_done'
                    ? 'bg-flow-coral'
                    : 'bg-flow-line'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
