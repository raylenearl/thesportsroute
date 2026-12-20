# Firestore Security Specification (`security_spec.md`)

## 1. Data Invariants

1. **Strict Admin Write Gate**: Only an authenticated Google user whose `request.auth.token.email == 'sdfootballnetwork@gmail.com'` AND `request.auth.token.email_verified == true` may create, update, or delete documents in `/gameUpdates/{gameId}`.
2. **Default-Deny Catch-All**: Every path other than `/gameUpdates/{gameId}` is unconditionally denied for both reads and writes.
3. **Public Read Without PII**: Visitors (signed out or signed in) may read `/gameUpdates/{gameId}` documents only when `resource.data.isPublished == true` (or as admin). No email addresses, phone numbers, or user PII exist in `/gameUpdates/{gameId}`.
4. **Path & Identity Integrity**: On `create`, `gameId` path parameter must match `^[a-zA-Z0-9_\-]+$` (length 1..128) and equal `incoming().gameId`; `createdByUid` and `updatedByUid` must both equal `request.auth.uid`.
5. **Immutability & Temporal Integrity**: On `create`, `createdAt == request.time` and `updatedAt == request.time`. On `update`, `gameId`, `isCustom`, `createdByUid`, and `createdAt` are strictly immutable, and `updatedAt == request.time`.
6. **Strict Schema & Bounds**: Every string has explicit `.size()` bounds, codes and colors match strict regexes, scores are `null` or integers in `0..300`, enums are strictly allowlisted, and `hasAll` + `hasOnly` reject any shadow/ghost fields.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)

1. **Anonymous Create**: Signed-out visitor tries to create `/gameUpdates/g-sdsu-mbb-tonight`.
2. **Non-Admin Google User Create**: Verified user `otheruser@gmail.com` tries to create `/gameUpdates/custom-prep-1`.
3. **Email Spoofing (Unverified Admin Email)**: Token has `email: "sdfootballnetwork@gmail.com"` with `email_verified: false`.
4. **Shadow / Ghost Field Injection**: Admin attempts create with an extra unknown key `isVerified: true` or `role: "superadmin"`.
5. **Path ID Poisoning**: Admin attempts create at `/gameUpdates/../../evil` or 200-char ID or `data.gameId != gameId`.
6. **Identity Spoofing (`createdByUid`)**: Admin attempts create with `createdByUid: "someone-else-uid"`.
7. **Client Timestamp Forgery**: Admin sends `createdAt` or `updatedAt` that does not equal `request.time`.
8. **Immutable Field Mutation**: Admin attempts update changing `createdAt`, `createdByUid`, `gameId`, or `isCustom`.
9. **Value Poisoning (Score Out of Bounds / Wrong Type)**: Admin attempts update setting `homeScore: "999"` or `homeScore: -5` or `homeScore: 9999`.
10. **String Resource Exhaustion**: Admin sends 5,000-character `headlineNote` exceeding `maxLength: 240`.
11. **Invalid Enum Injection**: Admin sets `league: "FAKE_LEAGUE"` or `status: "hacked"`.
12. **Unauthorized Collection Access**: Any user (including admin) attempts read/write on `/admins/uid` or `/users/uid` (caught by default-deny catch-all).
