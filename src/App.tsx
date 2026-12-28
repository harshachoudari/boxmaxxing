import { useEffect, useState } from 'react';
import {
  Award,
  CalendarDays,
  Crown,
  Flame,
  Home,
  Play,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
  Video,
} from 'lucide-react';
import { CampView } from './components/CampView';
import { Dashboard } from './components/Dashboard';
import { FormReviewView } from './components/FormReviewView';
import { LeaguesView } from './components/LeaguesView';
import { Onboarding } from './components/Onboarding';
import { ProgressView } from './components/ProgressView';
import { SubscriptionModal } from './components/SubscriptionModal';
import { TeachModeView } from './components/TeachModeView';
import { WorkoutPlayer, type CompletedSessionPayload } from './components/WorkoutPlayer';
import { BADGES, getLevelFromXp, getTierForLevel } from './data/badges';
import { adaptCampAfterSession, generateFightCamp } from './data/campEngine';
import { createCrew } from './data/leagues';
import {
  applyXp,
  computeUpdatedPersonalBests,
  evaluateBadges,
  loadState,
  saveState,
  updateStreak,
} from './utils/storage';
import type {
  AppState,
  AppView,
  CampDay,
  CoachNote,
  ExperienceLevel,
  FormReviewRecord,
  MoveId,
  PaceLevel,
  Stance,
  TrainingGoal,
} from './types';

const NAV_ITEMS: Array<{ id: AppView; label: string; icon: typeof Home; badge?: string }> = [
  { id: 'home', label: 'Corner', icon: Home },
  { id: 'camp', label: '30-Day Camp', icon: CalendarDays },
  { id: 'teach', label: 'Teach Mode', icon: Target },
  { id: 'review', label: 'Form Review', icon: Video, badge: 'NEW' },
  { id: 'leagues', label: 'Leagues', icon: Trophy },
  { id: 'progress', label: 'Progress', icon: Award },
];

