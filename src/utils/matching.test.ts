import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateMatchScore,
  countSocialLinks,
  normalizeSocialUrl,
  rankMembersByInterests,
} from './matching';
import { UserProfile } from '../types';

const makeMember = (uid: string, interests: string[], points = 100): UserProfile => ({
  uid,
  displayName: uid,
  photoURL: '',
  bio: '',
  city: 'City',
  mood: 'ready-to-chat',
  interests,
  socialLinks: {},
  points,
  messagesSent: 0,
  gamesPlayed: 0,
  wishesShared: 0,
  matchesStarted: 0,
  unlockedAchievements: [],
  isPublic: true,
});

test('calculateMatchScore returns 0 for disjoint interests and high score for overlap', () => {
  assert.deepEqual(calculateMatchScore(['music', 'books'], ['travel', 'gaming']), {
    sharedInterests: [],
    matchPercent: 0,
  });

  const overlap = calculateMatchScore(['music', 'books', 'cinema'], ['music', 'books', 'tech']);
  assert.deepEqual(overlap.sharedInterests, ['music', 'books']);
  assert.ok(overlap.matchPercent >= 55 && overlap.matchPercent <= 99);
});

test('rankMembersByInterests sorts members by shared interest count and excludes self', () => {
  const members = [
    makeMember('self', ['music', 'cinema']),
    makeMember('low', ['travel']),
    makeMember('high', ['music', 'cinema', 'books']),
    makeMember('mid', ['music', 'gaming']),
  ];
  const ranked = rankMembersByInterests(members, ['music', 'cinema'], 'self');
  assert.deepEqual(
    ranked.map((r) => r.member.uid),
    ['high', 'mid', 'low']
  );
});

test('normalizeSocialUrl safely handles handles, http upgrade, and blocks javascript URLs', () => {
  assert.deepEqual(normalizeSocialUrl('instagram', '@winter.friend'), {
    value: 'https://instagram.com/winter.friend',
    error: null,
  });
  assert.deepEqual(normalizeSocialUrl('website', 'http://example.org/hello'), {
    value: 'https://example.org/hello',
    error: null,
  });
  const blocked = normalizeSocialUrl('website', 'javascript:alert(1)');
  assert.ok(blocked.error !== null);
  assert.equal(blocked.value, '');
  assert.equal(countSocialLinks({ instagram: 'https://instagram.com/a', discord: 'user1', x: '' }), 2);
});
