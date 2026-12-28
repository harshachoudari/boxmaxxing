import { BADGES, getLevelFromXp } from '../data/badges';
import { generateFightCamp } from '../data/campEngine';
import type { AppState, FormReviewRecord, PersonalBests } from '../types';

const STORAGE_KEY = 'boxmaxxing_state_v1';

export function createDemoReviews(): FormReviewRecord[] {
  return [
    {
      id: 'demo-review-1',
      date: new Date(Date.now() - 86400000 * 1).toISOString(),
      title: 'Round 2 — Classic 1-2-3 Breakdown',
      durationSec: 60,
      source: 'demo',
      formScore: 86,
      cleanPunchRate: 83,
      punchCount: 68,
      avgPpm: 68,
      peakVelocity: 91,
      notes: [
        {
          id: 'dn-1',
          timestampSec: 6,
          type: 'great',
          title: 'Crisp Jab Extension',
          detail: 'Full shoulder turn protecting your jawline and fast straight retraction.',
          move: 'jab',
        },
        {
          id: 'dn-2',
          timestampSec: 17,
          type: 'fix',
          title: 'Rear Guard Drifted Low',
          detail: 'During the double jab, your rear glove slipped to chest height. Keep it taped to your cheekbone.',
          move: 'jab',
        },
        {
          id: 'dn-3',
          timestampSec: 29,
          type: 'great',
          title: 'Textbook Hip Pivot on Cross',
          detail: 'Rear heel rotated outward cleanly — maximum power transfer without leaning forward.',
          move: 'cross',
        },
        {
          id: 'dn-4',
          timestampSec: 42,
          type: 'tip',
          title: 'Tighten Lead Hook Arc',
          detail: 'Drop the wind-up by 2 inches. Fire the hook directly from your chin with elbow parallel to floor.',
          move: 'lead-hook',
        },
        {
          id: 'dn-5',
          timestampSec: 53,
          type: 'great',
          title: 'Clean Exit Angle',
          detail: 'Nice slip & step out after the combo — off centerline before a counter can land.',
          move: 'footwork',
        },
      ],
    },
  ];
}

export function createInitialState(): AppState {
  const now = new Date();
  const trialEnds = new Date(now.getTime() + 7 * 86400000).toISOString();
  const camp = generateFightCamp({
    goal: 'conditioning',
    experience: 'beginner',
    daysPerWeek: 5,
    preferredPace: 'steady',
    campNumber: 1,
  });

  // Pre-seed one clean completed session on Day 1? Keep fresh until user trains
  // so onboarding & first workout feel authentic — onboarding resets profile/camp cleanly.
  const initial: AppState = {
    profile: {
      name: 'Alex',
      city: 'New York',
      country: 'USA',
      stance: 'orthodox',
      goal: 'conditioning',
      experience: 'beginner',
      daysPerWeek: 5,
      preferredPace: 'steady',
      onboarded: false,
      createdAt: now.toISOString(),
      avatarColor: '#FF3B30',
    },
    camp,
    sessions: [],
    reviews: createDemoReviews(),
    xp: 0,
    level: 1,
    streak: 0,
    longestStreak: 0,
    lastTrainedDate: null,
    masteredMoves: ['jab'],
    unlockedBadgeIds: [],
    personalBests: {
      mostPunchesSession: 0,
      highestCleanRate: 83,
      bestFormScore: 86,
      longestStreak: 0,
      fastestPpm: 0,
      campsGraduated: 0,
    },
    crew: null,
    cityPunchBonus: 0,
    weeklyUserPunches: 0,
    subscription: {
      status: 'pro-trial',
      plan: 'annual',
      startedAt: now.toISOString(),
      trialEndsAt: trialEnds,
      demoUnlocked: true,
    },
    voiceEnabled: false,
    soundEnabled: true,
  };
  return initial;
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const base = createInitialState();
    return {
      ...base,
      ...parsed,
      profile: { ...base.profile, ...(parsed.profile ?? {}) },
      subscription: { ...base.subscription, ...(parsed.subscription ?? {}) },
      personalBests: { ...base.personalBests, ...(parsed.personalBests ?? {}) },
      reviews: (parsed.reviews ?? base.reviews).map((r) => ({
        ...r,
        // Never restore ephemeral video blob URLs
        localVideoUrl: undefined,
      })),
    };
  } catch {
    return createInitialState();
  }
}

export function saveState(state: AppState): void {
  try {
    // Strip ephemeral localVideoUrl so raw video data is NEVER persisted
    const sanitized: AppState = {
      ...state,
      reviews: state.reviews.map(({ localVideoUrl: _ignored, ...rest }) => rest),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignore storage quota issues
  }
}

export function evaluateBadges(state: AppState): string[] {
  const totalPunches = state.sessions.reduce((sum, s) => sum + s.punches, 0);
  const metrics = {
    workouts: state.sessions.length,
    punches: totalPunches,
    streak: Math.max(state.streak, state.longestStreak),
    cleanRate: state.personalBests.highestCleanRate,
    formScore: state.personalBests.bestFormScore,
    teachMastered: state.masteredMoves.length,
    reviews: state.reviews.filter((r) => r.source !== 'demo').length + (state.reviews.length > 0 ? 1 : 0),
    campsGraduated: state.personalBests.campsGraduated,
    crewJoined: state.crew ? 1 : 0,
  };

  const newlyUnlocked: string[] = [];
  for (const badge of BADGES) {
    if (state.unlockedBadgeIds.includes(badge.id)) continue;
    const value = metrics[badge.metric];
    if (value >= badge.target) {
      newlyUnlocked.push(badge.id);
    }
  }
  return newlyUnlocked;
}

export function computeUpdatedPersonalBests(
  current: PersonalBests,
  session: { punches: number; cleanRate: number; formScore: number; durationSec: number },
  streak: number,
  campsGraduated: number
): PersonalBests {
  const ppm = session.durationSec > 0 ? Math.round((session.punches / session.durationSec) * 60) : 0;
  return {
    mostPunchesSession: Math.max(current.mostPunchesSession, session.punches),
    highestCleanRate: Math.max(current.highestCleanRate, session.cleanRate),
    bestFormScore: Math.max(current.bestFormScore, session.formScore),
    longestStreak: Math.max(current.longestStreak, streak),
    fastestPpm: Math.max(current.fastestPpm, ppm),
    campsGraduated: Math.max(current.campsGraduated, campsGraduated),
  };
}

export function updateStreak(
  lastTrainedDate: string | null,
  currentStreak: number
): number {
  const today = new Date().toISOString().slice(0, 10);
  if (lastTrainedDate === today) return Math.max(1, currentStreak);
  if (!lastTrainedDate) return 1;
  const diffDays = Math.round(
    (new Date(today).getTime() - new Date(lastTrainedDate).getTime()) / 86400000
  );
  if (diffDays === 1) return currentStreak + 1;
  return 1;
}

export function applyXp(currentXp: number, earned: number): { xp: number; level: number; leveledUp: boolean } {
  const prevLevel = getLevelFromXp(currentXp).level;
  const nextXp = currentXp + Math.max(0, Math.round(earned));
  const nextLevel = getLevelFromXp(nextXp).level;
  return { xp: nextXp, level: nextLevel, leveledUp: nextLevel > prevLevel };
}
