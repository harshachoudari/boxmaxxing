import type { Badge, TierInfo } from '../types';

export const TIERS: TierInfo[] = [
  { name: 'Rookie', minLevel: 1, maxLevel: 2, color: '#94A3B8', glow: 'rgba(148,163,184,0.35)' },
  { name: 'Contender', minLevel: 3, maxLevel: 5, color: '#38BDF8', glow: 'rgba(56,189,248,0.4)' },
  { name: 'Prospect', minLevel: 6, maxLevel: 9, color: '#22C55E', glow: 'rgba(34,197,94,0.4)' },
  { name: 'Main Event', minLevel: 10, maxLevel: 14, color: '#F5B942', glow: 'rgba(245,185,66,0.45)' },
  { name: 'Champion', minLevel: 15, maxLevel: 20, color: '#FF3B30', glow: 'rgba(255,59,48,0.5)' },
  { name: 'Hall of Fame', minLevel: 21, maxLevel: 99, color: '#E879F9', glow: 'rgba(232,121,249,0.5)' },
];

export function xpForLevel(level: number): number {
  // Total XP required to reach `level`
  if (level <= 1) return 0;
  return Math.round(250 * Math.pow(level - 1, 1.45));
}

export function getLevelFromXp(xp: number): {
  level: number;
  currentXpInLevel: number;
  xpNeededForNext: number;
  progress: number;
} {
  let level = 1;
  while (xpForLevel(level + 1) <= xp && level < 99) {
    level++;
  }
  const base = xpForLevel(level);
  const next = xpForLevel(level + 1);
  const needed = Math.max(1, next - base);
  const inLevel = Math.max(0, xp - base);
  return {
    level,
    currentXpInLevel: inLevel,
    xpNeededForNext: needed,
    progress: Math.min(1, inLevel / needed),
  };
}

export function getTierForLevel(level: number): TierInfo {
  return TIERS.find((t) => level >= t.minLevel && level <= t.maxLevel) ?? TIERS[TIERS.length - 1];
}

export const BADGES: Badge[] = [
  {
    id: 'first-bell',
    name: 'First Bell',
    description: 'Complete your first shadow boxing mission.',
    category: 'camp',
    icon: 'bell',
    target: 1,
    metric: 'workouts',
    rarity: 'common',
  },
  {
    id: 'camp-regular',
    name: 'Camp Regular',
    description: 'Log 5 full boxing workouts.',
    category: 'camp',
    icon: 'calendar',
    target: 5,
    metric: 'workouts',
    rarity: 'rare',
  },
  {
    id: 'camp-graduate',
    name: '30-Day Graduate',
    description: 'Graduate a full 30-day fight camp.',
    category: 'camp',
    icon: 'trophy',
    target: 1,
    metric: 'campsGraduated',
    rarity: 'gold',
  },
  {
    id: 'streak-3',
    name: 'Hot Hands',
    description: 'Build a 3-day training streak.',
    category: 'streak',
    icon: 'flame',
    target: 3,
    metric: 'streak',
    rarity: 'common',
  },
  {
    id: 'streak-7',
    name: 'Iron Habit',
    description: 'Hit a 7-day straight streak.',
    category: 'streak',
    icon: 'zap',
    target: 7,
    metric: 'streak',
    rarity: 'rare',
  },
  {
    id: 'streak-30',
    name: 'Relentless',
    description: 'Reach a legendary 30-day streak.',
    category: 'streak',
    icon: 'crown',
    target: 30,
    metric: 'streak',
    rarity: 'gold',
  },
  {
    id: 'punches-500',
    name: 'Volume Puncher',
    description: 'Throw 500 cumulative punches.',
    category: 'power',
    icon: 'target',
    target: 500,
    metric: 'punches',
    rarity: 'common',
  },
  {
    id: 'punches-2500',
    name: 'Heavy Leather',
    description: 'Log 2,500 total punches in camp.',
    category: 'power',
    icon: 'swords',
    target: 2500,
    metric: 'punches',
    rarity: 'rare',
  },
  {
    id: 'punches-10000',
    name: '10K Hands',
    description: 'Throw 10,000 tracked punches.',
    category: 'power',
    icon: 'award',
    target: 10000,
    metric: 'punches',
    rarity: 'epic',
  },
  {
    id: 'clean-85',
    name: 'Crisp Snap',
    description: 'Hit 85%+ clean punch rate in a session.',
    category: 'skill',
    icon: 'crosshair',
    target: 85,
    metric: 'cleanRate',
    rarity: 'rare',
  },
  {
    id: 'form-90',
    name: 'Sweet Science',
    description: 'Earn a 90+ Form Score.',
    category: 'skill',
    icon: 'sparkles',
    target: 90,
    metric: 'formScore',
    rarity: 'epic',
  },
  {
    id: 'teach-5',
    name: 'Film Student',
    description: 'Master 5 techniques in Teach Mode.',
    category: 'skill',
    icon: 'eye',
    target: 5,
    metric: 'teachMastered',
    rarity: 'common',
  },
  {
    id: 'review-1',
    name: 'Tape Breakdown',
    description: 'Complete your first local Form Review.',
    category: 'skill',
    icon: 'video',
    target: 1,
    metric: 'reviews',
    rarity: 'rare',
  },
  {
    id: 'crew-founder',
    name: 'Corner Boss',
    description: 'Create or join a fight Crew.',
    category: 'social',
    icon: 'users',
    target: 1,
    metric: 'crewJoined',
    rarity: 'rare',
  },
];
