import { useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Eye,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { Coach3D } from './Coach3D';
import { BOXING_MOVES, COMBOS, MOVE_MAP } from '../data/moves';
import {
  MUSCLE_LABELS,
  type CameraPreset,
  type Combo,
  type MoveId,
  type Stance,
} from '../types';

interface TeachModeViewProps {
  level: number;
  stance: Stance;
  masteredMoves: Exclude<MoveId, 'idle'>[];
  onToggleStance: (stance: Stance) => void;
  onMasterMove: (moveId: Exclude<MoveId, 'idle'>) => void;
}

const SPEED_OPTIONS = [0.2, 0.4, 0.7, 1.0];
const CAMERA_OPTIONS: Array<{ id: CameraPreset; label: string }> = [
  { id: 'front', label: 'Front' },
  { id: 'side', label: 'Side' },
  { id: 'rear', label: 'Rear' },
  { id: 'overhead', label: 'Top' },
  { id: 'dynamic', label: 'Orbit' },
];

export function TeachModeView({
  level,
  stance,
  masteredMoves,
  onToggleStance,
  onMasterMove,
}: TeachModeViewProps) {
  const [tab, setTab] = useState<'moves' | 'combos'>('moves');
  const [selectedMoveId, setSelectedMoveId] = useState<Exclude<MoveId, 'idle'>>('jab');
  const [selectedCombo, setSelectedCombo] = useState<Combo>(COMBOS[1]);
  const [comboStepIdx, setComboStepIdx] = useState(0);

  const [speed, setSpeed] = useState<number>(0.4);
  const [paused, setPaused] = useState<boolean>(false);
  const [camera, setCamera] = useState<CameraPreset>('front');
  const [showMuscles, setShowMuscles] = useState<boolean>(true);
  const [activeStepIdx, setActiveStepIdx] = useState<number | null>(null);

  const moveDef = MOVE_MAP[selectedMoveId];
  const isMastered = masteredMoves.includes(selectedMoveId);

  const displayedMove: Exclude<MoveId, 'idle'> =
    tab === 'moves'
      ? selectedMoveId
      : selectedCombo.sequence[comboStepIdx % selectedCombo.sequence.length] ?? 'jab';

  const displayedDef = MOVE_MAP[displayedMove];

  const handleSelectTab = (next: 'moves' | 'combos') => {
    setTab(next);
    setComboStepIdx(0);
  };

  const handleSelectStep = (idx: number) => {
    setActiveStepIdx(idx);
    setPaused(true);
  };

  const handleResumeAuto = () => {
    setActiveStepIdx(null);
    setPaused(false);
  };

  const manualProgress =
    tab === 'moves' && activeStepIdx !== null
      ? moveDef.teachSteps[activeStepIdx]?.progress ?? 0
      : null;

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="text-xs font-bold uppercase tracking-[0.18em] text-[#38BDF8]">
            3D Teach Mode · Biomechanics &amp; Combos
          </div>
          <h1 className="mt-1 font-display text-4xl font-extrabold uppercase text-white md:text-5xl">
            Learn Real Boxing
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Slow down every punch, spin the camera front-to-back, and see exactly which muscles fire.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-1">
          <button
            onClick={() => handleSelectTab('moves')}
            className={`rounded-xl px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
              tab === 'moves' ? 'bg-[#FF3B30] text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Techniques ({BOXING_MOVES.length})
          </button>
          <button
            onClick={() => handleSelectTab('combos')}
            className={`rounded-xl px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
              tab === 'combos' ? 'bg-[#FF3B30] text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Combos ({COMBOS.length})
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Interactive 3D Coach Stage */}
        <div className="space-y-4 xl:col-span-7">
          <Coach3D
            move={displayedMove}
            stance={stance}
            speed={speed}
            paused={paused}
            manualProgress={manualProgress}
            cameraPreset={camera}
            showMuscles={showMuscles}
            onCycleComplete={() => {
              if (tab === 'combos' && !paused) {
                setComboStepIdx((i) => (i + 1) % selectedCombo.sequence.length);
              }
            }}
            className="h-[360px] w-full sm:h-[440px]"
            label={`${displayedDef.code} · ${displayedDef.name}`}
            sublabel={
              tab === 'combos'
                ? `${selectedCombo.name} (${selectedCombo.notation})`
                : activeStepIdx !== null
                  ? `Step ${activeStepIdx + 1}: ${moveDef.teachSteps[activeStepIdx]?.label}`
                  : `${speed}x slow-motion`
            }
            accentColor={showMuscles ? '#38BDF8' : '#FF3B30'}
          />

          {/* Controls Toolbar */}
          <div className="glass-panel space-y-4 rounded-3xl p-4">
            {/* Play + Speed + Muscle + Stance */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    if (paused && activeStepIdx !== null) handleResumeAuto();
                    else setPaused((p) => !p);
                  }}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#FF3B30] text-white transition hover:brightness-110"
                  aria-label={paused ? 'Play animation' : 'Pause animation'}
                >
                  {paused ? <Play className="h-4 w-4 fill-white" /> : <Pause className="h-4 w-4 fill-white" />}
                </button>
                <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-black/40 p-1">
                  {SPEED_OPTIONS.map((s) => (
                    <button
                      key={s}
                      onClick={() => {
                        setSpeed(s);
                        if (activeStepIdx !== null) handleResumeAuto();
                      }}
                      className={`font-mono-num rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                        speed === s && activeStepIdx === null
                          ? 'bg-white/15 text-white'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {s}x
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setShowMuscles((m) => !m)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold uppercase tracking-wider transition ${
                    showMuscles
                      ? 'border-[#38BDF8]/50 bg-[#38BDF8]/15 text-[#38BDF8]'
                      : 'border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" /> Muscles {showMuscles ? 'ON' : 'OFF'}
                </button>

                <button
                  onClick={() => onToggleStance(stance === 'orthodox' ? 'southpaw' : 'orthodox')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs font-bold uppercase tracking-wider text-zinc-200 transition hover:bg-white/10"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> {stance}
                </button>
              </div>
            </div>

            {/* Camera Angle Presets */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                <Camera className="h-3.5 w-3.5" /> Angle:
              </span>
              {CAMERA_OPTIONS.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setCamera(c.id)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    camera === c.id
                      ? 'border-[#F5B942]/60 bg-[#F5B942]/15 text-[#F5B942]'
                      : 'border-white/8 bg-white/[0.02] text-zinc-400 hover:text-white'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            {/* Step-by-Step Phase Scrubber (Moves tab) OR Combo Sequence Rail */}
            {tab === 'moves' ? (
              <div>
                <div className="mb-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  <span>Step-by-Step Teach Mode</span>
                  {activeStepIdx !== null && (
                    <button
                      onClick={handleResumeAuto}
                      className="text-[#38BDF8] hover:underline"
                    >
                      Resume live loop
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
                  {moveDef.teachSteps.map((st, idx) => {
                    const active = activeStepIdx === idx;
                    return (
                      <button
                        key={st.label}
                        onClick={() => handleSelectStep(idx)}
                        className={`rounded-xl border px-2 py-2.5 text-center transition ${
                          active
                            ? 'border-[#FF3B30] bg-[#FF3B30]/20 text-white'
                            : 'border-white/8 bg-white/[0.02] text-zinc-300 hover:border-white/20'
                        }`}
                      >
                        <div className="font-mono-num text-[10px] text-zinc-400">0{idx + 1}</div>
                        <div className="text-xs font-bold">{st.label}</div>
                      </button>
                    );
                  })}
                </div>
                {activeStepIdx !== null && moveDef.teachSteps[activeStepIdx] && (
                  <div className="mt-3 rounded-xl border border-[#FF3B30]/30 bg-[#FF3B30]/10 p-3">
                    <div className="text-xs font-bold text-white">
                      {moveDef.teachSteps[activeStepIdx].cue}
                    </div>
                    <div className="mt-0.5 text-xs text-zinc-300">
                      {moveDef.teachSteps[activeStepIdx].detail}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div>
                <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  Combo Sequence — {selectedCombo.notation}
                </div>
                <div className="flex flex-wrap gap-2">
                  {selectedCombo.sequence.map((m, i) => {
                    const active = i === comboStepIdx % selectedCombo.sequence.length;
                    return (
                      <button
                        key={`${m}-${i}`}
                        onClick={() => setComboStepIdx(i)}
                        className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                          active
                            ? 'border-[#FF3B30] bg-[#FF3B30] text-white shadow-lg shadow-[#FF3B30]/30'
                            : 'border-white/10 bg-white/[0.03] text-zinc-300 hover:bg-white/10'
                        }`}
                      >
                        <span className="font-display text-base">{MOVE_MAP[m]?.code}</span>
                        <span>{MOVE_MAP[m]?.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Active Muscles Card */}
          <div className="glass-panel rounded-3xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold uppercase tracking-widest text-zinc-400">
                Muscles Firing · Front &amp; Back View
              </div>
              <div className="flex items-center gap-3 text-[11px]">
                <span className="inline-flex items-center gap-1.5 text-[#FF6B61]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#FF3B30]" /> Primary
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#38BDF8]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#38BDF8]" /> Secondary
                </span>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {displayedDef.primaryMuscles.map((m) => (
                <span
                  key={m}
                  className="rounded-xl border border-[#FF3B30]/40 bg-[#FF3B30]/12 px-3 py-1.5 text-xs font-semibold text-[#FFB4AE]"
                >
                  {MUSCLE_LABELS[m].name} · <span className="text-[10px] opacity-75">{MUSCLE_LABELS[m].side}</span>
                </span>
              ))}
              {displayedDef.secondaryMuscles.map((m) => (
                <span
                  key={m}
                  className="rounded-xl border border-[#38BDF8]/35 bg-[#38BDF8]/10 px-3 py-1.5 text-xs font-semibold text-[#BAE6FD]"
                >
                  {MUSCLE_LABELS[m].name} · <span className="text-[10px] opacity-75">{MUSCLE_LABELS[m].side}</span>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Library Picker + Coaching Detail */}
        <div className="space-y-4 xl:col-span-5">
          <div className="glass-panel max-h-[380px] space-y-2 overflow-y-auto rounded-3xl p-4">
            <div className="mb-2 px-1 text-xs font-bold uppercase tracking-widest text-zinc-400">
              {tab === 'moves' ? 'Boxing Curriculum' : `Progressive Combos (Your Level: ${level})`}
            </div>

            {tab === 'moves'
              ? BOXING_MOVES.map((m) => {
                  const selected = selectedMoveId === m.id;
                  const mastered = masteredMoves.includes(m.id);
                  return (
                    <button
                      key={m.id}
                      onClick={() => {
                        setSelectedMoveId(m.id);
                        setActiveStepIdx(null);
                        setPaused(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-2xl border p-3 text-left transition ${
                        selected
                          ? 'border-[#FF3B30] bg-[#FF3B30]/14'
                          : 'border-white/6 bg-white/[0.02] hover:border-white/18'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-display text-lg font-extrabold ${
                            selected ? 'bg-[#FF3B30] text-white' : 'bg-white/8 text-zinc-200'
                          }`}
                        >
                          {m.code}
                        </div>
                        <div>
                          <div className="flex items-center gap-2 font-bold text-white">
                            {m.name}
                            {mastered && <CheckCircle2 className="h-3.5 w-3.5 text-[#22C55E]" />}
                          </div>
                          <div className="text-xs text-zinc-400">{m.shortCue}</div>
                        </div>
                      </div>
                      <span className="rounded-md bg-white/6 px-2 py-0.5 text-[10px] font-semibold uppercase text-zinc-400">
                        {m.category}
                      </span>
                    </button>
                  );
                })
              : COMBOS.map((c) => {
                  const unlocked = level >= c.unlockLevel;
                  const selected = selectedCombo.id === c.id;
                  return (
                    <button
                      key={c.id}
                      onClick={() => {
                        if (unlocked) {
                          setSelectedCombo(c);
                          setComboStepIdx(0);
                        }
                      }}
                      disabled={!unlocked}
                      className={`flex w-full items-center justify-between rounded-2xl border p-3 text-left transition ${
                        !unlocked
                          ? 'cursor-not-allowed border-white/5 bg-black/30 opacity-60'
                          : selected
                            ? 'border-[#FF3B30] bg-[#FF3B30]/14'
                            : 'border-white/6 bg-white/[0.02] hover:border-white/18'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-display text-lg font-extrabold text-[#F5B942]">
                            {c.notation}
                          </span>
                          <span className="text-xs font-semibold text-white">{c.name}</span>
                        </div>
                        <div className="mt-0.5 text-xs text-zinc-400">{c.focus}</div>
                      </div>
                      {unlocked ? (
                        <span className="rounded-full bg-white/8 px-2.5 py-0.5 text-[10px] font-bold uppercase text-zinc-300">
                          {c.difficulty}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-white/6 px-2.5 py-1 text-[10px] font-bold uppercase text-zinc-400">
                          <Lock className="h-3 w-3" /> Lv {c.unlockLevel}
                        </span>
                      )}
                    </button>
                  );
                })}
          </div>

          {/* Coaching Detail Card */}
          <div className="glass-panel rounded-3xl p-5">
            {tab === 'moves' ? (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-widest text-[#FF6B61]">
                      Technique Breakdown
                    </div>
                    <h2 className="font-display text-3xl font-extrabold uppercase text-white">
                      {moveDef.name} ({moveDef.code})
                    </h2>
                  </div>
                  {isMastered ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#22C55E]/15 px-3 py-1 text-xs font-bold text-[#4ADE80]">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Mastered
                    </span>
                  ) : (
                    <button
                      onClick={() => onMasterMove(moveDef.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#22C55E] px-3.5 py-2 text-xs font-extrabold uppercase tracking-wider text-black transition hover:brightness-110"
                    >
                      <Sparkles className="h-3.5 w-3.5" /> Mark Learned (+40 XP)
                    </button>
                  )}
                </div>

                <p className="mt-3 text-sm leading-relaxed text-zinc-300">{moveDef.description}</p>

                <div className="mt-4">
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#F5B942]">
                    <AlertTriangle className="h-3.5 w-3.5" /> Common Mistakes to Fix
                  </div>
                  <ul className="space-y-1.5">
                    {moveDef.commonMistakes.map((err, i) => (
                      <li
                        key={i}
                        className="rounded-xl border border-white/6 bg-black/30 px-3 py-2 text-xs text-zinc-300"
                      >
                        {err}
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            ) : (
              <>
                <div className="text-[11px] font-bold uppercase tracking-widest text-[#F5B942]">
                  {selectedCombo.difficulty} Combination · {selectedCombo.tempoBpm} BPM
                </div>
                <h2 className="mt-1 font-display text-3xl font-extrabold uppercase text-white">
                  {selectedCombo.name}
                </h2>
                <div className="mt-2 font-display text-2xl font-bold text-[#FF3B30]">
                  {selectedCombo.notation}
                </div>
                <p className="mt-3 rounded-2xl border border-[#38BDF8]/25 bg-[#38BDF8]/10 p-3.5 text-sm text-[#E0F2FE]">
                  “{selectedCombo.coachTip}”
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
