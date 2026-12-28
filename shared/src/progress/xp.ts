export function xpRequiredForLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return Math.round(120 * Math.pow(safeLevel - 1, 1.45) + 100 * (safeLevel - 1));
}

export function calculateLevelFromXp(totalXp: number): {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressRatio: number;
} {
  const xp = Math.max(0, Math.floor(totalXp));
  let level = 1;
  while (level < 100 && xp >= xpRequiredForLevel(level + 1)) {
    level++;
  }
  const base = xpRequiredForLevel(level);
  const next = xpRequiredForLevel(level + 1);
  const span = Math.max(1, next - base);
  const into = Math.max(0, xp - base);
  return {
    level,
    currentLevelXp: into,
    nextLevelXp: span,
    progressRatio: Math.min(1, into / span),
  };
}

export interface StreakUpdateInput {
  currentStreak: number;
  longestStreak: number;
  lastPlayedDate: string | null; // YYYY-MM-DD (UTC)
  todayDate: string; // YYYY-MM-DD (UTC)
  streakFreezes: number;
}

export interface StreakUpdateResult {
  currentStreak: number;
  longestStreak: number;
  streakFreezes: number;
  freezeConsumed: boolean;
  lastPlayedDate: string;
}

function dayDiff(fromDate: string, toDate: string): number {
  const a = Date.parse(`${fromDate}T00:00:00Z`);
  const b = Date.parse(`${toDate}T00:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}

export function updateStreak(input: StreakUpdateInput): StreakUpdateResult {
  if (!input.lastPlayedDate) {
    const next = 1;
    return {
      currentStreak: next,
      longestStreak: Math.max(input.longestStreak, next),
      streakFreezes: input.streakFreezes,
      freezeConsumed: false,
      lastPlayedDate: input.todayDate,
    };
  }

  const diff = dayDiff(input.lastPlayedDate, input.todayDate);
  if (diff <= 0) {
    return {
      currentStreak: Math.max(1, input.currentStreak),
      longestStreak: Math.max(input.longestStreak, input.currentStreak, 1),
      streakFreezes: input.streakFreezes,
      freezeConsumed: false,
      lastPlayedDate: input.todayDate,
    };
  }

  if (diff === 1) {
    const next = input.currentStreak + 1;
    return {
      currentStreak: next,
      longestStreak: Math.max(input.longestStreak, next),
      streakFreezes: input.streakFreezes,
      freezeConsumed: false,
      lastPlayedDate: input.todayDate,
    };
  }

  if (diff === 2 && input.streakFreezes > 0) {
    const next = input.currentStreak + 1;
    return {
      currentStreak: next,
      longestStreak: Math.max(input.longestStreak, next),
      streakFreezes: input.streakFreezes - 1,
      freezeConsumed: true,
      lastPlayedDate: input.todayDate,
    };
  }

  return {
    currentStreak: 1,
    longestStreak: Math.max(input.longestStreak, 1),
    streakFreezes: input.streakFreezes,
    freezeConsumed: false,
    lastPlayedDate: input.todayDate,
  };
}
