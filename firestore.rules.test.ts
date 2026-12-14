/**
 * ANIMEVERSE Firestore Security Rules Test Suite Specification
 * Verifies that all Dirty Dozen adversarial payloads return PERMISSION_DENIED.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  path: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  auth: { uid: string; email: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Self-Escalation to Admin on User Create',
    path: '/users/userA',
    operation: 'create',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { uid: 'userA', email: 'a@example.com', displayName: 'A', role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Shadow Field Injection on Profile Update',
    path: '/users/userA',
    operation: 'update',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { displayName: 'A', isVerifiedBadge: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-User PII Read',
    path: '/users/userA',
    operation: 'get',
    auth: { uid: 'userB', email: 'b@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Unverified Email Admin Spoof',
    path: '/catalogAnime/spoofed',
    operation: 'create',
    auth: { uid: 'attacker', email: 'semigod128@gmail.com', email_verified: false },
    payload: { slug: 'spoofed', title: 'Spoof' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Library Identity Spoofing',
    path: '/users/userA/library/item1',
    operation: 'create',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { userId: 'userB', itemId: 'astral-blade', mediaType: 'anime', listType: 'watchlist' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Orphaned Subcollection Write Without Parent User',
    path: '/users/ghostUser/library/item1',
    operation: 'create',
    auth: { uid: 'ghostUser', email: 'g@example.com', email_verified: true },
    payload: { userId: 'ghostUser', itemId: 'astral-blade' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Document ID Poisoning',
    path: '/users/userA/library/bad$id!name',
    operation: 'create',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { userId: 'userA', itemId: 'astral-blade' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Client-Forged Timestamp',
    path: '/users/userA/watchHistory/ep1',
    operation: 'create',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { userId: 'userA', createdAt: '1999-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Value Poisoning Exceeding Max Length',
    path: '/users/userA',
    operation: 'update',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { displayName: 'x'.repeat(250) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Immutable CreatedAt Mutation',
    path: '/users/userA',
    operation: 'update',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { createdAt: '2026-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Non-Admin Catalog Anime Mutation',
    path: '/catalogAnime/unauth-anime',
    operation: 'create',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { slug: 'unauth-anime', title: 'Unauthorized' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Draft Catalog Leakage to Guest',
    path: '/catalogAnime/internal-draft',
    operation: 'get',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
];
