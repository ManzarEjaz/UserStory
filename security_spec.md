# Security Specification — UserStory

## 1. Data Invariants
1. **Strict Tenant Isolation**: Every document under `/users/{userId}` belongs exclusively to `userId`. Only an authenticated user whose `request.auth.uid == userId` can read or write records under their subtree.
2. **PII Isolation**: User email, displayName, and photoURL reside solely in `/users/{userId}/private/profile` and are never readable by other authenticated or anonymous users.
3. **Referential Integrity**: A `Task` cannot be created unless its `goalId` points to an existing `Goal` document under `/users/{userId}/goals/{goalId}` owned by the same user. A `TaskNote` cannot be created unless its `taskId` matches the parent path variable and the parent task exists.
4. **Immutable Ownership & Identifiers**: `ownerId`, `createdAt`, `goalId`, `issueKey`, `taskId`, and `keyPrefix` cannot be mutated after creation.
5. **Terminal State Locking**: Once a `Goal` enters `status: 'archived'`, no further updates are permitted by client writes.
6. **Temporal Integrity**: `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
7. **Volumetric Boundaries**: All strings, IDs, dates, enums, and arrays (`subtasks.size() <= 20`) are strictly bounded to prevent denial-of-wallet resource exhaustion.

## 2. The "Dirty Dozen" Attack Payloads
1. **Cross-Tenant Goal Read**: User B executes `get /users/userA/goals/goal1` -> `PERMISSION_DENIED`.
2. **Cross-Tenant PII Scrape**: User B executes `get /users/userA/private/profile` -> `PERMISSION_DENIED`.
3. **Unauthenticated List Query**: Anonymous user executes `list /users/userA/tasks` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection on Create**: User A creates Goal with extra field `isAdmin: true` -> `PERMISSION_DENIED`.
5. **Shadow Field Injection on Update**: User A updates Task with extra field `role: 'superadmin'` -> `PERMISSION_DENIED`.
6. **Owner Spoofing**: User A creates Goal with `ownerId: 'userB'` -> `PERMISSION_DENIED`.
7. **Orphaned Task Write**: User A creates Task with `goalId: 'nonexistent_goal_999'` -> `PERMISSION_DENIED`.
8. **ID Poisoning**: User A writes Goal at ID with spaces/symbols or >128 chars -> `PERMISSION_DENIED`.
9. **Timestamp Forgery**: User A creates Goal with client-backdated `createdAt: '2020-01-01'` -> `PERMISSION_DENIED`.
10. **Archived Goal Mutation**: User A attempts to edit title/status of a Goal already in `status: 'archived'` -> `PERMISSION_DENIED`.
11. **Value Poisoning on Task Status**: User A updates Task with `status: 'hacked'` or `effort: 999` -> `PERMISSION_DENIED`.
12. **Unbounded Subtasks Payload**: User A updates Task with 25 subtasks (> max 20) -> `PERMISSION_DENIED`.
