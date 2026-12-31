import { FormEvent, useEffect, useState } from 'react';
import { Send, Snowflake, Users } from 'lucide-react';
import { HERO_IMAGE, WISH_THEME_LABELS } from '../data/catalog';
import { NavSection, WishNote, WishTheme } from '../types';
import { formatRelativeTime, getNewYearCountdown, padTwo } from '../utils/countdown';

interface LoungeViewProps {
  onNavigate: (section: NavSection) => void;
  snowEnabled: boolean;
  onToggleSnow: () => void;
  isSignedIn: boolean;
  onSignIn: () => void;
  wishes: WishNote[];
  onSubmitWish: (text: string, theme: WishTheme) => Promise<void>;
  memberCount: number | null;
  messageCount: number;
  unlockedCount: number;
  totalAchievements: number;
}

const WISH_THEMES: WishTheme[] = ['hope', 'gratitude', 'connection', 'adventure', 'growth'];

export function LoungeView({
  onNavigate,
  snowEnabled,
  onToggleSnow,
  isSignedIn,
  onSignIn,
  wishes,
  onSubmitWish,
  memberCount,
}: LoungeViewProps) {
  const [countdown, setCountdown] = useState(() => getNewYearCountdown(new Date()));
  const [heroError, setHeroError] = useState(false);
  const [wishText, setWishText] = useState('');
  const [wishTheme, setWishTheme] = useState<WishTheme>('hope');
  const [wishError, setWishError] = useState<string | null>(null);
  const [submittingWish, setSubmittingWish] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdown(getNewYearCountdown(new Date()));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const handleWishSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = wishText.trim();
    if (!cleaned) {
      setWishError('Write a quick wish first.');
      return;
    }
    if (cleaned.length < 2 || cleaned.length > 280) {
      setWishError('Keep your wish between 2 and 280 characters.');
      return;
    }
    if (!isSignedIn) {
      onSignIn();
      return;
    }
    setWishError(null);
    setSubmittingWish(true);
    try {
      await onSubmitWish(cleaned, wishTheme);
      setWishText('');
    } catch {
      setWishError('Could not post right now. Try again.');
    } finally {
      setSubmittingWish(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-6 pt-8 md:pt-12 pb-10 space-y-12">
      {/* Clean illustrated hero */}
      <section className="grid lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-5 space-y-6">
          <h1
            className="font-display font-bold text-[#1d243b] leading-[1.06] tracking-tight"
            style={{ fontSize: 'clamp(2.35rem, 4.4vw, 3.6rem)', textWrap: 'balance' }}
          >
            Celebrate midnight together.
          </h1>
          <p className="text-base text-[#1d243b]/80 leading-relaxed max-w-[38ch]">
            Chat in real time, play quick holiday games, and find someone with your interests.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('chat')}
              className="px-5 py-3 text-sm font-bold bg-[#d94b4b] text-white comic-btn cursor-pointer"
            >
              Open Chat
            </button>
            <button
              type="button"
              onClick={() => onNavigate('match')}
              className="px-5 py-3 text-sm font-bold bg-[#2e7d5f] text-white comic-btn cursor-pointer"
            >
              Match
            </button>
            <button
              type="button"
              onClick={() => onNavigate('games')}
              className="px-5 py-3 text-sm font-bold bg-white text-[#1d243b] comic-btn cursor-pointer"
            >
              Play Games
            </button>
          </div>

          {memberCount !== null && (
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border-2 border-[#1d243b] text-xs font-semibold text-[#1d243b]">
              <Users className="w-4 h-4 text-[#2e7d5f] shrink-0" />
              <span>
                <span className="font-mono-nums font-bold">{memberCount}</span>{' '}
                {memberCount === 1 ? 'person registered' : 'people registered'}
              </span>
            </div>
          )}

          <div className="pt-1">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-semibold text-[#1d243b]/70">
                {countdown.isNewYearDay
                  ? `Happy ${countdown.targetYear - 1}!`
                  : `Until ${countdown.targetYear}`}
              </span>
              <button
                type="button"
                onClick={onToggleSnow}
                aria-pressed={snowEnabled}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1d243b]/75 hover:text-[#1d243b] cursor-pointer"
              >
                <Snowflake className="w-3.5 h-3.5" />
                <span>{snowEnabled ? 'Snow on' : 'Snow off'}</span>
              </button>
            </div>
            <div
              aria-live="polite"
              aria-label="Time remaining until New Year"
              className="grid grid-cols-4 gap-2.5"
            >
              {[
                { label: 'Days', value: padTwo(countdown.days), bg: 'bg-[#dceeff]' },
                { label: 'Hours', value: padTwo(countdown.hours), bg: 'bg-[#f5b83d]/35' },
                { label: 'Min', value: padTwo(countdown.minutes), bg: 'bg-[#d94b4b]/18' },
                { label: 'Sec', value: padTwo(countdown.seconds), bg: 'bg-[#2e7d5f]/20' },
              ].map((unit) => (
                <div
                  key={unit.label}
                  className={`${unit.bg} border-2 border-[#1d243b] rounded-xl px-2 py-2.5 text-center`}
                >
                  <div className="font-mono-nums text-xl md:text-2xl font-semibold text-[#1d243b] leading-none mb-1">
                    {unit.value}
                  </div>
                  <div className="text-[11px] font-semibold text-[#1d243b]/75">{unit.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="comic-card overflow-hidden bg-[#f5ecd7]">
            {!heroError ? (
              <img
                src={HERO_IMAGE}
                alt="Cartoon friends celebrating New Year Eve with a cat, dog, fireplace, and fireworks"
                referrerPolicy="no-referrer"
                onError={() => setHeroError(true)}
                className="w-full h-auto block object-cover"
              />
            ) : (
              <div className="aspect-[16/9] flex items-center justify-center font-display text-2xl font-bold text-[#1d243b]">
                Happy New Year!
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Simple Wish Wall */}
      <section className="grid lg:grid-cols-12 gap-8 items-start pt-8 border-t-2 border-[#1d243b]/15">
        <div className="lg:col-span-5 comic-card p-6">
          <h2 className="font-display text-2xl font-bold text-[#1d243b] mb-1">
            Wish Wall
          </h2>
          <p className="text-sm text-[#1d243b]/70 mb-4">
            Leave a note for the next year.
          </p>

          <form onSubmit={handleWishSubmit} className="space-y-4">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Wish theme">
              {WISH_THEMES.map((theme) => (
                <button
                  key={theme}
                  type="button"
                  onClick={() => setWishTheme(theme)}
                  aria-pressed={wishTheme === theme}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border-2 cursor-pointer transition-colors ${
                    wishTheme === theme
                      ? 'bg-[#f5b83d] border-[#1d243b] text-[#1d243b]'
                      : 'bg-[#fdf6e7] border-[#1d243b]/20 text-[#1d243b]/80 hover:border-[#1d243b]'
                  }`}
                >
                  {WISH_THEME_LABELS[theme]}
                </button>
              ))}
            </div>

            <div>
              <label htmlFor="wish-input" className="sr-only">
                Write your wish
              </label>
              <textarea
                id="wish-input"
                value={wishText}
                onChange={(e) => {
                  setWishText(e.target.value);
                  if (wishError) setWishError(null);
                }}
                maxLength={280}
                rows={3}
                placeholder="Write something kind..."
                className="w-full rounded-xl bg-[#fdf6e7] border-2 border-[#1d243b] px-3.5 py-2.5 text-base text-[#1d243b] placeholder:text-[#1d243b]/45 focus:outline-none focus:ring-2 focus:ring-[#f5b83d]"
              />
              {wishError && <p className="text-xs font-semibold text-[#d94b4b] mt-1">{wishError}</p>}
            </div>

            <button
              type="submit"
              disabled={submittingWish}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold bg-[#2e7d5f] text-white comic-btn cursor-pointer disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              <span>{isSignedIn ? (submittingWish ? 'Posting...' : 'Post Wish') : 'Sign in to Post'}</span>
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 grid sm:grid-cols-2 gap-4">
          {wishes.length === 0 ? (
            <div className="sm:col-span-2 comic-panel p-8 text-center text-sm text-[#1d243b]/70">
              No wishes yet. Post the first one!
            </div>
          ) : (
            wishes.slice(0, 4).map((wish, idx) => {
              const tints = ['bg-[#ffffff]', 'bg-[#dceeff]', 'bg-[#f5b83d]/25', 'bg-[#f5ecd7]'];
              return (
                <article
                  key={wish.id}
                  className={`${tints[idx % tints.length]} border-2 border-[#1d243b] rounded-2xl p-5 flex flex-col justify-between gap-3`}
                >
                  <p className="font-display text-lg font-medium text-[#1d243b] leading-snug">
                    &ldquo;{wish.text}&rdquo;
                  </p>
                  <p className="text-xs text-[#1d243b]/65">
                    {wish.authorName} · {WISH_THEME_LABELS[wish.theme]} · {formatRelativeTime(wish.createdAtMs)}
                  </p>
                </article>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
