import { useState } from 'react';
import { Check, Lock } from 'lucide-react';
import { ACHIEVEMENT_DEFS } from '../data/catalog';
import { ProgressSnapshot } from '../types';
import { evaluateAchievements } from '../utils/achievements';

interface AchievementsViewProps {
  progress: ProgressSnapshot;
  unlockedIds: string[];
  isSignedIn: boolean;
  onSignIn: () => void;
}

const CATEGORIES = ['All', 'Community', 'Games', 'Connections', 'Profile'] as const;

export function AchievementsView({
  progress,
  unlockedIds,
  isSignedIn,
  onSignIn,
}: AchievementsViewProps) {
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('All');

  const summary = evaluateAchievements(ACHIEVEMENT_DEFS, progress, unlockedIds);
  const visible =
    category === 'All'
      ? summary.statuses
      : summary.statuses.filter((s) => s.achievement.category === category);

  const unlockedCount = summary.statuses.filter((s) => s.unlocked).length;

  return (
    <section className="max-w-6xl mx-auto px-4 md:px-6 py-8">
      <div className="comic-card p-6 mb-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5 bg-[#f5ecd7]">
        <div className="flex items-center gap-4">
          {/* Hand-drawn cartoon star medal SVG */}
          <svg
            width="64"
            height="64"
            viewBox="0 0 64 64"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <circle cx="32" cy="32" r="28" fill="#f5b83d" stroke="#1d243b" strokeWidth="3.5" />
            <path
              d="M32 14L36.9 25.1L49 26.2L39.8 34.1L42.5 46L32 39.7L21.5 46L24.2 34.1L15 26.2L27.1 25.1L32 14Z"
              fill="#fff8eb"
              stroke="#1d243b"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
          </svg>
          <div>
            <h1 className="font-display text-3xl font-bold text-[#1d243b]">Badges</h1>
            <p className="text-sm font-semibold text-[#1d243b]/70 font-mono-nums">
              {unlockedCount}/{ACHIEVEMENT_DEFS.length} unlocked · {summary.totalPoints} pts
            </p>
          </div>
        </div>

        {!isSignedIn && (
          <button
            type="button"
            onClick={onSignIn}
            className="px-4 py-2.5 text-xs font-bold bg-[#d94b4b] text-white comic-btn whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sign in to Sync
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5 mb-6">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg border-2 cursor-pointer whitespace-nowrap ${
              category === cat
                ? 'bg-[#f5b83d] border-[#1d243b] text-[#1d243b]'
                : 'bg-white border-[#1d243b]/20 text-[#1d243b]/75 hover:border-[#1d243b]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {visible.map(({ achievement, unlocked, currentValue, percent }) => (
          <article
            key={achievement.id}
            className={`rounded-2xl border-2 border-[#1d243b] p-5 ${
              unlocked ? 'bg-[#dceeff]' : 'bg-white'
            }`}
          >
            <div className="flex items-start justify-between gap-3 mb-2">
              <div>
                <h2 className="font-display text-xl font-bold text-[#1d243b]">
                  {achievement.title}
                </h2>
                <p className="text-xs font-semibold text-[#1d243b]/60">
                  {achievement.category} · <span className="font-mono-nums">{achievement.points} pts</span>
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1 text-xs font-bold whitespace-nowrap ${
                  unlocked ? 'text-[#2e7d5f]' : 'text-[#1d243b]/55'
                }`}
              >
                {unlocked ? <Check className="w-4 h-4" /> : <Lock className="w-3.5 h-3.5" />}
                <span>{unlocked ? 'Done' : `${percent}%`}</span>
              </span>
            </div>

            <p className="text-sm text-[#1d243b]/80 mb-3">{achievement.description}</p>

            <div className="h-2.5 rounded-full bg-[#fdf6e7] border-2 border-[#1d243b] overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  unlocked ? 'bg-[#2e7d5f]' : 'bg-[#f5b83d]'
                }`}
                style={{ width: `${Math.max(unlocked ? 100 : 0, percent)}%` }}
              />
            </div>
            <p className="font-mono-nums text-[11px] font-semibold text-[#1d243b]/60 mt-1.5">
              {currentValue} / {achievement.targetValue}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
