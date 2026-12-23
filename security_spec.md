# Security Specification — Western Music Club Platform

## Data Invariants
1. **Default-Deny Safety Net**: Every path not explicitly matched denies all reads and writes.
2. **PII Isolation**: Phone numbers, email addresses, payment references, audition notes, and Winter Festival videos are NEVER publicly listable or readable by non-owners. Public member directory cards live in `/publicMembers/{uid}` with zero PII fields.
3. **Admin Authorization**: Privileged actions require either the verified bootstrapped super-admin email (`adrikaghosh2006@gmail.com` with `email_verified == true`) or an existing `/admins/{uid}` record with an appropriate role (`super_admin`, `event_admin`, `content_editor`).
4. **Certificate Privacy & Authenticity**: Anyone can verify a specific certificate via exact `get` by ID (`/certificates/{certificateId}`), while `list` is restricted to admins or the owning `linkedUserId`. Only admins can issue or revoke certificates.
5. **Donation Integrity**: Client submissions MUST start with `status == 'pending_verification'` and `amountInr >= 10`. Only admins may update a donation to `verified` or `rejected`.
6. **Immutable Audit Logs**: `/auditLogs` records are append-only (`create` by admin, `read` by admin, `update`/`delete` forbidden).
7. **Temporal & Schema Integrity**: Every write passes its `isValid[Entity]()` blueprint helper enforcing strict key allowlists (`hasAll`/`hasOnly`), field types, length limits, and `request.time` on `createdAt`/`updatedAt`.

## Adversarial Test Cases ("Dirty Dozen")
1. **Shadow Field Injection**: Updating `/users/{uid}` with `{ role: 'super_admin' }` -> DENIED.
2. **Spoofed Unverified Email Admin**: Request with `email: 'adrikaghosh2006@gmail.com'` and `email_verified: false` -> DENIED.
3. **Cross-User Profile Read**: User A reading `/users/userB` -> DENIED.
4. **Public Scraping of Donations**: Unauthenticated `list` on `/donations` -> DENIED.
5. **Self-Verified Donation**: Creating `/donations/{id}` with `status: 'verified'` -> DENIED.
6. **Sub-Minimum Donation**: Creating `/donations/{id}` with `amountInr: 5` -> DENIED.
7. **Self-Issued Certificate**: Signed-in non-admin creating `/certificates/WMC-FAKE` -> DENIED.
8. **Public Certificate Scraping**: Unauthenticated `list` on `/certificates` -> DENIED.
9. **ID Poisoning**: Creating `/events/<200-char-junk>` -> DENIED by `isValidId()`.
10. **Forged Owner on Winter Registration**: User A submitting `/winterFestivalRegistrations/{id}` with `userId: 'userB'` -> DENIED.
11. **Audition History Scraping**: User A listing `/auditionSubmissions` without matching `userId == request.auth.uid` -> DENIED.
12. **Audit Log Tampering**: Admin attempting `update` or `delete` on `/auditLogs/{id}` -> DENIED.
