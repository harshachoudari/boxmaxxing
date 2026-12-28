import {
  Award,
  Bell,
  Calendar,
  Crosshair,
  Crown,
  Eye,
  Flame,
  Lock,
  Sparkles,
  Swords,
  Target,
  Trophy,
  Users,
  Video,
  Zap,
} from 'lucide-react';
import { BADGES, TIERS, getLevelFromXp, getTierForLevel } from '../data/badges';
import type { AppState } from '../types';

interface ProgressViewProps {
  state: AppState;
}

const BADGE_ICONS: Record<string, typeof Award> = {
  bell: Bell,
  calendar: Calendar,
  trophy: Trophy,
  flame: Flame,
  zap: Zap,
  crown: Crown,
  target: Target,
  swords: Swords,
  award: Award,
  crosshair: Crosshair,
  sparkles: Sparkles,
  eye: Eye,
  video: Video,
  users: Users,
};

const RARITY_STYLES: Record<string, string> = {
  common: 'border-white/12 bg-white/[0.03] text-zinc-300',
  rare: 'border-[#38BDF8]/35 bg-[#38BDF8]/10 text-[#38BDF8]',
  epic: 'border-[#FF3B30]/40 bg-[#FF3B30]/12 text-[#FF6B61]',
  gold: 'border-[#F5B942]/45 bg-[#F5B942]/12 text-[#F5B942]',
};

