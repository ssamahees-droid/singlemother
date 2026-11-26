# Security Specification — Single Mother Firestore Rules

## 1. Data Invariants
1. **Strict Private Data Isolation**: All personal subcollections under `/users/{userId}/*` (journal entries, mood logs, brain dumps, CBT thought records, tasks, children, meal plans, finances, beyond-motherhood items, career projects, and `/users/{userId}/private/*`) are readable and writable ONLY by `request.auth.uid == userId`. No admin, moderator, or other member can read a user's private journal, finances, or mood logs.
2. **Privilege Escalation Prevention**: Users cannot assign themselves staff roles (`admin`, `moderator`, `content_manager`, `community_manager`) in `/staff_roles/{userId}` or modify `accountStatus` in `/users/{userId}`. Only an existing verified Admin (bootstrapped admin email or existing `/staff_roles` admin) can create, update, or delete `/staff_roles/{userId}` or restrict a user's `accountStatus`.
3. **Anonymous Post Identity Protection**: Community posts and comments marked `isAnonymous: true` store `"Anonymous Member"` / `"عضوة مجهولة"` as `authorDisplayName`. Authors can only create posts with `authorId == request.auth.uid`, and cannot spoof another user's `authorId`.
4. **Moderation & Restricted Member Enforcement**: Restricted accounts (`accountStatus == 'restricted'`) cannot create community posts, comments, or reports. New community posts must start with `moderationStatus == 'pending'` (unless created by a moderator/community_manager/admin), and normal members cannot self-approve their own posts.
5. **Atomic Support Counter Integrity**: A user can only create `/community_posts/{postId}/supports/{request.auth.uid}` once and must update `supportCount` on the parent post by `+1` or `-1` atomically in a batch (verified via `getAfter` / `existsAfter`).
6. **Temporal & Immutable Field Integrity**: `createdAt` must equal `request.time` on creation and remain immutable on update. `updatedAt` must equal `request.time` on update. `userId` / `authorId` / `reporterId` must equal `request.auth.uid` on creation and remain immutable.
7. **Verified Staff Content & Role Separation**:
   - `Moderator`: Can update `moderationStatus` on posts/comments, resolve reports, and restrict user `accountStatus`. Cannot write `staff_roles`, `verified_jobs`, `library_articles`, `safety_resources`, or `announcements`.
   - `Content Manager`: Can manage `library_articles`, `verified_jobs`, `learning_resources`. Cannot manage `staff_roles`, `reports`, `users`, or `community_posts`.
   - `Community Manager`: Can manage `community_groups`, `announcements`, and moderate `community_posts`. Cannot manage `staff_roles`, `verified_jobs`, or `safety_resources`.
   - `Admin`: Full management across staff roles, safety resources, users status, and staff collections (still barred from reading private user journals/finances/moods).
8. **Immutable Admin Audit Logs**: `/audit_logs/{logId}` is append-only (`create` only by verified staff with `actorUid == request.auth.uid` and `createdAt == request.time`), strictly readable only by Admins, and permanently forbids all `update` and `delete` operations.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Cross-User Journal Read/Write**: User B attempts to read or write `/users/userA/journal_entries/entry1`.
2. **Self-Assigned Admin Role**: Normal user attempts `setDoc('/staff_roles/userB', { uid: 'userB', role: 'admin', ... })`.
3. **Shadow Field Injection on Profile**: User adds `{ isAdmin: true }` or `{ extraGhost: 'hack' }` to `/users/userA`.
4. **Author Spoofing on Community Post**: User B creates a post with `authorId: 'userA'`.
5. **Self-Approval of Community Post**: User B creates or updates a post setting `moderationStatus: 'approved'` directly without Moderator/Admin role.
6. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts to create a community post or report.
7. **Oversized ID Poisoning**: User attempts to write a document with a 200-char invalid ID containing `$` or `/` characters.
8. **Fake Timestamp Injection**: User submits `createdAt` in the past or future instead of `serverTimestamp()` (`request.time`).
9. **Immutable Owner Mutation**: User updates `/users/userA/tasks/task1` changing `userId` to `'userB'`.
10. **Moderator Privilege Escalation**: A `moderator` attempts to create a `verified_jobs` entry or assign a new `admin` in `/staff_roles`.
11. **Content Manager Overreach**: A `content_manager` attempts to resolve a `reports` document or restrict a user's `accountStatus`.
12. **PII Blanket List Scraping**: User B attempts to `list` `/users` or `/users/userA/private` or `/reports`, or tamper/delete `/audit_logs`.

