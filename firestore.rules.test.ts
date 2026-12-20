/**
 * Security rules verification checklist & test matrix for UserStory.
 * Intended to be executed with @firebase/rules-unit-testing against the Firestore emulator.
 */

export const dirtyDozenCases = [
  {
    id: 1,
    name: 'Cross-tenant goal read',
    operation: 'GET /users/userA/goals/goal_1 as userB',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Cross-tenant PII profile scrape',
    operation: 'GET /users/userA/private/profile as userB',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unauthenticated task list query',
    operation: 'LIST /users/userA/tasks as null auth',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow field injection on Goal create',
    operation: 'CREATE /users/userA/goals/g1 with { isAdmin: true }',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow field injection on Task update',
    operation: 'UPDATE /users/userA/tasks/t1 with { verified: true }',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Owner UID spoofing on create',
    operation: 'CREATE /users/userA/goals/g2 with { ownerId: "userB" }',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Orphaned task referencing missing goal',
    operation: 'CREATE /users/userA/tasks/t_orphan with { goalId: "missing" }',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'ID poisoning on goal document ID',
    operation: 'CREATE /users/userA/goals/bad$id! with valid body',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Forged historical createdAt timestamp',
    operation: 'CREATE /users/userA/goals/g3 with past Timestamp',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Mutation of archived (terminal) goal',
    operation: 'UPDATE /users/userA/goals/g_archived changing title',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Invalid enum/value poisoning on task',
    operation: 'UPDATE /users/userA/tasks/t1 with { status: "invalid", effort: 99 }',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Unbounded subtasks list (>20)',
    operation: 'UPDATE /users/userA/tasks/t1 with 25 subtasks',
    expected: 'PERMISSION_DENIED',
  },
];
