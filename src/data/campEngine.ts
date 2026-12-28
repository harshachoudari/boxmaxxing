import type {
  CampDay,
  CoachAdaptation,
  ExperienceLevel,
  FightCamp,
  MissionSegment,
  PaceLevel,
  RecoveryFeeling,
  TrainingGoal,
} from '../types';

const GOAL_LABELS: Record<TrainingGoal, string> = {
  conditioning: 'Fight-Ready Conditioning',
  'fat-loss': 'Lean Cut & Burn',
  technique: 'Sweet Science Mastery',
  'power-speed': 'Explosive Power & Speed',
  'stress-relief': 'Heavy-Energy Stress Release',
};

const CAMP_TITLES: Record<TrainingGoal, string> = {
  conditioning: 'Gas Tank 30',
  'fat-loss': 'Shred Camp 30',
  technique: 'Sweet Science 30',
  'power-speed': 'Snap & Power 30',
  'stress-relief': 'After-Hours Fight Camp',
};

const DAY_THEMES: Array<{ title: string; subtitle: string; comboIds: string[]; focusMoves: Array<'jab' | 'cross' | 'lead-hook' | 'rear-hook' | 'lead-uppercut' | 'rear-uppercut' | 'slip-left' | 'slip-right' | 'roll' | 'footwork'> }> = [
  { title: 'Stance & Sharp Jab', subtitle: 'Build your foundation & straight line', comboIds: ['c-1-1', 'c-1-2'], focusMoves: ['jab', 'cross', 'footwork'] },
  { title: 'The Classic One-Two', subtitle: 'Rear hip pivot & snapping recoil', comboIds: ['c-1-2', 'c-1-1-2'], focusMoves: ['jab', 'cross', 'slip-right'] },
  { title: 'Hook Mechanics', subtitle: 'Rotate the trunk, protect the jaw', comboIds: ['c-1-2-3', 'c-3-2-3'], focusMoves: ['lead-hook', 'cross', 'jab'] },
  { title: 'Head Movement Lab', subtitle: 'Make them miss before they blink', comboIds: ['c-1-sr-2', 'c-1-2-sl-3'], focusMoves: ['slip-left', 'slip-right', 'jab'] },
  { title: 'Angles & Exits', subtitle: 'Step in, pop, pivot out clean', comboIds: ['c-1-2-fw', 'c-1-2-3'], focusMoves: ['footwork', 'jab', 'cross'] },
  { title: 'Roll & Counter', subtitle: 'Compact U-weave into loaded hooks', comboIds: ['c-1-2-r-3', 'c-1-2-sl-3'], focusMoves: ['roll', 'lead-hook', 'cross'] },
  { title: 'Uppercut Ignition', subtitle: 'Vertical drive from the legs up', comboIds: ['c-1-6-3-2', 'c-1-2-5-2'], focusMoves: ['lead-uppercut', 'rear-uppercut', 'jab'] },
  { title: 'High-Tempo Burn', subtitle: 'Four-piece chains under fatigue', comboIds: ['c-1-2-3-2', 'c-1-1-2'], focusMoves: ['jab', 'cross', 'lead-hook'] },
  { title: 'Inside Pocket Warfare', subtitle: 'Short arcs, tight shell, heavy torque', comboIds: ['c-5-4-3', 'c-3-2-3'], focusMoves: ['lead-uppercut', 'rear-hook', 'lead-hook'] },
  { title: 'Counter-Punch Mastery', subtitle: 'Read, slip, weave, punish', comboIds: ['c-sr-2-3-r-2', 'c-1-sr-2'], focusMoves: ['slip-right', 'roll', 'cross'] },
  { title: 'Six-Piece Pressure', subtitle: 'Build championship round output', comboIds: ['c-1-2-3-6-3-2', 'c-1-2-3-2'], focusMoves: ['jab', 'cross', 'lead-hook', 'rear-uppercut'] },
  { title: 'Title Fight Rhythm', subtitle: 'Put every weapon into one flow', comboIds: ['c-champ-flow', 'c-1-2-3-6-3-2'], focusMoves: ['jab', 'cross', 'slip-left', 'roll', 'footwork'] },
];

export function getGoalLabel(goal: TrainingGoal): string {
  return GOAL_LABELS[goal];
}

