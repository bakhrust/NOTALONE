export interface TriviaQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  fact: string;
}

export interface MemoryCard {
  id: string;
  pairId: string;
  symbol: string;
  label: string;
  matched: boolean;
}

export interface ScramblePuzzle {
  id: string;
  answer: string;
  scrambled: string;
  hint: string;
}

export const TRIVIA_QUESTIONS: TriviaQuestion[] = [
  {
    id: 't1',
    question: 'Which Pacific island nation is the first major country to welcome the New Year?',
    options: ['Fiji', 'Kiribati', 'New Zealand', 'Japan'],
    correctIndex: 1,
    fact: 'Line Islands in Kiribati sit in UTC+14, making them first to cross midnight.',
  },
  {
    id: 't2',
    question: 'In Spain, how many grapes are traditionally eaten at the stroke of midnight?',
    options: ['Six', 'Ten', 'Twelve', 'Twenty-four'],
    correctIndex: 2,
    fact: 'One grape is eaten on each chime of the clock for good luck in every month ahead.',
  },
  {
    id: 't3',
    question: 'What is the traditional New Year song "Auld Lang Syne" originally written in?',
    options: ['Scots', 'Welsh', 'Gaelic', 'Old Norse'],
    correctIndex: 0,
    fact: 'Robert Burns transcribed the Scots poem in 1788, meaning "for old times’ sake."',
  },
  {
    id: 't4',
    question: 'Which country celebrates Hogmanay on December 31 with torchlight processions?',
    options: ['Ireland', 'Scotland', 'Norway', 'Belgium'],
    correctIndex: 1,
    fact: 'Edinburgh’s Hogmanay is one of the world’s oldest and warmest winter street gatherings.',
  },
  {
    id: 't5',
    question: 'In Japan, how many times are Buddhist temple bells rung on New Year’s Eve?',
    options: ['12 times', '50 times', '108 times', '365 times'],
    correctIndex: 2,
    fact: 'Joya no Kane rings 108 times to symbolically let go of worldly worries before January 1.',
  },
  {
    id: 't6',
    question: 'Which Roman god—with two faces looking back and forward—gives January its name?',
    options: ['Jupiter', 'Janus', 'Saturn', 'Apollo'],
    correctIndex: 1,
    fact: 'Janus represents doorways, transitions, and new beginnings.',
  },
  {
    id: 't7',
    question: 'In Denmark, people sometimes jump off chairs right at midnight to symbolize what?',
    options: [
      'Flying into spring',
      'Leaping into the New Year',
      'Waking up neighbors',
      'Reaching the stars',
    ],
    correctIndex: 1,
    fact: 'It is a playful tradition meant to leave bad luck behind and leap boldly into January.',
  },
  {
    id: 't8',
    question: 'Which color is traditionally associated with new beginnings and peace on New Year’s Eve in Brazil?',
    options: ['White', 'Silver', 'Deep blue', 'Emerald'],
    correctIndex: 0,
    fact: 'Millions gather by the ocean wearing white to welcome calm seas and a peaceful year.',
  },
];

export const MEMORY_SYMBOLS: Array<{ pairId: string; symbol: string; label: string }> = [
  { pairId: 'star', symbol: '✦', label: 'Polar Star' },
  { pairId: 'moon', symbol: '☾', label: 'Crescent Moon' },
  { pairId: 'pine', symbol: '▲', label: 'Winter Pine' },
  { pairId: 'snowflake', symbol: '✳', label: 'Snow Crystal' },
  { pairId: 'lantern', symbol: '◆', label: 'Warm Lantern' },
  { pairId: 'chime', symbol: '◉', label: 'Midnight Chime' },
];

export const SCRAMBLE_PUZZLES: ScramblePuzzle[] = [
  { id: 's1', answer: 'FIREWORKS', scrambled: 'KROWEFIRS', hint: 'Bright blooms in the midnight sky' },
  { id: 's2', answer: 'LANTERN', scrambled: 'NRTLAEN', hint: 'A glowing paper vessel for wishes' },
  { id: 's3', answer: 'MIDNIGHT', scrambled: 'HGTDMINI', hint: 'When old and new years meet' },
  { id: 's4', answer: 'TOGETHER', scrambled: 'GTEROHET', hint: 'How we spend tonight in this lounge' },
  { id: 's5', answer: 'KINDNESS', scrambled: 'NSDSKNIE', hint: 'The easiest gift to share with a stranger' },
  { id: 's6', answer: 'STARLIGHT', scrambled: 'THGLIRATS', hint: 'Gentle glow from a clear winter sky' },
];

export function calculateTriviaPoints(isCorrect: boolean, streak: number, timeLeftSec: number): number {
  if (!isCorrect) return 0;
  const base = 60;
  const streakBonus = Math.min(streak, 4) * 15;
  const speedBonus = Math.max(0, Math.min(20, Math.floor(timeLeftSec)));
  return base + streakBonus + speedBonus;
}

export function createSeededMemoryDeck(seed: number = 42): MemoryCard[] {
  const deck: MemoryCard[] = [];
  for (const item of MEMORY_SYMBOLS) {
    deck.push({ id: `${item.pairId}_a`, pairId: item.pairId, symbol: item.symbol, label: item.label, matched: false });
    deck.push({ id: `${item.pairId}_b`, pairId: item.pairId, symbol: item.symbol, label: item.label, matched: false });
  }

  let state = seed >>> 0;
  const nextRand = () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0xffffffff;
  };

  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function calculateMemoryScore(moves: number, durationSec: number): number {
  const base = 520;
  const movePenalty = Math.max(0, moves - MEMORY_SYMBOLS.length) * 20;
  const timePenalty = Math.max(0, Math.floor(durationSec / 2));
  return Math.max(120, base - movePenalty - timePenalty);
}

export function checkScrambleGuess(guess: string, answer: string): boolean {
  return guess.trim().toUpperCase() === answer.trim().toUpperCase();
}

export function calculateScrambleScore(solvedCount: number, hintsUsed: number, durationSec: number): number {
  const base = solvedCount * 100;
  const hintPenalty = hintsUsed * 20;
  const timeBonus = solvedCount > 0 ? Math.max(0, 60 - Math.floor(durationSec / 2)) : 0;
  return Math.max(0, base - hintPenalty + timeBonus);
}
