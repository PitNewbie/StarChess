// Security Rules Test Cases (Dirty Dozen Verification Reference)
export const DIRTY_DOZEN_PAYLOADS = [
  { id: 1, name: 'Unauthenticated read on /users/u1', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Cross-user read on /users/u2 by u1', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Unverified email creating /users/u1', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Spoofed uid inside /users/u1', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Starting profile at rankIndex 7 instead of 0', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Shadow field isAdmin: true on profile create', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Oversized nickname > 24 chars', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Mutating immutable createdAt on profile update', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Jumping wins by +100 in a single update', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Forged updatedAt timestamp != request.time', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Creating MatchRecord under another user', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'MatchRecord with starDelta 99 or non-atomic profile write', expected: 'PERMISSION_DENIED' },
] as const;
