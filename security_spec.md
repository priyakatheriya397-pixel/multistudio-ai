# Iron Bell — Firestore Security Specification

## 1. Data Invariants
1. Every document at `/players/{userId}` MUST belong strictly to the authenticated user (`request.auth.uid == userId`).
2. `userId` path parameter and document field must match `^[a-zA-Z0-9_\-]+$`, be 1–128 chars, and `userId` is immutable after creation.
3. No unauthenticated access (`read`, `write`, `list`) is permitted anywhere in the database.
4. `list` queries on `/players` are completely denied to prevent scraping player records.
5. `unlockedFighters` is strictly bounded (`1 <= size <= 10`) and contains only valid fighter IDs (`hasOnly` allowlist).
6. `equippedFighter` must be one of the 10 valid fighter IDs and must belong to `unlockedFighters`.
7. Numeric progress fields (`coins`, `bestStreak`, `bestCombo`, `totalWins`) are bounded non-negative integers/numbers to prevent resource abuse.
8. `createdAt` must equal `request.time` on create and remain immutable on update; `updatedAt` must equal `request.time` on both create and update.
9. Unknown/ghost fields are strictly rejected via `keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update.

## 2. The "Dirty Dozen" Adversarial Payloads
All 12 payloads below must return `PERMISSION_DENIED`:
1. Unauthenticated `get` on `/players/alice`.
2. User `bob` attempting `get` on `/players/alice`.
3. User `bob` attempting `list` on `/players`.
4. User `alice` creating `/players/alice` with spoofed `userId: "bob"`.
5. User `alice` creating `/players/alice` with extra ghost field `isAdmin: true`.
6. User `alice` creating `/players/alice` with `coins: -500`.
7. User `alice` creating `/players/alice` with 11 items in `unlockedFighters` (exceeds max 10).
8. User `alice` creating `/players/alice` with invalid fighter ID `unlockedFighters: ["kaze", "hacker"]`.
9. User `alice` updating `/players/alice` to mutate immutable `userId` or `createdAt`.
10. User `alice` updating `/players/alice` with client-forged `updatedAt: "2020-01-01T00:00:00Z"`.
11. User `alice` updating `/players/alice` with `displayName` exceeding 64 characters or wrong type (`coins: "9999"`).
12. Creating `/players/bad$id!@#` with invalid path characters.
