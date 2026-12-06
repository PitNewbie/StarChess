# Security Specification (Phase 0)

## 1. Data Invariants
1. A `UserProfile` at `/users/{userId}` can only be read, created, or updated by the verified authenticated user whose `request.auth.uid == userId`.
2. On creation, a `UserProfile` must start at `rankIndex == 0`, `stars == 0`, `wins == 0`, `losses == 0`, `draws == 0`, and timestamps must equal `request.time`.
3. On profile updates, `uid` and `createdAt` are immutable, `updatedAt == request.time`, and updates are split into two strict actions:
   - `ProfileEdit`: only `nickname`, `countryCode`, `countryName`, `updatedAt` may change.
   - `MatchResult`: only `rankIndex`, `stars`, `wins`, `losses`, `draws`, `updatedAt` may change, with bounded per-match deltas (`wins/losses/draws` increment by at most 1, `rankIndex` within `0..7`).
4. A `MatchRecord` at `/users/{userId}/matches/{matchId}` requires the parent `/users/{userId}` document to exist (Master Gate) and `ownerId == userId == request.auth.uid`. Match records are append-only (no client updates or deletes) and `existsAfter` / `getAfter` ensures the parent user profile was updated atomically in the same batch (`getAfter(...).data.updatedAt == request.time`).

## 2. Dirty Dozen Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated read on `/users/u1`.
2. Cross-user read on `/users/u2` while signed in as `u1`.
3. Unverified email user attempting to create `/users/u1`.
4. Profile creation with spoofed `uid: "u2"` inside `/users/u1`.
5. Profile creation starting at `rankIndex: 7` (Good Sepuh) instead of `0`.
6. Profile creation with a shadow field `isAdmin: true`.
7. Profile creation with oversized `nickname` (> 24 chars) or invalid ID path (> 128 chars).
8. Profile update attempting to mutate `createdAt` or `uid`.
9. Profile update attempting to jump `wins` by `+100` in a single write.
10. Profile update with client-forged `updatedAt` not equal to `request.time`.
11. Creating a `MatchRecord` under `/users/u2/matches/m1` while signed in as `u1`.
12. Creating a `MatchRecord` with invalid `starDelta: 99` or missing atomic parent profile update.
