export type Stance = 'orthodox' | 'southpaw';

export type ExperienceLevel = 'beginner' | 'returning' | 'fight-fit';

export type TrainingGoal =
  | 'conditioning'
  | 'fat-loss'
  | 'technique'
  | 'power-speed'
  | 'stress-relief';

export type PaceLevel = 'light' | 'steady' | 'sharp' | 'beast';

export type RecoveryFeeling = 'fresh' | 'normal' | 'sore' | 'drained';

export type AppView =
  | 'home'
  | 'camp'
  | 'train'
  | 'teach'
  | 'review'
  | 'leagues'
  | 'progress';

export type CameraPreset = 'front' | 'side' | 'rear' | 'overhead' | 'dynamic';

export type MuscleId =
  | 'delts'
  | 'chest'
  | 'core'
  | 'obliques'
  | 'lats'
  | 'biceps'
  | 'triceps'
  | 'glutes'
  | 'quads'
  | 'calves'
  | 'forearms';

export type MoveId =
  | 'idle'
  | 'jab'
  | 'cross'
  | 'lead-hook'
  | 'rear-hook'
  | 'lead-uppercut'
  | 'rear-uppercut'
  | 'slip-left'
  | 'slip-right'
  | 'roll'
  | 'footwork';

export interface MovePhaseStep {
  label: string;
  progress: number; // 0..1 animation point
  cue: string;
  detail: string;
}

export interface BoxingMove {
  id: Exclude<MoveId, 'idle'>;
  code: string; // '1', '2', 'SL', etc.
  name: string;
  category: 'straight' | 'hook' | 'uppercut' | 'defense' | 'footwork';
  shortCue: string;
  description: string;
  teachSteps: MovePhaseStep[];
  commonMistakes: string[];
  primaryMuscles: MuscleId[];
  secondaryMuscles: MuscleId[];
  unlockLevel: number;
  baseDurationMs: number;
  xpPerRep: number;
  difficulty: 1 | 2 | 3 | 4;
}

export interface Combo {
  id: string;
  name: string;
  notation: string; // e.g. "1 - 2 - SL - 3"
  sequence: Exclude<MoveId, 'idle'>[];
  unlockLevel: number;
  difficulty: 'Starter' | 'Fundamental' | 'Sharp' | 'Pro' | 'Championship';
  focus: string;
  tempoBpm: number;
  coachTip: string;
}

export type MissionSegmentType = 'warmup' | 'technique' | 'combos' | 'burnout' | 'recovery';

export interface MissionSegment {
  id: string;
  type: MissionSegmentType;
  title: string;
  durationSec: number;
  restAfterSec: number;
  focusMoves: Exclude<MoveId, 'idle'>[];
  comboIds: string[];
  coachCue: string;
  targetPunches: number;
}

export interface CampDay {
  day: number; // 1..30
  week: 1 | 2 | 3 | 4;
  title: string;
  subtitle: string;
  kind: 'mission' | 'recovery' | 'sparring' | 'title-fight';
  isRecoveryWeek: boolean;
  estimatedMinutes: number;
  xpReward: number;
  recommendedPace: PaceLevel;
  segments: MissionSegment[];
  completed: boolean;
  completedAt?: string;
  lastScore?: {
    punches: number;
    cleanRate: number;
    formScore: number;
    rpe: number;
  };
  adaptedNote?: string;
}

export interface CoachAdaptation {
  id: string;
  date: string;
  afterDay: number;
  rpe: number;
  recovery: RecoveryFeeling;
  summary: string;
  changes: string[];
  paceDelta: 'down' | 'hold' | 'up';
}

export interface FightCamp {
  id: string;
  name: string;
  goal: TrainingGoal;
  experience: ExperienceLevel;
  daysPerWeek: number;
  startedAt: string;
  currentDay: number; // 1..30
  days: CampDay[];
  adaptations: CoachAdaptation[];
  graduated: boolean;
  campNumber: number;
}

export interface UserProfile {
  name: string;
  city: string;
  country: string;
  stance: Stance;
  goal: TrainingGoal;
  experience: ExperienceLevel;
  daysPerWeek: number;
  preferredPace: PaceLevel;
  onboarded: boolean;
  createdAt: string;
  avatarColor: string;
}

export interface WorkoutSession {
  id: string;
  date: string;
  campDay?: number;
  title: string;
  durationSec: number;
  punches: number;
  cleanPunchRate: number; // 0..100
  formScore: number; // 0..100
  pace: PaceLevel;
  rpe: number; // 1..10
  recovery: RecoveryFeeling;
  xpEarned: number;
  caloriesEst: number;
  feedbackNote: string;
}

export interface CoachNote {
  id: string;
  timestampSec: number;
  type: 'great' | 'fix' | 'tip';
  title: string;
  detail: string;
  move?: Exclude<MoveId, 'idle'>;
}

export interface FormReviewRecord {
  id: string;
  date: string;
  title: string;
  durationSec: number;
  source: 'camera' | 'upload' | 'demo';
  formScore: number;
  cleanPunchRate: number;
  punchCount: number;
  avgPpm: number;
  peakVelocity: number;
  notes: CoachNote[];
  /** Ephemeral in-memory only — NEVER persisted to localStorage or uploaded. */
  localVideoUrl?: string;
}

export interface LeagueEntry {
  id: string;
  name: string;
  city: string;
  country: string;
  tier: string;
  weeklyPunches: number;
  streak: number;
  formScore: number;
  delta: number; // +pos or -pos
  isUser?: boolean;
  isFriend?: boolean;
  crewName?: string;
  avatarColor: string;
}

