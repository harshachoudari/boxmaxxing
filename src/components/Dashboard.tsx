import {
  ArrowRight,
  Award,
  Crown,
  Flame,
  MapPin,
  Play,
  Sparkles,
  Target,
  TrendingUp,
  Video,
} from 'lucide-react';
import { Coach3D } from './Coach3D';
import { getLevelFromXp, getTierForLevel } from '../data/badges';
import { buildLeaderboards } from '../data/leagues';
import {
  PACE_CONFIG,
  type AppState,
  type AppView,
  type CampDay,
} from '../types';

interface DashboardProps {
  state: AppState;
  onStartDay: (day: CampDay) => void;
  onNavigate: (view: AppView) => void;
  onOpenPro: () => void;
}

export function Dashboard({ state, onStartDay, onNavigate, onOpenPro }: DashboardProps) {
  const { profile, camp, streak, xp, sessions, personalBests } = state;
  const levelInfo = getLevelFromXp(xp);
  const tier = getTierForLevel(levelInfo.level);

  const todayMission =
    camp.days.find((d) => d.day === camp.currentDay) ??
    camp.days.find((d) => !d.completed) ??
    camp.days[camp.days.length - 1];

  const completedCount = camp.days.filter((d) => d.completed).length;
  const campPct = Math.round((completedCount / 30) * 100);
  const totalPunches = sessions.reduce((s, x) => s + x.punches, 0);
  const latestAdapt = camp.adaptations[0];

  const boards = buildLeaderboards({
    userName: profile.name,
    userCity: profile.city,
    userCountry: profile.country,
    userTier: tier.name,
    userWeeklyPunches: state.weeklyUserPunches,
    userStreak: streak,
    userFormScore: personalBests.bestFormScore,
    userAvatarColor: profile.avatarColor,
    crew: state.crew,
    cityPunchBonus: state.cityPunchBonus,
  });
  const myCityRank = boards.cityEntries.findIndex((e) => e.isUser) + 1;
  const myCityTotal = boards.cityTotals.find((c) => c.city === profile.city);
  const paceCfg = PACE_CONFIG[todayMission.recommendedPace];

  return (
    <div className="space-y-6 pb-8">
      {/* Greeting + Status Row */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#FF6B61]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#FF3B30]" />
            {camp.name} · Week {todayMission.week}
            {todayMission.isRecoveryWeek && (
              <span className="rounded-full bg-[#38BDF8]/15 px-2 py-0.5 text-[10px] text-[#38BDF8]">
                Recovery Week
              </span>
            )}
          </div>
          <h1 className="mt-1 font-display text-4xl font-extrabold uppercase leading-none text-white md:text-5xl">
            Ready to work, {profile.name}
          </h1>
        </div>

        <button
          onClick={onOpenPro}
          className="inline-flex items-center gap-2 self-start rounded-full border border-[#F5B942]/35 bg-[#F5B942]/10 px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#F5B942] transition hover:bg-[#F5B942]/20 sm:self-auto"
        >
          <Crown className="h-3.5 w-3.5" />
          {state.subscription.status === 'pro-active'
            ? `Pro · ${state.subscription.plan}`
            : 'BoxMaxxing Pro · Trial Active'}
        </button>
      </div>

      {/* Hero: Today's Mission + Live 3D Coach */}
      <div className="glass-panel relative overflow-hidden rounded-3xl border border-white/10 p-5 md:p-7">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#FF3B30]/15 blur-3xl" />

        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
          <div className="relative z-10 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#FF3B30] px-3 py-1 font-display text-xs font-extrabold uppercase tracking-wider text-white">
                Day {todayMission.day} Mission
              </span>
              <span
                className="rounded-full border px-3 py-1 text-xs font-semibold"
                style={{
                  borderColor: `${paceCfg.color}55`,
                  backgroundColor: `${paceCfg.color}18`,
                  color: paceCfg.color,
                }}
              >
                {paceCfg.label} Pace
              </span>
              <span className="rounded-full bg-white/8 px-3 py-1 text-xs font-medium text-zinc-300">
                ~{todayMission.estimatedMinutes} min · +{todayMission.xpReward} XP
              </span>
            </div>

            <h2 className="mt-4 font-display text-4xl font-extrabold uppercase leading-[0.98] text-white md:text-5xl">
              {todayMission.title}
            </h2>
            <p className="mt-2 max-w-xl text-sm text-zinc-300 md:text-base">
              {todayMission.subtitle}
            </p>

            {/* Segments chips */}
            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {todayMission.segments.map((seg, i) => (
                <div
                  key={seg.id}
                  className="rounded-2xl border border-white/8 bg-black/35 p-3"
                >
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    <span>R{i + 1} · {seg.type}</span>
                    <span className="font-mono-num text-zinc-300">{Math.round(seg.durationSec / 60 * 10) / 10}m</span>
                  </div>
                  <div className="mt-1 truncate text-xs font-semibold text-white">
                    {seg.title.replace('Technique: ', '')}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                onClick={() => onStartDay(todayMission)}
                className="inline-flex items-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#FF3B30] to-[#D9261C] px-7 py-4 text-sm font-extrabold uppercase tracking-wider text-white shadow-xl shadow-[#FF3B30]/35 transition hover:brightness-110 active:scale-[0.98]"
              >
                <Play className="h-4 w-4 fill-white" />
                Start Day {todayMission.day} Mission
              </button>
              <button
                onClick={() => onNavigate('teach')}
                className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-5 py-4 text-sm font-bold uppercase tracking-wider text-white transition hover:bg-white/10"
              >
                <Target className="h-4 w-4 text-[#38BDF8]" /> Teach Mode
              </button>
              <button
                onClick={() => onNavigate('camp')}
                className="inline-flex items-center gap-1.5 px-3 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-400 transition hover:text-white"
              >
                Full 30-Day Plan <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <Coach3D
              move={todayMission.segments[1]?.focusMoves[0] ?? 'jab'}
              stance={profile.stance}
              speed={0.95}
              cameraPreset="dynamic"
              showMuscles={false}
              className="h-[280px] w-full sm:h-[320px]"
              label="Live 3D Coach"
              sublabel="Follow every round in real time"
            />
          </div>
        </div>
      </div>

      {/* Stat Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="glass-panel rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-zinc-400">
            <span>Camp Progress</span>
            <span className="font-mono-num text-white">{completedCount}/30</span>
          </div>
          <div className="mt-2 font-display text-3xl font-extrabold text-white">{campPct}%</div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#FF3B30] to-[#F5B942] transition-all duration-500"
              style={{ width: `${Math.max(4, campPct)}%` }}
            />
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-zinc-400">
            <span>Streak</span>
            <Flame className="h-4 w-4 text-[#FF3B30]" />
          </div>
          <div className="mt-2 font-display text-3xl font-extrabold text-white">
            {streak} <span className="text-lg font-bold text-zinc-400">days</span>
          </div>
          <div className="mt-1 text-[11px] text-zinc-400">Best: {state.longestStreak} days</div>
        </div>

        <div className="glass-panel rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-zinc-400">
            <span>Tier · Lv {levelInfo.level}</span>
            <Award className="h-4 w-4" style={{ color: tier.color }} />
          </div>
          <div className="mt-2 font-display text-3xl font-extrabold" style={{ color: tier.color }}>
            {tier.name}
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full transition-all"
              style={{ width: `${xp === 0 ? 0 : Math.max(2, Math.round(levelInfo.progress * 100))}%`, backgroundColor: tier.color }}
            />
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-zinc-400">
            <span>Total Punches</span>
            <TrendingUp className="h-4 w-4 text-[#38BDF8]" />
          </div>
          <div className="mt-2 font-mono-num text-3xl font-extrabold text-white">
            {totalPunches.toLocaleString()}
          </div>
          <div className="mt-1 text-[11px] text-zinc-400">
            Best form: {personalBests.bestFormScore}/100
          </div>
        </div>
      </div>

      {/* Bottom 2-col: AI Coach Adaptation + City League Snapshot */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="glass-panel rounded-3xl p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#38BDF8]">
              <Sparkles className="h-4 w-4" /> AI Corner Adaptation
            </div>
            <span className="text-[11px] text-zinc-400">
              {latestAdapt?.afterDay === 0 ? 'Initial Plan' : `After Day ${latestAdapt?.afterDay}`}
            </span>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-zinc-200">{latestAdapt?.summary}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {latestAdapt?.changes.map((c, i) => (
              <span
                key={i}
                className="rounded-xl border border-white/8 bg-white/[0.03] px-3 py-1.5 text-xs text-zinc-300"
              >
                {c}
              </span>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap gap-3 border-t border-white/8 pt-4">
            <button
              onClick={() => onNavigate('review')}
              className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-white/[0.04] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-white/10"
            >
              <Video className="h-4 w-4 text-[#FF3B30]" /> Review Your Form (New)
            </button>
            <button
              onClick={() => onNavigate('progress')}
              className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-white/[0.04] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-zinc-300 transition hover:bg-white/10 hover:text-white"
            >
              Personal Bests &amp; Badges <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="glass-panel flex flex-col justify-between rounded-3xl p-5 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#F5B942]">
                <MapPin className="h-4 w-4" /> {profile.city} League
              </div>
              <span className="rounded-full bg-[#F5B942]/15 px-2.5 py-0.5 font-mono-num text-xs font-bold text-[#F5B942]">
                #{myCityRank} Local
              </span>
            </div>

            <div className="mt-3">
              <div className="text-xs text-zinc-400">City Weekly Total Punches</div>
              <div className="font-mono-num text-3xl font-extrabold text-white">
                {(myCityTotal?.weeklyPunches ?? 0).toLocaleString()}
              </div>
              <div className="mt-1 text-xs text-zinc-400">
                Your punches this week:{' '}
                <span className="font-mono-num font-semibold text-white">
                  {state.weeklyUserPunches.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              {boards.cityEntries.slice(0, 3).map((entry, idx) => (
                <div
                  key={entry.id}
                  className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs ${
                    entry.isUser ? 'border border-[#FF3B30]/40 bg-[#FF3B30]/12' : 'bg-white/[0.03]'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono-num w-4 font-bold text-zinc-400">{idx + 1}</span>
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: entry.avatarColor }}
                    />
                    <span className="font-semibold text-white">{entry.name}</span>
                  </div>
                  <span className="font-mono-num text-zinc-300">
                    {entry.weeklyPunches.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={() => onNavigate('leagues')}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#F5B942]/30 bg-[#F5B942]/10 py-2.5 text-xs font-bold uppercase tracking-wider text-[#F5B942] transition hover:bg-[#F5B942]/20"
          >
            Climb {profile.city} Leaderboard <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
