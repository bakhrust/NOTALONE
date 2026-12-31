import { FormEvent, useEffect, useRef, useState } from 'react';
import { ArrowLeft, RotateCcw, Trophy } from 'lucide-react';
import {
  GAME_MEMORY_IMAGE,
  GAME_SCRAMBLE_IMAGE,
  GAME_TRIVIA_IMAGE,
} from '../data/catalog';
import { GameId, GameScoreRecord } from '../types';
import {
  MEMORY_SYMBOLS,
  MemoryCard,
  SCRAMBLE_PUZZLES,
  TRIVIA_QUESTIONS,
  calculateMemoryScore,
  calculateScrambleScore,
  calculateTriviaPoints,
  checkScrambleGuess,
  createSeededMemoryDeck,
} from '../utils/games';

interface GamesViewProps {
  scores: GameScoreRecord[];
  onRecordScore: (result: {
    gameId: GameId;
    score: number;
    accuracy: number;
    durationSec: number;
  }) => Promise<void>;
  isSignedIn: boolean;
}

const GAME_META: Record<GameId, { title: string; subtitle: string; image: string; btnBg: string }> = {
  trivia: {
    title: 'New Year Trivia',
    subtitle: '8 quick questions about global traditions.',
    image: GAME_TRIVIA_IMAGE,
    btnBg: 'bg-[#f5b83d] text-[#1d243b]',
  },
  memory: {
    title: 'Memory Match',
    subtitle: 'Match 6 winter pairs in the fewest moves.',
    image: GAME_MEMORY_IMAGE,
    btnBg: 'bg-[#2e7d5f] text-white',
  },
  scramble: {
    title: 'Word Scramble',
    subtitle: 'Unscramble 6 holiday words.',
    image: GAME_SCRAMBLE_IMAGE,
    btnBg: 'bg-[#d94b4b] text-white',
  },
};

