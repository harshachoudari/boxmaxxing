import { CITIES, type CityTotal, type Crew, type LeagueEntry } from '../types';

const AVATAR_COLORS = [
  '#FF3B30',
  '#F5B942',
  '#38BDF8',
  '#22C55E',
  '#A855F7',
  '#FB923C',
  '#EC4899',
  '#14B8A6',
];

const SEED_FIGHTERS: Array<{
  name: string;
  city: string;
  country: string;
  tier: string;
  weeklyPunches: number;
  streak: number;
  formScore: number;
  delta: number;
  isFriend?: boolean;
}> = [
  { name: 'Elena "Volt" Ross', city: 'New York', country: 'USA', tier: 'Champion', weeklyPunches: 9840, streak: 26, formScore: 94, delta: 2 },
  { name: 'Marcus Chen', city: 'London', country: 'UK', tier: 'Champion', weeklyPunches: 9210, streak: 19, formScore: 91, delta: 1 },
  { name: 'Arjun Mehta', city: 'Mumbai', country: 'India', tier: 'Main Event', weeklyPunches: 8760, streak: 21, formScore: 92, delta: 4, isFriend: true },
  { name: 'Sofia Morales', city: 'Los Angeles', country: 'USA', tier: 'Main Event', weeklyPunches: 8140, streak: 15, formScore: 89, delta: -1 },
  { name: 'Kenji Sato', city: 'Tokyo', country: 'Japan', tier: 'Main Event', weeklyPunches: 7820, streak: 18, formScore: 93, delta: 0 },
  { name: 'Priya Nair', city: 'Bengaluru', country: 'India', tier: 'Prospect', weeklyPunches: 7290, streak: 14, formScore: 88, delta: 3, isFriend: true },
  { name: 'Devon Brooks', city: 'Chicago', country: 'USA', tier: 'Prospect', weeklyPunches: 6810, streak: 11, formScore: 85, delta: -2 },
  { name: 'Clara Lind', city: 'Berlin', country: 'Germany', tier: 'Prospect', weeklyPunches: 6340, streak: 12, formScore: 87, delta: 1 },
  { name: 'Liam O’Connor', city: 'Sydney', country: 'Australia', tier: 'Contender', weeklyPunches: 5790, streak: 9, formScore: 84, delta: 2, isFriend: true },
  { name: 'Nadia Haddad', city: 'Toronto', country: 'Canada', tier: 'Contender', weeklyPunches: 5210, streak: 8, formScore: 86, delta: -1 },
  { name: 'Rohan Kapoor', city: 'Mumbai', country: 'India', tier: 'Contender', weeklyPunches: 4680, streak: 7, formScore: 82, delta: 3 },
  { name: 'Maya Patel', city: 'London', country: 'UK', tier: 'Contender', weeklyPunches: 4290, streak: 6, formScore: 83, delta: 1, isFriend: true },
  { name: 'Tariq Hassan', city: 'New York', country: 'USA', tier: 'Contender', weeklyPunches: 3910, streak: 5, formScore: 80, delta: -2 },
  { name: 'Zoe Kim', city: 'Los Angeles', country: 'USA', tier: 'Contender', weeklyPunches: 3520, streak: 6, formScore: 81, delta: 2 },
  { name: 'Samir Rao', city: 'Bengaluru', country: 'India', tier: 'Rookie', weeklyPunches: 2940, streak: 4, formScore: 79, delta: 1 },
];

