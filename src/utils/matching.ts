import { SocialLinks, UserProfile } from '../types';

export interface MatchResult {
  member: UserProfile;
  sharedInterests: string[];
  matchPercent: number;
}

/**
 * Computes interest overlap and a friendly match percentage between selected
 * interests and a candidate community member.
 */
export function calculateMatchScore(
  myInterests: string[],
  candidateInterests: string[]
): { sharedInterests: string[]; matchPercent: number } {
  const cleanMine = Array.from(new Set(myInterests.map((i) => i.trim().toLowerCase()).filter(Boolean)));
  const cleanThem = Array.from(
    new Set(candidateInterests.map((i) => i.trim().toLowerCase()).filter(Boolean))
  );

  if (cleanMine.length === 0 || cleanThem.length === 0) {
    return { sharedInterests: [], matchPercent: 0 };
  }

  const themSet = new Set(cleanThem);
  const shared = cleanMine.filter((item) => themSet.has(item));
  const unionSize = new Set([...cleanMine, ...cleanThem]).size;
  const overlapRatio = shared.length / Math.min(cleanMine.length, cleanThem.length);
  const jaccardRatio = unionSize > 0 ? shared.length / unionSize : 0;

  // Blend overlap and Jaccard so sharing 3 of 4 interests feels meaningfully high
  const blended = Math.round((overlapRatio * 0.65 + jaccardRatio * 0.35) * 100);
  return {
    sharedInterests: shared,
    matchPercent: shared.length === 0 ? 0 : Math.min(99, Math.max(15, blended)),
  };
}

export function rankMembersByInterests(
  members: UserProfile[],
  activeInterests: string[],
  excludeUid?: string
): MatchResult[] {
  return members
    .filter((m) => (excludeUid ? m.uid !== excludeUid : true))
    .map((member) => {
      const { sharedInterests, matchPercent } = calculateMatchScore(
        activeInterests,
        member.interests
      );
      return { member, sharedInterests, matchPercent };
    })
    .sort((a, b) => {
      if (b.sharedInterests.length !== a.sharedInterests.length) {
        return b.sharedInterests.length - a.sharedInterests.length;
      }
      if (b.matchPercent !== a.matchPercent) {
        return b.matchPercent - a.matchPercent;
      }
      return b.member.points - a.member.points;
    });
}

const SAFE_HTTPS_REGEX = /^https:\/\/[a-zA-Z0-9._\-/:?=&%#@+]+$/;

export function normalizeSocialUrl(
  platform: keyof SocialLinks,
  rawValue: string
): { value: string; error: string | null } {
  const trimmed = rawValue.trim();
  if (!trimmed) {
    return { value: '', error: null };
  }

  if (platform === 'discord') {
    if (trimmed.length > 80) {
      return { value: '', error: 'Discord handle must be 80 characters or fewer.' };
    }
    return { value: trimmed, error: null };
  }

  let normalized = trimmed;
  if (trimmed.startsWith('@')) {
    const handle = trimmed.slice(1).replace(/[^a-zA-Z0-9._-]/g, '');
    if (!handle) {
      return { value: '', error: `Enter a valid ${platform} handle or https:// URL.` };
    }
    if (platform === 'instagram') normalized = `https://instagram.com/${handle}`;
    else if (platform === 'telegram') normalized = `https://t.me/${handle}`;
    else if (platform === 'x') normalized = `https://x.com/${handle}`;
    else if (platform === 'tiktok') normalized = `https://tiktok.com/@${handle}`;
    else return { value: '', error: `Please enter a full https:// URL for ${platform}.` };
  } else if (!/^https?:\/\//i.test(trimmed)) {
    normalized = `https://${trimmed}`;
  } else if (/^http:\/\//i.test(trimmed)) {
    normalized = `https://${trimmed.slice(7)}`;
  }

  if (normalized.length > 300 || !SAFE_HTTPS_REGEX.test(normalized)) {
    return {
      value: '',
      error: `Enter a valid https:// URL for ${platform} (no spaces or special scripts).`,
    };
  }

  return { value: normalized, error: null };
}

export function countSocialLinks(links: SocialLinks | undefined): number {
  if (!links) return 0;
  return Object.values(links).filter((v) => typeof v === 'string' && v.trim().length > 0).length;
}
