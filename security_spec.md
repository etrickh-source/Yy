# VoxelCraft VR Firestore Security Specification

## 1. Data Invariants
1. Every document in `/worlds/{worldId}` belongs strictly to a single authenticated, email-verified user (`ownerId == request.auth.uid`), and `id` must match the `{worldId}` path parameter (`^[a-zA-Z0-9_\-]+$`, 1–128 chars).
2. Every document in `/userSettings/{userId}` belongs strictly to the matching authenticated user (`userId == request.auth.uid` and `ownerId == request.auth.uid`).
3. No unauthenticated or unverified user can read, list, create, update, or delete any document (`email_verified == true` is required).
4. `ownerId`, `id`, and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
5. All string fields enforce explicit `minLength`/`maxLength` bounds; all array fields (`hotbar`, `backpack`, `chestItems`, `armorSlots`, `mods`, `netherMods`, `endMods`) enforce maximum array sizes and element shape/type checks; no nested arrays or arbitrary shadow fields (`hasOnly`) are allowed.
6. Queries on `/worlds` are strictly enforced server-side (`allow list: if isVerifiedUser() && existing().ownerId == request.auth.uid`). Collection listing on `/userSettings` is completely disabled (`allow list: if false`).

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Identity Spoofing on Create**: Creating `/worlds/w_1` with `ownerId: "victim_uid"` while signed in as `"attacker_uid"`.
2. **Owner Hijack on Update**: Updating `/worlds/w_1` to change `ownerId` from `"user_a"` to `"user_b"`.
3. **Shadow / Ghost Field Injection**: Creating `/worlds/w_1` with an extra undeclared field `"isAdmin": true` or `"ghost": 1`.
4. **ID Poisoning**: Creating `/worlds/!invalid$id` or a 200-character document ID exceeding 128 chars, or mismatched `data.id != worldId`.
5. **Client Timestamp Forgery**: Creating `/worlds/w_1` with a client-supplied `createdAt` or `updatedAt` not equal to `request.time`.
6. **Immutable `createdAt` Tampering**: Updating `/worlds/w_1` while modifying `createdAt`.
7. **Array Overflow (DoW / Storage Exhaustion)**: Saving `/worlds/w_1` with `mods` containing 4001 entries (`> 4000`) or `hotbar` containing 10 slots (`> 9`).
8. **Array Element Type Poisoning**: Saving `/worlds/w_1` with `hotbar[0]: { id: "not_an_int", count: 1 }` or `mods[0]: 12345`.
9. **Enum Bypass**: Creating `/worlds/w_1` with `mode: "godmode"`, `difficulty: "impossible"`, or `dimension: "aether"`.
10. **Unverified Email Bypass**: Attempting any read or write with `request.auth.token.email_verified == false`.
11. **Unscoped List Query**: Querying `collection(db, "worlds")` without `where("ownerId", "==", request.auth.uid)`.
12. **Cross-User Settings Read/Write**: Reading or updating `/userSettings/victim_uid` while signed in as `"attacker_uid"`, or attempting `list` on `/userSettings`.