function buildSegments(
  dayNum: number,
  experience: ExperienceLevel,
  goal: TrainingGoal,
  isRecovery: boolean,
  isRecoveryWeek: boolean,
  themeIdx: number
): MissionSegment[] {
  const theme = DAY_THEMES[themeIdx % DAY_THEMES.length];
  const baseRound =
    experience === 'beginner' ? 90 : experience === 'returning' ? 120 : 150;
  const weekBoost = dayNum <= 7 ? 0 : dayNum <= 14 ? 15 : isRecoveryWeek ? -15 : 30;
  const segDuration = isRecovery ? 75 : Math.max(60, baseRound + weekBoost);

  if (isRecovery) {
    return [
      {
        id: `d${dayNum}-w`,
        type: 'warmup',
        title: 'Mobility & Shoulder Flow',
        durationSec: 60,
        restAfterSec: 15,
        focusMoves: ['footwork', 'jab'],
        comboIds: ['c-1-1'],
        coachCue: 'Loose shoulders, soft knees, breathe deeply through your nose.',
        targetPunches: 32,
      },
      {
        id: `d${dayNum}-t`,
        type: 'recovery',
        title: 'Slow-Mo Form Shadow',
        durationSec: 90,
        restAfterSec: 15,
        focusMoves: ['slip-left', 'slip-right', 'roll', 'footwork'],
        comboIds: ['c-1-2-fw'],
        coachCue: 'Half speed. Feel every weight shift cleanly from toes to crown.',
        targetPunches: 44,
      },
      {
        id: `d${dayNum}-c`,
        type: 'recovery',
        title: 'Rhythm Shakeout',
        durationSec: 60,
        restAfterSec: 0,
        focusMoves: ['jab', 'cross'],
        comboIds: ['c-1-2'],
        coachCue: 'Easy snap, shake out arms between rounds, leave feeling fresher.',
        targetPunches: 30,
      },
    ];
  }

  const burnoutSec =
    goal === 'fat-loss' || goal === 'conditioning'
      ? Math.round(segDuration * 0.75)
      : Math.round(segDuration * 0.6);

  const ppmFactor = experience === 'beginner' ? 0.85 : experience === 'returning' ? 1.0 : 1.2;

  return [
    {
      id: `d${dayNum}-w`,
      type: 'warmup',
      title: 'Warm-Up & Bounce',
      durationSec: Math.round(segDuration * 0.65),
      restAfterSec: 20,
      focusMoves: ['footwork', 'jab'],
      comboIds: ['c-1-1', 'c-1-2'],
      coachCue: 'Establish light rhythm. Hands high, crisp breaths, wake up the calves.',
      targetPunches: Math.round(45 * ppmFactor),
    },
    {
      id: `d${dayNum}-t`,
      type: 'technique',
      title: `Technique: ${theme.title}`,
      durationSec: segDuration,
      restAfterSec: 25,
      focusMoves: theme.focusMoves,
      comboIds: [theme.comboIds[0]],
      coachCue: theme.subtitle + '. Focus on returning straight to your jawline.',
      targetPunches: Math.round(68 * ppmFactor),
    },
    {
      id: `d${dayNum}-c`,
      type: 'combos',
      title: 'Live Combos',
      durationSec: segDuration,
      restAfterSec: 25,
      focusMoves: theme.focusMoves,
      comboIds: theme.comboIds,
      coachCue: 'Chain punches together without freezing. Move your head on exit.',
      targetPunches: Math.round(92 * ppmFactor),
    },
    {
      id: `d${dayNum}-b`,
      type: 'burnout',
      title: dayNum === 30 ? 'Championship Final Round' : 'Burnout Finisher',
      durationSec: burnoutSec,
      restAfterSec: 0,
      focusMoves: ['jab', 'cross', 'lead-hook', 'roll'],
      comboIds: [theme.comboIds[0], 'c-1-2'],
      coachCue: 'Empty the tank — keep your chin tucked and breathe on every shot!',
      targetPunches: Math.round(78 * ppmFactor),
    },
  ];
}