export interface CityTotal {
  city: string;
  country: string;
  weeklyPunches: number;
  activeBoxers: number;
}

export interface Crew {
  id: string;
  code: string;
  name: string;
  city: string;
  createdAt: string;
  memberIds: string[];
  members: Array<{
    id: string;
    name: string;
    city: string;
    weeklyPunches: number;
    streak: number;
    avatarColor: string;
    isUser?: boolean;
  }>;
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  category: 'camp' | 'streak' | 'skill' | 'social' | 'power';
  icon: string;
  target: number;
  metric:
    | 'workouts'
    | 'punches'
    | 'streak'
    | 'cleanRate'
    | 'formScore'
    | 'teachMastered'
    | 'reviews'
    | 'campsGraduated'
    | 'crewJoined';
  rarity: 'common' | 'rare' | 'epic' | 'gold';
}

export interface SubscriptionState {
  status: 'pro-trial' | 'pro-active' | 'expired';
  plan: 'monthly' | 'annual' | 'lifetime' | null;
  startedAt: string;
  trialEndsAt?: string;
  renewsAt?: string;
  demoUnlocked: boolean;
}

export interface PersonalBests {
  mostPunchesSession: number;
  highestCleanRate: number;
  bestFormScore: number;
  longestStreak: number;
  fastestPpm: number;
  campsGraduated: number;
}

export interface AppState {
  profile: UserProfile;
  camp: FightCamp;
  sessions: WorkoutSession[];
  reviews: FormReviewRecord[];
  xp: number;
  level: number;
  streak: number;
  longestStreak: number;
  lastTrainedDate: string | null;
  masteredMoves: Exclude<MoveId, 'idle'>[];
  unlockedBadgeIds: string[];
  personalBests: PersonalBests;
  crew: Crew | null;
  cityPunchBonus: number;
  weeklyUserPunches: number;
  subscription: SubscriptionState;
  voiceEnabled: boolean;
  soundEnabled: boolean;
}

export interface TierInfo {
  name: string;
  minLevel: number;
  maxLevel: number;
  color: string;
  glow: string;
}

export const CITIES: Array<{ city: string; country: string; baseWeeklyPunches: number; boxers: number }> = [
  { city: 'New York', country: 'USA', baseWeeklyPunches: 482190, boxers: 1420 },
  { city: 'London', country: 'UK', baseWeeklyPunches: 459820, boxers: 1315 },
  { city: 'Los Angeles', country: 'USA', baseWeeklyPunches: 421540, boxers: 1180 },
  { city: 'Tokyo', country: 'Japan', baseWeeklyPunches: 398110, boxers: 1094 },
  { city: 'Mumbai', country: 'India', baseWeeklyPunches: 384670, boxers: 1022 },
  { city: 'Bengaluru', country: 'India', baseWeeklyPunches: 356290, boxers: 938 },
  { city: 'Chicago', country: 'USA', baseWeeklyPunches: 331840, boxers: 874 },
  { city: 'Toronto', country: 'Canada', baseWeeklyPunches: 318420, boxers: 816 },
  { city: 'Sydney', country: 'Australia', baseWeeklyPunches: 294750, boxers: 742 },
  { city: 'Berlin', country: 'Germany', baseWeeklyPunches: 276380, boxers: 695 },
];

export const PACE_CONFIG: Record<
  PaceLevel,
  {
    label: string;
    multiplier: number;
    bpmBoost: number;
    ppmEstimate: number;
    color: string;
    description: string;
  }
> = {
  light: {
    label: 'Light',
    multiplier: 0.72,
    bpmBoost: -14,
    ppmEstimate: 48,
    color: '#38BDF8',
    description: 'Relaxed rhythm. Focus on clean mechanics & breathing.',
  },
  steady: {
    label: 'Steady',
    multiplier: 1.0,
    bpmBoost: 0,
    ppmEstimate: 72,
    color: '#22C55E',
    description: 'Fight-camp cadence. Crisp extension & sharp guard return.',
  },
  sharp: {
    label: 'Sharp',
    multiplier: 1.25,
    bpmBoost: 14,
    ppmEstimate: 96,
    color: '#F5B942',
    description: 'High output. Snap punches with minimal telegraphing.',
  },
  beast: {
    label: 'Beast',
    multiplier: 1.52,
    bpmBoost: 28,
    ppmEstimate: 124,
    color: '#FF3B30',
    description: 'Championship pace. Non-stop volume, legs & core burning.',
  },
};

export const MUSCLE_LABELS: Record<MuscleId, { name: string; side: 'Front' | 'Back' | 'Both' }> = {
  delts: { name: 'Deltoids (Shoulders)', side: 'Both' },
  chest: { name: 'Pectorals (Chest)', side: 'Front' },
  core: { name: 'Rectus Abdominis (Core)', side: 'Front' },
  obliques: { name: 'Obliques (Rotation)', side: 'Front' },
  lats: { name: 'Latissimus Dorsi (Lats)', side: 'Back' },
  biceps: { name: 'Biceps (Guard & Hook)', side: 'Front' },
  triceps: { name: 'Triceps (Snap Extension)', side: 'Back' },
  forearms: { name: 'Forearms (Wrist Lock)', side: 'Both' },
  glutes: { name: 'Glutes (Hip Drive)', side: 'Back' },
  quads: { name: 'Quadriceps (Base & Drive)', side: 'Front' },
  calves: { name: 'Calves (Footwork Bounce)', side: 'Back' },
};
