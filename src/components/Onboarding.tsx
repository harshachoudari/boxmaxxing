import { useState } from 'react';
import { ArrowRight, ChevronLeft, Flame, MapPin, Shield, Sparkles, Target, Trophy, Zap } from 'lucide-react';
import { Coach3D } from './Coach3D';
import { getGoalLabel } from '../data/campEngine';
import { CITIES, PACE_CONFIG, type ExperienceLevel, type PaceLevel, type Stance, type TrainingGoal } from '../types';

interface OnboardingProps {
  initialName: string;
  initialCity: string;
  onComplete: (config: {
    name: string;
    city: string;
    country: string;
    stance: Stance;
    goal: TrainingGoal;
    experience: ExperienceLevel;
    daysPerWeek: number;
    preferredPace: PaceLevel;
  }) => void;
}

const GOALS: Array<{ id: TrainingGoal; title: string; desc: string; icon: typeof Flame }> = [
  { id: 'conditioning', title: 'Fight-Ready Conditioning', desc: 'Serious cardio, round endurance & sharp lungs.', icon: Flame },
  { id: 'fat-loss', title: 'Lean Cut & Burn', desc: 'High-output combos & metabolic burnout rounds.', icon: Zap },
  { id: 'technique', title: 'Real Boxing Skill', desc: 'Master jabs, hooks, slips, rolls & footwork.', icon: Target },
  { id: 'power-speed', title: 'Power & Speed', desc: 'Explosive hip torque, snap recoil & fast hands.', icon: Trophy },
  { id: 'stress-relief', title: 'Stress Relief', desc: 'Leave the day on the canvas. Pure flow & release.', icon: Shield },
];

const EXPERIENCES: Array<{ id: ExperienceLevel; title: string; desc: string }> = [
  { id: 'beginner', title: 'Never Thrown a Punch', desc: 'Patient corner coaching from stance & jab upward.' },
  { id: 'returning', title: 'Coming Back', desc: 'Knock off the rust and rebuild crisp timing.' },
  { id: 'fight-fit', title: 'Fight-Fit Already', desc: 'Longer rounds, sharper chains, higher tempo.' },
];