export function GamesView({ scores, onRecordScore }: GamesViewProps) {
  const [activeGame, setActiveGame] = useState<GameId | null>(null);
  const [leaderboardFilter, setLeaderboardFilter] = useState<'all' | GameId>('all');
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  // Trivia state
  const [triviaIndex, setTriviaIndex] = useState(0);
  const [triviaSelected, setTriviaSelected] = useState<number | null>(null);
  const [triviaScore, setTriviaScore] = useState(0);
  const [triviaCorrect, setTriviaCorrect] = useState(0);
  const [triviaStreak, setTriviaStreak] = useState(0);
  const [triviaDone, setTriviaDone] = useState(false);
  const [triviaTimeLeft, setTriviaTimeLeft] = useState(20);
  const triviaStartRef = useRef<number>(Date.now());

  // Memory state
  const [memorySeed, setMemorySeed] = useState(101);
  const [cards, setCards] = useState<MemoryCard[]>(() => createSeededMemoryDeck(101));
  const [flippedIds, setFlippedIds] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [memoryDone, setMemoryDone] = useState(false);
  const [memoryScore, setMemoryScore] = useState(0);
  const [memoryLocked, setMemoryLocked] = useState(false);
  const memoryStartRef = useRef<number>(Date.now());

  // Scramble state
  const [scrambleIdx, setScrambleIdx] = useState(0);
  const [scrambleGuess, setScrambleGuess] = useState('');
  const [scrambleHintShown, setScrambleHintShown] = useState(false);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [solvedCount, setSolvedCount] = useState(0);
  const [scrambleFeedback, setScrambleFeedback] = useState<string | null>(null);
  const [scrambleDone, setScrambleDone] = useState(false);
  const [scrambleFinalScore, setScrambleFinalScore] = useState(0);
  const scrambleStartRef = useRef<number>(Date.now());

  useEffect(() => {
    if (activeGame !== 'trivia' || triviaDone || triviaSelected !== null) return;
    if (triviaTimeLeft <= 0) {
      setTriviaSelected(-1);
      setTriviaStreak(0);
      return;
    }
    const timer = window.setTimeout(() => setTriviaTimeLeft((t) => t - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [activeGame, triviaDone, triviaSelected, triviaTimeLeft]);

  const startTrivia = () => {
    setActiveGame('trivia');
    setTriviaIndex(0);
    setTriviaSelected(null);
    setTriviaScore(0);
    setTriviaCorrect(0);
    setTriviaStreak(0);
    setTriviaDone(false);
    setTriviaTimeLeft(20);
    triviaStartRef.current = Date.now();
  };

  const handleTriviaOption = (optionIdx: number) => {
    if (triviaSelected !== null) return;
    const question = TRIVIA_QUESTIONS[triviaIndex];
    const isCorrect = optionIdx === question.correctIndex;
    setTriviaSelected(optionIdx);
    if (isCorrect) {
      const gained = calculateTriviaPoints(true, triviaStreak, triviaTimeLeft);
      setTriviaScore((s) => s + gained);
      setTriviaCorrect((c) => c + 1);
      setTriviaStreak((st) => st + 1);
    } else {
      setTriviaStreak(0);
    }
  };

  const nextTriviaQuestion = async () => {
    if (triviaIndex + 1 >= TRIVIA_QUESTIONS.length) {
      setTriviaDone(true);
      const durationSec = Math.max(1, Math.round((Date.now() - triviaStartRef.current) / 1000));
      const accuracy = Math.round((triviaCorrect / TRIVIA_QUESTIONS.length) * 100);
      await onRecordScore({ gameId: 'trivia', score: triviaScore, accuracy, durationSec });
    } else {
      setTriviaIndex((i) => i + 1);
      setTriviaSelected(null);
      setTriviaTimeLeft(20);
    }
  };

  const startMemory = () => {
    const nextSeed = memorySeed + 37;
    setMemorySeed(nextSeed);
    setCards(createSeededMemoryDeck(nextSeed));
    setFlippedIds([]);
    setMoves(0);
    setMemoryDone(false);
    setMemoryScore(0);
    setMemoryLocked(false);
    memoryStartRef.current = Date.now();
    setActiveGame('memory');
  };

  const handleCardClick = (cardId: string) => {
    if (memoryLocked || memoryDone) return;
    const card = cards.find((c) => c.id === cardId);
    if (!card || card.matched || flippedIds.includes(cardId)) return;

    const nextFlipped = [...flippedIds, cardId];
    setFlippedIds(nextFlipped);

    if (nextFlipped.length === 2) {
      const [firstId, secondId] = nextFlipped;
      const first = cards.find((c) => c.id === firstId);
      const second = cards.find((c) => c.id === secondId);
      const nextMoves = moves + 1;
      setMoves(nextMoves);

      if (first && second && first.pairId === second.pairId) {
        const updated = cards.map((c) =>
          c.pairId === first.pairId ? { ...c, matched: true } : c
        );
        setCards(updated);
        setFlippedIds([]);

        if (updated.every((c) => c.matched)) {
          const durationSec = Math.max(1, Math.round((Date.now() - memoryStartRef.current) / 1000));
          const computedScore = calculateMemoryScore(nextMoves, durationSec);
          const accuracy = Math.min(100, Math.round((MEMORY_SYMBOLS.length / nextMoves) * 100));
          setMemoryScore(computedScore);
          setMemoryDone(true);
          void onRecordScore({ gameId: 'memory', score: computedScore, accuracy, durationSec });
        }
      } else {
        setMemoryLocked(true);
        window.setTimeout(() => {
          setFlippedIds([]);
          setMemoryLocked(false);
        }, 650);
      }
    }
  };

  const startScramble = () => {
    setActiveGame('scramble');
    setScrambleIdx(0);
    setScrambleGuess('');
    setScrambleHintShown(false);
    setHintsUsed(0);
    setSolvedCount(0);
    setScrambleFeedback(null);
    setScrambleDone(false);
    setScrambleFinalScore(0);
    scrambleStartRef.current = Date.now();
  };

  const finishScramble = async (finalSolved: number, finalHints: number) => {
    const durationSec = Math.max(1, Math.round((Date.now() - scrambleStartRef.current) / 1000));
    const score = calculateScrambleScore(finalSolved, finalHints, durationSec);
    const accuracy = Math.round((finalSolved / SCRAMBLE_PUZZLES.length) * 100);
    setScrambleFinalScore(score);
    setScrambleDone(true);
    await onRecordScore({ gameId: 'scramble', score, accuracy, durationSec });
  };

  const handleScrambleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const puzzle = SCRAMBLE_PUZZLES[scrambleIdx];
    if (checkScrambleGuess(scrambleGuess, puzzle.answer)) {
      const nextSolved = solvedCount + 1;
      setSolvedCount(nextSolved);
      setScrambleGuess('');
      setScrambleHintShown(false);
      setScrambleFeedback(`Nice! It was ${puzzle.answer}.`);
      if (scrambleIdx + 1 >= SCRAMBLE_PUZZLES.length) {
        await finishScramble(nextSolved, hintsUsed);
      } else {
        setScrambleIdx((i) => i + 1);
      }
    } else {
      setScrambleFeedback('Try again or peek at the hint.');
    }
  };

  const handleSkipScramble = async () => {
    setScrambleGuess('');
    setScrambleHintShown(false);
    setScrambleFeedback(`Skipped "${SCRAMBLE_PUZZLES[scrambleIdx].answer}".`);
    if (scrambleIdx + 1 >= SCRAMBLE_PUZZLES.length) {
      await finishScramble(solvedCount, hintsUsed);
    } else {
      setScrambleIdx((i) => i + 1);
    }
  };

  const filteredScores = scores
    .filter((s) => (leaderboardFilter === 'all' ? true : s.gameId === leaderboardFilter))
    .slice()
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);

  return (
    <section className="max-w-6xl mx-auto px-4 md:px-6 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-3xl md:text-4xl font-bold text-[#1d243b]">
          Games
        </h1>
        {activeGame && (
          <button
            type="button"
            onClick={() => setActiveGame(null)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-white text-[#1d243b] comic-btn cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>All Games</span>
          </button>
        )}
      </div>

      {!activeGame ? (
        <div className="grid md:grid-cols-3 gap-6 mb-10">
          {(['trivia', 'memory', 'scramble'] as GameId[]).map((id) => {
            const meta = GAME_META[id];
            const onStart =
              id === 'trivia' ? startTrivia : id === 'memory' ? startMemory : startScramble;
            return (
              <article key={id} className="comic-card overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="aspect-[4/3] w-full overflow-hidden border-b-2 border-[#1d243b] bg-[#f5ecd7]">
                    {!imgErrors[id] ? (
                      <img
                        src={meta.image}
                        alt={meta.title}
                        referrerPolicy="no-referrer"
                        onError={() => setImgErrors((prev) => ({ ...prev, [id]: true }))}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center font-display text-xl font-bold text-[#1d243b]">
                        {meta.title}
                      </div>
                    )}
                  </div>
                  <div className="p-5">
                    <h2 className="font-display text-2xl font-bold text-[#1d243b] mb-1">
                      {meta.title}
                    </h2>
                    <p className="text-sm text-[#1d243b]/75">{meta.subtitle}</p>
                  </div>
                </div>
                <div className="px-5 pb-5">
                  <button
                    type="button"
                    onClick={onStart}
                    className={`w-full py-2.5 text-sm font-bold comic-btn cursor-pointer ${meta.btnBg}`}
                  >
                    Play
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : activeGame === 'trivia' ? (
        <div className="max-w-xl mx-auto comic-card p-6 mb-10">
          {!triviaDone ? (
            <>
              <div className="flex items-center justify-between text-xs font-bold text-[#1d243b]/65 mb-4 font-mono-nums">
                <span>{triviaIndex + 1} / {TRIVIA_QUESTIONS.length}</span>
                <span className="text-[#d94b4b]">Score {triviaScore} · {triviaTimeLeft}s</span>
              </div>
              <h2 className="font-display text-2xl font-bold text-[#1d243b] leading-snug mb-5">
                {TRIVIA_QUESTIONS[triviaIndex].question}
              </h2>
              <div className="space-y-2.5 mb-5">
                {TRIVIA_QUESTIONS[triviaIndex].options.map((opt, idx) => {
                  const isAnswered = triviaSelected !== null;
                  const isCorrect = idx === TRIVIA_QUESTIONS[triviaIndex].correctIndex;
                  const isPicked = idx === triviaSelected;

                  let styleClass = 'bg-[#fdf6e7] hover:bg-[#f5b83d]/30 text-[#1d243b] border-[#1d243b]';
                  if (isAnswered) {
                    if (isCorrect) styleClass = 'bg-[#2e7d5f] text-white border-[#1d243b]';
                    else if (isPicked) styleClass = 'bg-[#d94b4b] text-white border-[#1d243b]';
                    else styleClass = 'bg-white text-[#1d243b]/50 border-[#1d243b]/20';
                  }

                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={isAnswered}
                      onClick={() => handleTriviaOption(idx)}
                      className={`w-full text-left px-4 py-3 rounded-xl border-2 text-sm font-semibold cursor-pointer disabled:cursor-default ${styleClass}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {triviaSelected !== null && (
                <div className="pt-4 border-t-2 border-[#1d243b]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-xs text-[#1d243b]/75 max-w-sm">
                    {TRIVIA_QUESTIONS[triviaIndex].fact}
                  </p>
                  <button
                    type="button"
                    onClick={nextTriviaQuestion}
                    className="px-5 py-2.5 text-sm font-bold bg-[#f5b83d] text-[#1d243b] comic-btn whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {triviaIndex + 1 >= TRIVIA_QUESTIONS.length ? 'Finish' : 'Next'}
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-6">
              <p className="font-display text-3xl font-bold text-[#1d243b] mb-2">
                {triviaScore} points!
              </p>
              <p className="text-sm text-[#1d243b]/75 mb-5">
                {triviaCorrect} / {TRIVIA_QUESTIONS.length} right
              </p>
              <button
                type="button"
                onClick={startTrivia}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold bg-[#f5b83d] text-[#1d243b] comic-btn cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Play Again</span>
              </button>
            </div>
          )}
        </div>
      ) : activeGame === 'memory' ? (
        <div className="max-w-xl mx-auto comic-card p-6 mb-10">
          <div className="flex items-center justify-between mb-5">
            <div className="font-mono-nums text-xs font-bold text-[#1d243b]/75">
              Moves: {moves} · Pairs: {cards.filter((c) => c.matched).length / 2}/{MEMORY_SYMBOLS.length}
            </div>
            <button
              type="button"
              onClick={startMemory}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold bg-[#f5ecd7] border-2 border-[#1d243b] rounded-lg cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restart</span>
            </button>
          </div>
          {memoryDone ? (
            <div className="text-center py-8">
              <p className="font-display text-3xl font-bold text-[#1d243b] mb-2">
                {memoryScore} points!
              </p>
              <p className="text-sm text-[#1d243b]/75 mb-5">Matched in {moves} moves.</p>
              <button
                type="button"
                onClick={startMemory}
                className="px-5 py-2.5 text-sm font-bold bg-[#2e7d5f] text-white comic-btn cursor-pointer"
              >
                Play Again
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
              {cards.map((card) => {
                const isFlipped = card.matched || flippedIds.includes(card.id);
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => handleCardClick(card.id)}
                    aria-label={isFlipped ? `${card.label} tile` : 'Hidden tile'}
                    className="memory-card-perspective aspect-square cursor-pointer"
                  >
                    <div className={`memory-card-inner relative w-full h-full ${isFlipped ? 'is-flipped' : ''}`}>
                      <div className="memory-card-face absolute inset-0 rounded-xl bg-[#f5b83d] border-2 border-[#1d243b] flex items-center justify-center font-display text-2xl font-bold text-[#1d243b]">
                        ?
                      </div>
                      <div
                        className={`memory-card-face memory-card-back absolute inset-0 rounded-xl border-2 border-[#1d243b] flex flex-col items-center justify-center gap-1 p-2 ${
                          card.matched ? 'bg-[#2e7d5f] text-white' : 'bg-[#dceeff] text-[#1d243b]'
                        }`}
                      >
                        <span className="text-2xl" aria-hidden="true">{card.symbol}</span>
                        <span className="text-[10px] font-bold leading-tight text-center">{card.label}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="max-w-lg mx-auto comic-card p-6 mb-10">
          {!scrambleDone ? (
            <>
              <div className="flex items-center justify-between text-xs font-bold text-[#1d243b]/65 mb-4 font-mono-nums">
                <span>{scrambleIdx + 1} / {SCRAMBLE_PUZZLES.length}</span>
                <span className="text-[#2e7d5f]">Solved: {solvedCount}</span>
              </div>
              <div className="bg-[#dceeff] border-2 border-[#1d243b] rounded-xl p-6 text-center mb-4">
                <p className="font-mono-nums text-2xl sm:text-3xl tracking-[0.18em] font-bold text-[#1d243b]">
                  {SCRAMBLE_PUZZLES[scrambleIdx].scrambled}
                </p>
              </div>
              {scrambleHintShown && (
                <p className="text-xs font-semibold text-center text-[#1d243b]/75 mb-3">
                  Hint: {SCRAMBLE_PUZZLES[scrambleIdx].hint}
                </p>
              )}
              <form onSubmit={handleScrambleSubmit} className="space-y-3">
                <label htmlFor="scramble-guess-input" className="sr-only">
                  Your guess
                </label>
                <input
                  id="scramble-guess-input"
                  type="text"
                  value={scrambleGuess}
                  onChange={(e) => setScrambleGuess(e.target.value)}
                  placeholder="Type answer..."
                  className="w-full rounded-xl bg-[#fdf6e7] border-2 border-[#1d243b] px-4 py-3 text-base font-bold text-[#1d243b] uppercase tracking-wider text-center focus:outline-none focus:ring-2 focus:ring-[#f5b83d]"
                />
                {scrambleFeedback && (
                  <p className="text-xs font-semibold text-center text-[#1d243b]">{scrambleFeedback}</p>
                )}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (!scrambleHintShown) {
                          setScrambleHintShown(true);
                          setHintsUsed((h) => h + 1);
                        }
                      }}
                      className="px-3 py-2 text-xs font-bold bg-[#f5ecd7] border-2 border-[#1d243b] rounded-lg cursor-pointer"
                    >
                      {scrambleHintShown ? 'Hint shown' : 'Hint'}
                    </button>
                    <button
                      type="button"
                      onClick={handleSkipScramble}
                      className="px-3 py-2 text-xs font-bold text-[#1d243b]/65 hover:text-[#1d243b] cursor-pointer"
                    >
                      Skip
                    </button>
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2 text-sm font-bold bg-[#d94b4b] text-white comic-btn cursor-pointer"
                  >
                    Check
                  </button>
                </div>
              </form>
            </>
          ) : (
            <div className="text-center py-6">
              <p className="font-display text-3xl font-bold text-[#1d243b] mb-2">
                {scrambleFinalScore} points!
              </p>
              <p className="text-sm text-[#1d243b]/75 mb-5">
                {solvedCount} / {SCRAMBLE_PUZZLES.length} unscrambled
              </p>
              <button
                type="button"
                onClick={startScramble}
                className="px-5 py-2.5 text-sm font-bold bg-[#d94b4b] text-white comic-btn cursor-pointer"
              >
                Play Again
              </button>
            </div>
          )}
        </div>
      )}

      {/* Compact Leaderboard */}
      <div className="pt-6 border-t-2 border-[#1d243b]/15">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-[#d94b4b]" />
            <h2 className="font-display text-2xl font-bold text-[#1d243b]">Top Scores</h2>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'trivia', 'memory', 'scramble'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setLeaderboardFilter(tab)}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg border-2 cursor-pointer whitespace-nowrap ${
                  leaderboardFilter === tab
                    ? 'bg-[#f5b83d] border-[#1d243b] text-[#1d243b]'
                    : 'bg-white border-[#1d243b]/15 text-[#1d243b]/75 hover:border-[#1d243b]'
                }`}
              >
                {tab === 'all' ? 'All' : GAME_META[tab].title}
              </button>
            ))}
          </div>
        </div>

        <div className="comic-card overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b-2 border-[#1d243b] bg-[#f5ecd7] text-xs font-bold text-[#1d243b]">
                <th className="py-3 px-4">#</th>
                <th className="py-3 px-4">Player</th>
                <th className="py-3 px-4">Game</th>
                <th className="py-3 px-4 text-right">Score</th>
              </tr>
            </thead>
            <tbody className="divide-y-2 divide-[#1d243b]/10 text-sm">
              {filteredScores.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 px-4 text-center text-sm text-[#1d243b]/65">
                    No scores yet. Play a game to claim the first spot!
                  </td>
                </tr>
              ) : (
                filteredScores.map((entry, idx) => (
                  <tr key={entry.id}>
                    <td className="py-3 px-4 font-mono-nums font-bold text-[#1d243b]/65">{idx + 1}</td>
                    <td className="py-3 px-4 font-semibold text-[#1d243b]">{entry.displayName}</td>
                    <td className="py-3 px-4 text-[#1d243b]/70">{GAME_META[entry.gameId].title}</td>
                    <td className="py-3 px-4 font-mono-nums text-right font-bold text-[#2e7d5f]">
                      {entry.score}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