export function generateFightCamp(params: {
  goal: TrainingGoal;
  experience: ExperienceLevel;
  daysPerWeek: number;
  preferredPace: PaceLevel;
  campNumber?: number;
}): FightCamp {
  const { goal, experience, daysPerWeek, preferredPace, campNumber = 1 } = params;
  const days: CampDay[] = [];

  // Which days in a 7-day block are recovery based on schedule
  const recoveryPattern: Record<number, number[]> = {
    3: [2, 4, 6, 7],
    4: [3, 6, 7],
    5: [4, 7],
    6: [7],
  };
  const restDays = recoveryPattern[daysPerWeek] ?? recoveryPattern[4];

  let themeCursor = 0;
  for (let d = 1; d <= 30; d++) {
    const week = (Math.min(4, Math.ceil(d / 7)) as 1 | 2 | 3 | 4);
    const dayOfWeek = ((d - 1) % 7) + 1;
    const isRecoveryWeek = week === 3; // Week 3 is the built-in Recovery & Sharpening Week!
    const isScheduledRecovery = d !== 30 && (restDays.includes(dayOfWeek) || (isRecoveryWeek && dayOfWeek === 5));
    const isTitleFight = d === 30;
    const isSparring = !isScheduledRecovery && !isTitleFight && dayOfWeek === 6;

    const theme = DAY_THEMES[themeCursor % DAY_THEMES.length];
    if (!isScheduledRecovery) themeCursor++;

    const segments = buildSegments(
      d,
      experience,
      goal,
      isScheduledRecovery,
      isRecoveryWeek,
      isTitleFight ? DAY_THEMES.length - 1 : themeCursor - 1
    );

    const totalSec = segments.reduce((sum, s) => sum + s.durationSec + s.restAfterSec, 0);
    const recommendedPace: PaceLevel = isScheduledRecovery
      ? 'light'
      : isTitleFight
        ? 'beast'
        : isRecoveryWeek
          ? preferredPace === 'beast'
            ? 'steady'
            : 'light'
          : preferredPace;

    days.push({
      day: d,
      week,
      title: isTitleFight
        ? 'Championship Graduation Fight'
        : isScheduledRecovery
          ? 'Active Recovery & Flow'
          : isSparring
            ? `Sparring Sim: ${theme.title}`
            : theme.title,
      subtitle: isTitleFight
        ? '30-day culmination — put every combo, slip, and roll together'
        : isScheduledRecovery
          ? 'Mobility, light shadow rhythm, nervous-system reset'
          : isRecoveryWeek
            ? `Recovery Week · ${theme.subtitle}`
            : theme.subtitle,
      kind: isTitleFight
        ? 'title-fight'
        : isScheduledRecovery
          ? 'recovery'
          : isSparring
            ? 'sparring'
            : 'mission',
      isRecoveryWeek,
      estimatedMinutes: Math.max(4, Math.round(totalSec / 60)),
      xpReward: isTitleFight ? 420 : isScheduledRecovery ? 85 : isSparring ? 210 : 145 + week * 15,
      recommendedPace,
      segments,
      completed: false,
    });
  }

  return {
    id: `camp-${Date.now()}`,
    name: `${CAMP_TITLES[goal]}${campNumber > 1 ? ` · II` : ''}`,
    goal,
    experience,
    daysPerWeek,
    startedAt: new Date().toISOString(),
    currentDay: 1,
    days,
    adaptations: [
      {
        id: 'init-adapt',
        date: new Date().toISOString(),
        afterDay: 0,
        rpe: 5,
        recovery: 'fresh',
        summary: `Camp built for ${GOAL_LABELS[goal]} (${experience.replace('-', ' ')}, ${daysPerWeek} hard days/wk). Week 3 is scheduled as a Recovery & Sharpening Week.`,
        changes: [
          `Starting pace set to ${preferredPace.toUpperCase()}`,
          `Round structure: Warm-Up → Technique → Combos → Burnout`,
          `Adaptive retuning active after every logged session`,
        ],
        paceDelta: 'hold',
      },
    ],
    graduated: false,
    campNumber,
  };
}

/**
 * Retunes the upcoming week of the 30-day camp based on actual session
 * effort (RPE), recovery state, and clean punch rate.
 */
