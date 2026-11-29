# Security Specification — Muralia Firestore Rules

## 1. Data Invariants

1. **Public Read Scope**: Students browse the pilot class mural without signing in. Only documents in `/mural_items/{itemId}` with `isPublic == true` are readable (`get` and `list`).
2. **Representative-Only Write**: Only a Google-authenticated user with `email_verified == true` who either exists in `/representatives/{uid}` or matches the bootstrapped representative email (`netofeiertag@gmail.com`) may create, update, or delete documents in `/mural_items/{itemId}` or manage `/representatives/{uid}`.
3. **Zero PII Exposure**: Neither `/mural_items` nor `/representatives` stores personal e-mails, phone numbers, or addresses.
4. **Immutable Provenance & Server Timestamps**: `authorUid` and `createdAt` are set strictly on create (`authorUid == request.auth.uid`, `createdAt == request.time`) and remain immutable on update. `updatedAt` must always equal `request.time`.
5. **Strict Schema & Size Bounds**: Unknown ("shadow") fields are rejected via `hasOnly`. Every string field enforces strict `size()` limits and regex guards (`dueDate`, document IDs).

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)

1. **Unauthenticated Write**: Anonymous student tries `create` on `/mural_items/hack-1`.
2. **Non-Representative Signed-In User**: Verified student (not in `/representatives` and not bootstrapped representative) tries `update` on `/mural_items/item-03-lista-ga-vetores`.
3. **Unverified Email Spoofing**: Token with `email: "netofeiertag@gmail.com"` and `email_verified: false` tries `create` on `/mural_items/spoof-1`.
4. **Shadow Field Injection**: Representative sends valid item plus ghost key `"isAdmin": true`.
5. **ID Poisoning**: Representative tries `create` with a 200-char or invalid-char document ID `/mural_items/bad$id!!`.
6. **Oversized String (Denial of Wallet)**: Representative sends `title` with 500 chars or `description` with 5000 chars.
7. **Invalid Subject Enum**: Representative submits `subject: "Física Quântica"` outside the 5 allowed subjects.
8. **Malformed Due Date**: Representative submits `dueDate: "amanha"` instead of `YYYY-MM-DDTHH:mm`.
9. **Client-Forged Timestamp**: Representative sends custom `updatedAt` instead of `request.time` (`serverTimestamp()`).
10. **Immutable Field Tampering**: Representative attempts to alter `createdAt` or `authorUid` during `update`.
11. **Self-Privilege Escalation**: Regular signed-in student tries to create `/representatives/{theirUid}` with `{ role: "representative" }`.
12. **Private/Unlisted Document Read**: Anonymous client tries to read a `/mural_items` doc where `isPublic == false` or reads `/representatives/{otherUid}`.