export function App() {
  const [state, setState] = useState<AppState>(() => {
    const base = loadState();
    const params = new URLSearchParams(window.location.search);
    const inviteCode = params.get('invite');
    const crewName = params.get('crew');
    if (inviteCode && (!base.crew || base.crew.code !== inviteCode)) {
      const joined = createCrew({
        name: crewName || `Crew ${inviteCode}`,
        city: base.profile.city,
        userName: base.profile.name,
        userWeeklyPunches: base.weeklyUserPunches,
        userStreak: base.streak,
        userAvatarColor: base.profile.avatarColor,
        existingCode: inviteCode,
      });
      const next: AppState = { ...base, crew: joined };
      const unlocked = evaluateBadges(next);
      return unlocked.length
        ? { ...next, unlockedBadgeIds: [...next.unlockedBadgeIds, ...unlocked] }
        : next;
    }
    return base;
  });
  const [view, setView] = useState<AppView>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('invite') ? 'leagues' : 'home';
  });
  const [activeWorkoutDay, setActiveWorkoutDay] = useState<CampDay | null>(null);
  const [showProModal, setShowProModal] = useState(false);
  const [showRebuildConfirm, setShowRebuildConfirm] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3400);
  };

  // Persist state (raw video URLs stripped inside saveState)
  useEffect(() => {
    saveState(state);
  }, [state]);

  // Clear ?invite query string cleanly after initial crew join
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('invite')) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  const handleOnboardingComplete = (config: {
    name: string;
    city: string;
    country: string;
    stance: Stance;
    goal: TrainingGoal;
    experience: ExperienceLevel;
    daysPerWeek: number;
    preferredPace: PaceLevel;
  }) => {
    setState((prev) => {
      const campNumber = prev.profile.onboarded ? prev.camp.campNumber + 1 : 1;
      const newCamp = generateFightCamp({
        goal: config.goal,
        experience: config.experience,
        daysPerWeek: config.daysPerWeek,
        preferredPace: config.preferredPace,
        campNumber,
      });
      return {
        ...prev,
        profile: {
          ...prev.profile,
          ...config,
          onboarded: true,
        },
        camp: newCamp,
      };
    });
    setShowRebuildConfirm(false);
    setView('home');
    showToast(`30-day fight camp built for ${config.name}!`);
  };

  const handleCompleteWorkout = (payload: CompletedSessionPayload) => {
    const todayIso = new Date().toISOString().slice(0, 10);
    const prevCamp = state.camp;
    const baseXp =
      payload.campDay
        ? (prevCamp.days.find((d) => d.day === payload.campDay)?.xpReward ?? 150)
        : 130;
    const xpEarned = Math.round(baseXp + payload.punches * 0.45);
    const xpResult = applyXp(state.xp, xpEarned);
    const newStreak = updateStreak(state.lastTrainedDate, state.streak);
    const longestStreak = Math.max(state.longestStreak, newStreak);

    const { camp: nextCamp, adaptation } = payload.campDay
      ? adaptCampAfterSession(prevCamp, payload.campDay, {
          punches: payload.punches,
          cleanRate: payload.cleanRate,
          formScore: payload.formScore,
          rpe: payload.rpe,
          recovery: payload.recovery,
          feedbackNote: payload.feedbackNote,
        })
      : { camp: prevCamp, adaptation: undefined };

    const campsGraduated =
      state.personalBests.campsGraduated +
      (nextCamp.graduated && !prevCamp.graduated ? 1 : 0);

    const nextBests = computeUpdatedPersonalBests(
      state.personalBests,
      {
        punches: payload.punches,
        cleanRate: payload.cleanRate,
        formScore: payload.formScore,
        durationSec: payload.durationSec,
      },
      newStreak,
      campsGraduated
    );

    const newSession = {
      id: `sess-${Date.now()}`,
      date: new Date().toISOString(),
      campDay: payload.campDay,
      title: payload.title,
      durationSec: payload.durationSec,
      punches: payload.punches,
      cleanPunchRate: payload.cleanRate,
      formScore: payload.formScore,
      pace: payload.pace,
      rpe: payload.rpe,
      recovery: payload.recovery,
      xpEarned,
      caloriesEst: Math.round(payload.durationSec * 0.22 + payload.punches * 0.08),
      feedbackNote: payload.feedbackNote,
    };

    const draftState: AppState = {
      ...state,
      camp: nextCamp,
      sessions: [...state.sessions, newSession],
      xp: xpResult.xp,
      level: xpResult.level,
      streak: newStreak,
      longestStreak,
      lastTrainedDate: todayIso,
      personalBests: nextBests,
      weeklyUserPunches: state.weeklyUserPunches + payload.punches,
    };

    const newlyUnlockedIds = evaluateBadges(draftState);
    const newlyUnlockedNames = newlyUnlockedIds.map(
      (id) => BADGES.find((b) => b.id === id)?.name ?? id
    );

    setState({
      ...draftState,
      unlockedBadgeIds: [...draftState.unlockedBadgeIds, ...newlyUnlockedIds],
    });

    return {
      xpEarned,
      leveledUp: xpResult.leveledUp,
      newLevel: xpResult.level,
      adaptation,
      newBadges: newlyUnlockedNames,
    };
  };

  const handleMasterMove = (moveId: Exclude<MoveId, 'idle'>) => {
    setState((prev) => {
      if (prev.masteredMoves.includes(moveId)) return prev;
      const xpRes = applyXp(prev.xp, 40);
      const draft: AppState = {
        ...prev,
        masteredMoves: [...prev.masteredMoves, moveId],
        xp: xpRes.xp,
        level: xpRes.level,
      };
      const unlocked = evaluateBadges(draft);
      return { ...draft, unlockedBadgeIds: [...draft.unlockedBadgeIds, ...unlocked] };
    });
    showToast('Technique mastered! +40 XP');
  };

  const handleSaveReview = (review: FormReviewRecord) => {
    setState((prev) => {
      const xpRes = applyXp(prev.xp, 65);
      const bestForm = Math.max(prev.personalBests.bestFormScore, review.formScore);
      const draft: AppState = {
        ...prev,
        reviews: [review, ...prev.reviews],
        xp: xpRes.xp,
        level: xpRes.level,
        personalBests: { ...prev.personalBests, bestFormScore: bestForm },
      };
      const unlocked = evaluateBadges(draft);
      return { ...draft, unlockedBadgeIds: [...draft.unlockedBadgeIds, ...unlocked] };
    });
    showToast('Form analysis saved locally (+65 XP)! Video stays on device.');
  };

  const handleAddNote = (reviewId: string, note: CoachNote) => {
    setState((prev) => ({
      ...prev,
      reviews: prev.reviews.map((r) =>
        r.id === reviewId ? { ...r, notes: [...r.notes, note] } : r
      ),
    }));
    showToast('Coach note pinned to timestamp.');
  };

  const handleCreateCrew = (name: string) => {
    const crew = createCrew({
      name,
      city: state.profile.city,
      userName: state.profile.name,
      userWeeklyPunches: state.weeklyUserPunches,
      userStreak: state.streak,
      userAvatarColor: state.profile.avatarColor,
    });
    setState((prev) => {
      const draft: AppState = { ...prev, crew };
      const unlocked = evaluateBadges(draft);
      return { ...draft, unlockedBadgeIds: [...draft.unlockedBadgeIds, ...unlocked] };
    });
    showToast(`Crew "${crew.name}" created! Share your invite link.`);
  };

  const handleJoinCrewByCode = (code: string) => {
    const crew = createCrew({
      name: `Squad ${code.split('-')[0]}`,
      city: state.profile.city,
      userName: state.profile.name,
      userWeeklyPunches: state.weeklyUserPunches,
      userStreak: state.streak,
      userAvatarColor: state.profile.avatarColor,
      existingCode: code,
    });
    setState((prev) => {
      const draft: AppState = { ...prev, crew };
      const unlocked = evaluateBadges(draft);
      return { ...draft, unlockedBadgeIds: [...draft.unlockedBadgeIds, ...unlocked] };
    });
    showToast(`Joined crew via code ${code}!`);
  };

  const handleStartToday = () => {
    const today =
      state.camp.days.find((d) => d.day === state.camp.currentDay) ?? state.camp.days[0];
    setActiveWorkoutDay(today);
  };

  if (!state.profile.onboarded || showRebuildConfirm) {
    return (
      <Onboarding
        initialName={state.profile.name}
        initialCity={state.profile.city}
        onComplete={handleOnboardingComplete}
      />
    );
  }

  const levelInfo = getLevelFromXp(state.xp);
  const tier = getTierForLevel(levelInfo.level);

  return (
    <div className="ring-glow flex min-h-screen w-full text-[#F4F4F6]">
      {/* Desktop Obsidian Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col justify-between overflow-y-auto border-r border-white/8 bg-[#0c0d13]/95 p-4 lg:flex">
        <div>
          {/* Brand */}
          <button
            onClick={() => setView('home')}
            className="mb-6 flex w-full items-center gap-3 rounded-2xl px-2 py-1 text-left"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#FF3B30] to-[#B91C1C] shadow-lg shadow-[#FF3B30]/30">
              <span className="font-display text-xl font-extrabold text-white">BM</span>
            </div>
            <div>
              <div className="font-display text-2xl font-extrabold uppercase leading-none text-white">
                Box<span className="text-[#FF3B30]">Maxxing</span>
              </div>
              <div className="text-[10px] font-medium uppercase tracking-[0.16em] text-zinc-500">
                AI Boxing Coach
              </div>
            </div>
          </button>

          {/* Quick Train CTA */}
          <button
            onClick={handleStartToday}
            className="mb-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#FF3B30] to-[#D9261C] py-3 text-xs font-extrabold uppercase tracking-wider text-white shadow-lg shadow-[#FF3B30]/25 transition hover:brightness-110"
          >
            <Play className="h-3.5 w-3.5 fill-white" /> Train Day {state.camp.currentDay}
          </button>

          {/* Nav Links */}
          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setView(item.id)}
                  className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                    active
                      ? 'bg-white/10 text-white shadow-inner'
                      : 'text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className={`h-4 w-4 ${active ? 'text-[#FF3B30]' : ''}`} />
                    {item.label}
                  </span>
                  {item.badge && (
                    <span className="rounded bg-[#FF3B30] px-1.5 py-0.5 text-[9px] font-extrabold text-white">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Fighter Mini-Card & Pro Button */}
        <div className="space-y-3">
          <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div
                  className="flex h-9 w-9 items-center justify-center rounded-full font-display text-sm font-extrabold text-white"
                  style={{ backgroundColor: state.profile.avatarColor }}
                >
                  {state.profile.name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="text-xs font-bold text-white">{state.profile.name}</div>
                  <div className="text-[10px] font-semibold uppercase" style={{ color: tier.color }}>
                    {tier.name} · Lv {levelInfo.level}
                  </div>
                </div>
              </div>
              <div className="inline-flex items-center gap-1 text-xs font-bold text-[#FF6B61]">
                <Flame className="h-3.5 w-3.5" /> {state.streak}
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between text-[10px] text-zinc-400">
              <span>{state.profile.city}</span>
              <button
                onClick={() =>
                  setState((prev) => ({
                    ...prev,
                    profile: {
                      ...prev.profile,
                      stance: prev.profile.stance === 'orthodox' ? 'southpaw' : 'orthodox',
                    },
                  }))
                }
                className="inline-flex items-center gap-1 font-semibold uppercase text-[#38BDF8] hover:underline"
              >
                <RotateCcw className="h-2.5 w-2.5" /> {state.profile.stance}
              </button>
            </div>
          </div>

          <button
            onClick={() => setShowProModal(true)}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#F5B942]/35 bg-[#F5B942]/10 py-2.5 text-xs font-bold uppercase tracking-wider text-[#F5B942] transition hover:bg-[#F5B942]/20"
          >
            <Crown className="h-3.5 w-3.5" /> BoxMaxxing Pro
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/8 bg-[#0c0d13]/92 px-4 py-3 backdrop-blur-md lg:hidden">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FF3B30] font-display text-base font-extrabold text-white">
              BM
            </div>
            <span className="font-display text-xl font-extrabold uppercase text-white">
              Box<span className="text-[#FF3B30]">Maxxing</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/6 px-2.5 py-1 font-mono-num text-xs font-bold text-[#FF6B61]">
              <Flame className="h-3.5 w-3.5" /> {state.streak}
            </span>
            <button
              onClick={() => setShowProModal(true)}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#F5B942]/40 bg-[#F5B942]/12 text-[#F5B942]"
              aria-label="BoxMaxxing Pro plans"
            >
              <Crown className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-5 pb-24 md:px-8 md:pt-7 lg:pb-8">
          {view === 'home' && (
            <Dashboard
              state={state}
              onStartDay={(d) => setActiveWorkoutDay(d)}
              onNavigate={setView}
              onOpenPro={() => setShowProModal(true)}
            />
          )}
          {view === 'camp' && (
            <CampView
              camp={state.camp}
              onStartDay={(d) => setActiveWorkoutDay(d)}
              onRebuildCamp={() => setShowRebuildConfirm(true)}
            />
          )}
          {view === 'teach' && (
            <TeachModeView
              level={levelInfo.level}
              stance={state.profile.stance}
              masteredMoves={state.masteredMoves}
              onToggleStance={(stance) =>
                setState((prev) => ({ ...prev, profile: { ...prev.profile, stance } }))
              }
              onMasterMove={handleMasterMove}
            />
          )}
          {view === 'review' && (
            <FormReviewView
              reviews={state.reviews}
              personalBests={state.personalBests}
              stance={state.profile.stance}
              onSaveReview={handleSaveReview}
              onDeleteReview={(id) =>
                setState((prev) => ({ ...prev, reviews: prev.reviews.filter((r) => r.id !== id) }))
              }
              onAddNote={handleAddNote}
            />
          )}
          {view === 'leagues' && (
            <LeaguesView
              state={state}
              onCreateCrew={handleCreateCrew}
              onJoinCrewByCode={handleJoinCrewByCode}
            />
          )}
          {view === 'progress' && <ProgressView state={state} />}
        </main>

        {/* Mobile Bottom Tab Bar */}
        <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-white/10 bg-[#0c0d13]/95 px-2 py-2 backdrop-blur-md lg:hidden">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setView(item.id)}
                className={`flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1.5 text-[10px] font-bold transition ${
                  active ? 'text-[#FF3B30]' : 'text-zinc-500'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label.split(' ')[0]}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Live Fullscreen Workout Player */}
      {activeWorkoutDay && (
        <WorkoutPlayer
          day={activeWorkoutDay}
          stance={state.profile.stance}
          soundEnabled={state.soundEnabled}
          voiceEnabled={state.voiceEnabled}
          onToggleSound={() => setState((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))}
          onToggleVoice={() => setState((prev) => ({ ...prev, voiceEnabled: !prev.voiceEnabled }))}
          onExit={() => {
            setActiveWorkoutDay(null);
            setView('home');
          }}
          onComplete={handleCompleteWorkout}
          onGoToReview={() => {
            setActiveWorkoutDay(null);
            setView('review');
          }}
        />
      )}

      {/* Pro Subscription Modal */}
      {showProModal && (
        <SubscriptionModal
          subscription={state.subscription}
          onSelectPlan={(plan) => {
            setState((prev) => ({
              ...prev,
              subscription: {
                status: plan === 'annual' ? 'pro-trial' : 'pro-active',
                plan,
                startedAt: new Date().toISOString(),
                demoUnlocked: true,
              },
            }));
            showToast(`BoxMaxxing Pro (${plan}) activated in demo preview!`);
          }}
          onClose={() => setShowProModal(false)}
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-20 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-2 rounded-2xl border border-[#F5B942]/40 bg-[#14161f]/95 px-4 py-2.5 text-xs font-bold text-white shadow-2xl backdrop-blur-md lg:bottom-6">
          <Sparkles className="h-3.5 w-3.5 text-[#F5B942]" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

export default App;