export function adaptCampAfterSession(
  camp: FightCamp,
  completedDay: number,
  metrics: {
    punches: number;
    cleanRate: number;
    formScore: number;
    rpe: number;
    recovery: RecoveryFeeling;
    feedbackNote: string;
  }
): { camp: FightCamp; adaptation: CoachAdaptation } {
  const { rpe, recovery, cleanRate, formScore } = metrics;
  const upcoming = camp.days.map((d) => ({
    ...d,
    segments: d.segments.map((s) => ({ ...s })),
  }));

  // Mark day complete & record score
  const idx = upcoming.findIndex((d) => d.day === completedDay);
  if (idx >= 0) {
    upcoming[idx].completed = true;
    upcoming[idx].completedAt = new Date().toISOString();
    upcoming[idx].lastScore = {
      punches: metrics.punches,
      cleanRate,
      formScore,
      rpe,
    };
  }

  const nextDays = upcoming.filter((d) => d.day > completedDay && d.day <= completedDay + 4 && !d.completed);
  const changes: string[] = [];
  let paceDelta: 'down' | 'hold' | 'up' = 'hold';
  let summary = '';

  const needsDeload = rpe >= 9 || recovery === 'drained' || (rpe >= 8 && recovery === 'sore');
  const readyToPush = rpe <= 5 && (recovery === 'fresh' || recovery === 'normal') && cleanRate >= 78;
  const needsTechnique = cleanRate < 68 || formScore < 70;

  if (needsDeload) {
    paceDelta = 'down';
    summary = `High fatigue detected (RPE ${rpe}/10, feeling ${recovery}). Retuning the next 4 days to protect recovery and keep form razor-sharp.`;
    nextDays.forEach((d, i) => {
      if (i === 0 && d.kind === 'mission') {
        d.recommendedPace = 'light';
        d.adaptedNote = 'AI Coach dialed back volume for recovery';
        d.segments.forEach((seg) => {
          seg.durationSec = Math.max(45, Math.round(seg.durationSec * 0.82));
          seg.restAfterSec = Math.min(40, seg.restAfterSec + 10);
          seg.targetPunches = Math.max(25, Math.round(seg.targetPunches * 0.8));
        });
      } else if (d.recommendedPace === 'beast') {
        d.recommendedPace = 'sharp';
        d.adaptedNote = 'Stepped pace down one gear';
      } else if (d.recommendedPace === 'sharp') {
        d.recommendedPace = 'steady';
        d.adaptedNote = 'Stepped pace down one gear';
      }
      d.estimatedMinutes = Math.max(
        4,
        Math.round(d.segments.reduce((a, s) => a + s.durationSec + s.restAfterSec, 0) / 60)
      );
    });
    changes.push('Cut tomorrow’s round duration by ~18% & added +10s rest');
    changes.push('Stepped recommended pace down one level');
  } else if (readyToPush) {
    paceDelta = 'up';
    summary = `You crushed Day ${completedDay} (RPE ${rpe}/10, ${cleanRate}% clean punches). Raising the heat for the upcoming block!`;
    nextDays.forEach((d) => {
      if (d.kind === 'mission' || d.kind === 'sparring') {
        if (d.recommendedPace === 'light') d.recommendedPace = 'steady';
        else if (d.recommendedPace === 'steady') d.recommendedPace = 'sharp';
        else if (d.recommendedPace === 'sharp') d.recommendedPace = 'beast';
        d.adaptedNote = 'AI Coach raised pace & target output';
        d.segments.forEach((seg) => {
          if (seg.type === 'combos' || seg.type === 'burnout') {
            seg.durationSec = Math.min(210, seg.durationSec + 15);
            seg.targetPunches = Math.round(seg.targetPunches * 1.12);
          }
        });
        d.xpReward += 25;
      }
      d.estimatedMinutes = Math.max(
        4,
        Math.round(d.segments.reduce((a, s) => a + s.durationSec + s.restAfterSec, 0) / 60)
      );
    });
    changes.push('Stepped recommended pace up one gear');
    changes.push('Added +15s to Combo & Burnout rounds (+25 XP bonus)');
  } else if (needsTechnique) {
    paceDelta = 'hold';
    summary = `Solid grind, but clean punch rate dipped (${cleanRate}%). Sharpening technique focus before piling on extra speed.`;
    nextDays.slice(0, 2).forEach((d) => {
      if (d.kind !== 'recovery') {
        d.adaptedNote = 'Extra Technique Focus queued';
        const tech = d.segments.find((s) => s.type === 'technique');
        if (tech) {
          tech.durationSec = Math.min(180, tech.durationSec + 20);
          tech.coachCue = 'Slow down 15% — snap straight back to your chin on every rep.';
        }
      }
    });
    changes.push('Extended Technique block by +20s for cleaner mechanics');
    changes.push('Held pace steady until clean punch rate climbs past 75%');
  } else {
    paceDelta = 'hold';
    summary = `Dialed right in the sweet spot (RPE ${rpe}/10, ${cleanRate}% clean). Holding camp progression right on schedule.`;
    changes.push('Kept planned round lengths and pace curve locked in');
    changes.push('On track for Week 3 Recovery & Day 30 Graduation');
  }

  const adaptation: CoachAdaptation = {
    id: `adapt-${Date.now()}`,
    date: new Date().toISOString(),
    afterDay: completedDay,
    rpe,
    recovery,
    summary,
    changes,
    paceDelta,
  };

  const nextUncompleted = upcoming.find((d) => !d.completed)?.day ?? 30;
  const graduated = upcoming.filter((d) => d.completed).length >= 30 || completedDay === 30;

  return {
    camp: {
      ...camp,
      days: upcoming,
      currentDay: Math.min(30, nextUncompleted),
      adaptations: [adaptation, ...camp.adaptations].slice(0, 12),
      graduated,
    },
    adaptation,
  };
}
