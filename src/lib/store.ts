import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { getStarterGoals, getStarterTasks } from './starterData';
import {
  DATE_REGEX,
  KEY_PREFIX_REGEX,
  SCHEMA_LIMITS,
  type EffortPoints,
  type Goal,
  type GoalColor,
  type GoalStatus,
  type LifeArea,
  type SubtaskItem,
  type Task,
  type TaskNote,
  type TaskPriority,
  type TaskStatus,
  type ThemeMode,
  type UserProfile,
} from '../types';

function clip(value: string, max: number): string {
  return value.trim().slice(0, max);
}

function sanitizeDate(value: string): string {
  const trimmed = value.trim();
  return DATE_REGEX.test(trimmed) ? trimmed : '';
}

function sanitizeKeyPrefix(raw: string): string {
  const cleaned = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, SCHEMA_LIMITS.KEY_PREFIX_MAX);
  if (cleaned.length >= SCHEMA_LIMITS.KEY_PREFIX_MIN && KEY_PREFIX_REGEX.test(cleaned)) {
    return cleaned;
  }
  return (cleaned + 'GL').slice(0, 3);
}

export function deriveKeyPrefix(title: string): string {
  const words = title
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'GOL';
  if (words.length === 1) {
    return sanitizeKeyPrefix(words[0].slice(0, 3));
  }
  const acronym = words.map((w) => w[0]).join('').slice(0, 3);
  return sanitizeKeyPrefix(acronym.length >= 2 ? acronym : words[0].slice(0, 3));
}

function safeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const stamp = Date.now().toString(36);
  return `${prefix}_${stamp}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function sanitizeSubtasks(items: SubtaskItem[]): SubtaskItem[] {
  return items
    .slice(0, SCHEMA_LIMITS.SUBTASK_MAX_COUNT)
    .map((item) => ({
      id: item.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || safeId('st'),
      title: clip(item.title, SCHEMA_LIMITS.SUBTASK_TITLE_MAX),
      done: Boolean(item.done),
    }))
    .filter((item) => item.title.length > 0);
}

// ---------- Profile ----------
export async function ensureUserProfile(
  uid: string,
  displayName: string | null,
  email: string | null,
  photoURL: string | null,
  preferredTheme: ThemeMode
): Promise<UserProfile> {
  const path = `users/${uid}/private/profile`;
  const ref = doc(db, 'users', uid, 'private', 'profile');
  const cleanName = clip(displayName ?? '', SCHEMA_LIMITS.DISPLAY_NAME_MAX);
  const cleanEmail = clip(email ?? '', SCHEMA_LIMITS.EMAIL_MAX);
  const cleanPhoto = (photoURL ?? '').trim().slice(0, SCHEMA_LIMITS.PHOTO_URL_MAX);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data() as UserProfile;
      if (
        data.displayName !== cleanName ||
        data.email !== cleanEmail ||
        data.photoURL !== cleanPhoto
      ) {
        await updateDoc(ref, {
          displayName: cleanName,
          email: cleanEmail,
          photoURL: cleanPhoto,
          updatedAt: serverTimestamp(),
        });
      }
      return {
        ...data,
        displayName: cleanName,
        email: cleanEmail,
        photoURL: cleanPhoto,
      };
    }

    const payload = {
      ownerId: uid,
      displayName: cleanName,
      email: cleanEmail,
      photoURL: cleanPhoto,
      theme: preferredTheme,
      starterLoaded: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
    return {
      ownerId: uid,
      displayName: cleanName,
      email: cleanEmail,
      photoURL: cleanPhoto,
      theme: preferredTheme,
      starterLoaded: false,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveUserTheme(uid: string, theme: ThemeMode): Promise<void> {
  const path = `users/${uid}/private/profile`;
  try {
    await updateDoc(doc(db, 'users', uid, 'private', 'profile'), {
      theme,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---------- Goals ----------
export interface CreateGoalInput {
  title: string;
  keyPrefix: string;
  description: string;
  area: LifeArea;
  color: GoalColor;
  targetDate: string;
  status?: Exclude<GoalStatus, 'archived'>;
}

export async function createGoal(uid: string, input: CreateGoalInput): Promise<string> {
  const goalId = safeId('goal');
  const path = `users/${uid}/goals/${goalId}`;
  const cleanTitle = clip(input.title, SCHEMA_LIMITS.GOAL_TITLE_MAX);
  if (!cleanTitle) {
    throw new Error('Goal title is required.');
  }

  try {
    await setDoc(doc(db, 'users', uid, 'goals', goalId), {
      ownerId: uid,
      keyPrefix: sanitizeKeyPrefix(input.keyPrefix || deriveKeyPrefix(cleanTitle)),
      title: cleanTitle,
      description: clip(input.description, SCHEMA_LIMITS.GOAL_DESC_MAX),
      area: input.area,
      status: input.status ?? 'active',
      color: input.color,
      targetDate: sanitizeDate(input.targetDate),
      nextTaskNumber: 1,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return goalId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export interface UpdateGoalInput {
  title: string;
  description: string;
  area: LifeArea;
  color: GoalColor;
  targetDate: string;
  status: GoalStatus;
}

export async function updateGoal(uid: string, goalId: string, input: UpdateGoalInput): Promise<void> {
  const path = `users/${uid}/goals/${goalId}`;
  const cleanTitle = clip(input.title, SCHEMA_LIMITS.GOAL_TITLE_MAX);
  if (!cleanTitle) {
    throw new Error('Goal title is required.');
  }
  try {
    await updateDoc(doc(db, 'users', uid, 'goals', goalId), {
      title: cleanTitle,
      description: clip(input.description, SCHEMA_LIMITS.GOAL_DESC_MAX),
      area: input.area,
      color: input.color,
      targetDate: sanitizeDate(input.targetDate),
      status: input.status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateGoalStatus(uid: string, goalId: string, status: GoalStatus): Promise<void> {
  const path = `users/${uid}/goals/${goalId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'goals', goalId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteGoalAndTasks(uid: string, goalId: string, taskIds: string[]): Promise<void> {
  const path = `users/${uid}/goals/${goalId}`;
  try {
    const batch = writeBatch(db);
    for (const taskId of taskIds.slice(0, 400)) {
      batch.delete(doc(db, 'users', uid, 'tasks', taskId));
    }
    batch.delete(doc(db, 'users', uid, 'goals', goalId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------- Tasks ----------
export interface CreateTaskInput {
  goalId: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  effort: EffortPoints;
  dueDate: string;
  order?: number;
  subtasks?: SubtaskItem[];
}

export async function createTask(uid: string, input: CreateTaskInput): Promise<Task> {
  const taskId = safeId('task');
  const goalRef = doc(db, 'users', uid, 'goals', input.goalId);
  const taskRef = doc(db, 'users', uid, 'tasks', taskId);
  const cleanTitle = clip(input.title, SCHEMA_LIMITS.TASK_TITLE_MAX);
  if (!cleanTitle) {
    throw new Error('Task title is required.');
  }

  try {
    const created = await runTransaction(db, async (tx) => {
      const goalSnap = await tx.get(goalRef);
      if (!goalSnap.exists()) {
        throw new Error('Selected goal does not exist.');
      }
      const goal = goalSnap.data() as Omit<Goal, 'id'>;
      const issueNum = goal.nextTaskNumber || 1;
      const issueKey = `${goal.keyPrefix}-${issueNum}`;
      const orderVal = Math.max(
        0,
        Math.min(SCHEMA_LIMITS.ORDER_MAX, input.order ?? Math.floor(Date.now() / 1000))
      );
      const subtasks = sanitizeSubtasks(input.subtasks ?? []);

      tx.update(goalRef, {
        nextTaskNumber: issueNum + 1,
        updatedAt: serverTimestamp(),
      });

      tx.set(taskRef, {
        ownerId: uid,
        goalId: input.goalId,
        issueKey,
        title: cleanTitle,
        description: clip(input.description, SCHEMA_LIMITS.TASK_DESC_MAX),
        area: goal.area,
        status: input.status,
        priority: input.priority,
        effort: input.effort,
        dueDate: sanitizeDate(input.dueDate),
        order: orderVal,
        subtasks,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      return {
        id: taskId,
        ownerId: uid,
        goalId: input.goalId,
        issueKey,
        title: cleanTitle,
        description: clip(input.description, SCHEMA_LIMITS.TASK_DESC_MAX),
        area: goal.area,
        status: input.status,
        priority: input.priority,
        effort: input.effort,
        dueDate: sanitizeDate(input.dueDate),
        order: orderVal,
        subtasks,
      } satisfies Task;
    });
    return created;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${uid}/tasks/${taskId}`);
  }
}

export async function moveTask(
  uid: string,
  taskId: string,
  status: TaskStatus,
  order: number
): Promise<void> {
  const path = `users/${uid}/tasks/${taskId}`;
  const clampedOrder = Math.max(0, Math.min(SCHEMA_LIMITS.ORDER_MAX, Math.round(order)));
  try {
    await updateDoc(doc(db, 'users', uid, 'tasks', taskId), {
      status,
      order: clampedOrder,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export interface UpdateTaskInput {
  title: string;
  description: string;
  area: LifeArea;
  status: TaskStatus;
  priority: TaskPriority;
  effort: EffortPoints;
  dueDate: string;
  order: number;
}

export async function updateTaskDetails(
  uid: string,
  taskId: string,
  input: UpdateTaskInput
): Promise<void> {
  const path = `users/${uid}/tasks/${taskId}`;
  const cleanTitle = clip(input.title, SCHEMA_LIMITS.TASK_TITLE_MAX);
  if (!cleanTitle) {
    throw new Error('Task title is required.');
  }
  try {
    await updateDoc(doc(db, 'users', uid, 'tasks', taskId), {
      title: cleanTitle,
      description: clip(input.description, SCHEMA_LIMITS.TASK_DESC_MAX),
      area: input.area,
      status: input.status,
      priority: input.priority,
      effort: input.effort,
      dueDate: sanitizeDate(input.dueDate),
      order: Math.max(0, Math.min(SCHEMA_LIMITS.ORDER_MAX, Math.round(input.order))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateTaskSubtasks(
  uid: string,
  taskId: string,
  subtasks: SubtaskItem[]
): Promise<void> {
  const path = `users/${uid}/tasks/${taskId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'tasks', taskId), {
      subtasks: sanitizeSubtasks(subtasks),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTask(uid: string, taskId: string): Promise<void> {
  const path = `users/${uid}/tasks/${taskId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'tasks', taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------- Task Notes ----------
export async function fetchTaskNotes(uid: string, taskId: string): Promise<TaskNote[]> {
  const path = `users/${uid}/tasks/${taskId}/notes`;
  try {
    const q = query(
      collection(db, 'users', uid, 'tasks', taskId, 'notes'),
      where('ownerId', '==', uid),
      where('taskId', '==', taskId),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<TaskNote, 'id'>) }))
      .sort((a, b) => {
        const ta = a.createdAt?.toMillis?.() ?? 0;
        const tb = b.createdAt?.toMillis?.() ?? 0;
        return tb - ta;
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addTaskNote(uid: string, taskId: string, body: string): Promise<string> {
  const noteId = safeId('note');
  const path = `users/${uid}/tasks/${taskId}/notes/${noteId}`;
  const cleanBody = clip(body, SCHEMA_LIMITS.NOTE_BODY_MAX);
  if (!cleanBody) {
    throw new Error('Note cannot be empty.');
  }
  try {
    await setDoc(doc(db, 'users', uid, 'tasks', taskId, 'notes', noteId), {
      ownerId: uid,
      taskId,
      body: cleanBody,
      createdAt: serverTimestamp(),
    });
    return noteId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteTaskNote(uid: string, taskId: string, noteId: string): Promise<void> {
  const path = `users/${uid}/tasks/${taskId}/notes/${noteId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'tasks', taskId, 'notes', noteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------- Explicit One-Time Starter Goals Loader ----------
export async function loadStarterWorkspace(uid: string): Promise<void> {
  const goalsDef = getStarterGoals();
  const tasksDef = getStarterTasks();

  const goalIdByKey: Record<string, { id: string; prefix: string; area: LifeArea; count: number }> = {};

  // Batch 1: Create goals with nextTaskNumber: 1 to satisfy strict create rule
  const batch1 = writeBatch(db);
  for (const g of goalsDef) {
    const id = safeId('goal');
    goalIdByKey[g.localKey] = { id, prefix: g.keyPrefix, area: g.area, count: 0 };
    batch1.set(doc(db, 'users', uid, 'goals', id), {
      ownerId: uid,
      keyPrefix: g.keyPrefix,
      title: g.title,
      description: g.description,
      area: g.area,
      status: g.status,
      color: g.color,
      targetDate: g.targetDate,
      nextTaskNumber: 1,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch1.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/goals`);
  }

  // Batch 2: Create tasks & advance goal counters + set starterLoaded flag
  const batch2 = writeBatch(db);
  const baseOrder = Math.floor(Date.now() / 1000);
  tasksDef.forEach((t, idx) => {
    const meta = goalIdByKey[t.goalLocalKey];
    if (!meta) return;
    meta.count += 1;
    const taskId = safeId('task');
    const subtasks: SubtaskItem[] = t.subtasks.map((st, sIdx) => ({
      id: `st_${sIdx + 1}`,
      title: st.title,
      done: st.done,
    }));
    batch2.set(doc(db, 'users', uid, 'tasks', taskId), {
      ownerId: uid,
      goalId: meta.id,
      issueKey: `${meta.prefix}-${meta.count}`,
      title: t.title,
      description: t.description,
      area: meta.area,
      status: t.status,
      priority: t.priority,
      effort: t.effort,
      dueDate: t.dueDate,
      order: baseOrder + idx,
      subtasks,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  for (const meta of Object.values(goalIdByKey)) {
    if (meta.count > 0) {
      batch2.update(doc(db, 'users', uid, 'goals', meta.id), {
        nextTaskNumber: increment(meta.count),
        updatedAt: serverTimestamp(),
      });
    }
  }

  batch2.update(doc(db, 'users', uid, 'private', 'profile'), {
    starterLoaded: true,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch2.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/tasks`);
  }
}

export async function dismissStarterBanner(uid: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid, 'private', 'profile'), {
      starterLoaded: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/private/profile`);
  }
}
