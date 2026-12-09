# Security Spec — FEMITIENO Firestore Rules

## 1. Data Invariants
- Every document in `/users/{userId}` belongs strictly to the authenticated, email-verified user whose `request.auth.uid == userId`.
- No collection-wide `list` queries are permitted on `/users`.
- `uid` and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
- `displayName` is bounded to `<= 120` chars; `preferredProvider` must be one of `['gemini', 'openai', 'anthropic', 'custom', 'local']`.
- No shadow/ghost keys or PII fields (`email`, `phone`, `address`) are allowed in `/users/{userId}`.

## 2. Adversarial Payloads ("Dirty Dozen")
1. Unauthenticated read/write to `/users/uid1` -> `PERMISSION_DENIED`
2. Unverified email create to `/users/uid1` -> `PERMISSION_DENIED`
3. Cross-user `get` on `/users/uid2` by `uid1` -> `PERMISSION_DENIED`
4. Collection `list` on `/users` -> `PERMISSION_DENIED`
5. Shadow field `isAdmin: true` in create -> `PERMISSION_DENIED`
6. Spoofed `uid: "other"` in `/users/uid1` -> `PERMISSION_DENIED`
7. Oversized `userId` (`> 128` chars) or invalid chars -> `PERMISSION_DENIED`
8. Oversized `displayName` (`> 120` chars) -> `PERMISSION_DENIED`
9. Invalid `preferredProvider: "hacked"` -> `PERMISSION_DENIED`
10. Client-forged `createdAt` not equal to `request.time` -> `PERMISSION_DENIED`
11. Update mutating immutable `uid` or `createdAt` -> `PERMISSION_DENIED`
12. Update missing `updatedAt == request.time` -> `PERMISSION_DENIED`
