import { useMemo, useState } from 'react';
import { MessageCircle, X } from 'lucide-react';
import { INTEREST_OPTIONS, MOOD_LABELS } from '../data/catalog';
import { UserProfile } from '../types';
import { rankMembersByInterests } from '../utils/matching';
import { Avatar } from './Avatar';
import { SocialLinksBar } from './SocialLinksBar';

interface MatchViewProps {
  members: UserProfile[];
  currentUser: UserProfile | null;
  isSignedIn: boolean;
  onSignIn: () => void;
  onOpenProfile: () => void;
  onStartDirectChat: (member: UserProfile) => Promise<void>;
  onNotify: (message: string) => void;
  onOpenGeneralChat: () => void;
}

const INTEREST_LABEL_MAP = Object.fromEntries(
  INTEREST_OPTIONS.map((opt) => [opt.id, opt.label])
);

export function MatchView({
  members,
  currentUser,
  isSignedIn,
  onSignIn,
  onOpenProfile,
  onStartDirectChat,
  onNotify,
  onOpenGeneralChat,
}: MatchViewProps) {
  const [selectedInterests, setSelectedInterests] = useState<string[]>(
    currentUser?.interests && currentUser.interests.length > 0
      ? currentUser.interests
      : ['music', 'cinema', 'books']
  );
  const [moodFilter, setMoodFilter] = useState<string>('all');
  const [selectedMember, setSelectedMember] = useState<UserProfile | null>(null);
  const [startingChat, setStartingChat] = useState(false);

  const toggleInterest = (id: string) => {
    setSelectedInterests((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const rankedMatches = useMemo(() => {
    const filtered =
      moodFilter === 'all' ? members : members.filter((m) => m.mood === moodFilter);
    return rankMembersByInterests(filtered, selectedInterests, currentUser?.uid);
  }, [members, moodFilter, selectedInterests, currentUser?.uid]);

  const handleMessageClick = async (member: UserProfile) => {
    if (!isSignedIn) {
      onNotify('Sign in with Google to chat with members.');
      onSignIn();
      return;
    }
    setStartingChat(true);
    try {
      await onStartDirectChat(member);
      setSelectedMember(null);
    } finally {
      setStartingChat(false);
    }
  };

  return (
    <section className="max-w-6xl mx-auto px-4 md:px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <h1 className="font-display text-3xl md:text-4xl font-bold text-[#1d243b]">
          Find a Friend
        </h1>
        <button
          type="button"
          onClick={isSignedIn ? onOpenProfile : onSignIn}
          className="px-4 py-2 text-xs font-bold bg-[#f5b83d] text-[#1d243b] comic-btn whitespace-nowrap shrink-0 cursor-pointer"
        >
          {isSignedIn ? 'Edit Profile' : 'Join Directory'}
        </button>
      </div>

      {/* Compact interest filter */}
      <div className="comic-panel p-4 mb-7 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <label htmlFor="mood-filter-select" className="text-xs font-bold text-[#1d243b]">
              Mood:
            </label>
            <select
              id="mood-filter-select"
              value={moodFilter}
              onChange={(e) => setMoodFilter(e.target.value)}
              className="rounded-lg bg-white border-2 border-[#1d243b] px-2.5 py-1.5 text-base text-[#1d243b] focus:outline-none"
            >
              <option value="all">All</option>
              {Object.entries(MOOD_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          {selectedInterests.length > 0 && (
            <button
              type="button"
              onClick={() => setSelectedInterests([])}
              className="text-xs font-bold text-[#d94b4b] hover:underline cursor-pointer"
            >
              Clear interests
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {INTEREST_OPTIONS.map((interest) => {
            const active = selectedInterests.includes(interest.id);
            return (
              <button
                key={interest.id}
                type="button"
                onClick={() => toggleInterest(interest.id)}
                aria-pressed={active}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg border-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#2e7d5f] border-[#1d243b] text-white'
                    : 'bg-white border-[#1d243b]/20 text-[#1d243b] hover:border-[#1d243b]'
                }`}
              >
                {interest.label}
              </button>
            );
          })}
        </div>
      </div>

      {rankedMatches.length === 0 ? (
        <div className="py-12 px-6 text-center comic-card">
          {!isSignedIn ? (
            <>
              <p className="font-display text-xl font-bold text-[#1d243b] mb-2">
                Sign in to find friends
              </p>
              <p className="text-sm text-[#1d243b]/70 mb-4">
                Real members appear here once you sign in with Google.
              </p>
              <button
                type="button"
                onClick={onSignIn}
                className="px-5 py-2.5 text-xs font-bold bg-[#f5b83d] text-[#1d243b] comic-btn cursor-pointer"
              >
                Sign in with Google
              </button>
            </>
          ) : members.filter((m) => m.uid !== currentUser?.uid).length === 0 ? (
            <>
              <p className="font-display text-xl font-bold text-[#1d243b] mb-2">
                No other members yet
              </p>
              <p className="text-sm text-[#1d243b]/70 mb-4">
                You are among the first here. Say hello in the General Chat while others join!
              </p>
              <button
                type="button"
                onClick={onOpenGeneralChat}
                className="px-5 py-2.5 text-xs font-bold bg-[#d94b4b] text-white comic-btn cursor-pointer"
              >
                Open General Chat
              </button>
            </>
          ) : (
            <>
              <p className="font-display text-xl font-bold text-[#1d243b] mb-3">
                No matches for that mood
              </p>
              <button
                type="button"
                onClick={() => setMoodFilter('all')}
                className="px-4 py-2 text-xs font-bold bg-[#f5b83d] comic-btn cursor-pointer"
              >
                Show Everyone
              </button>
            </>
          )}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {rankedMatches.map(({ member, sharedInterests, matchPercent }) => (
            <article key={member.uid} className="comic-card p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={member.displayName} photoURL={member.photoURL} size="md" />
                    <div className="min-w-0">
                      <h2 className="font-display text-lg font-bold text-[#1d243b] truncate">
                        {member.displayName}
                      </h2>
                      <p className="text-xs text-[#1d243b]/65 truncate">
                        {member.city || 'Worldwide'} · {MOOD_LABELS[member.mood]}
                      </p>
                    </div>
                  </div>
                  {selectedInterests.length > 0 && matchPercent > 0 && (
                    <span className="font-mono-nums text-xs font-bold text-[#2e7d5f] whitespace-nowrap shrink-0">
                      {matchPercent}%
                    </span>
                  )}
                </div>

                <p className="text-sm text-[#1d243b]/85 leading-relaxed mb-3 line-clamp-2">
                  {member.bio || 'Happy to chat tonight!'}
                </p>

                <p className="text-xs text-[#1d243b]/65">
                  {member.interests.map((id) => INTEREST_LABEL_MAP[id] || id).join(' · ')}
                  {sharedInterests.length > 0 && (
                    <span className="block text-[#2e7d5f] font-semibold mt-1">
                      Shared: {sharedInterests.map((id) => INTEREST_LABEL_MAP[id] || id).join(', ')}
                    </span>
                  )}
                </p>
              </div>

              <div className="pt-3 border-t-2 border-[#1d243b]/10 space-y-3">
                <SocialLinksBar links={member.socialLinks} compact />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleMessageClick(member)}
                    disabled={startingChat}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold bg-[#d94b4b] text-white comic-btn cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Message</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedMember(member)}
                    className="px-3 py-2 text-xs font-bold bg-[#fdf6e7] text-[#1d243b] border-2 border-[#1d243b] rounded-xl cursor-pointer hover:bg-[#f5b83d]/40"
                  >
                    Profile
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {selectedMember && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${selectedMember.displayName} profile`}
          className="fixed inset-0 z-50 bg-[#1d243b]/55 flex items-center justify-center p-4"
          onClick={() => setSelectedMember(null)}
        >
          <div
            className="w-full max-w-md comic-card p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="flex items-center gap-3">
                <Avatar name={selectedMember.displayName} photoURL={selectedMember.photoURL} size="lg" />
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#1d243b]">
                    {selectedMember.displayName}
                  </h2>
                  <p className="text-xs text-[#1d243b]/65">
                    {selectedMember.city || 'Worldwide'} · {MOOD_LABELS[selectedMember.mood]}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMember(null)}
                aria-label="Close member profile"
                className="cursor-pointer text-[#1d243b]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-[#1d243b]/85 leading-relaxed mb-4">
              {selectedMember.bio || 'Happy to chat tonight!'}
            </p>

            <div className="mb-4">
              <h3 className="text-xs font-bold text-[#1d243b]/60 mb-1">Interests</h3>
              <p className="text-sm font-medium text-[#1d243b]">
                {selectedMember.interests.map((id) => INTEREST_LABEL_MAP[id] || id).join(' · ') || 'None yet'}
              </p>
            </div>

            <div className="mb-5 pt-3 border-t-2 border-[#1d243b]/10">
              <h3 className="text-xs font-bold text-[#1d243b]/60 mb-2">Social Links</h3>
              <SocialLinksBar links={selectedMember.socialLinks} />
            </div>

            <button
              type="button"
              onClick={() => handleMessageClick(selectedMember)}
              className="w-full py-2.5 text-sm font-bold bg-[#d94b4b] text-white comic-btn cursor-pointer"
            >
              Start Chat
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
