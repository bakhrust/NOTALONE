import test from 'node:test';
import assert from 'node:assert/strict';
import { formatRelativeTime, getNewYearCountdown, padTwo } from './countdown';

test('getNewYearCountdown computes hours/minutes/seconds remaining on Dec 31', () => {
  const sample = new Date(2026, 11, 31, 22, 30, 15);
  const result = getNewYearCountdown(sample);
  assert.equal(result.targetYear, 2027);
  assert.equal(result.days, 0);
  assert.equal(result.hours, 1);
  assert.equal(result.minutes, 29);
  assert.equal(result.seconds, 45);
  assert.equal(result.isNewYearDay, false);
});

test('getNewYearCountdown flags New Year Day on January 1', () => {
  const sample = new Date(2027, 0, 1, 0, 15, 0);
  const result = getNewYearCountdown(sample);
  assert.equal(result.isNewYearDay, true);
  assert.equal(result.targetYear, 2028);
});

test('padTwo formats single-digit values cleanly', () => {
  assert.equal(padTwo(0), '00');
  assert.equal(padTwo(7), '07');
  assert.equal(padTwo(42), '42');
});

test('formatRelativeTime produces plain-English relative strings', () => {
  const now = 1_700_000_000_000;
  assert.equal(formatRelativeTime(now - 10_000, now), 'Just now');
  assert.equal(formatRelativeTime(now - 5 * 60_000, now), '5m ago');
  assert.equal(formatRelativeTime(now - 2 * 3600_000, now), '2h ago');
  assert.equal(formatRelativeTime(now - 3 * 86400_000, now), '3d ago');
});
