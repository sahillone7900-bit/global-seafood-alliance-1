# Security Specification & Invariants (Global-Seafood-Alliance)

## Data Invariants
1. **Identity Integrity**: Every user-owned document (`users`, `inviteCodes`, `phoneDirectory`, `teamReferrals`, `investments`, `transactions`, `banks`, `redemptions`, `notifications`, `supportTickets`) must set `ownerUid == request.auth.uid` on creation by non-admins, and `ownerUid`/`userId` are immutable after creation.
2. **Email Verification**: Every authenticated operation requires `request.auth != null && request.auth.token.email_verified == true`.
3. **Admin Escalation Prevention**: Users creating their own `/users/{userId}` document must have `role == 'user'`, `isBlocked != true`, and zero initial financial balances (`rechargeBalance == 0`, `withdrawableBalance == 0`, `totalDeposits == 0`, `totalBankPayouts == 0`). Admin access checks `request.auth.token.email == 'sahillone7900@gmail.com'` (with `email_verified == true`) or `/admins/$(request.auth.uid)`.
4. **PII Isolation**: Mobile numbers (`phone`), KYC document IDs (`kycDocumentId`), saved bank account numbers (`banks`), transactions, investments, and support tickets are strictly readable only by `ownerUid == request.auth.uid` or `isAdmin()`. Cross-device invite resolution uses non-PII `inviteCodes/{code}` and duplicate-phone check uses SHA-256 `phoneDirectory/{phoneHash}` (`get` only, no `list`).
5. **Financial State & Terminal Locking**: Users cannot modify `status`, `amount`, `netAmount`, or `fee` on `transactions`, cannot create `withdrawal` transactions with pre-approved/success status, and cannot edit wallet balances artificially outside allowed flows.
6. **Temporal Integrity**: `updatedAt` / `createdAt` server timestamp fields enforced with `request.time`.
7. **Strict Keys & Bounds**: Every entity enforces `hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update, bounded array sizes (`<= 50`), and regex-validated IDs (`^[a-zA-Z0-9_-]+$`, `size() <= 128`).

## Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Write**: Creating `/users/usr_x` with `auth = null`.
2. **Unverified Email Admin Spoof**: Calling admin write with `email = 'sahillone7900@gmail.com'` and `email_verified = false`.
3. **Self-Assigned Admin Role**: Creating `/users/usr_evil` with `role: 'admin'` as a regular user.
4. **Self-Granted Balance**: Creating `/users/usr_evil` with `rechargeBalance: 999999` or updating `totalDeposits` as regular user.
5. **Shadow / Ghost Field Injection**: Creating `/banks/bnk_1` with `{ ...validBank, isVerified: true }`.
6. **ID Poisoning**: Reading or creating `/plans/bad$$id_exceeding_regex` or 1.5KB ID string.
7. **Withdrawal Status Bypass**: Regular user creating `/transactions/tx_1` with `category: 'withdrawal', status: 'approved'`.
8. **Withdrawal Terminal State Mutation**: Regular user updating `/transactions/tx_1` to set `status: 'success'`.
9. **Cross-User PII Read**: Signed-in User B reading `/users/usr_a`, `/banks/bnk_a`, or listing `/users`.
10. **Blanket Gift Code Scraping**: Regular user calling `list` on `/giftCodes`.
11. **Oversized String / Resource Poisoning**: Creating `/supportTickets/tkt_1` with 200KB `subject` string or 100 messages.
12. **Mutating Immortal Owner**: Regular user updating `/banks/bnk_1` or `/users/usr_a` to change `ownerUid` to someone else's UID.
