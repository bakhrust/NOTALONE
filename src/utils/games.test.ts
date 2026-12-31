import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MEMORY_SYMBOLS,
  calculateMemoryScore,
  calculateScrambleScore,
  calculateTriviaPoints,
  checkScrambleGuess,
  createSeededMemoryDeck,
} from './games';

test('calculateTriviaPoints awards base, streak, and speed bonus only when correct', () => {
  assert.equal(calculateTriviaPoints(false, 5, 15), 0);
  assert.equal(calculateTriviaPoints(true, 0, 0), 60);
  assert.equal(calculateTriviaPoints(true, 3, 12), 60 + 45 + 12);
});

test('createSeededMemoryDeck produces balanced pairs deterministically', () => {
  const deckA = createSeededMemoryDeck(123);
  const deckB = createSeededMemoryDeck(123);
  assert.equal(deckA.length, MEMORY_SYMBOLS.length * 2);
  assert.deepEqual(
    deckA.map((c) => c.id),
    deckB.map((c) => c.id)
  );
});

test('memory and scramble scoring remain bounded and accurate', () => {
  assert.equal(calculateMemoryScore(6, 20), 510);
  assert.ok(calculateMemoryScore(50, 200) >= 120);
  assert.equal(checkScrambleGuess('  lantern ', 'LANTERN'), true);
  assert.equal(checkScrambleGuess('candle', 'LANTERN'), false);
  assert.equal(calculateScrambleScore(4, 1, 40), 400 - 20 + 40);
});
