export interface DirtyDozenCase {
  name: string;
  collection: 'worlds' | 'userSettings';
  operation: 'get' | 'list' | 'create' | 'update';
  expected: 'PERMISSION_DENIED';
  payload?: Record<string, unknown>;
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    name: '1. Identity spoofing on world create',
    collection: 'worlds',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { id: 'w_1', ownerId: 'victim_uid' },
  },
  {
    name: '2. Owner hijack on world update',
    collection: 'worlds',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { ownerId: 'attacker_uid' },
  },
  {
    name: '3. Shadow / ghost field injection',
    collection: 'worlds',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { id: 'w_1', isAdmin: true },
  },
  {
    name: '4. ID poisoning on world create',
    collection: 'worlds',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { id: '!invalid$id' },
  },
  {
    name: '5. Client timestamp forgery on create',
    collection: 'worlds',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { createdAt: '1999-01-01T00:00:00Z' },
  },
  {
    name: '6. Immutable createdAt tampering on update',
    collection: 'worlds',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { createdAt: '2025-01-01T00:00:00Z' },
  },
  {
    name: '7. Array overflow (> 4000 mods or > 9 hotbar slots)',
    collection: 'worlds',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { hotbarLength: 10, modsLength: 4001 },
  },
  {
    name: '8. Array element type poisoning',
    collection: 'worlds',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { hotbar: [{ id: 'invalid', count: 1 }], mods: [12345] },
  },
  {
    name: '9. Enum bypass (mode / difficulty / dimension)',
    collection: 'worlds',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { mode: 'godmode', difficulty: 'impossible', dimension: 'aether' },
  },
  {
    name: '10. Unverified email bypass',
    collection: 'worlds',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { emailVerified: false },
  },
  {
    name: '11. Unscoped list query on /worlds',
    collection: 'worlds',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Cross-user settings read or list on /userSettings',
    collection: 'userSettings',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
];