export function buildLeaderboards(params: {
  userName: string;
  userCity: string;
  userCountry: string;
  userTier: string;
  userWeeklyPunches: number;
  userStreak: number;
  userFormScore: number;
  userAvatarColor: string;
  crew: Crew | null;
  cityPunchBonus: number;
}): {
  cityEntries: LeagueEntry[];
  friendEntries: LeagueEntry[];
  worldEntries: LeagueEntry[];
  cityTotals: CityTotal[];
} {
  const {
    userName,
    userCity,
    userCountry,
    userTier,
    userWeeklyPunches,
    userStreak,
    userFormScore,
    userAvatarColor,
    crew,
    cityPunchBonus,
  } = params;

  const userEntry: LeagueEntry = {
    id: 'user-self',
    name: `${userName} (You)`,
    city: userCity,
    country: userCountry,
    tier: userTier,
    weeklyPunches: userWeeklyPunches,
    streak: userStreak,
    formScore: userFormScore,
    delta: userWeeklyPunches > 0 ? 2 : 0,
    isUser: true,
    isFriend: true,
    crewName: crew?.name,
    avatarColor: userAvatarColor,
  };

  const baseEntries: LeagueEntry[] = SEED_FIGHTERS.map((f, i) => ({
    id: `seed-${i}`,
    ...f,
    avatarColor: AVATAR_COLORS[i % AVATAR_COLORS.length],
  }));

  // Ensure the user's chosen city always has lively competition
  const localSeeds = baseEntries.filter((e) => e.city === userCity);
  const synthesizedLocals: LeagueEntry[] =
    localSeeds.length >= 3
      ? []
      : [
          {
            id: 'local-1',
            name: `${userCity} Southpaw`,
            city: userCity,
            country: userCountry,
            tier: 'Main Event',
            weeklyPunches: 6120,
            streak: 14,
            formScore: 89,
            delta: 1,
            avatarColor: '#38BDF8',
          },
          {
            id: 'local-2',
            name: 'Kieran Hale',
            city: userCity,
            country: userCountry,
            tier: 'Contender',
            weeklyPunches: 3480,
            streak: 8,
            formScore: 83,
            delta: -1,
            avatarColor: '#F5B942',
          },
          {
            id: 'local-3',
            name: 'Tessa Ray',
            city: userCity,
            country: userCountry,
            tier: 'Contender',
            weeklyPunches: 1840,
            streak: 5,
            formScore: 78,
            delta: 2,
            avatarColor: '#22C55E',
          },
        ];

  const sortDesc = (arr: LeagueEntry[]) =>
    [...arr].sort((a, b) => b.weeklyPunches - a.weeklyPunches);

  const worldEntries = sortDesc([...baseEntries, userEntry]);
  const cityEntries = sortDesc([...localSeeds, ...synthesizedLocals, userEntry]);
  const friendEntries = sortDesc([
    ...baseEntries.filter((e) => e.isFriend),
    userEntry,
  ]);

  const cityTotals: CityTotal[] = CITIES.map((c) => ({
    city: c.city,
    country: c.country,
    weeklyPunches:
      c.baseWeeklyPunches + (c.city === userCity ? userWeeklyPunches + cityPunchBonus : 0),
    activeBoxers: c.boxers + (c.city === userCity ? 1 : 0),
  })).sort((a, b) => b.weeklyPunches - a.weeklyPunches);

  return { cityEntries, friendEntries, worldEntries, cityTotals };
}

export function generateCrewCode(name: string): string {
  const clean = name
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 4)
    .padEnd(4, 'X');
  const num = Math.floor(1000 + Math.random() * 8999);
  return `${clean}-${num}`;
}

export function createCrew(params: {
  name: string;
  city: string;
  userName: string;
  userWeeklyPunches: number;
  userStreak: number;
  userAvatarColor: string;
  existingCode?: string;
}): Crew {
  const code = params.existingCode || generateCrewCode(params.name);
  return {
    id: `crew-${Date.now()}`,
    code,
    name: params.name.trim(),
    city: params.city,
    createdAt: new Date().toISOString(),
    memberIds: ['user-self', 'crew-ally-1', 'crew-ally-2'],
    members: [
      {
        id: 'user-self',
        name: `${params.userName} (You)`,
        city: params.city,
        weeklyPunches: params.userWeeklyPunches,
        streak: params.userStreak,
        avatarColor: params.userAvatarColor,
        isUser: true,
      },
      {
        id: 'crew-ally-1',
        name: 'Arjun Mehta',
        city: 'Mumbai',
        weeklyPunches: 4410,
        streak: 11,
        avatarColor: '#38BDF8',
      },
      {
        id: 'crew-ally-2',
        name: 'Maya Patel',
        city: 'London',
        weeklyPunches: 2890,
        streak: 6,
        avatarColor: '#F5B942',
      },
    ],
  };
}
