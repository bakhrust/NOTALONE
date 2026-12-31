import { FormEvent, useState } from 'react';
import { LogOut, X } from 'lucide-react';
import { INTEREST_OPTIONS, MOOD_LABELS } from '../data/catalog';
import { MemberMood, SocialLinks, UserProfile } from '../types';
import { normalizeSocialUrl } from '../utils/matching';
import { Avatar } from './Avatar';

interface ProfileModalProps {
  profile: UserProfile;
  userEmail: string | null;
  isOnboarding?: boolean;
  onClose: () => void;
  onSave: (updates: {
    displayName: string;
    city: string;
    bio: string;
    mood: MemberMood;
    interests: string[];
    socialLinks: SocialLinks;
    isPublic: boolean;
  }) => Promise<void>;
  onSignOut: () => Promise<void>;
}

const SOCIAL_FIELDS: Array<{
  key: keyof SocialLinks;
  label: string;
  placeholder: string;
}> = [
  { key: 'instagram', label: 'Instagram', placeholder: '@username' },
  { key: 'telegram', label: 'Telegram', placeholder: '@username' },
  { key: 'x', label: 'X (Twitter)', placeholder: '@username' },
  { key: 'discord', label: 'Discord', placeholder: 'your.handle' },
  { key: 'tiktok', label: 'TikTok', placeholder: '@username' },
  { key: 'linkedin', label: 'LinkedIn', placeholder: 'https://linkedin.com/in/...' },
  { key: 'website', label: 'Website', placeholder: 'https://...' },
];

export function ProfileModal({
  profile,
  userEmail,
  isOnboarding = false,
  onClose,
  onSave,
  onSignOut,
}: ProfileModalProps) {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [city, setCity] = useState(profile.city);
  const [bio, setBio] = useState(profile.bio);
  const [mood, setMood] = useState<MemberMood>(profile.mood);
  const [interests, setInterests] = useState<string[]>(profile.interests);
  const [isPublic, setIsPublic] = useState<boolean>(profile.isPublic);
  const [socialDraft, setSocialDraft] = useState<SocialLinks>({ ...profile.socialLinks });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const toggleInterest = (id: string) => {
    setInterests((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 8) {
        setError('Pick up to 8 interests.');
        return prev;
      }
      setError(null);
      return [...prev, id];
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanName = displayName.trim();
    if (!cleanName) {
      setError('Display name is required.');
      return;
    }

    const cleanedLinks: SocialLinks = {};
    for (const field of SOCIAL_FIELDS) {
      const raw = socialDraft[field.key] ?? '';
      const check = normalizeSocialUrl(field.key, raw);
      if (check.error) {
        setError(check.error);
        return;
      }
      if (check.value) cleanedLinks[field.key] = check.value;
    }

    setError(null);
    setSaving(true);
    try {
      await onSave({
        displayName: cleanName.slice(0, 60),
        city: city.trim().slice(0, 80),
        bio: bio.trim().slice(0, 280),
        mood,
        interests,
        socialLinks: cleanedLinks,
        isPublic,
      });
      onClose();
    } catch {
      setError('Could not save. Try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Edit your profile and social links"
      className="fixed inset-0 z-50 bg-[#1d243b]/55 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto salon-scroll comic-card p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b-2 border-[#1d243b]/15 mb-5">
          <div className="flex items-center gap-3">
            <Avatar name={displayName || profile.displayName} photoURL={profile.photoURL} size="lg" />
            <div>
              <h2 className="font-display text-2xl font-bold text-[#1d243b]">
                {isOnboarding ? 'Fill out your profile' : 'Your Profile'}
              </h2>
              <p className="text-xs text-[#1d243b]/65">
                {isOnboarding
                  ? 'Add your city, interests, and social links so people can find you.'
                  : userEmail
                    ? `${userEmail} (private)`
                    : 'Google Account'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile editor"
            className="text-[#1d243b] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="profile-name" className="block text-xs font-bold text-[#1d243b] mb-1">
                Name
              </label>
              <input
                id="profile-name"
                type="text"
                maxLength={60}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-xl bg-[#fdf6e7] border-2 border-[#1d243b] px-3 py-2 text-base text-[#1d243b]"
              />
            </div>
            <div>
              <label htmlFor="profile-city" className="block text-xs font-bold text-[#1d243b] mb-1">
                City
              </label>
              <input
                id="profile-city"
                type="text"
                maxLength={80}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="London"
                className="w-full rounded-xl bg-[#fdf6e7] border-2 border-[#1d243b] px-3 py-2 text-base text-[#1d243b]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="profile-mood" className="block text-xs font-bold text-[#1d243b] mb-1">
              Mood
            </label>
            <select
              id="profile-mood"
              value={mood}
              onChange={(e) => setMood(e.target.value as MemberMood)}
              className="w-full rounded-xl bg-[#fdf6e7] border-2 border-[#1d243b] px-3 py-2 text-base text-[#1d243b]"
            >
              {Object.entries(MOOD_LABELS).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="profile-bio" className="block text-xs font-bold text-[#1d243b] mb-1">
              About you
            </label>
            <textarea
              id="profile-bio"
              rows={2}
              maxLength={280}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Say hi in a sentence or two..."
              className="w-full rounded-xl bg-[#fdf6e7] border-2 border-[#1d243b] px-3 py-2 text-base text-[#1d243b]"
            />
          </div>

          <div>
            <p className="text-xs font-bold text-[#1d243b] mb-2">
              Interests ({interests.length}/8)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {INTEREST_OPTIONS.map((opt) => {
                const active = interests.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggleInterest(opt.id)}
                    aria-pressed={active}
                    className={`px-3 py-1 text-xs font-semibold rounded-lg border-2 cursor-pointer ${
                      active
                        ? 'bg-[#2e7d5f] border-[#1d243b] text-white'
                        : 'bg-white border-[#1d243b]/20 text-[#1d243b]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t-2 border-[#1d243b]/10">
            <h3 className="font-display text-lg font-bold text-[#1d243b] mb-2">Social Links</h3>
            <div className="grid sm:grid-cols-2 gap-3">
              {SOCIAL_FIELDS.map((field) => (
                <div key={field.key}>
                  <label htmlFor={`social-${field.key}`} className="block text-xs font-bold text-[#1d243b] mb-1">
                    {field.label}
                  </label>
                  <input
                    id={`social-${field.key}`}
                    type="text"
                    value={socialDraft[field.key] ?? ''}
                    onChange={(e) =>
                      setSocialDraft((prev) => ({ ...prev, [field.key]: e.target.value }))
                    }
                    placeholder={field.placeholder}
                    className="w-full rounded-xl bg-[#fdf6e7] border-2 border-[#1d243b] px-3 py-2 text-base text-[#1d243b]"
                  />
                </div>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-xs font-semibold text-[#1d243b] cursor-pointer">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="w-4 h-4 accent-[#2e7d5f]"
            />
            <span>Show my profile in Find a Friend</span>
          </label>

          {error && <p className="text-xs font-bold text-[#d94b4b]">{error}</p>}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t-2 border-[#1d243b]/15">
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1d243b]/70 hover:text-[#d94b4b] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign out</span>
            </button>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-bold text-[#1d243b]/75 hover:text-[#1d243b] cursor-pointer"
              >
                {isOnboarding ? 'Skip for now' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 text-xs font-bold bg-[#f5b83d] text-[#1d243b] comic-btn cursor-pointer disabled:opacity-60"
              >
                {saving ? 'Saving...' : isOnboarding ? 'Save Profile' : 'Save'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
