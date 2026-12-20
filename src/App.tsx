import { useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import {
  Kanban,
  LayoutDashboard,
  List,
  LogOut,
  Menu,
  Moon,
  Plus,
  Sun,
  Target,
  X,
} from 'lucide-react';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isQuotaExceededError,
  OperationType,
  testConnection,
} from './lib/firebase';
import {
  createGoal,
  createTask,
  deleteGoalAndTasks,
  deleteTask,
  dismissStarterBanner,
  ensureUserProfile,
  loadStarterWorkspace,
  moveTask,
  saveUserTheme,
  updateGoal,
  updateTaskDetails,
  updateTaskSubtasks,
} from './lib/store';
import {
  AREA_LABELS,
  LIFE_AREAS,
  TASK_STATUS_LABELS,
  type AppView,
  type EffortPoints,
  type Goal,
  type GoalColor,
  type GoalStatus,
  type LifeArea,
  type SubtaskItem,
  type Task,
  type TaskPriority,
  type TaskStatus,
  type ThemeMode,
} from './types';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SignInScreen } from './components/SignInScreen';
import { DashboardView } from './components/DashboardView';
import { KanbanBoardView } from './components/KanbanBoardView';
import { GoalsView } from './components/GoalsView';
import { ListView } from './components/ListView';
import { GoalFormModal } from './components/GoalFormModal';
import { TaskCreateModal } from './components/TaskCreateModal';
import { TaskDetailDrawer } from './components/TaskDetailDrawer';
import { GoalDetailDrawer } from './components/GoalDetailDrawer';

const VIEW_LABELS: Record<AppView, string> = {
  dashboard: 'Dashboard',
  board: 'Kanban Board',
  goals: 'All Goals',
  list: 'Task List',
};

const NEXT_STATUS: Record<TaskStatus, TaskStatus | null> = {
  backlog: 'todo',
  todo: 'in_progress',
  in_progress: 'review',
  review: 'done',
  done: null,
};

function getInitialTheme(): ThemeMode {
  try {
    const stored = localStorage.getItem('meridian_theme');
    if (stored === 'dark' || stored === 'light') return stored;
  } catch {
    // ignore storage access issues
  }
  return 'light';
}