export function Onboarding({ initialName, initialCity, onComplete }: OnboardingProps) {
  const [step, setStep] = useState<number>(0);
  const [name, setName] = useState(initialName || 'Alex');
  const [goal, setGoal] = useState<TrainingGoal>('conditioning');
  const [experience, setExperience] = useState<ExperienceLevel>('beginner');
  const [daysPerWeek, setDaysPerWeek] = useState<number>(5);
  const [stance, setStance] = useState<Stance>('orthodox');
  const [pace, setPace] = useState<PaceLevel>('steady');
  const [city, setCity] = useState(initialCity || 'New York');

  const selectedCity = CITIES.find((c) => c.city === city) ?? CITIES[0];

  const handleFinish = () => {
    onComplete({
      name: name.trim() || 'Fighter',
      city: selectedCity.city,
      country: selectedCity.country,
      stance,
      goal,
      experience,
      daysPerWeek,
      preferredPace: pace,
    });
  };

  return (
    <div className="ring-glow min-h-screen w-full px-4 py-6 md:px-8 md:py-10">
      <div className="mx-auto max-w-6xl">
        {/* Top brand bar */}
        <div className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#FF3B30] to-[#B91C1C] shadow-lg shadow-[#FF3B30]/30">
              <span className="font-display text-xl font-extrabold text-white">BM</span>
            </div>
            <div>
              <div className="font-display text-2xl font-extrabold uppercase leading-none tracking-wide text-white">
                Box<span className="text-[#FF3B30]">Maxxing</span>
              </div>
              <div className="text-[11px] font-medium uppercase tracking-[0.18em] text-zinc-400">
                AI Boxing Coach · 30-Day Fight Camp
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  i === step ? 'w-8 bg-[#FF3B30]' : i < step ? 'w-4 bg-[#F5B942]' : 'w-4 bg-white/15'
                }`}
              />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          {/* Left: Live 3D Coach Preview */}
          <div className="order-2 lg:order-1 lg:col-span-5">
            <div className="relative">
              <Coach3D
                move={step === 0 ? 'jab' : step === 1 ? 'cross' : step === 2 ? 'lead-hook' : 'roll'}
                stance={stance}
                speed={step === 3 ? 1.05 : 0.85}
                cameraPreset={step === 2 ? 'dynamic' : 'front'}
                showMuscles={step >= 1}
                className="h-[340px] w-full shadow-2xl shadow-black/60 lg:h-[520px]"
                label="Your 3D Coach"
                sublabel={step === 0 ? 'Equipment-free · Real boxing' : `${stance === 'orthodox' ? 'Orthodox' : 'Southpaw'} stance · Muscle cues ON`}
              />
              <div className="mt-4 grid grid-cols-3 gap-3">
                <div className="glass-panel rounded-xl p-3 text-center">
                  <div className="font-display text-2xl font-extrabold text-white">30</div>
                  <div className="text-[11px] uppercase tracking-wider text-zinc-400">Day Camp</div>
                </div>
                <div className="glass-panel rounded-xl p-3 text-center">
                  <div className="font-display text-2xl font-extrabold text-[#F5B942]">0</div>
                  <div className="text-[11px] uppercase tracking-wider text-zinc-400">Gear Needed</div>
                </div>
                <div className="glass-panel rounded-xl p-3 text-center">
                  <div className="font-display text-2xl font-extrabold text-[#38BDF8]">100%</div>
                  <div className="text-[11px] uppercase tracking-wider text-zinc-400">Private Video</div>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Step Card */}
          <div className="order-1 lg:order-2 lg:col-span-7">
            <div className="glass-panel rounded-3xl p-6 shadow-2xl md:p-8">
              {step === 0 && (
                <div>
                  <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#FF3B30]/30 bg-[#FF3B30]/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#FF6B61]">
                    <Sparkles className="h-3.5 w-3.5" /> Meet Your Corner
                  </div>
                  <h1 className="font-display text-4xl font-extrabold uppercase leading-[0.98] text-white md:text-5xl">
                    A real fight camp.<br />
                    <span className="text-[#FF3B30]">No gym required.</span>
                  </h1>
                  <p className="mt-3 text-sm text-zinc-400 md:text-base">
                    Tell your AI coach what you’re chasing. Every day is a custom mission — warm-up, technique, combos, burnout — adapting after every round.
                  </p>

                  <div className="mt-6 space-y-2.5">
                    {GOALS.map((g) => {
                      const Icon = g.icon;
                      const active = goal === g.id;
                      return (
                        <button
                          key={g.id}
                          onClick={() => setGoal(g.id)}
                          className={`flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-all ${
                            active
                              ? 'border-[#FF3B30] bg-[#FF3B30]/12 shadow-lg shadow-[#FF3B30]/10'
                              : 'border-white/8 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.04]'
                          }`}
                        >
                          <div
                            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                              active ? 'bg-[#FF3B30] text-white' : 'bg-white/6 text-zinc-300'
                            }`}
                          >
                            <Icon className="h-5 w-5" />
                          </div>
                          <div className="flex-1">
                            <div className="font-semibold text-white">{g.title}</div>
                            <div className="text-xs text-zinc-400">{g.desc}</div>
                          </div>
                          <div
                            className={`h-5 w-5 rounded-full border-2 transition ${
                              active ? 'border-[#FF3B30] bg-[#FF3B30]' : 'border-white/25'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {step === 1 && (
                <div>
                  <div className="mb-2 text-xs font-semibold uppercase tracking-widest text-[#F5B942]">
                    Step 2 of 4 · Experience &amp; Stance
                  </div>
                  <h1 className="font-display text-4xl font-extrabold uppercase text-white">
                    Where are you starting from?
                  </h1>
                  <p className="mt-2 text-sm text-zinc-400">
                    Your coach calibrates combo complexity, round duration, and teach-mode depth to your level.
                  </p>

                  <div className="mt-6 space-y-3">
                    {EXPERIENCES.map((e) => {
                      const active = experience === e.id;
                      return (
                        <button
                          key={e.id}
                          onClick={() => setExperience(e.id)}
                          className={`flex w-full items-center justify-between rounded-2xl border p-4 text-left transition ${
                            active
                              ? 'border-[#F5B942] bg-[#F5B942]/10'
                              : 'border-white/8 bg-white/[0.02] hover:border-white/20'
                          }`}
                        >
                          <div>
                            <div className="font-semibold text-white">{e.title}</div>
                            <div className="text-xs text-zinc-400">{e.desc}</div>
                          </div>
                          <div
                            className={`h-5 w-5 rounded-full border-2 ${
                              active ? 'border-[#F5B942] bg-[#F5B942]' : 'border-white/25'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-6">
                    <div className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                      Fighting Stance (mirrors your 3D coach live!)
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      {(['orthodox', 'southpaw'] as Stance[]).map((s) => (
                        <button
                          key={s}
                          onClick={() => setStance(s)}
                          className={`rounded-2xl border px-4 py-3.5 text-left transition ${
                            stance === s
                              ? 'border-[#38BDF8] bg-[#38BDF8]/12'
                              : 'border-white/8 bg-white/[0.02] hover:border-white/20'
                          }`}
                        >
                          <div className="font-display text-xl font-bold uppercase text-white">
                            {s}
                          </div>
                          <div className="text-xs text-zinc-400">
                            {s === 'orthodox' ? 'Left foot forward (most common)' : 'Right foot forward (lefty)'}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div>
                  <div className="mb-2 text-xs font-semibold uppercase tracking-widest text-[#38BDF8]">
                    Step 3 of 4 · Schedule &amp; City League
                  </div>
                  <h1 className="font-display text-4xl font-extrabold uppercase text-white">
                    Lock in your corner
                  </h1>
                  <p className="mt-2 text-sm text-zinc-400">
                    Every punch you throw counts toward your city’s weekly league total.
                  </p>

                  <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                        Fighter Name
                      </label>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your name or ring alias"
                        className="w-full rounded-xl border border-white/12 bg-black/40 px-4 py-3 text-sm text-white outline-none transition focus:border-[#FF3B30]"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                        Home City League
                      </label>
                      <div className="relative">
                        <MapPin className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#FF3B30]" />
                        <select
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          className="w-full appearance-none rounded-xl border border-white/12 bg-black/40 py-3 pl-10 pr-4 text-sm text-white outline-none transition focus:border-[#FF3B30]"
                        >
                          {CITIES.map((c) => (
                            <option key={c.city} value={c.city} className="bg-[#121319]">
                              {c.city}, {c.country}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6">
                    <div className="mb-2.5 flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                        Hard Training Days / Week
                      </span>
                      <span className="font-mono-num text-sm font-bold text-[#F5B942]">
                        {daysPerWeek} days + recovery
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-2.5">
                      {[3, 4, 5, 6].map((d) => (
                        <button
                          key={d}
                          onClick={() => setDaysPerWeek(d)}
                          className={`rounded-xl border py-3 font-display text-2xl font-bold transition ${
                            daysPerWeek === d
                              ? 'border-[#FF3B30] bg-[#FF3B30]/15 text-white'
                              : 'border-white/10 bg-white/[0.02] text-zinc-400 hover:text-white'
                          }`}
                        >
                          {d}d
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="mt-6">
                    <div className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                      Starting Pace
                    </div>
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      {(['light', 'steady', 'sharp', 'beast'] as PaceLevel[]).map((p) => {
                        const cfg = PACE_CONFIG[p];
                        const active = pace === p;
                        return (
                          <button
                            key={p}
                            onClick={() => setPace(p)}
                            className={`rounded-xl border p-3 text-center transition ${
                              active
                                ? 'bg-white/10 text-white'
                                : 'border-white/8 bg-white/[0.02] text-zinc-400 hover:border-white/20'
                            }`}
                            style={{ borderColor: active ? cfg.color : undefined }}
                          >
                            <div className="font-display text-lg font-extrabold uppercase" style={{ color: cfg.color }}>
                              {cfg.label}
                            </div>
                            <div className="font-mono-num text-[10px] text-zinc-400">~{cfg.ppmEstimate} PPM</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div>
                  <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#22C55E]/30 bg-[#22C55E]/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#4ADE80]">
                    Camp Ready · Personalized Blueprint
                  </div>
                  <h1 className="font-display text-4xl font-extrabold uppercase text-white md:text-5xl">
                    Let’s lace up, <span className="text-[#FF3B30]">{name.trim() || 'Champ'}</span>.
                  </h1>
                  <p className="mt-2 text-sm text-zinc-400">
                    Your AI corner coach generated a 30-day adaptive fight camp tailored to your exact answers — including a Week 3 Recovery &amp; Sharpening block.
                  </p>

                  <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">Goal</div>
                      <div className="mt-1 text-sm font-bold text-white">{getGoalLabel(goal)}</div>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">Stance</div>
                      <div className="mt-1 text-sm font-bold capitalize text-white">{stance}</div>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">Schedule</div>
                      <div className="mt-1 text-sm font-bold text-white">{daysPerWeek} days / wk</div>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">City League</div>
                      <div className="mt-1 text-sm font-bold text-[#F5B942]">{selectedCity.city}</div>
                    </div>
                  </div>

                  <div className="mt-5 rounded-2xl border border-[#FF3B30]/25 bg-gradient-to-r from-[#FF3B30]/10 to-transparent p-4">
                    <div className="font-display text-lg font-bold uppercase text-white">
                      Day 1 Mission · Stance &amp; Sharp Jab
                    </div>
                    <div className="mt-1 flex flex-wrap gap-2 text-xs text-zinc-300">
                      <span className="rounded-full bg-white/10 px-2.5 py-0.5">Warm-Up</span>
                      <span className="rounded-full bg-white/10 px-2.5 py-0.5">Technique</span>
                      <span className="rounded-full bg-white/10 px-2.5 py-0.5">Combos</span>
                      <span className="rounded-full bg-[#FF3B30]/20 px-2.5 py-0.5 text-[#FF8078]">Burnout</span>
                    </div>
                  </div>

                  <p className="mt-4 text-xs text-zinc-500">
                    7-day BoxMaxxing Pro demo trial activated so you can train every round, Teach Mode angle, Form Review, and City League immediately.
                  </p>
                </div>
              )}

              {/* Footer buttons */}
              <div className="mt-8 flex items-center justify-between border-t border-white/8 pt-5">
                {step > 0 ? (
                  <button
                    onClick={() => setStep((s) => s - 1)}
                    className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold text-zinc-300 transition hover:bg-white/6 hover:text-white"
                  >
                    <ChevronLeft className="h-4 w-4" /> Back
                  </button>
                ) : (
                  <button
                    onClick={handleFinish}
                    className="text-xs font-medium text-zinc-500 underline-offset-4 transition hover:text-zinc-300 hover:underline"
                  >
                    Skip &amp; explore demo camp
                  </button>
                )}

                {step < 3 ? (
                  <button
                    onClick={() => setStep((s) => s + 1)}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#FF3B30] to-[#D9261C] px-6 py-3 text-sm font-bold uppercase tracking-wider text-white shadow-lg shadow-[#FF3B30]/30 transition hover:brightness-110 active:scale-[0.98]"
                  >
                    Continue <ArrowRight className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    onClick={handleFinish}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#FF3B30] to-[#D9261C] px-7 py-3.5 text-sm font-extrabold uppercase tracking-wider text-white shadow-xl shadow-[#FF3B30]/35 transition hover:brightness-110 active:scale-[0.98]"
                  >
                    Enter My Fight Camp <ArrowRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
