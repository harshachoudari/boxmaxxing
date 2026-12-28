import { useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  Crown,
  Play,
  RefreshCw,
  Shield,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { getGoalLabel } from '../data/campEngine';
import { MOVE_MAP } from '../data/moves';
import { PACE_CONFIG, type CampDay, type FightCamp } from '../types';

interface CampViewProps {
  camp: FightCamp;
  onStartDay: (day: CampDay) => void;
  onRebuildCamp: () => void;
}

export function CampView({ camp, onStartDay, onRebuildCamp }: CampViewProps) {
  const [selectedDay, setSelectedDay] = useState<CampDay>(
    camp.days.find((d) => d.day === camp.currentDay) ?? camp.days[0]
  );

  const completedCount = camp.days.filter((d) => d.completed).length;

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF6B61]">
            Adaptive 30-Day Fight Camp · Camp #{camp.campNumber}
          </div>
          <h1 className="mt-1 font-display text-4xl font-extrabold uppercase text-white md:text-5xl">
            {camp.name}
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            {getGoalLabel(camp.goal)} · {camp.daysPerWeek} hard days/wk · Recovery Week built into Week 3
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-2 text-right">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">Progress</div>
            <div className="font-mono-num text-lg font-bold text-white">{completedCount} / 30 Days</div>
          </div>
          <button
            onClick={onRebuildCamp}
            className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-3 text-xs font-bold uppercase tracking-wider text-zinc-300 transition hover:bg-white/10 hover:text-white"
            title="Re-customize camp goals & schedule"
          >
            <RefreshCw className="h-4 w-4" /> Retune
          </button>
        </div>
      </div>

      {camp.graduated && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-3xl border border-[#F5B942]/40 bg-gradient-to-r from-[#F5B942]/18 to-transparent p-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F5B942] text-black">
              <Crown className="h-6 w-6" />
            </div>
            <div>
              <div className="font-display text-2xl font-extrabold uppercase text-[#F5B942]">
                Camp Graduated!
              </div>
              <div className="text-sm text-zinc-200">
                You completed your 30-day fight camp. Replay any mission or launch Camp #{camp.campNumber + 1}.
              </div>
            </div>
          </div>
          <button
            onClick={onRebuildCamp}
            className="rounded-xl bg-[#F5B942] px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-black transition hover:brightness-110"
          >
            Start Next Camp
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: 4-Week Schedule Grid */}
        <div className="space-y-5 xl:col-span-8">
          {[1, 2, 3, 4].map((weekNum) => {
            const weekDays = camp.days.filter((d) => d.week === weekNum);
            const isRecoveryWeek = weekNum === 3;
            const weekTitles: Record<number, string> = {
              1: 'Week 1 · Foundation & Rhythm',
              2: 'Week 2 · Angles, Hooks & Head Movement',
              3: 'Week 3 · Active Recovery & Sharpening',
              4: 'Week 4 · Championship Peak & Title Fight',
            };
            return (
              <div key={weekNum} className="glass-panel rounded-3xl p-4 md:p-5">
                <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <h2 className="font-display text-xl font-extrabold uppercase tracking-wide text-white">
                      {weekTitles[weekNum]}
                    </h2>
                    {isRecoveryWeek && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#38BDF8]/35 bg-[#38BDF8]/12 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#38BDF8]">
                        <Shield className="h-3 w-3" /> Deload
                      </span>
                    )}
                  </div>
                  <span className="font-mono-num text-xs text-zinc-400">
                    {weekDays.filter((d) => d.completed).length}/{weekDays.length} done
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:grid-cols-7">
                  {weekDays.map((day) => {
                    const isCurrent = day.day === camp.currentDay && !day.completed;
                    const isSelected = selectedDay.day === day.day;
                    const isRecovery = day.kind === 'recovery';
                    const isTitle = day.kind === 'title-fight';

                    return (
                      <button
                        key={day.day}
                        onClick={() => setSelectedDay(day)}
                        className={`group relative flex flex-col justify-between rounded-2xl border p-3 text-left transition-all ${
                          isSelected
                            ? 'border-[#FF3B30] bg-[#FF3B30]/15 shadow-lg shadow-[#FF3B30]/15'
                            : isCurrent
                              ? 'border-[#F5B942]/70 bg-[#F5B942]/10'
                              : day.completed
                                ? 'border-[#22C55E]/30 bg-[#22C55E]/8'
                                : isTitle
                                  ? 'border-[#F5B942]/40 bg-gradient-to-b from-[#F5B942]/15 to-black/30'
                                  : isRecovery
                                    ? 'border-[#38BDF8]/20 bg-[#38BDF8]/5'
                                    : 'border-white/8 bg-white/[0.02] hover:border-white/20'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono-num text-[11px] font-bold text-zinc-400">
                            D{day.day}
                          </span>
                          {day.completed ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#22C55E]" />
                          ) : isTitle ? (
                            <Crown className="h-3.5 w-3.5 text-[#F5B942]" />
                          ) : day.adaptedNote ? (
                            <Sparkles className="h-3 w-3 text-[#38BDF8]" />
                          ) : null}
                        </div>

                        <div className="mt-2 line-clamp-2 text-[10px] font-bold leading-tight text-white">
                          {isRecovery
                            ? 'Recovery'
                            : isTitle
                              ? 'Title Fight'
                              : day.title.replace('Sparring Sim: ', 'Spar · ').replace('Head Movement Lab', 'Head Movement').replace('The Classic One-Two', 'One-Two')}
                        </div>

                        <div className="mt-2 flex items-center justify-between text-[10px] text-zinc-400">
                          <span>{day.estimatedMinutes}m</span>
                          <span
                            className="font-bold uppercase"
                            style={{ color: PACE_CONFIG[day.recommendedPace].color }}
                          >
                            {PACE_CONFIG[day.recommendedPace].label[0]}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Right: Selected Day Mission Detail + Adaptation Log */}
        <div className="space-y-5 xl:col-span-4">
          <div className="glass-panel sticky top-6 rounded-3xl p-5">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-[#FF3B30]/15 px-3 py-1 font-display text-xs font-extrabold uppercase tracking-wider text-[#FF6B61]">
                Day {selectedDay.day} · Week {selectedDay.week}
              </span>
              <span className="inline-flex items-center gap-1 text-xs text-zinc-400">
                <Clock className="h-3.5 w-3.5" /> ~{selectedDay.estimatedMinutes} min
              </span>
            </div>

            <h3 className="mt-3 font-display text-3xl font-extrabold uppercase leading-tight text-white">
              {selectedDay.title}
            </h3>
            <p className="mt-1 text-sm text-zinc-400">{selectedDay.subtitle}</p>

            {selectedDay.adaptedNote && (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#38BDF8]/30 bg-[#38BDF8]/10 p-3 text-xs text-[#BAE6FD]">
                <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />
                <span>{selectedDay.adaptedNote}</span>
              </div>
            )}

            {selectedDay.lastScore && (
              <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl border border-[#22C55E]/25 bg-[#22C55E]/8 p-3 text-center">
                <div>
                  <div className="font-mono-num text-base font-bold text-white">{selectedDay.lastScore.punches}</div>
                  <div className="text-[10px] uppercase text-zinc-400">Punches</div>
                </div>
                <div>
                  <div className="font-mono-num text-base font-bold text-[#4ADE80]">{selectedDay.lastScore.cleanRate}%</div>
                  <div className="text-[10px] uppercase text-zinc-400">Clean</div>
                </div>
                <div>
                  <div className="font-mono-num text-base font-bold text-[#F5B942]">{selectedDay.lastScore.formScore}</div>
                  <div className="text-[10px] uppercase text-zinc-400">Form</div>
                </div>
              </div>
            )}

            <div className="mt-4 space-y-2.5">
              {selectedDay.segments.map((seg, i) => (
                <div
                  key={seg.id}
                  className="rounded-2xl border border-white/8 bg-black/30 p-3.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                      Round {i + 1} · {seg.type}
                    </span>
                    <span className="font-mono-num text-xs text-zinc-300">
                      {seg.durationSec}s
                      {seg.restAfterSec > 0 && (
                        <span className="text-zinc-500"> / {seg.restAfterSec}s rest</span>
                      )}
                    </span>
                  </div>
                  <div className="mt-1 text-sm font-bold text-white">{seg.title}</div>
                  <div className="mt-1 text-xs text-zinc-400">{seg.coachCue}</div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {seg.focusMoves.map((m) => (
                      <span
                        key={m}
                        className="rounded-md bg-white/8 px-2 py-0.5 text-[10px] font-semibold text-zinc-200"
                      >
                        {MOVE_MAP[m]?.code} · {MOVE_MAP[m]?.name}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={() => onStartDay(selectedDay)}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#FF3B30] to-[#D9261C] py-3.5 text-sm font-extrabold uppercase tracking-wider text-white shadow-lg shadow-[#FF3B30]/30 transition hover:brightness-110 active:scale-[0.98]"
            >
              <Play className="h-4 w-4 fill-white" />
              {selectedDay.completed ? `Replay Day ${selectedDay.day}` : `Start Day ${selectedDay.day}`}
            </button>

            {/* Coach Adaptation History */}
            <div className="mt-6 border-t border-white/8 pt-5">
              <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-zinc-400">
                <Sparkles className="h-3.5 w-3.5 text-[#38BDF8]" /> Coach Adaptation Log
              </div>
              <div className="max-h-60 space-y-2.5 overflow-y-auto pr-1">
                {camp.adaptations.map((a) => (
                  <div
                    key={a.id}
                    className="rounded-xl border border-white/6 bg-white/[0.02] p-3 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white">
                        {a.afterDay === 0 ? 'Camp Created' : `After Day ${a.afterDay}`}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase">
                        {a.paceDelta === 'up' && (
                          <span className="inline-flex items-center gap-0.5 text-[#22C55E]">
                            <TrendingUp className="h-3 w-3" /> Push
                          </span>
                        )}
                        {a.paceDelta === 'down' && (
                          <span className="inline-flex items-center gap-0.5 text-[#38BDF8]">
                            <TrendingDown className="h-3 w-3" /> Deload
                          </span>
                        )}
                        {a.paceDelta === 'hold' && (
                          <span className="inline-flex items-center gap-0.5 text-[#F5B942]">
                            <ChevronRight className="h-3 w-3" /> Hold
                          </span>
                        )}
                      </span>
                    </div>
                    <p className="mt-1 leading-relaxed text-zinc-400">{a.summary}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