function UserStoryWorkspace() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [starterLoaded, setStarterLoaded] = useState(false);
  const [loadingStarter, setLoadingStarter] = useState(false);

  const [goals, setGoals] = useState<Goal[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [dataLoading, setDataLoading] = useState(true);

  const [view, setView] = useState<AppView>('dashboard');
  const [selectedGoalFilter, setSelectedGoalFilter] = useState<string>('all');
  const [selectedAreaFilter, setSelectedAreaFilter] = useState<LifeArea | 'all'>('all');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Modals & Drawers
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [taskModalState, setTaskModalState] = useState<{
    open: boolean;
    status: TaskStatus;
    goalId?: string;
  }>({ open: false, status: 'todo' });
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [activeGoalId, setActiveGoalId] = useState<string | null>(null);

  const [toast, setToast] = useState<{ message: string; tone: 'neutral' | 'error' } | null>(null);

  function showToast(message: string, tone: 'neutral' | 'error' = 'neutral') {
    setToast({ message, tone });
  }

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  // Sync theme to document root & localStorage
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('meridian_theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  // Boot connection check & auth subscription
  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      setUser(fbUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Load user profile once signed in
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid || !user) {
      setGoals([]);
      setTasks([]);
      setDataLoading(false);
      return;
    }

    let cancelled = false;
    setDataLoading(true);
    ensureUserProfile(uid, user.displayName, user.email, user.photoURL, getInitialTheme())
      .then((profile) => {
        if (cancelled) return;
        setStarterLoaded(Boolean(profile.starterLoaded));
        if (profile.theme === 'dark' || profile.theme === 'light') {
          setTheme(profile.theme);
        }
      })
      .catch((err) => {
        if (!cancelled && isQuotaExceededError(err)) {
          showToast('Firestore daily quota reached. Resets midnight Pacific.', 'error');
        }
      });

    const goalsQuery = query(
      collection(db, 'users', uid, 'goals'),
      where('ownerId', '==', uid),
      limit(100)
    );
    const tasksQuery = query(
      collection(db, 'users', uid, 'tasks'),
      where('ownerId', '==', uid),
      limit(300)
    );

    let goalsReady = false;
    let tasksReady = false;
    const markReady = () => {
      if (goalsReady && tasksReady && !cancelled) {
        setDataLoading(false);
      }
    };

    const unsubGoals = onSnapshot(
      goalsQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Goal, 'id'>) }))
          .sort((a, b) => a.title.localeCompare(b.title));
        setGoals(list);
        goalsReady = true;
        markReady();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, `users/${uid}/goals`);
      }
    );

    const unsubTasks = onSnapshot(
      tasksQuery,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Task, 'id'>) }));
        setTasks(list);
        tasksReady = true;
        markReady();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, `users/${uid}/tasks`);
      }
    );

    return () => {
      cancelled = true;
      unsubGoals();
      unsubTasks();
    };
  }, [authReady, uid]);

  async function handleSignIn() {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in failed.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError('Unable to sign in with Google. Please allow popups and try again.');
      }
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleSignOut() {
    await signOut(auth);
    setActiveGoalId(null);
    setActiveTaskId(null);
    setSelectedGoalFilter('all');
    setSelectedAreaFilter('all');
    setView('dashboard');
  }

  function handleToggleTheme() {
    const next: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    if (uid) {
      saveUserTheme(uid, next).catch(() => {
        // non-blocking preference save
      });
    }
  }

  async function handleLoadStarter() {
    if (!uid) return;
    setLoadingStarter(true);
    try {
      await loadStarterWorkspace(uid);
      setStarterLoaded(true);
      showToast('Example goals loaded into your workspace.');
    } catch (err) {
      showToast(
        isQuotaExceededError(err)
          ? 'Daily Firestore quota reached.'
          : 'Could not load example goals.',
        'error'
      );
    } finally {
      setLoadingStarter(false);
    }
  }

  async function handleDismissStarter() {
    if (!uid) return;
    setStarterLoaded(true);
    dismissStarterBanner(uid).catch(() => {});
  }

  async function handleSaveGoal(data: {
    title: string;
    keyPrefix: string;
    description: string;
    area: LifeArea;
    color: GoalColor;
    targetDate: string;
    status: GoalStatus;
  }) {
    if (!uid) return;
    if (editingGoal) {
      await updateGoal(uid, editingGoal.id, {
        title: data.title,
        description: data.description,
        area: data.area,
        color: data.color,
        targetDate: data.targetDate,
        status: data.status,
      });
      showToast(`Updated ${editingGoal.keyPrefix}.`);
      setEditingGoal(null);
    } else {
      await createGoal(uid, {
        title: data.title,
        keyPrefix: data.keyPrefix,
        description: data.description,
        area: data.area,
        color: data.color,
        targetDate: data.targetDate,
        status: 'active',
      });
      showToast('Goal created.');
    }
  }

  async function handleCreateTask(data: {
    goalId: string;
    title: string;
    description: string;
    status: TaskStatus;
    priority: TaskPriority;
    effort: EffortPoints;
    dueDate: string;
    subtasks: SubtaskItem[];
  }) {
    if (!uid) return;
    const created = await createTask(uid, data);
    showToast(`Created ${created.issueKey}.`);
  }

  async function handleMoveTask(taskId: string, status: TaskStatus, order: number) {
    if (!uid) return;
    const prevTasks = tasks;
    setTasks((cur) =>
      cur.map((t) => (t.id === taskId ? { ...t, status, order } : t))
    );
    try {
      await moveTask(uid, taskId, status, order);
    } catch {
      setTasks(prevTasks);
      showToast('Could not move task.', 'error');
    }
  }

  async function handleQuickAdvanceTask(task: Task) {
    const next = NEXT_STATUS[task.status];
    if (!next) return;
    await handleMoveTask(task.id, next, Math.floor(Date.now() / 1000));
    showToast(`${task.issueKey} moved to ${TASK_STATUS_LABELS[next]}.`);
  }

  async function handleUpdateTaskDetails(
    taskId: string,
    updates: {
      title: string;
      description: string;
      area: LifeArea;
      status: TaskStatus;
      priority: TaskPriority;
      effort: EffortPoints;
      dueDate: string;
      order: number;
    }
  ) {
    if (!uid) return;
    await updateTaskDetails(uid, taskId, updates);
  }

  async function handleUpdateSubtasks(taskId: string, subtasks: SubtaskItem[]) {
    if (!uid) return;
    await updateTaskSubtasks(uid, taskId, subtasks);
  }

  async function handleDeleteTask(taskId: string) {
    if (!uid) return;
    await deleteTask(uid, taskId);
    setActiveTaskId(null);
    showToast('Task deleted.');
  }

  async function handleDeleteGoal(goal: Goal) {
    if (!uid) return;
    const linkedTaskIds = tasks.filter((t) => t.goalId === goal.id).map((t) => t.id);
    await deleteGoalAndTasks(uid, goal.id, linkedTaskIds);
    if (selectedGoalFilter === goal.id) setSelectedGoalFilter('all');
    setActiveGoalId(null);
    showToast(`Deleted ${goal.keyPrefix}.`);
  }

  const areaCounts = useMemo(() => {
    const counts: Partial<Record<LifeArea, number>> = {};
    for (const g of goals) {
      if (g.status === 'archived') continue;
      counts[g.area] = (counts[g.area] ?? 0) + 1;
    }
    return counts;
  }, [goals]);

  const activeTask = useMemo(
    () => (activeTaskId ? tasks.find((t) => t.id === activeTaskId) ?? null : null),
    [activeTaskId, tasks]
  );

  const activeGoal = useMemo(
    () => (activeGoalId ? goals.find((g) => g.id === activeGoalId) ?? null : null),
    [activeGoalId, goals]
  );

  const activeGoalParentForTask = useMemo(
    () => (activeTask ? goals.find((g) => g.id === activeTask.goalId) : undefined),
    [activeTask, goals]
  );

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F8FA] dark:bg-[#0B1120]">
        <div className="text-sm text-slate-500 dark:text-slate-400">Loading UserStory...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <SignInScreen
        onSignIn={handleSignIn}
        error={authError}
        loading={authLoading}
      />
    );
  }

  const navItems: { id: AppView; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'board', label: 'Kanban Board', icon: Kanban },
    { id: 'goals', label: 'All Goals', icon: Target },
    { id: 'list', label: 'Task List', icon: List },
  ];

  const userInitial = (user.displayName || user.email || 'M').slice(0, 1).toUpperCase();

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between">
      <div className="space-y-6 p-4">
        {/* Brand Wordmark (single clean element) */}
        <div className="px-2 pt-1 flex items-center justify-between">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            UserStory
          </span>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close navigation"
            className="lg:hidden p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Primary Views */}
        <nav className="space-y-1" aria-label="Primary navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setView(item.id);
                  setMobileNavOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2 text-[13px] font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Life Areas Shortcut Filters */}
        <div className="space-y-2 pt-3 border-t border-slate-200/80 dark:border-slate-800">
          <div className="flex items-center justify-between px-3">
            <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500">
              Life Areas
            </span>
            {selectedAreaFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedAreaFilter('all')}
                className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
          <div className="space-y-0.5">
            {LIFE_AREAS.map((area) => {
              const count = areaCounts[area.value] ?? 0;
              if (count === 0 && selectedAreaFilter !== area.value) return null;
              const active = selectedAreaFilter === area.value;
              return (
                <button
                  key={area.value}
                  type="button"
                  onClick={() => {
                    setSelectedAreaFilter(active ? 'all' : area.value);
                    if (view === 'dashboard') setView('board');
                    setMobileNavOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-1.5 text-xs rounded-md transition-colors cursor-pointer ${
                    active
                      ? 'bg-slate-200/70 dark:bg-slate-800 text-slate-900 dark:text-white font-medium'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span>{area.label}</span>
                  <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                    {count}
                  </span>
                </button>
              );
            })}
            {Object.keys(areaCounts).length === 0 && (
              <p className="px-3 py-1 text-xs text-slate-400 dark:text-slate-500">
                Areas appear as you add goals
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Bottom User Profile & Theme Controls */}
      <div className="p-4 border-t border-slate-200/80 dark:border-slate-800 space-y-3">
        <div className="flex items-center gap-2.5 px-1">
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt=""
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-700"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center justify-center shrink-0">
              {userInitial}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-slate-900 dark:text-white truncate">
              {user.displayName || 'Personal Workspace'}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {user.email}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleTheme}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5" />
                <span>Light</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5" />
                <span>Dark</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            aria-label="Sign out"
            title="Sign out"
            className="inline-flex items-center justify-center p-1.5 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F7F8FA] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[248px] shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 sticky top-0 h-screen overflow-y-auto">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden flex bg-slate-950/40"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileNavOpen(false);
          }}
        >
          <aside className="w-[260px] max-w-[82vw] h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-14 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 truncate">
              <span className="font-medium text-slate-900 dark:text-white whitespace-nowrap">
                {VIEW_LABELS[view]}
              </span>
              {selectedAreaFilter !== 'all' && (
                <>
                  <span aria-hidden="true">/</span>
                  <span className="whitespace-nowrap">{AREA_LABELS[selectedAreaFilter]}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {goals.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  setTaskModalState({
                    open: true,
                    status: 'todo',
                    goalId: selectedGoalFilter !== 'all' ? selectedGoalFilter : undefined,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New task</span>
              </button>
            )}
            {goals.length === 0 && (
              <button
                type="button"
                onClick={() => {
                  setEditingGoal(null);
                  setGoalModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New goal</span>
              </button>
            )}
          </div>
        </header>

        {/* Active View Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 min-w-0">
          {dataLoading ? (
            <div className="max-w-[1320px] mx-auto space-y-6 animate-pulse">
              <div className="h-8 w-64 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="h-24 bg-slate-200/80 dark:bg-slate-800 rounded-xl" />
                ))}
              </div>
              <div className="h-72 bg-slate-200/80 dark:bg-slate-800 rounded-xl" />
            </div>
          ) : view === 'dashboard' ? (
            <DashboardView
              goals={goals}
              tasks={tasks}
              starterLoaded={starterLoaded}
              loadingStarter={loadingStarter}
              isDark={theme === 'dark'}
              onLoadStarter={handleLoadStarter}
              onDismissStarter={handleDismissStarter}
              onCreateGoal={() => {
                setEditingGoal(null);
                setGoalModalOpen(true);
              }}
              onCreateTask={(status = 'todo') => setTaskModalState({ open: true, status })}
              onOpenGoal={(goalId) => setActiveGoalId(goalId)}
              onFilterBoardByGoal={(goalId) => {
                setSelectedGoalFilter(goalId);
                setView('board');
              }}
              onOpenTask={(taskId) => setActiveTaskId(taskId)}
              onQuickAdvanceTask={handleQuickAdvanceTask}
              onGoToGoals={() => setView('goals')}
            />
          ) : view === 'board' ? (
            <KanbanBoardView
              goals={goals}
              tasks={tasks}
              selectedGoalId={selectedGoalFilter}
              selectedArea={selectedAreaFilter}
              onSelectGoal={setSelectedGoalFilter}
              onSelectArea={setSelectedAreaFilter}
              onCreateTask={(status, prefillGoalId) =>
                setTaskModalState({ open: true, status, goalId: prefillGoalId })
              }
              onCreateGoal={() => {
                setEditingGoal(null);
                setGoalModalOpen(true);
              }}
              onOpenTask={(taskId) => setActiveTaskId(taskId)}
              onMoveTask={handleMoveTask}
            />
          ) : view === 'goals' ? (
            <GoalsView
              goals={goals}
              tasks={tasks}
              selectedArea={selectedAreaFilter}
              onCreateGoal={() => {
                setEditingGoal(null);
                setGoalModalOpen(true);
              }}
              onOpenGoal={(goalId) => setActiveGoalId(goalId)}
              onFilterBoardByGoal={(goalId) => {
                setSelectedGoalFilter(goalId);
                setView('board');
              }}
              onCreateTaskForGoal={(goalId) =>
                setTaskModalState({ open: true, status: 'todo', goalId })
              }
            />
          ) : (
            <ListView
              goals={goals}
              tasks={tasks}
              selectedArea={selectedAreaFilter}
              onCreateTask={(status = 'todo') => setTaskModalState({ open: true, status })}
              onOpenTask={(taskId) => setActiveTaskId(taskId)}
              onInlineStatusChange={(task, status) =>
                handleMoveTask(task.id, status, task.order)
              }
              onInlinePriorityChange={(task, priority) =>
                handleUpdateTaskDetails(task.id, {
                  title: task.title,
                  description: task.description,
                  area: task.area,
                  status: task.status,
                  priority,
                  effort: task.effort,
                  dueDate: task.dueDate,
                  order: task.order,
                })
              }
            />
          )}
        </main>
      </div>

      {/* Goal Create / Edit Modal */}
      {goalModalOpen && (
        <GoalFormModal
          existingGoal={editingGoal}
          onClose={() => {
            setGoalModalOpen(false);
            setEditingGoal(null);
          }}
          onSave={handleSaveGoal}
        />
      )}

      {/* Task Create Modal */}
      {taskModalState.open && (
        <TaskCreateModal
          goals={goals}
          defaultStatus={taskModalState.status}
          defaultGoalId={taskModalState.goalId}
          onClose={() => setTaskModalState({ open: false, status: 'todo' })}
          onCreate={handleCreateTask}
        />
      )}

      {/* Task Detail Drawer */}
      {activeTask && (
        <TaskDetailDrawer
          uid={uid!}
          task={activeTask}
          goal={activeGoalParentForTask}
          onClose={() => setActiveTaskId(null)}
          onSaveDetails={handleUpdateTaskDetails}
          onSaveSubtasks={handleUpdateSubtasks}
          onDeleteTask={handleDeleteTask}
          onOpenGoal={(goalId) => {
            setActiveTaskId(null);
            setActiveGoalId(goalId);
          }}
        />
      )}

      {/* Goal Detail Drawer */}
      {activeGoal && (
        <GoalDetailDrawer
          goal={activeGoal}
          tasks={tasks.filter((t) => t.goalId === activeGoal.id)}
          onClose={() => setActiveGoalId(null)}
          onEdit={() => {
            setEditingGoal(activeGoal);
            setActiveGoalId(null);
            setGoalModalOpen(true);
          }}
          onOpenBoard={() => {
            setSelectedGoalFilter(activeGoal.id);
            setActiveGoalId(null);
            setView('board');
          }}
          onAddTask={() => {
            const gid = activeGoal.id;
            setActiveGoalId(null);
            setTaskModalState({ open: true, status: 'todo', goalId: gid });
          }}
          onOpenTask={(taskId) => {
            setActiveGoalId(null);
            setActiveTaskId(taskId);
          }}
          onDeleteGoal={() => handleDeleteGoal(activeGoal)}
        />
      )}

      {/* Subtle toast notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg text-xs font-medium shadow-lg border transition-all ${
            toast.tone === 'error'
              ? 'bg-red-600 text-white border-red-700'
              : 'bg-slate-900 text-white border-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-200'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <UserStoryWorkspace />
    </ErrorBoundary>
  );
}
