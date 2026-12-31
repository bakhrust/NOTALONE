import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  Timestamp,
  addDoc,
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { ACHIEVEMENT_DEFS } from './data/catalog';
import {
  OperationType,
  auth,
  buildDirectChatId,
  db,
  googleProvider,
  handleFirestoreError,
  testFirestoreConnection,
} from './firebase';
import {
  ChatMessage,
  ChatRoomId,
  DirectChat,
  DirectMessage,
  GameId,
  GameScoreRecord,
  MemberMood,
  NavSection,
  ProgressSnapshot,
  SocialLinks,
  UserProfile,
  WishNote,
  WishTheme,
} from './types';
import { evaluateAchievements } from './utils/achievements';
import { countSocialLinks } from './utils/matching';
import { TopNav } from './components/TopNav';
import { SnowfallOverlay } from './components/SnowfallOverlay';
import { LoungeView } from './components/LoungeView';
import { ChatView } from './components/ChatView';
import { MatchView } from './components/MatchView';
import { GamesView } from './components/GamesView';
import { AchievementsView } from './components/AchievementsView';
import { ProfileModal } from './components/ProfileModal';
import { ErrorBoundary } from './components/ErrorBoundary';

const GUEST_STORAGE_KEY = 'yana_guest_progress_v1';

interface GuestStats {
  gamesPlayed: number;
  bestGameScore: number;
  scores: GameScoreRecord[];
  unlockedAchievements: string[];
}

function loadGuestStats(): GuestStats {
  try {
    const raw = window.localStorage.getItem(GUEST_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GuestStats>;
      return {
        gamesPlayed: typeof parsed.gamesPlayed === 'number' ? parsed.gamesPlayed : 0,
        bestGameScore: typeof parsed.bestGameScore === 'number' ? parsed.bestGameScore : 0,
        scores: Array.isArray(parsed.scores) ? parsed.scores : [],
        unlockedAchievements: Array.isArray(parsed.unlockedAchievements)
          ? parsed.unlockedAchievements
          : [],
      };
    }
  } catch {
    // Ignore storage read issues
  }
  return { gamesPlayed: 0, bestGameScore: 0, scores: [], unlockedAchievements: [] };
}

function timestampToMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

