import { useState } from 'react';
import {
  Check,
  Copy,
  Flame,
  Globe,
  MapPin,
  Plus,
  TrendingDown,
  TrendingUp,
  Trophy,
  UserPlus,
  Users,
} from 'lucide-react';
import { getLevelFromXp, getTierForLevel } from '../data/badges';
import { buildLeaderboards } from '../data/leagues';
import type { AppState, LeagueEntry } from '../types';

interface LeaguesViewProps {
  state: AppState;
  onCreateCrew: (name: string) => void;
  onJoinCrewByCode: (code: string) => void;
}

export function LeaguesView({ state, onCreateCrew, onJoinCrewByCode }: LeaguesViewProps) {
  const [tab, setTab] = useState<'city' | 'friends' | 'world' | 'crew'>('city');
  const [newCrewName, setNewCrewName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [copied, setCopied] = useState(false);

  const levelInfo = getLevelFromXp(state.xp);
  const tier = getTierForLevel(levelInfo.level);

  const { cityEntries, friendEntries, worldEntries, cityTotals } = buildLeaderboards({
    userName: state.profile.name,
    userCity: state.profile.city,
    userCountry: state.profile.country,
    userTier: tier.name,
    userWeeklyPunches: state.weeklyUserPunches,
    userStreak: state.streak,
    userFormScore: state.personalBests.bestFormScore,
    userAvatarColor: state.profile.avatarColor,
    crew: state.crew,
    cityPunchBonus: state.cityPunchBonus,
  });

  const userCityRank = cityTotals.findIndex((c) => c.city === state.profile.city) + 1;
  const userCityTotal = cityTotals.find((c) => c.city === state.profile.city);

  const activeRows: LeagueEntry[] =
    tab === 'city'
      ? cityEntries
      : tab === 'friends'
        ? friendEntries
        : tab === 'world'
          ? worldEntries
          : [];

  const inviteUrl = state.crew
    ? `${window.location.origin}${window.location.pathname}?invite=${encodeURIComponent(state.crew.code)}&crew=${encodeURIComponent(state.crew.name)}`
    : '';

  const copyInvite = async () => {
    if (!inviteUrl) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="text-xs font-bold uppercase tracking-[0.18em] text-[#F5B942]">
            Weekly Battles · Resets Sunday 23:59
          </div>
          <h1 className="mt-1 font-display text-4xl font-extrabold uppercase text-white md:text-5xl">
            {state.profile.city} League
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Every punch you log counts toward your city’s global total. Build a crew and own the week.
          </p>
        </div>

        <div className="glass-panel flex items-center gap-3 rounded-2xl px-4 py-2.5">
          <MapPin className="h-4 w-4 text-[#FF3B30]" />
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              {state.profile.city} Global Rank
            </div>
            <div className="font-mono-num text-sm font-extrabold text-white">
              #{userCityRank} · {(userCityTotal?.weeklyPunches ?? 0).toLocaleString()} punches
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'city' as const, label: state.profile.city, icon: MapPin },
          { id: 'friends' as const, label: 'Friends', icon: UserPlus },
          { id: 'world' as const, label: 'World', icon: Globe },
          { id: 'crew' as const, label: state.crew ? `Crew: ${state.crew.name}` : 'My Crew', icon: Users },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition ${
                active
                  ? 'border-[#FF3B30] bg-[#FF3B30] text-white shadow-lg shadow-[#FF3B30]/25'
                  : 'border-white/10 bg-white/[0.03] text-zinc-300 hover:bg-white/[0.07]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Main Leaderboard Column */}
        <div className="xl:col-span-8">
          {tab !== 'crew' ? (
            <div className="glass-panel overflow-hidden rounded-3xl">
              <div className="flex items-center justify-between border-b border-white/8 px-5 py-4">
                <div className="font-display text-2xl font-extrabold uppercase text-white">
                  {tab === 'city'
                    ? `${state.profile.city} Weekly Standings`
                    : tab === 'friends'
                      ? 'Friends Head-to-Head'
                      : 'Global Top Fighters'}
                </div>
                <span className="font-mono-num text-xs text-zinc-400">
                  Your week: <strong className="text-white">{state.weeklyUserPunches.toLocaleString()}</strong>
                </span>
              </div>

              <div className="divide-y divide-white/6">
                {activeRows.map((entry, idx) => {
                  const rank = idx + 1;
                  return (
                    <div
                      key={entry.id}
                      className={`flex items-center justify-between gap-3 px-5 py-3.5 transition ${
                        entry.isUser ? 'bg-[#FF3B30]/12' : 'hover:bg-white/[0.02]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <div
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl font-mono-num text-xs font-extrabold ${
                            rank === 1
                              ? 'bg-[#F5B942] text-black'
                              : rank === 2
                                ? 'bg-zinc-300 text-black'
                                : rank === 3
                                  ? 'bg-amber-700 text-white'
                                  : 'bg-white/6 text-zinc-400'
                          }`}
                        >
                          {rank}
                        </div>
                        <div
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display text-sm font-extrabold text-white"
                          style={{ backgroundColor: entry.avatarColor }}
                        >
                          {entry.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm font-bold text-white">{entry.name}</span>
                            <span className="hidden rounded-md bg-white/8 px-2 py-0.5 text-[10px] font-bold uppercase text-zinc-300 sm:inline">
                              {entry.tier}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 text-[11px] text-zinc-400">
                            <span>{entry.city}</span>
                            <span className="inline-flex items-center gap-0.5">
                              <Flame className="h-3 w-3 text-[#FF3B30]" /> {entry.streak}d
                            </span>
                            <span>Form {entry.formScore}</span>
                          </div>
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="font-mono-num text-base font-extrabold text-white">
                          {entry.weeklyPunches.toLocaleString()}
                        </div>
                        <div className="inline-flex items-center justify-end gap-0.5 text-[10px] font-semibold">
                          {entry.delta > 0 ? (
                            <span className="inline-flex items-center gap-0.5 text-[#4ADE80]">
                              <TrendingUp className="h-3 w-3" /> +{entry.delta}
                            </span>
                          ) : entry.delta < 0 ? (
                            <span className="inline-flex items-center gap-0.5 text-[#FF6B61]">
                              <TrendingDown className="h-3 w-3" /> {entry.delta}
                            </span>
                          ) : (
                            <span className="text-zinc-500">—</span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="glass-panel rounded-3xl p-6">
              {!state.crew ? (
                <div className="space-y-6">
                  <div>
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FF3B30]/15 text-[#FF3B30]">
                      <Users className="h-6 w-6" />
                    </div>
                    <h2 className="mt-3 font-display text-3xl font-extrabold uppercase text-white">
                      Build Your Fight Crew
                    </h2>
                    <p className="mt-1 text-sm text-zinc-400">
                      Create a crew, invite friends with one link, and battle all week for bragging rights.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
                      <div className="text-xs font-bold uppercase tracking-wider text-white">
                        Create a New Crew
                      </div>
                      <input
                        type="text"
                        value={newCrewName}
                        onChange={(e) => setNewCrewName(e.target.value)}
                        placeholder="e.g. Midnight Southpaws"
                        className="mt-3 w-full rounded-xl border border-white/12 bg-black/50 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#FF3B30]"
                      />
                      <button
                        onClick={() => {
                          if (newCrewName.trim()) {
                            onCreateCrew(newCrewName.trim());
                            setNewCrewName('');
                          }
                        }}
                        className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FF3B30] to-[#D9261C] py-2.5 text-xs font-extrabold uppercase tracking-wider text-white"
                      >
                        <Plus className="h-4 w-4" /> Create Crew
                      </button>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
                      <div className="text-xs font-bold uppercase tracking-wider text-white">
                        Join via Invite Code
                      </div>
                      <input
                        type="text"
                        value={joinCode}
                        onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                        placeholder="e.g. APEX-4821"
                        className="mt-3 w-full rounded-xl border border-white/12 bg-black/50 px-3.5 py-2.5 font-mono-num text-sm uppercase text-white outline-none focus:border-[#38BDF8]"
                      />
                      <button
                        onClick={() => {
                          if (joinCode.trim()) {
                            onJoinCrewByCode(joinCode.trim());
                            setJoinCode('');
                          }
                        }}
                        className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#38BDF8]/40 bg-[#38BDF8]/15 py-2.5 text-xs font-extrabold uppercase tracking-wider text-[#38BDF8]"
                      >
                        <UserPlus className="h-4 w-4" /> Join Crew
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="text-xs font-bold uppercase tracking-widest text-[#F5B942]">
                        Crew Code: <span className="font-mono-num">{state.crew.code}</span>
                      </div>
                      <h2 className="font-display text-4xl font-extrabold uppercase text-white">
                        {state.crew.name}
                      </h2>
                      <div className="text-xs text-zinc-400">
                        {state.crew.members.length} members · Home base: {state.crew.city}
                      </div>
                    </div>

                    <button
                      onClick={copyInvite}
                      className="inline-flex items-center gap-2 rounded-2xl border border-[#F5B942]/40 bg-[#F5B942]/15 px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-[#F5B942] transition hover:bg-[#F5B942]/25"
                    >
                      {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      {copied ? 'Invite Link Copied!' : 'Copy One-Click Invite Link'}
                    </button>
                  </div>

                  <div className="rounded-xl border border-white/8 bg-black/40 p-3 font-mono-num text-[11px] text-zinc-400 break-all">
                    {inviteUrl}
                  </div>

                  <div className="divide-y divide-white/8 rounded-2xl border border-white/8 bg-white/[0.02]">
                    {[...state.crew.members]
                      .map((m) =>
                        m.isUser
                          ? { ...m, weeklyPunches: state.weeklyUserPunches, streak: state.streak }
                          : m
                      )
                      .sort((a, b) => b.weeklyPunches - a.weeklyPunches)
                      .map((m, i) => (
                        <div key={m.id} className="flex items-center justify-between px-4 py-3">
                          <div className="flex items-center gap-3">
                            <span className="font-mono-num w-5 text-xs font-bold text-zinc-400">
                              #{i + 1}
                            </span>
                            <div
                              className="flex h-8 w-8 items-center justify-center rounded-full font-display text-xs font-bold text-white"
                              style={{ backgroundColor: m.avatarColor }}
                            >
                              {m.name.slice(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <div className="text-sm font-bold text-white">{m.name}</div>
                              <div className="text-[11px] text-zinc-400">
                                {m.city} · {m.streak}d streak
                              </div>
                            </div>
                          </div>
                          <div className="font-mono-num text-sm font-extrabold text-white">
                            {m.weeklyPunches.toLocaleString()}
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Global City Punch Totals */}
        <div className="xl:col-span-4">
          <div className="glass-panel rounded-3xl p-5">
            <div className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#F5B942]">
              <Trophy className="h-4 w-4" /> City vs City Totals
            </div>

            <div className="space-y-3">
              {cityTotals.slice(0, 7).map((c, idx) => {
                const max = cityTotals[0]?.weeklyPunches ?? 1;
                const pct = Math.round((c.weeklyPunches / max) * 100);
                const isMine = c.city === state.profile.city;
                return (
                  <div
                    key={c.city}
                    className={`rounded-2xl border p-3 ${
                      isMine ? 'border-[#FF3B30]/40 bg-[#FF3B30]/10' : 'border-white/6 bg-white/[0.02]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-white">
                        {idx + 1}. {c.city}{' '}
                        {isMine && <span className="text-[10px] text-[#FF6B61]">(Yours)</span>}
                      </span>
                      <span className="font-mono-num font-bold text-zinc-200">
                        {c.weeklyPunches.toLocaleString()}
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${pct}%`,
                          background: isMine
                            ? 'linear-gradient(90deg, #FF3B30, #F5B942)'
                            : 'rgba(255,255,255,0.35)',
                        }}
                      />
                    </div>
                    <div className="mt-1 text-[10px] text-zinc-500">
                      {c.activeBoxers.toLocaleString()} active fighters
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
