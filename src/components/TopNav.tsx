import { Award, Gamepad2, Home, MessageCircle, Users } from 'lucide-react';
import { NavSection, UserProfile } from '../types';
import { Avatar } from './Avatar';

interface TopNavProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  userProfile: UserProfile | null;
  isSignedIn: boolean;
  isSigningIn: boolean;
  onSignIn: () => void;
  onOpenProfile: () => void;
}

const NAV_ITEMS: Array<{ id: NavSection; label: string; icon: typeof Home }> = [
  { id: 'lounge', label: 'Home', icon: Home },
  { id: 'chat', label: 'Chat', icon: MessageCircle },
  { id: 'match', label: 'Match', icon: Users },
  { id: 'games', label: 'Games', icon: Gamepad2 },
  { id: 'achievements', label: 'Badges', icon: Award },
];

export function TopNav({
  activeSection,
  onNavigate,
  userProfile,
  isSignedIn,
  isSigningIn,
  onSignIn,
  onOpenProfile,
}: TopNavProps) {
  return (
    <>
      <header className="sticky top-0 z-30 bg-[#fdf6e7] border-b-2 border-[#1d243b]">
        <div className="max-w-6xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onNavigate('lounge')}
            className="font-display text-lg md:text-xl font-bold tracking-tight text-[#1d243b] whitespace-nowrap shrink-0 cursor-pointer"
          >
            You Are Not Alone
          </button>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6 text-sm font-semibold">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? 'text-[#d94b4b]'
                      : 'text-[#1d243b]/75 hover:text-[#1d243b]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 -bottom-1 h-[3px] rounded-full bg-[#d94b4b]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            {isSignedIn && userProfile ? (
              <button
                type="button"
                onClick={onOpenProfile}
                aria-label="Open your profile and social links"
                className="inline-flex items-center gap-2 pl-1 pr-3 py-1 bg-[#f5b83d] text-[#1d243b] text-xs sm:text-sm font-semibold comic-btn whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Avatar name={userProfile.displayName} photoURL={userProfile.photoURL} size="sm" />
                <span className="max-w-[96px] sm:max-w-[110px] truncate">
                  {userProfile.displayName.split(' ')[0]}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                disabled={isSigningIn}
                className="inline-flex items-center justify-center px-3.5 sm:px-4 py-2 text-xs font-bold bg-[#f5b83d] text-[#1d243b] comic-btn whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                {isSigningIn ? 'Signing in...' : 'Sign in'}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Fixed bottom navigation bar for mobile (replaces hamburger menu) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#fdf6e7] border-t-2 border-[#1d243b] px-1 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))]"
      >
        <div className="grid grid-cols-5 gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#f5b83d] text-[#1d243b] border-2 border-[#1d243b]'
                    : 'text-[#1d243b]/70 border-2 border-transparent hover:text-[#1d243b]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="leading-none">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
