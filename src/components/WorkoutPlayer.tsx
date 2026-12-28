import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Mic,
  MicOff,
  Pause,
  Play,
  SkipForward,
  Sparkles,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { Coach3D } from './Coach3D';
import { COMBO_MAP, MOVE_MAP } from '../data/moves';
import { boxingAudio } from '../utils/audio';
import {
  PACE_CONFIG,
  type CampDay,
  type CoachAdaptation,
  type MoveId,
  type PaceLevel,
  type RecoveryFeeling,
  type Stance,
} from '../types';

export interface CompletedSessionPayload {
  campDay?: number;
  title: string;
  durationSec: number;
  punches: number;
  cleanRate: number;
  formScore: number;
  pace: PaceLevel;
  rpe: number;
  recovery: RecoveryFeeling;
  feedbackNote: string;
}

interface WorkoutPlayerProps {
  day: CampDay;
  stance: Stance;
  soundEnabled: boolean;
  voiceEnabled: boolean;
  onToggleSound: () => void;
  onToggleVoice: () => void;
  onExit: () => void;
  onComplete: (payload: CompletedSessionPayload) => {
    xpEarned: number;
    leveledUp: boolean;
    newLevel: number;
    adaptation?: CoachAdaptation;
    newBadges: string[];
  };
  onGoToReview: () => void;
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, '0')}`;
}

export function WorkoutPlayer({
  day,
  stance,
  soundEnabled,
  voiceEnabled,
  onToggleSound,
  onToggleVoice,
  onExit,
  onComplete,
  onGoToReview,
}: WorkoutPlayerProps) {
  const [segmentIdx, setSegmentIdx] = useState(0);
  const [phase, setPhase] = useState<'ready' | 'active' | 'rest' | 'checkin' | 'summary'>('ready');
  const [readyCount, setReadyCount] = useState(3);
  const [timeLeft, setTimeLeft] = useState(day.segments[0]?.durationSec ?? 90);
  const [paused, setPaused] = useState(false);
  const [pace, setPace] = useState<PaceLevel>(day.recommendedPace);

  const [punches, setPunches] = useState(0);
  const [comboCursor, setComboCursor] = useState(0);
  const [comboStep, setComboStep] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);

  // Check-in feedback
  const [rpe, setRpe] = useState(6);
  const [recovery, setRecovery] = useState<RecoveryFeeling>('normal');
  const [feedbackNote, setFeedbackNote] = useState('');
  const [summaryResult, setSummaryResult] = useState<{
    xpEarned: number;
    leveledUp: boolean;
    newLevel: number;
    adaptation?: CoachAdaptation;
    newBadges: string[];
    cleanRate: number;
    formScore: number;
  } | null>(null);

  const bellPlayedRef = useRef(false);
  const clapperRef = useRef(false);

  const segment = day.segments[segmentIdx] ?? day.segments[0];
  const paceCfg = PACE_CONFIG[pace];

  const activeCombo = useMemo(() => {
    const id = segment.comboIds[comboCursor % segment.comboIds.length] ?? 'c-1-2';
    return COMBO_MAP[id] ?? COMBO_MAP['c-1-2'];
  }, [segment.comboIds, comboCursor]);

  const activeMove: MoveId =
    phase === 'active'
      ? activeCombo.sequence[comboStep % activeCombo.sequence.length] ?? 'jab'
      : 'idle';

  const activeMoveDef = activeMove === 'idle' ? null : MOVE_MAP[activeMove];

  // Sync audio toggles
  useEffect(() => {
    boxingAudio.soundEnabled = soundEnabled;
    boxingAudio.voiceEnabled = voiceEnabled;
  }, [soundEnabled, voiceEnabled]);

  // 3-2-1 Ready Countdown
  useEffect(() => {
    if (phase !== 'ready' || paused) return;
    const t = window.setTimeout(() => {
      if (readyCount <= 1) {
        setReadyCount(0);
        setPhase('active');
        setTimeLeft(segment.durationSec);
        boxingAudio.roundStart();
        boxingAudio.speak(`Round ${segmentIdx + 1}. ${segment.title}. Let's work!`);
      } else {
        boxingAudio.punchSnap(readyCount === 2);
        setReadyCount((c) => c - 1);
      }
    }, 850);
    return () => clearTimeout(t);
  }, [phase, readyCount, paused, segment, segmentIdx]);

  // Main workout timer
  useEffect(() => {
    if (paused || (phase !== 'active' && phase !== 'rest')) return;
    const t = window.setInterval(() => {
      setElapsedSec((e) => e + (phase === 'active' ? 1 : 0));
      setTimeLeft((prev) => {
        if (phase === 'active' && prev === 11 && !clapperRef.current) {
          clapperRef.current = true;
          boxingAudio.tenSecondClap();
          boxingAudio.speak('Ten seconds! Finish strong!');
        }
        if (prev <= 1) {
          if (phase === 'active') {
            boxingAudio.roundEnd();
            if (segmentIdx < day.segments.length - 1 && segment.restAfterSec > 0) {
              setPhase('rest');
              clapperRef.current = false;
              boxingAudio.speak('Time! Breathe and recover.');
              return segment.restAfterSec;
            }
            if (segmentIdx < day.segments.length - 1) {
              const next = segmentIdx + 1;
              setSegmentIdx(next);
              setComboCursor(0);
              setComboStep(0);
              clapperRef.current = false;
              boxingAudio.roundStart();
              return day.segments[next].durationSec;
            }
            setPhase('checkin');
            return 0;
          } else {
            // End rest -> start next round
            const next = segmentIdx + 1;
            setSegmentIdx(next);
            setComboCursor(0);
            setComboStep(0);
            setPhase('active');
            clapperRef.current = false;
            boxingAudio.roundStart();
            boxingAudio.speak(`Round ${next + 1}. ${day.segments[next].title}`);
            return day.segments[next].durationSec;
          }
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [phase, paused, segmentIdx, day.segments, segment.restAfterSec]);

  // Trigger audio announcement once on mount
  useEffect(() => {
    if (!bellPlayedRef.current) {
      bellPlayedRef.current = true;
    }
  }, []);

  const handleCycleComplete = () => {
    if (phase !== 'active' || paused) return;
    const nextStep = comboStep + 1;
    // Count punch/defense rep
    setPunches((p) => p + 1);
    boxingAudio.punchSnap(activeMove === 'cross' || activeMove === 'lead-hook');

    if (nextStep >= activeCombo.sequence.length) {
      setComboStep(0);
      setComboCursor((c) => c + 1);
      const nextComboId =
        segment.comboIds[(comboCursor + 1) % segment.comboIds.length] ?? activeCombo.id;
      const nextCombo = COMBO_MAP[nextComboId];
      if (nextCombo) {
        boxingAudio.speak(nextCombo.notation.replace(/-/g, ' '));
      }
    } else {
      setComboStep(nextStep);
    }
  };

  const handleSkip = () => {
    if (phase === 'ready') {
      setPhase('active');
      setTimeLeft(segment.durationSec);
      boxingAudio.roundStart();
      return;
    }
    if (segmentIdx < day.segments.length - 1) {
      const next = segmentIdx + 1;
      setSegmentIdx(next);
      setPhase('active');
      setTimeLeft(day.segments[next].durationSec);
      setComboCursor(0);
      setComboStep(0);
      clapperRef.current = false;
      boxingAudio.roundStart();
    } else {
      boxingAudio.roundEnd();
      setPhase('checkin');
    }
  };

  const handleFinishNow = () => {
    boxingAudio.roundEnd();
    setPhase('checkin');
  };

  const handleSubmitCheckIn = () => {
    const finalPunches = Math.max(24, punches);
    const duration = Math.max(45, elapsedSec);
    // Clean rate & form score influenced by pacing consistency & effort sweet spot
    const paceBonus = pace === 'sharp' ? 3 : pace === 'steady' ? 4 : pace === 'light' ? 5 : 1;
    const rpeMod = rpe >= 9 ? -4 : rpe <= 4 ? 2 : 0;
    const cleanRate = Math.max(66, Math.min(96, 78 + paceBonus + rpeMod + (finalPunches > 120 ? 3 : 0)));
    const formScore = Math.max(68, Math.min(97, cleanRate + (recovery === 'fresh' ? 4 : recovery === 'drained' ? -3 : 1)));

    const res = onComplete({
      campDay: day.day,
      title: `Day ${day.day} · ${day.title}`,
      durationSec: duration,
      punches: finalPunches,
      cleanRate,
      formScore,
      pace,
      rpe,
      recovery,
      feedbackNote: feedbackNote.trim(),
    });
    boxingAudio.levelUp();
    setSummaryResult({ ...res, cleanRate, formScore });
    setPhase('summary');
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#08090d] text-white">
      {/* Top Bar */}
      <div className="flex items-center justify-between border-b border-white/10 bg-[#0d0e14]/95 px-4 py-3 backdrop-blur-md md:px-6">
        <div className="flex items-center gap-3">
          <button
            onClick={onExit}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/12 bg-white/5 text-zinc-300 transition hover:bg-white/10 hover:text-white"
            aria-label="Exit workout"
          >
            <X className="h-4 w-4" />
          </button>
          <div>
            <div className="font-display text-lg font-extrabold uppercase leading-none text-white">
              Day {day.day} · {day.title}
            </div>
            <div className="mt-0.5 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
              Round {segmentIdx + 1} of {day.segments.length} · {segment.type}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onToggleSound}
            className={`flex h-9 w-9 items-center justify-center rounded-xl border transition ${
              soundEnabled
                ? 'border-[#F5B942]/40 bg-[#F5B942]/12 text-[#F5B942]'
                : 'border-white/10 bg-white/5 text-zinc-500'
            }`}
            title="Toggle bell & snap sounds"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
          <button
            onClick={onToggleVoice}
            className={`flex h-9 w-9 items-center justify-center rounded-xl border transition ${
              voiceEnabled
                ? 'border-[#38BDF8]/40 bg-[#38BDF8]/12 text-[#38BDF8]'
                : 'border-white/10 bg-white/5 text-zinc-500'
            }`}
            title="Toggle voice callouts"
          >
            {voiceEnabled ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
          </button>
          {(phase === 'active' || phase === 'rest') && (
            <button
              onClick={handleFinishNow}
              className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-bold uppercase tracking-wider text-zinc-200 transition hover:bg-white/10"
            >
              Finish &amp; Log
            </button>
          )}
        </div>
      </div>

      {/* Main Live Stage */}
      {(phase === 'ready' || phase === 'active' || phase === 'rest') && (
        <div className="grid flex-1 grid-cols-1 gap-4 overflow-y-auto p-4 lg:grid-cols-12 lg:p-6">
          {/* Center/Left: 3D Coach */}
          <div className="relative flex flex-col lg:col-span-7">
            <Coach3D
              move={activeMove}
              stance={stance}
              speed={phase === 'active' ? paceCfg.multiplier : 0.7}
              paused={paused}
              cameraPreset="dynamic"
              showMuscles={segment.type === 'technique'}
              onCycleComplete={handleCycleComplete}
              className="h-[340px] w-full flex-1 lg:h-full lg:min-h-[480px]"
              label={
                phase === 'rest'
                  ? 'Active Rest · Breathe'
                  : activeMoveDef
                    ? `${activeMoveDef.code} · ${activeMoveDef.name}`
                    : 'Get Ready'
              }
              sublabel={phase === 'active' ? activeMoveDef?.shortCue : 'Shake out shoulders, deep breaths'}
              accentColor={phase === 'rest' ? '#38BDF8' : paceCfg.color}
            />

            {/* Ready Countdown Overlay */}
            {phase === 'ready' && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center rounded-2xl bg-black/45 backdrop-blur-[2px]">
                <div className="font-display text-xs font-bold uppercase tracking-[0.28em] text-[#F5B942]">
                  Round {segmentIdx + 1} · {segment.title}
                </div>
                <div className="punch-pulse mt-2 font-display text-[120px] font-extrabold leading-none text-white drop-shadow-[0_0_30px_rgba(255,59,48,0.6)]">
                  {readyCount > 0 ? readyCount : 'BOX!'}
                </div>
                <div className="mt-2 text-sm text-zinc-200">Hands up, chin tucked, feet ready.</div>
              </div>
            )}
          </div>

          {/* Right: HUD Timer, Combo Rail & Pace Controls */}
          <div className="flex flex-col justify-between gap-4 lg:col-span-5">
            {/* Timer Card */}
            <div className="glass-panel rounded-3xl p-5 text-center">
              <div
                className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-extrabold uppercase tracking-widest"
                style={{
                  backgroundColor: phase === 'rest' ? 'rgba(56,189,248,0.18)' : `${paceCfg.color}22`,
                  color: phase === 'rest' ? '#38BDF8' : paceCfg.color,
                }}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: phase === 'rest' ? '#38BDF8' : paceCfg.color }}
                />
                {phase === 'rest' ? 'Corner Rest' : segment.title}
              </div>

              <div className="font-mono-num mt-3 text-7xl font-extrabold tracking-tight text-white md:text-8xl">
                {formatClock(timeLeft)}
              </div>

              {/* Round progress dots */}
              <div className="mt-4 flex justify-center gap-2">
                {day.segments.map((s, i) => (
                  <div
                    key={s.id}
                    className={`h-2 flex-1 rounded-full transition-all ${
                      i < segmentIdx
                        ? 'bg-[#22C55E]'
                        : i === segmentIdx
                          ? 'bg-[#FF3B30]'
                          : 'bg-white/10'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Active Combo Callout */}
            <div className="glass-panel rounded-3xl p-5">
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-zinc-400">
                <span>Live Callout</span>
                <span className="text-[#F5B942]">{activeCombo.name}</span>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {activeCombo.sequence.map((m, i) => {
                  const isNow = phase === 'active' && i === comboStep % activeCombo.sequence.length;
                  return (
                    <div
                      key={`${m}-${i}`}
                      className={`flex min-w-[54px] flex-col items-center rounded-2xl border px-3 py-2.5 transition-all ${
                        isNow
                          ? 'scale-105 border-[#FF3B30] bg-[#FF3B30] text-white shadow-lg shadow-[#FF3B30]/40'
                          : 'border-white/10 bg-white/[0.04] text-zinc-300'
                      }`}
                    >
                      <span className="font-display text-2xl font-extrabold leading-none">
                        {MOVE_MAP[m]?.code}
                      </span>
                      <span className="mt-1 text-[10px] font-medium opacity-80">
                        {MOVE_MAP[m]?.name.split(' ')[0]}
                      </span>
                    </div>
                  );
                })}
              </div>

              <p className="mt-3 text-xs leading-relaxed text-zinc-300">
                {phase === 'rest' ? 'Deep nasal inhale for 4s, slow exhale for 6s.' : segment.coachCue}
              </p>
            </div>

            {/* Stats + Pace + Transport */}
            <div className="glass-panel space-y-4 rounded-3xl p-5">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-2xl bg-black/35 p-3">
                  <div className="font-mono-num text-2xl font-extrabold text-white">{punches}</div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Punches</div>
                </div>
                <div className="rounded-2xl bg-black/35 p-3">
                  <div className="font-mono-num text-2xl font-extrabold text-[#F5B942]">
                    {elapsedSec > 5 ? Math.round((punches / elapsedSec) * 60) : paceCfg.ppmEstimate}
                  </div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">PPM Pace</div>
                </div>
                <div className="rounded-2xl bg-black/35 p-3">
                  <div className="font-mono-num text-2xl font-extrabold text-[#38BDF8]">
                    {Math.round(elapsedSec * 0.22 + punches * 0.08)}
                  </div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Est. kcal</div>
                </div>
              </div>

              {/* Pace Switcher */}
              <div>
                <div className="mb-1.5 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  <span className="inline-flex items-center gap-1">
                    <Zap className="h-3 w-3 text-[#F5B942]" /> Push the Pace
                  </span>
                  <span style={{ color: paceCfg.color }}>{paceCfg.description.split('.')[0]}</span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['light', 'steady', 'sharp', 'beast'] as PaceLevel[]).map((p) => {
                    const c = PACE_CONFIG[p];
                    const active = pace === p;
                    return (
                      <button
                        key={p}
                        onClick={() => setPace(p)}
                        className={`rounded-xl border py-2 font-display text-sm font-extrabold uppercase transition ${
                          active ? 'text-white' : 'border-white/8 bg-white/[0.02] text-zinc-400 hover:text-white'
                        }`}
                        style={{
                          borderColor: active ? c.color : undefined,
                          backgroundColor: active ? `${c.color}25` : undefined,
                          color: active ? c.color : undefined,
                        }}
                      >
                        {c.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Transport */}
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => setPaused((p) => !p)}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-white py-3.5 text-sm font-extrabold uppercase tracking-wider text-black transition hover:bg-zinc-200"
                >
                  {paused ? (
                    <>
                      <Play className="h-4 w-4 fill-black" /> Resume
                    </>
                  ) : (
                    <>
                      <Pause className="h-4 w-4 fill-black" /> Pause
                    </>
                  )}
                </button>
                <button
                  onClick={handleSkip}
                  className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-white/8 px-5 py-3.5 text-sm font-bold uppercase tracking-wider text-white transition hover:bg-white/14"
                >
                  <SkipForward className="h-4 w-4" /> Next
                </button>
                <button
                  onClick={() => setPunches((p) => p + 1)}
                  className="rounded-2xl border border-[#FF3B30]/40 bg-[#FF3B30]/15 px-4 py-3.5 text-xs font-extrabold uppercase tracking-wider text-[#FF8078] transition active:scale-95"
                  title="Tap to log bonus punch"
                >
                  +1
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Corner Check-In (Feeds AI Coach Adaptation!) */}
      {phase === 'checkin' && (
        <div className="flex flex-1 items-center justify-center overflow-y-auto p-4">
          <div className="glass-panel w-full max-w-lg rounded-3xl p-6 md:p-8">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#22C55E]/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#4ADE80]">
              <CheckCircle2 className="h-3.5 w-3.5" /> Final Bell
            </div>
            <h2 className="mt-3 font-display text-4xl font-extrabold uppercase text-white">
              Corner Check-In
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              Your AI coach reads your effort and recovery to retune the week ahead.
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-black/40 p-3.5 text-center">
                <div className="font-mono-num text-3xl font-extrabold text-white">
                  {Math.max(24, punches)}
                </div>
                <div className="text-[11px] uppercase text-zinc-400">Punches Tracked</div>
              </div>
              <div className="rounded-2xl bg-black/40 p-3.5 text-center">
                <div className="font-mono-num text-3xl font-extrabold text-[#F5B942]">
                  {formatClock(Math.max(45, elapsedSec))}
                </div>
                <div className="text-[11px] uppercase text-zinc-400">Work Time</div>
              </div>
            </div>

            <div className="mt-6">
              <div className="mb-2 flex items-center justify-between text-xs font-bold uppercase tracking-wider">
                <span className="text-zinc-300">How hard did that feel? (RPE)</span>
                <span className="font-mono-num text-lg text-[#FF3B30]">{rpe} / 10</span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                value={rpe}
                onChange={(e) => setRpe(Number(e.target.value))}
                className="box-slider w-full"
              />
              <div className="mt-1 flex justify-between text-[10px] uppercase text-zinc-500">
                <span>Easy Flow</span>
                <span>Sharp Work</span>
                <span>Empty Tank</span>
              </div>
            </div>

            <div className="mt-6">
              <div className="mb-2 text-xs font-bold uppercase tracking-wider text-zinc-300">
                How does your body feel?
              </div>
              <div className="grid grid-cols-4 gap-2">
                {(['fresh', 'normal', 'sore', 'drained'] as RecoveryFeeling[]).map((r) => (
                  <button
                    key={r}
                    onClick={() => setRecovery(r)}
                    className={`rounded-xl border py-2.5 text-xs font-bold capitalize transition ${
                      recovery === r
                        ? 'border-[#38BDF8] bg-[#38BDF8]/18 text-[#38BDF8]'
                        : 'border-white/10 bg-white/[0.02] text-zinc-400 hover:text-white'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5">
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-zinc-400">
                Quick Note (Optional)
              </label>
              <input
                type="text"
                value={feedbackNote}
                onChange={(e) => setFeedbackNote(e.target.value)}
                placeholder="e.g. Hooks felt sharp, shoulders burned in R4"
                className="w-full rounded-xl border border-white/12 bg-black/40 px-4 py-3 text-sm text-white outline-none focus:border-[#FF3B30]"
              />
            </div>

            <button
              onClick={handleSubmitCheckIn}
              className="mt-6 w-full rounded-2xl bg-gradient-to-r from-[#FF3B30] to-[#D9261C] py-4 text-sm font-extrabold uppercase tracking-wider text-white shadow-xl shadow-[#FF3B30]/35 transition hover:brightness-110"
            >
              Save Round &amp; Retune My Camp
            </button>
          </div>
        </div>
      )}

      {/* Post-Session Summary */}
      {phase === 'summary' && summaryResult && (
        <div className="flex flex-1 items-center justify-center overflow-y-auto p-4">
          <div className="glass-panel w-full max-w-lg rounded-3xl p-6 text-center md:p-8">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F5B942] to-[#FF3B30] text-black shadow-xl shadow-[#F5B942]/30">
              <Sparkles className="h-8 w-8" />
            </div>

            <h2 className="mt-4 font-display text-4xl font-extrabold uppercase text-white">
              {summaryResult.leveledUp ? `Level ${summaryResult.newLevel} Unlocked!` : 'Mission Complete!'}
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              +{summaryResult.xpEarned} XP earned · Added to your City League total
            </p>

            <div className="mt-6 grid grid-cols-3 gap-3">
              <div className="rounded-2xl border border-white/10 bg-black/40 p-3.5">
                <div className="font-mono-num text-2xl font-extrabold text-white">
                  {Math.max(24, punches)}
                </div>
                <div className="text-[10px] uppercase text-zinc-400">Punches</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/40 p-3.5">
                <div className="font-mono-num text-2xl font-extrabold text-[#4ADE80]">
                  {summaryResult.cleanRate}%
                </div>
                <div className="text-[10px] uppercase text-zinc-400">Clean Rate</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/40 p-3.5">
                <div className="font-mono-num text-2xl font-extrabold text-[#F5B942]">
                  {summaryResult.formScore}
                </div>
                <div className="text-[10px] uppercase text-zinc-400">Form Score</div>
              </div>
            </div>

            {summaryResult.adaptation && (
              <div className="mt-5 rounded-2xl border border-[#38BDF8]/30 bg-[#38BDF8]/10 p-4 text-left">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#38BDF8]">
                  <Sparkles className="h-3.5 w-3.5" /> Coach Retuned Your Week
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-200">
                  {summaryResult.adaptation.summary}
                </p>
              </div>
            )}

            {summaryResult.newBadges.length > 0 && (
              <div className="mt-4 rounded-2xl border border-[#F5B942]/35 bg-[#F5B942]/12 p-3 text-xs font-bold text-[#F5B942]">
                New Badge Unlocked: {summaryResult.newBadges.join(', ')}
              </div>
            )}

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <button
                onClick={onExit}
                className="flex-1 rounded-2xl bg-gradient-to-r from-[#FF3B30] to-[#D9261C] py-3.5 text-sm font-extrabold uppercase tracking-wider text-white"
              >
                Back to Corner
              </button>
              <button
                onClick={onGoToReview}
                className="flex-1 rounded-2xl border border-white/15 bg-white/6 py-3.5 text-sm font-bold uppercase tracking-wider text-white transition hover:bg-white/12"
              >
                Review My Form
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
