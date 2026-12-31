import test from 'node:test';
import assert from 'node:assert/strict';
import { ACHIEVEMENT_DEFS } from '../data/catalog';
import { evaluateAchievements, getLevelTitle } from './achievements';

test('evaluateAchievements unlocks milestones and calculates points accurately', () => {
  const res = evaluateAchievements(
    ACHIEVEMENT_DEFS,
    {
      messagesSent: 1,
      gamesPlayed: 1,
      wishesShared: 1,
      matchesStarted: 0,
      interestsCount: 3,
      socialLinksCount: 1,
      profileComplete: 0,
      bestGameScore: 250,
    },
    []
  );

  assert.ok(res.unlockedIds.includes('first-hello'));
  assert.ok(res.unlockedIds.includes('lantern-keeper'));
  assert.ok(res.unlockedIds.includes('game-night-guest'));
  assert.ok(res.unlockedIds.includes('shared-passions'));
  assert.ok(res.unlockedIds.includes('open-door'));
  assert.equal(res.unlockedIds.includes('sharp-spark'), false);
  assert.equal(res.newlyUnlocked.length, 5);
  assert.equal(res.totalPoints, 50 + 75 + 60 + 60 + 80);
  assert.equal(res.levelTitle, 'Lantern Bearer');
});

test('getLevelTitle maps point tiers properly', () => {
  assert.equal(getLevelTitle(0), 'Evening Guest');
  assert.equal(getLevelTitle(140), 'Fireside Friend');
  assert.equal(getLevelTitle(310), 'Lantern Bearer');
  assert.equal(getLevelTitle(520), 'Warm Host');
  assert.equal(getLevelTitle(800), 'Midnight Luminary');
});
