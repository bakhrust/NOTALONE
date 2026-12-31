import {
  AchievementDef,
  ChatRoomMeta,
  InterestOption,
  MemberMood,
  WishTheme,
} from '../types';

export const HERO_IMAGE = '/src/assets/images/cartoon_hero_clean_1798726627261.jpg';
export const GAME_TRIVIA_IMAGE = '/src/assets/images/cartoon_game_trivia_1798726611730.jpg';
export const GAME_MEMORY_IMAGE = '/src/assets/images/cartoon_game_memory_1798726612037.jpg';
export const GAME_SCRAMBLE_IMAGE = '/src/assets/images/cartoon_game_scramble_1798726612105.jpg';
export const ACHIEVEMENT_IMAGE = '';

export const INTEREST_OPTIONS: InterestOption[] = [
  { id: 'music', label: 'Music' },
  { id: 'cinema', label: 'Cinema' },
  { id: 'books', label: 'Books' },
  { id: 'gaming', label: 'Gaming' },
  { id: 'cooking', label: 'Cooking' },
  { id: 'travel', label: 'Travel' },
  { id: 'photography', label: 'Photography' },
  { id: 'tech', label: 'Technology' },
  { id: 'art', label: 'Art & Design' },
  { id: 'fitness', label: 'Wellness' },
  { id: 'pets', label: 'Pets' },
  { id: 'boardgames', label: 'Board Games' },
  { id: 'stargazing', label: 'Stargazing' },
  { id: 'podcasts', label: 'Podcasts' },
];

export const MOOD_LABELS: Record<MemberMood, string> = {
  'ready-to-chat': 'Ready to chat',
  'playing-games': 'Playing games',
  'listening-music': 'Listening to music',
  'quiet-company': 'Quiet company',
  'midnight-toast': 'Counting down to midnight',
};

export const WISH_THEME_LABELS: Record<WishTheme, string> = {
  hope: 'Hope',
  gratitude: 'Gratitude',
  adventure: 'Adventure',
  connection: 'Connection',
  growth: 'Growth',
};

export const CHAT_ROOMS: ChatRoomMeta[] = [
  {
    id: 'general',
    name: 'General Lounge',
    description: 'Warm open conversation for everyone ringing in the New Year together.',
    prompt: 'Say hello and share where in the world you are counting down from.',
  },
  {
    id: 'cozy-corner',
    name: 'Cozy Corner',
    description: 'Slow, thoughtful chats over tea, favorite books, movies, and comfort food.',
    prompt: 'What is one small comfort making tonight feel a little warmer?',
  },
  {
    id: 'midnight-music',
    name: 'Midnight Music',
    description: 'Trade late-night playlists, nostalgic tracks, and songs for the first minute of January.',
    prompt: 'Which song belongs on our shared New Year countdown playlist?',
  },
  {
    id: 'global-toast',
    name: 'Global Toast',
    description: 'Celebrate midnight across every timezone as the clock strikes twelve around the globe.',
    prompt: 'Leave a kind toast for someone spending tonight solo.',
  },
];

export const ACHIEVEMENT_DEFS: AchievementDef[] = [
  {
    id: 'first-hello',
    title: 'First Hello',
    description: 'Break the ice by sending your first message in any lounge room.',
    category: 'Community',
    points: 50,
    targetLabel: '1 message',
    targetValue: 1,
    metric: 'messagesSent',
  },
  {
    id: 'fireside-storyteller',
    title: 'Fireside Storyteller',
    description: 'Keep the warmth going by sharing five messages in the public chat.',
    category: 'Community',
    points: 120,
    targetLabel: '5 messages',
    targetValue: 5,
    metric: 'messagesSent',
  },
  {
    id: 'lantern-keeper',
    title: 'Lantern Keeper',
    description: 'Post a New Year wish to the community wish wall.',
    category: 'Community',
    points: 75,
    targetLabel: '1 wish',
    targetValue: 1,
    metric: 'wishesShared',
  },
  {
    id: 'game-night-guest',
    title: 'Game Night Guest',
    description: 'Finish your first round of Midnight Trivia, Memory Match, or Word Scramble.',
    category: 'Games',
    points: 60,
    targetLabel: '1 game',
    targetValue: 1,
    metric: 'gamesPlayed',
  },
  {
    id: 'salon-regular',
    title: 'Salon Regular',
    description: 'Complete three interactive holiday games tonight.',
    category: 'Games',
    points: 150,
    targetLabel: '3 games',
    targetValue: 3,
    metric: 'gamesPlayed',
  },
  {
    id: 'sharp-spark',
    title: 'Sharp Spark',
    description: 'Score 400 points or higher in a single game session.',
    category: 'Games',
    points: 180,
    targetLabel: '400 pts',
    targetValue: 400,
    metric: 'bestGameScore',
  },
  {
    id: 'kindred-spirit',
    title: 'Kindred Spirit',
    description: 'Start a one-on-one conversation with someone who shares your interests.',
    category: 'Connections',
    points: 100,
    targetLabel: '1 match',
    targetValue: 1,
    metric: 'matchesStarted',
  },
  {
    id: 'shared-passions',
    title: 'Shared Passions',
    description: 'Select at least three interests on your profile for stronger matches.',
    category: 'Profile',
    points: 60,
    targetLabel: '3 interests',
    targetValue: 3,
    metric: 'interestsCount',
  },
  {
    id: 'open-door',
    title: 'Open Door',
    description: 'Add at least one social media link to your profile so new friends can stay in touch.',
    category: 'Profile',
    points: 80,
    targetLabel: '1 social link',
    targetValue: 1,
    metric: 'socialLinksCount',
  },
  {
    id: 'midnight-host',
    title: 'Midnight Host',
    description: 'Complete your display name, city, bio, and interests so members know you.',
    category: 'Profile',
    points: 125,
    targetLabel: 'Profile complete',
    targetValue: 1,
    metric: 'profileComplete',
  },
];