export function ProgressView({ state }: ProgressViewProps) {
  const { sessions, personalBests, streak, xp, unlockedBadgeIds, masteredMoves } = state;
  const levelInfo = getLevelFromXp(xp);
  const tier = getTierForLevel(levelInfo.level);
  const totalPunches = sessions.reduce((s, x) => s + x.punches, 0);

  // Metric lookup for live badge progress bars
  const metricValues = {
    workouts: sessions.length,
    punches: totalPunches,
    streak: Math.max(streak, state.longestStreak),
    cleanRate: personalBests.highestCleanRate,
    formScore: personalBests.bestFormScore,
    teachMastered: masteredMoves.length,
    reviews: state.reviews.length,
    campsGraduated: personalBests.campsGraduated,
    crewJoined: state.crew ? 1 : 0,
  };

  // Last 30 days heatmap
  const trainedDates = new Set(sessions.map((s) => s.date.slice(0, 10)));
  const heatmapDays = Array.from({ length: 30 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (29 - i));
    const key = d.toISOString().slice(0, 10);
    return { key, day: d.getDate(), active: trainedDates.has(key) };
  });

  // Simple SVG polyline for last 10 sessions
  const recent = [...sessions].slice(-10);
  const chartMaxPunches = Math.max(100, ...recent.map((s) => s.punches));

  return (
    <div className="space-y-6 pb-8">
      <div>
        <div className="text-xs font-bold uppercase tracking-[0.18em] text-[#F5B942]">
          Real Progression, Earned
        </div>
        <h1 className="mt-1 font-display text-4xl font-extrabold uppercase text-white md:text-5xl">
          Stats, Tiers &amp; Badges
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          Every XP point, streak, personal best, and badge is tied directly to rounds you actually worked.
        </p>
      </div>

      {/* Tier Ladder Hero */}
      <div className="glass-panel rounded-3xl p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-zinc-400">
              Current Fighter Tier
            </div>
            <div className="mt-1 flex items-baseline gap-3">
              <span
                className="font-display text-5xl font-extrabold uppercase"
                style={{ color: tier.color }}
              >
                {tier.name}
              </span>
              <span className="font-mono-num text-lg font-bold text-white">
                Level {levelInfo.level}
              </span>
            </div>
            <div className="mt-1 text-xs text-zinc-400">
              {levelInfo.currentXpInLevel.toLocaleString()} / {levelInfo.xpNeededForNext.toLocaleString()} XP to Level {levelInfo.level + 1} · Total {xp.toLocaleString()} XP
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {TIERS.map((t) => {
              const reached = levelInfo.level >= t.minLevel;
              return (
                <div
                  key={t.name}
                  className={`rounded-xl border px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider ${
                    t.name === tier.name
                      ? 'bg-white/12 text-white'
                      : reached
                        ? 'border-white/12 bg-white/[0.04] text-zinc-300'
                        : 'border-white/6 bg-black/30 text-zinc-600'
                  }`}
                  style={{ borderColor: t.name === tier.name ? t.color : undefined }}
                >
                  {t.name}
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-5 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{
              width: `${xp === 0 ? 0 : Math.max(2, Math.round(levelInfo.progress * 100))}%`,
              background: `linear-gradient(90deg, ${tier.color}, #F5B942)`,
            }}
          />
        </div>
      </div>

      {/* Personal Bests */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'Most Punches', value: personalBests.mostPunchesSession.toLocaleString(), sub: '1 session' },
          { label: 'Clean Rate', value: `${personalBests.highestCleanRate}%`, sub: 'Best round' },
          { label: 'Form Score', value: `${personalBests.bestFormScore}`, sub: 'Out of 100' },
          { label: 'Best Streak', value: `${state.longestStreak}d`, sub: 'Consecutive' },
          { label: 'Peak PPM', value: `${personalBests.fastestPpm}`, sub: 'Punches / min' },
          { label: 'Camps Done', value: `${personalBests.campsGraduated}`, sub: '30-day camps' },
        ].map((pb) => (
          <div key={pb.label} className="glass-panel rounded-2xl p-4">
            <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">{pb.label}</div>
            <div className="font-mono-num mt-1 text-2xl font-extrabold text-white">{pb.value}</div>
            <div className="mt-0.5 text-[10px] text-zinc-500">{pb.sub}</div>
          </div>
        ))}
      </div>

      {/* Activity Heatmap & Trend Chart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="glass-panel rounded-3xl p-5 lg:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-zinc-300">
              <Flame className="h-4 w-4 text-[#FF3B30]" /> 30-Day Consistency
            </div>
            <span className="font-mono-num text-xs font-bold text-[#F5B942]">
              {streak}d streak
            </span>
          </div>
          <div className="grid grid-cols-10 gap-2">
            {heatmapDays.map((h) => (
              <div
                key={h.key}
                title={h.key}
                className={`flex aspect-square items-center justify-center rounded-lg font-mono-num text-[10px] font-bold ${
                  h.active
                    ? 'bg-gradient-to-br from-[#FF3B30] to-[#F5B942] text-black shadow shadow-[#FF3B30]/30'
                    : 'bg-white/[0.05] text-zinc-600'
                }`}
              >
                {h.day}
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-zinc-400">
            Total logged sessions: <strong className="text-white">{sessions.length}</strong> · Total punches:{' '}
            <strong className="text-white">{totalPunches.toLocaleString()}</strong>
          </p>
        </div>

        <div className="glass-panel rounded-3xl p-5 lg:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <div className="text-xs font-bold uppercase tracking-widest text-zinc-300">
              Punches &amp; Form Trend (Last 10 Sessions)
            </div>
          </div>

          {recent.length === 0 ? (
            <div className="flex h-44 flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 text-center">
              <p className="text-sm font-semibold text-zinc-300">Complete your first workout</p>
              <p className="mt-1 text-xs text-zinc-500">
                Your real punches per session, clean punch rate, and form scores plot right here.
              </p>
            </div>
          ) : (
            <div className="flex h-48 items-end gap-2.5 pt-4">
              {recent.map((s) => {
                const heightPct = Math.max(16, Math.round((s.punches / chartMaxPunches) * 100));
                return (
                  <div key={s.id} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                    <span className="font-mono-num text-[10px] font-bold text-zinc-200">
                      {s.punches}
                    </span>
                    <div className="flex w-full max-w-[44px] flex-1 items-end">
                      <div
                        className="w-full rounded-t-xl bg-gradient-to-t from-[#FF3B30] to-[#F5B942] shadow-lg shadow-[#FF3B30]/20 transition-all"
                        style={{ height: `${heightPct}%` }}
                        title={`${s.title} — Form ${s.formScore}, Clean ${s.cleanPunchRate}%`}
                      />
                    </div>
                    <span className="font-mono-num text-[9px] text-zinc-400">
                      {s.formScore}F
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Earned Badges Gallery */}
      <div className="glass-panel rounded-3xl p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-2xl font-extrabold uppercase text-white">
            Badges ({unlockedBadgeIds.length} / {BADGES.length})
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {BADGES.map((b) => {
            const unlocked = unlockedBadgeIds.includes(b.id);
            const curVal = metricValues[b.metric];
            const pct = Math.min(100, Math.round((curVal / b.target) * 100));
            const Icon = BADGE_ICONS[b.icon] ?? Award;

            return (
              <div
                key={b.id}
                className={`rounded-2xl border p-4 transition ${
                  unlocked ? RARITY_STYLES[b.rarity] : 'border-white/6 bg-black/30 opacity-65'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                      unlocked ? 'bg-black/35' : 'bg-white/5 text-zinc-500'
                    }`}
                  >
                    {unlocked ? <Icon className="h-5 w-5" /> : <Lock className="h-4 w-4" />}
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider opacity-75">
                    {b.rarity}
                  </span>
                </div>
                <div className="mt-3 font-bold text-white">{b.name}</div>
                <div className="mt-0.5 text-xs text-zinc-400">{b.description}</div>

                <div className="mt-3">
                  <div className="mb-1 flex justify-between font-mono-num text-[10px] text-zinc-400">
                    <span>{Math.min(curVal, b.target)} / {b.target}</span>
                    <span>{pct}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className={`h-full rounded-full ${unlocked ? 'bg-[#22C55E]' : 'bg-white/30'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
