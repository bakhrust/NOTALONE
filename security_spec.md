# Security Specification — You Are Not Alone

## 1. Data Invariants
1. A `profiles/{userId}` document can only be created or modified by its owner (`request.auth.uid == userId`), with `email_verified == true`, strictly excluding PII (`email`).
2. A `privateProfiles/{userId}` document stores the user's `email` and is strictly owner-only (`get`, `create`, `update`). It cannot be listed or read by any other user.
3. A `publicMessages/{messageId}` document must have `authorId == request.auth.uid`, `visibility == 'public'`, a valid `roomId` from the enum, text length 1..600, and server timestamp `createdAt == request.time`. Only the author can delete their message.
4. A `directChats/{chatId}` document must have exactly 2 `participantIds` containing `request.auth.uid`, and can only be read, listed, or updated by its participants.
5. A `directChats/{chatId}/messages/{messageId}` document uses the Master Gate (`get()` on parent `directChats/{chatId}`) to guarantee only the 2 participants can read or post messages.
6. A `wishes/{wishId}` document must belong to `request.auth.uid`, have `visibility == 'public'`, valid theme, text length 2..280, and server timestamp.
7. A `gameScores/{scoreId}` document must belong to `request.auth.uid`, have `visibility == 'public'`, bounded score (0..10000), accuracy (0..100), durationSec (0..3600), and server timestamp. Scores are immutable once created.

## 2. The "Dirty Dozen" Attack Payloads
1. **Identity Spoofing on Profile**: Create `/profiles/alice` as `bob` with `{ uid: "alice", ... }` -> DENIED.
2. **Email Leak / Shadow Field on Public Profile**: Create `/profiles/bob` with extra field `email: "bob@example.com"` -> DENIED (`hasOnly`).
3. **Private PII Snooping**: Read `/privateProfiles/alice` as `bob` -> DENIED.
4. **Unverified Admin/User Spoof**: Write `/publicMessages/m1` with `email_verified: false` -> DENIED.
5. **Fake Timestamp Injection**: Create `/publicMessages/m1` with client-forged `createdAt: "2020-01-01"` -> DENIED (`createdAt == request.time`).
6. **Message Impersonation**: Create `/publicMessages/m1` as `bob` with `authorId: "alice"` -> DENIED.
7. **Oversized Message Payload (DoW)**: Create `/publicMessages/m1` with 2,000-character `text` -> DENIED (`text.size() <= 600`).
8. **Eavesdropping Direct Chat**: Read `/directChats/alice_charlie/messages/m1` as `bob` -> DENIED (Master Gate participant check).
9. **3-Participant Injection**: Create `/directChats/c1` with `participantIds: ["bob", "alice", "charlie"]` -> DENIED (`size() == 2`).
10. **Leaderboard Score Tampering**: Create `/gameScores/s1` with `score: 999999` -> DENIED (`score <= 10000`).
11. **Mutating Immutable Score**: Update `/gameScores/s1` to increase `score` -> DENIED (`allow update: if false`).
12. **Blanket List Query Scraping**: List `/profiles` without `isPublic == true` constraint or list `/privateProfiles` -> DENIED.