function MainApp() {
  const [activeSection, setActiveSection] = useState<NavSection>('lounge');
  const [snowEnabled, setSnowEnabled] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const signedInViaButtonRef = useRef(false);

  // Community data from Firestore when signed in
  const [liveMembers, setLiveMembers] = useState<UserProfile[]>([]);
  const [totalMemberCount, setTotalMemberCount] = useState<number | null>(null);
  const [liveMessages, setLiveMessages] = useState<ChatMessage[]>([]);
  const [liveWishes, setLiveWishes] = useState<WishNote[]>([]);
  const [liveScores, setLiveScores] = useState<GameScoreRecord[]>([]);
  const [directChats, setDirectChats] = useState<DirectChat[]>([]);
  const [activeDirectChatId, setActiveDirectChatId] = useState<string | null>(null);
  const [directMessages, setDirectMessages] = useState<DirectMessage[]>([]);
  const [activeRoom, setActiveRoom] = useState<ChatRoomId>('general');

  // Guest local progress (allows full game & achievement testing without Google login)
  const [guestStats, setGuestStats] = useState<GuestStats>(() => loadGuestStats());

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((current) => (current === message ? null : current));
    }, 3600);
  }, []);

  useEffect(() => {
    void testFirestoreConnection();
    void (async () => {
      try {
        const statsSnap = await getDoc(doc(db, 'stats', 'community'));
        if (statsSnap.exists()) {
          const val = Number(statsSnap.data().totalMembers);
          if (Number.isFinite(val) && val >= 0) {
            setTotalMemberCount(val);
          }
        }
      } catch {
        // Leave null if stats doc is not initialized yet or unreachable
      }
    })();
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Ensure user's public & private profile documents exist on sign-in
  useEffect(() => {
    if (!authReady || !firebaseUser) {
      setUserProfile(null);
      setLiveMembers([]);
      setLiveMessages([]);
      setLiveWishes([]);
      setLiveScores([]);
      setDirectChats([]);
      setDirectMessages([]);
      return;
    }

    const uid = firebaseUser.uid;
    const ensureProfile = async () => {
      const publicRef = doc(db, 'profiles', uid);
      const privateRef = doc(db, 'privateProfiles', uid);
      try {
        const snap = await getDoc(publicRef);
        const isNewRegistration = !snap.exists();
        if (isNewRegistration) {
          const initial: UserProfile = {
            uid,
            displayName: (firebaseUser.displayName || 'New Year Guest').slice(0, 60),
            photoURL: (firebaseUser.photoURL || '').slice(0, 500),
            bio: '',
            city: '',
            mood: 'ready-to-chat',
            interests: [],
            socialLinks: {},
            points: 0,
            messagesSent: 0,
            gamesPlayed: 0,
            wishesShared: 0,
            matchesStarted: 0,
            unlockedAchievements: [],
            isPublic: true,
          };
          await setDoc(publicRef, {
            ...initial,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setUserProfile(initial);
          setNeedsOnboarding(true);
          setProfileModalOpen(true);
          showToast('Welcome! Please fill out your profile so others can find you.');
        } else if (signedInViaButtonRef.current) {
          const existing = snap.data() as Partial<UserProfile>;
          const isIncomplete =
            !existing.city?.trim() &&
            !existing.bio?.trim() &&
            (!Array.isArray(existing.interests) || existing.interests.length === 0);
          if (isIncomplete) {
            setNeedsOnboarding(true);
            setProfileModalOpen(true);
            showToast('Welcome back! Finish filling out your profile to meet friends.');
          }
        }
        signedInViaButtonRef.current = false;

        // Sync public aggregate member count so home screen shows accurate count
        try {
          const statsRef = doc(db, 'stats', 'community');
          const statsSnap = await getDoc(statsRef);
          const countSnap = await getCountFromServer(
            query(collection(db, 'profiles'), where('isPublic', '==', true))
          );
          const realCount = countSnap.data().count;

          if (!statsSnap.exists()) {
            await setDoc(statsRef, {
              totalMembers: realCount,
              updatedAt: serverTimestamp(),
            });
            setTotalMemberCount(realCount);
          } else {
            const storedCount = Number(statsSnap.data().totalMembers) || 0;
            if (isNewRegistration && realCount > storedCount) {
              await updateDoc(statsRef, {
                totalMembers: increment(1),
                updatedAt: serverTimestamp(),
              });
              setTotalMemberCount(Math.max(realCount, storedCount + 1));
            } else {
              setTotalMemberCount(Math.max(realCount, storedCount));
            }
          }
        } catch {
          // Non-fatal: UI falls back to liveMembers length
        }

        const privSnap = await getDoc(privateRef);
        if (!privSnap.exists() && firebaseUser.email) {
          await setDoc(privateRef, {
            uid,
            email: firebaseUser.email.slice(0, 200),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `profiles/${uid}`);
      }
    };

    void ensureProfile();

    const unsubProfile = onSnapshot(
      doc(db, 'profiles', uid),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as UserProfile;
          setUserProfile({ ...data, uid: snap.id });
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `profiles/${uid}`)
    );

    const unsubMembers = onSnapshot(
      query(collection(db, 'profiles'), where('isPublic', '==', true), limit(50)),
      (snap) => {
        setLiveMembers(snap.docs.map((d) => ({ ...(d.data() as UserProfile), uid: d.id })));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'profiles')
    );

    const unsubMessages = onSnapshot(
      query(
        collection(db, 'publicMessages'),
        where('visibility', '==', 'public'),
        limit(100)
      ),
      (snap) => {
        const list: ChatMessage[] = snap.docs
          .map((d) => {
            const raw = d.data();
            return {
              id: d.id,
              roomId: raw.roomId as ChatRoomId,
              authorId: String(raw.authorId),
              authorName: String(raw.authorName),
              authorPhoto: String(raw.authorPhoto || ''),
              text: String(raw.text),
              visibility: 'public' as const,
              createdAtMs: timestampToMs(raw.createdAt),
            };
          })
          .sort((a, b) => a.createdAtMs - b.createdAtMs);
        setLiveMessages(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'publicMessages')
    );

    const unsubWishes = onSnapshot(
      query(
        collection(db, 'wishes'),
        where('visibility', '==', 'public'),
        limit(40)
      ),
      (snap) => {
        const list = snap.docs
          .map((d) => {
            const raw = d.data();
            return {
              id: d.id,
              authorId: String(raw.authorId),
              authorName: String(raw.authorName),
              text: String(raw.text),
              theme: raw.theme as WishTheme,
              visibility: 'public' as const,
              createdAtMs: timestampToMs(raw.createdAt),
            };
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        setLiveWishes(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'wishes')
    );

    const unsubScores = onSnapshot(
      query(
        collection(db, 'gameScores'),
        where('visibility', '==', 'public'),
        limit(40)
      ),
      (snap) => {
        const list = snap.docs
          .map((d) => {
            const raw = d.data();
            return {
              id: d.id,
              userId: String(raw.userId),
              displayName: String(raw.displayName),
              gameId: raw.gameId as GameId,
              score: Number(raw.score),
              accuracy: Number(raw.accuracy),
              durationSec: Number(raw.durationSec),
              createdAtMs: timestampToMs(raw.createdAt),
            };
          })
          .sort((a, b) => b.score - a.score);
        setLiveScores(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'gameScores')
    );

    const unsubDirectChats = onSnapshot(
      query(
        collection(db, 'directChats'),
        where('participantIds', 'array-contains', uid),
        limit(30)
      ),
      (snap) => {
        const chats = snap.docs
          .map((d) => {
            const raw = d.data();
            return {
              id: d.id,
              participantIds: Array.isArray(raw.participantIds) ? raw.participantIds : [],
              participantNames: raw.participantNames || {},
              participantPhotos: raw.participantPhotos || {},
              createdBy: String(raw.createdBy || ''),
              lastMessageText: String(raw.lastMessageText || ''),
              updatedAtMs: timestampToMs(raw.updatedAt),
            };
          })
          .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
        setDirectChats(chats);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'directChats')
    );

    return () => {
      unsubProfile();
      unsubMembers();
      unsubMessages();
      unsubWishes();
      unsubScores();
      unsubDirectChats();
    };
  }, [authReady, firebaseUser]);

  // Listen to active 1-on-1 direct message thread
  useEffect(() => {
    if (!authReady || !firebaseUser || !activeDirectChatId) {
      setDirectMessages([]);
      return;
    }

    const path = `directChats/${activeDirectChatId}/messages`;
    const unsub = onSnapshot(
      query(collection(db, path), orderBy('createdAt', 'asc'), limit(80)),
      (snap) => {
        setDirectMessages(
          snap.docs.map((d) => {
            const raw = d.data();
            return {
              id: d.id,
              chatId: String(raw.chatId),
              authorId: String(raw.authorId),
              authorName: String(raw.authorName),
              text: String(raw.text),
              createdAtMs: timestampToMs(raw.createdAt),
            };
          })
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, path)
    );
    return unsub;
  }, [authReady, firebaseUser, activeDirectChatId]);

  const handleSignIn = async () => {
    setIsSigningIn(true);
    try {
      signedInViaButtonRef.current = true;
      await signInWithPopup(auth, googleProvider);
      showToast('Welcome to the lounge! You are signed in with Google.');
    } catch (err) {
      signedInViaButtonRef.current = false;
      console.error('Google Sign-In error:', err);
      showToast('Sign-in was canceled or blocked. Please allow popups and try again.');
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setProfileModalOpen(false);
    setNeedsOnboarding(false);
    setActiveDirectChatId(null);
    showToast('Signed out safely. See you again soon.');
  };

  const syncAchievementsToProfile = useCallback(
    async (overrides: Partial<UserProfile>) => {
      if (!firebaseUser || !userProfile) return;
      const merged: UserProfile = { ...userProfile, ...overrides };
      const bestGameScore = liveScores
        .filter((s) => s.userId === firebaseUser.uid)
        .reduce((max, s) => Math.max(max, s.score), 0);

      const snapshot: ProgressSnapshot = {
        messagesSent: merged.messagesSent,
        gamesPlayed: merged.gamesPlayed,
        wishesShared: merged.wishesShared,
        matchesStarted: merged.matchesStarted,
        interestsCount: merged.interests.length,
        socialLinksCount: countSocialLinks(merged.socialLinks),
        profileComplete:
          merged.displayName.trim() &&
          merged.city.trim() &&
          merged.bio.trim() &&
          merged.interests.length > 0
            ? 1
            : 0,
        bestGameScore: Math.max(bestGameScore, (overrides as { _latestScore?: number })._latestScore ?? 0),
      };

      const evaluated = evaluateAchievements(
        ACHIEVEMENT_DEFS,
        snapshot,
        merged.unlockedAchievements
      );

      try {
        await updateDoc(doc(db, 'profiles', firebaseUser.uid), {
          points: evaluated.totalPoints,
          messagesSent: merged.messagesSent,
          gamesPlayed: merged.gamesPlayed,
          wishesShared: merged.wishesShared,
          matchesStarted: merged.matchesStarted,
          unlockedAchievements: evaluated.unlockedIds,
          updatedAt: serverTimestamp(),
        });
        if (evaluated.newlyUnlocked.length > 0) {
          showToast(`Achievement unlocked: ${evaluated.newlyUnlocked[0].title}`);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `profiles/${firebaseUser.uid}`);
      }
    },
    [firebaseUser, userProfile, liveScores, showToast]
  );

  const handleSaveProfile = async (updates: {
    displayName: string;
    city: string;
    bio: string;
    mood: MemberMood;
    interests: string[];
    socialLinks: SocialLinks;
    isPublic: boolean;
  }) => {
    if (!firebaseUser) return;
    try {
      await updateDoc(doc(db, 'profiles', firebaseUser.uid), {
        ...updates,
        updatedAt: serverTimestamp(),
      });
      showToast('Profile and social links saved.');
      await syncAchievementsToProfile(updates);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `profiles/${firebaseUser.uid}`);
    }
  };

  const handleSendPublicMessage = async (roomId: ChatRoomId, text: string) => {
    if (!firebaseUser || !userProfile) return;
    try {
      await addDoc(collection(db, 'publicMessages'), {
        roomId,
        authorId: firebaseUser.uid,
        authorName: userProfile.displayName.slice(0, 60),
        authorPhoto: (userProfile.photoURL || '').slice(0, 500),
        text: text.slice(0, 600),
        visibility: 'public',
        createdAt: serverTimestamp(),
      });
      await syncAchievementsToProfile({ messagesSent: userProfile.messagesSent + 1 });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'publicMessages');
    }
  };

  const handleDeletePublicMessage = async (messageId: string) => {
    try {
      await deleteDoc(doc(db, 'publicMessages', messageId));
      showToast('Message removed.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `publicMessages/${messageId}`);
    }
  };

  const handleSubmitWish = async (text: string, theme: WishTheme) => {
    if (!firebaseUser || !userProfile) return;
    try {
      await addDoc(collection(db, 'wishes'), {
        authorId: firebaseUser.uid,
        authorName: userProfile.displayName.slice(0, 60),
        text: text.slice(0, 280),
        theme,
        visibility: 'public',
        createdAt: serverTimestamp(),
      });
      showToast('Your New Year wish has been added to the wall.');
      await syncAchievementsToProfile({ wishesShared: userProfile.wishesShared + 1 });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'wishes');
    }
  };

  const handleRecordScore = async (result: {
    gameId: GameId;
    score: number;
    accuracy: number;
    durationSec: number;
  }) => {
    const safeScore = Math.max(0, Math.min(10000, Math.round(result.score)));
    const safeAccuracy = Math.max(0, Math.min(100, Math.round(result.accuracy)));
    const safeDuration = Math.max(0, Math.min(3600, Math.round(result.durationSec)));

    if (!firebaseUser || !userProfile) {
      const nextEntry: GameScoreRecord = {
        id: `guest_${Date.now()}`,
        userId: 'guest',
        displayName: 'You (Guest)',
        gameId: result.gameId,
        score: safeScore,
        accuracy: safeAccuracy,
        durationSec: safeDuration,
        createdAtMs: Date.now(),
      };
      const nextGamesPlayed = guestStats.gamesPlayed + 1;
      const nextBest = Math.max(guestStats.bestGameScore, safeScore);
      const evalRes = evaluateAchievements(
        ACHIEVEMENT_DEFS,
        {
          messagesSent: 0,
          gamesPlayed: nextGamesPlayed,
          wishesShared: 0,
          matchesStarted: 0,
          interestsCount: 0,
          socialLinksCount: 0,
          profileComplete: 0,
          bestGameScore: nextBest,
        },
        guestStats.unlockedAchievements
      );
      const nextStats: GuestStats = {
        gamesPlayed: nextGamesPlayed,
        bestGameScore: nextBest,
        scores: [nextEntry, ...guestStats.scores].slice(0, 12),
        unlockedAchievements: evalRes.unlockedIds,
      };
      setGuestStats(nextStats);
      try {
        window.localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(nextStats));
      } catch {
        // Ignore storage write issues
      }
      if (evalRes.newlyUnlocked.length > 0) {
        showToast(`Achievement unlocked: ${evalRes.newlyUnlocked[0].title}`);
      } else {
        showToast(`Recorded ${safeScore} points locally. Sign in with Google to save globally.`);
      }
      return;
    }

    try {
      await addDoc(collection(db, 'gameScores'), {
        userId: firebaseUser.uid,
        displayName: userProfile.displayName.slice(0, 60),
        gameId: result.gameId,
        score: safeScore,
        accuracy: safeAccuracy,
        durationSec: safeDuration,
        visibility: 'public',
        createdAt: serverTimestamp(),
      });
      await syncAchievementsToProfile({
        gamesPlayed: userProfile.gamesPlayed + 1,
        ...({ _latestScore: safeScore } as Partial<UserProfile>),
      });
      showToast(`Score of ${safeScore} added to the leaderboard!`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'gameScores');
    }
  };

  const handleStartDirectChat = async (member: UserProfile) => {
    if (!firebaseUser || !userProfile) {
      showToast('Sign in with Google first to start a private chat.');
      return;
    }
    const chatId = buildDirectChatId(firebaseUser.uid, member.uid);
    const chatRef = doc(db, 'directChats', chatId);
    try {
      const existing = await getDoc(chatRef);
      if (!existing.exists()) {
        const participantIds = [firebaseUser.uid, member.uid].sort();
        await setDoc(chatRef, {
          participantIds,
          participantNames: {
            [firebaseUser.uid]: userProfile.displayName.slice(0, 60),
            [member.uid]: member.displayName.slice(0, 60),
          },
          participantPhotos: {
            [firebaseUser.uid]: (userProfile.photoURL || '').slice(0, 500),
            [member.uid]: (member.photoURL || '').slice(0, 500),
          },
          createdBy: firebaseUser.uid,
          lastMessageText: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await syncAchievementsToProfile({ matchesStarted: userProfile.matchesStarted + 1 });
      }
      setActiveDirectChatId(chatId);
      setActiveSection('chat');
      showToast(`Opened private chat with ${member.displayName}.`);
    } catch (err) {
      showToast('Could not open private chat right now. Please try again.');
      handleFirestoreError(err, OperationType.WRITE, `directChats/${chatId}`);
    }
  };

  const handleSendDirectMessage = async (chatId: string, text: string) => {
    if (!firebaseUser || !userProfile) return;
    const messagesPath = `directChats/${chatId}/messages`;
    try {
      await addDoc(collection(db, messagesPath), {
        chatId,
        authorId: firebaseUser.uid,
        authorName: userProfile.displayName.slice(0, 60),
        text: text.slice(0, 600),
        createdAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'directChats', chatId), {
        lastMessageText: text.slice(0, 240),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, messagesPath);
    }
  };

  const combinedScores = useMemo(
    () => [...liveScores, ...guestStats.scores],
    [liveScores, guestStats.scores]
  );

  const progressSnapshot: ProgressSnapshot = useMemo(() => {
    if (firebaseUser && userProfile) {
      const bestLive = liveScores
        .filter((s) => s.userId === firebaseUser.uid)
        .reduce((max, s) => Math.max(max, s.score), 0);
      return {
        messagesSent: userProfile.messagesSent,
        gamesPlayed: userProfile.gamesPlayed,
        wishesShared: userProfile.wishesShared,
        matchesStarted: userProfile.matchesStarted,
        interestsCount: userProfile.interests.length,
        socialLinksCount: countSocialLinks(userProfile.socialLinks),
        profileComplete:
          userProfile.displayName.trim() &&
          userProfile.city.trim() &&
          userProfile.bio.trim() &&
          userProfile.interests.length > 0
            ? 1
            : 0,
        bestGameScore: bestLive,
      };
    }
    return {
      messagesSent: 0,
      gamesPlayed: guestStats.gamesPlayed,
      wishesShared: 0,
      matchesStarted: 0,
      interestsCount: 0,
      socialLinksCount: 0,
      profileComplete: 0,
      bestGameScore: guestStats.bestGameScore,
    };
  }, [firebaseUser, userProfile, liveScores, guestStats]);

  const unlockedAchievementIds = firebaseUser && userProfile
    ? userProfile.unlockedAchievements
    : guestStats.unlockedAchievements;

  const achievementSummary = useMemo(
    () => evaluateAchievements(ACHIEVEMENT_DEFS, progressSnapshot, unlockedAchievementIds),
    [progressSnapshot, unlockedAchievementIds]
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#fdf6e7] text-[#1d243b] relative overflow-x-clip pb-20 md:pb-0">
      <SnowfallOverlay enabled={snowEnabled} />

      <TopNav
        activeSection={activeSection}
        onNavigate={setActiveSection}
        userProfile={userProfile}
        isSignedIn={Boolean(firebaseUser)}
        isSigningIn={isSigningIn}
        onSignIn={handleSignIn}
        onOpenProfile={() => setProfileModalOpen(true)}
      />

      <main className="flex-1 relative z-10">
        {activeSection === 'lounge' && (
          <LoungeView
            onNavigate={setActiveSection}
            snowEnabled={snowEnabled}
            onToggleSnow={() => setSnowEnabled((prev) => !prev)}
            isSignedIn={Boolean(firebaseUser)}
            onSignIn={handleSignIn}
            wishes={liveWishes}
            onSubmitWish={handleSubmitWish}
            memberCount={totalMemberCount ?? (firebaseUser ? liveMembers.length : null)}
            messageCount={liveMessages.length}
            unlockedCount={achievementSummary.unlockedIds.length}
            totalAchievements={ACHIEVEMENT_DEFS.length}
          />
        )}

        {activeSection === 'chat' && (
          <ChatView
            isSignedIn={Boolean(firebaseUser)}
            onSignIn={handleSignIn}
            currentUser={userProfile}
            activeRoom={activeRoom}
            onSelectRoom={setActiveRoom}
            publicMessages={liveMessages}
            onSendPublicMessage={handleSendPublicMessage}
            onDeletePublicMessage={handleDeletePublicMessage}
            directChats={directChats}
            activeDirectChatId={activeDirectChatId}
            onSelectDirectChat={setActiveDirectChatId}
            directMessages={directMessages}
            onSendDirectMessage={handleSendDirectMessage}
          />
        )}

        {activeSection === 'match' && (
          <MatchView
            members={liveMembers}
            currentUser={userProfile}
            isSignedIn={Boolean(firebaseUser)}
            onSignIn={handleSignIn}
            onOpenProfile={() => setProfileModalOpen(true)}
            onStartDirectChat={handleStartDirectChat}
            onNotify={showToast}
            onOpenGeneralChat={() => {
              setActiveDirectChatId(null);
              setActiveRoom('general');
              setActiveSection('chat');
            }}
          />
        )}

        {activeSection === 'games' && (
          <GamesView
            scores={combinedScores}
            onRecordScore={handleRecordScore}
            isSignedIn={Boolean(firebaseUser)}
          />
        )}

        {activeSection === 'achievements' && (
          <AchievementsView
            progress={progressSnapshot}
            unlockedIds={unlockedAchievementIds}
            isSignedIn={Boolean(firebaseUser)}
            onSignIn={handleSignIn}
          />
        )}
      </main>

      <footer className="relative z-10 border-t-2 border-[#1d243b] bg-[#f5ecd7] mt-10">
        <div className="max-w-6xl mx-auto px-4 md:px-6 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs font-semibold text-[#1d243b]/75">
          <span className="font-display text-sm font-bold text-[#1d243b]">You Are Not Alone</span>
          <div className="flex flex-wrap items-center gap-4">
            {(
              [
                ['lounge', 'Home'],
                ['chat', 'Chat'],
                ['match', 'Match'],
                ['games', 'Games'],
                ['achievements', 'Badges'],
              ] as Array<[NavSection, string]>
            ).map(([sec, label]) => (
              <button
                key={sec}
                type="button"
                onClick={() => setActiveSection(sec)}
                className="hover:text-[#d94b4b] transition-colors cursor-pointer"
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </footer>

      {profileModalOpen && userProfile && (
        <ProfileModal
          profile={userProfile}
          userEmail={firebaseUser?.email ?? null}
          isOnboarding={needsOnboarding}
          onClose={() => {
            setProfileModalOpen(false);
            setNeedsOnboarding(false);
          }}
          onSave={handleSaveProfile}
          onSignOut={handleSignOut}
        />
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="toast-enter fixed bottom-20 md:bottom-5 right-4 md:right-5 z-50 max-w-xs bg-[#f5b83d] border-2 border-[#1d243b] text-[#1d243b] font-semibold px-4 py-3 rounded-xl text-xs shadow-[3px_3px_0px_#1d243b]"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
