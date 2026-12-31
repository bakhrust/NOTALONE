export type NavSection = 'lounge' | 'chat' | 'match' | 'games' | 'achievements';

export type ChatRoomId = 'general' | 'cozy-corner' | 'midnight-music' | 'global-toast';

export type MemberMood =
  | 'ready-to-chat'
  | 'playing-games'
  | 'listening-music'
  | 'quiet-company'
  | 'midnight-toast';

export type WishTheme = 'hope' | 'gratitude' | 'adventure' | 'connection' | 'growth';

export type GameId = 'trivia' | 'memory' | 'scramble';

export interface SocialLinks {
  instagram?: string;
  telegram?: string;
  x?: string;
  discord?: string;
  tiktok?: string;
  linkedin?: string;
  website?: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  photoURL: string;
  bio: string;
  city: string;
  mood: MemberMood;
  interests: string[];
  socialLinks: SocialLinks;
  points: number;
  messagesSent: number;
  gamesPlayed: number;
  wishesShared: number;
  matchesStarted: number;
  unlockedAchievements: string[];
  isPublic: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChatMessage {
  id: string;
  roomId: ChatRoomId;
  authorId: string;
  authorName: string;
  authorPhoto: string;
  text: string;
  visibility: 'public';
  createdAtMs: number;
}

export interface DirectChat {
  id: string;
  participantIds: string[];
  participantNames: Record<string, string>;
  participantPhotos: Record<string, string>;
  createdBy: string;
  lastMessageText: string;
  updatedAtMs: number;
}

export interface DirectMessage {
  id: string;
  chatId: string;
  authorId: string;
  authorName: string;
  text: string;
  createdAtMs: number;
}

export interface WishNote {
  id: string;
  authorId: string;
  authorName: string;
  text: string;
  theme: WishTheme;
  visibility: 'public';
  createdAtMs: number;
}

export interface GameScoreRecord {
  id: string;
  userId: string;
  displayName: string;
  gameId: GameId;
  score: number;
  accuracy: number;
  durationSec: number;
  createdAtMs: number;
}

export interface InterestOption {
  id: string;
  label: string;
}

export interface ChatRoomMeta {
  id: ChatRoomId;
  name: string;
  description: string;
  prompt: string;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  category: 'Community' | 'Games' | 'Connections' | 'Profile';
  points: number;
  targetLabel: string;
  targetValue: number;
  metric:
    | 'messagesSent'
    | 'gamesPlayed'
    | 'wishesShared'
    | 'matchesStarted'
    | 'interestsCount'
    | 'socialLinksCount'
    | 'profileComplete'
    | 'bestGameScore';
}

export interface ProgressSnapshot {
  messagesSent: number;
  gamesPlayed: number;
  wishesShared: number;
  matchesStarted: number;
  interestsCount: number;
  socialLinksCount: number;
  profileComplete: number; // 0 or 1
  bestGameScore: number;
}
