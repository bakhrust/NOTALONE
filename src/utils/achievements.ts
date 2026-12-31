import { AchievementDef, ProgressSnapshot } from '../types';

export interface AchievementStatus {
  achievement: AchievementDef;
  unlocked: boolean;
  currentValue: number;
  percent: number;
}

export function evaluateAchievements(
  defs: AchievementDef[],
  progress: ProgressSnapshot,
  alreadyUnlocked: string[] = []
): {
  statuses: AchievementStatus[];
  newlyUnlocked: AchievementDef[];
  unlockedIds: string[];
  totalPoints: number;
  levelTitle: string;
} {
  const existingSet = new Set(alreadyUnlocked);
  const newlyUnlocked: AchievementDef[] = [];
  const unlockedIdsSet = new Set<string>(alreadyUnlocked);

  const statuses: AchievementStatus[] = defs.map((def) => {
    const rawValue = progress[def.metric] ?? 0;
    const reached = rawValue >= def.targetValue;
    const unlocked = reached || existingSet.has(def.id);
    if (reached && !existingSet.has(def.id)) {
      newlyUnlocked.push(def);
    }
    if (unlocked) {
      unlockedIdsSet.add(def.id);
    }
    const percent = unlocked
      ? 100
      : Math.min(99, Math.max(0, Math.round((rawValue / Math.max(1, def.targetValue)) * 100)));

    return {
      achievement: def,
      unlocked,
      currentValue: Math.min(def.targetValue, rawValue),
      percent,
    };
  });

  const unlockedIds = Array.from(unlockedIdsSet);
  const totalPoints = defs.reduce(
    (sum, def) => (unlockedIdsSet.has(def.id) ? sum + def.points : sum),
    0
  );

  return {
    statuses,
    newlyUnlocked,
    unlockedIds,
    totalPoints,
    levelTitle: getLevelTitle(totalPoints),
  };
}

export function getLevelTitle(points: number): string {
  if (points >= 750) return 'Midnight Luminary';
  if (points >= 500) return 'Warm Host';
  if (points >= 300) return 'Lantern Bearer';
  if (points >= 120) return 'Fireside Friend';
  return 'Evening Guest';
}
