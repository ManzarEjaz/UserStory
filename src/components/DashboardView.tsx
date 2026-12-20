import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Plus } from 'lucide-react';
import {
  AREA_LABELS,
  COLOR_MAP,
  GOAL_STATUS_LABELS,
  LIFE_AREAS,
  PRIORITY_MAP,
  TASK_STATUS_LABELS,
  TASK_STATUSES,
  type Goal,
  type Task,
  type TaskStatus,
} from '../types';
import { formatShortDate, getDueInfo } from '../lib/dateUtils';
import { PriorityGlyph } from './PriorityGlyph';

interface DashboardViewProps {
  goals: Goal[];
  tasks: Task[];
  starterLoaded: boolean;
  loadingStarter: boolean;
  isDark: boolean;
  onLoadStarter: () => void;
  onDismissStarter: () => void;
  onCreateGoal: () => void;
  onCreateTask: (status?: TaskStatus) => void;
  onOpenGoal: (goalId: string) => void;
  onFilterBoardByGoal: (goalId: string) => void;
  onOpenTask: (taskId: string) => void;
  onQuickAdvanceTask: (task: Task) => void;
  onGoToGoals: () => void;
}

const NEXT_STATUS: Record<TaskStatus, TaskStatus | null> = {
  backlog: 'todo',
  todo: 'in_progress',
  in_progress: 'review',
  review: 'done',
  done: null,
};

export function DashboardView({
  goals,
  tasks,
  starterLoaded,
  loadingStarter,
  isDark,
  onLoadStarter,
  onDismissStarter,
  onCreateGoal,
  onCreateTask,
  onOpenGoal,
  onFilterBoardByGoal,
  onOpenTask,
  onQuickAdvanceTask,
  onGoToGoals,
}: DashboardViewProps) {
  const goalMap = useMemo(() => {
    const map = new Map<string, Goal>();
    goals.forEach((g) => map.set(g.id, g));
    return map;
  }, [goals]);

  const metrics = useMemo(() => {
    const activeGoals = goals.filter((g) => g.status === 'active').length;
    const completedGoals = goals.filter((g) => g.status === 'completed').length;
    const doneTasks = tasks.filter((t) => t.status === 'done').length;
    const openTasks = tasks.length - doneTasks;
    const inProgress = tasks.filter((t) => t.status === 'in_progress').length;
    const overdue = tasks.filter((t) => t.status !== 'done' && getDueInfo(t.dueDate).tone === 'overdue').length;
    const dueSoon = tasks.filter((t) => t.status !== 'done' && getDueInfo(t.dueDate).tone === 'soon').length;
    const completionPct = tasks.length > 0 ? Math.round((doneTasks / tasks.length) * 100) : 0;
    const totalEffort = tasks.reduce((sum, t) => sum + t.effort, 0);
    const doneEffort = tasks.filter((t) => t.status === 'done').reduce((sum, t) => sum + t.effort, 0);

    return {
      activeGoals,
      completedGoals,
      doneTasks,
      openTasks,
      inProgress,
      overdue,
      dueSoon,
      completionPct,
      totalEffort,
      doneEffort,
    };
  }, [goals, tasks]);

  const stageData = useMemo(() => {
    return TASK_STATUSES.map((st) => ({
      status: st.value,
      name: st.shortLabel,
      count: tasks.filter((t) => t.status === st.value).length,
      color: st.color,
    }));
  }, [tasks]);

  const areaStats = useMemo(() => {
    return LIFE_AREAS.map((area) => {
      const areaTasks = tasks.filter((t) => t.area === area.value);
      const areaGoals = goals.filter((g) => g.area === area.value && g.status !== 'archived');
      if (areaTasks.length === 0 && areaGoals.length === 0) return null;
      const done = areaTasks.filter((t) => t.status === 'done').length;
      const pct = areaTasks.length > 0 ? Math.round((done / areaTasks.length) * 100) : 0;
      return {
        area: area.value,
        label: area.label,
        goalsCount: areaGoals.length,
        totalTasks: areaTasks.length,
        doneTasks: done,
        pct,
      };
    }).filter((item): item is NonNullable<typeof item> => item !== null);
  }, [goals, tasks]);

  const focusQueue = useMemo(() => {
    return tasks
      .filter((t) => t.status !== 'done')
      .sort((a, b) => {
        const dueA = getDueInfo(a.dueDate);
        const dueB = getDueInfo(b.dueDate);
        const rankA = dueA.tone === 'overdue' ? 0 : dueA.tone === 'soon' ? 1 : 2;
        const rankB = dueB.tone === 'overdue' ? 0 : dueB.tone === 'soon' ? 1 : 2;
        if (rankA !== rankB) return rankA - rankB;
        if (PRIORITY_MAP[a.priority].rank !== PRIORITY_MAP[b.priority].rank) {
          return PRIORITY_MAP[a.priority].rank - PRIORITY_MAP[b.priority].rank;
        }
        return (dueA.daysDiff ?? 9999) - (dueB.daysDiff ?? 9999);
      })
      .slice(0, 6);
  }, [tasks]);

  const activeObjectives = useMemo(() => {
    return goals
      .filter((g) => g.status === 'active' || g.status === 'paused')
      .slice(0, 6)
      .map((goal) => {
        const gTasks = tasks.filter((t) => t.goalId === goal.id);
        const done = gTasks.filter((t) => t.status === 'done').length;
        const pct = gTasks.length > 0 ? Math.round((done / gTasks.length) * 100) : 0;
        return { goal, total: gTasks.length, done, pct };
      });
  }, [goals, tasks]);

  // Empty state when user has no goals yet
  if (goals.length === 0) {
    return (
      <div className="max-w-3xl mx-auto py-12 px-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 sm:p-10 space-y-6">
          <div className="space-y-2 max-w-xl">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Your workspace is ready.
            </h1>
            <p className="text-[15px] text-slate-600 dark:text-slate-400 leading-relaxed">
              Start by creating your first big life objective, then break it down into smaller tasks you can move across the Kanban board. You can also load four example objectives to explore how UserStory works.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onCreateGoal}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Create first goal</span>
            </button>
            {!starterLoaded && (
              <button
                type="button"
                onClick={onLoadStarter}
                disabled={loadingStarter}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                {loadingStarter ? 'Loading examples...' : 'Load example goals'}
              </button>
            )}
            {!starterLoaded && (
              <button
                type="button"
                onClick={onDismissStarter}
                className="px-3 py-2 text-xs font-medium text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer whitespace-nowrap"
              >
                Dismiss
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-[1320px] mx-auto">
      {/* Header summary */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Life Objectives Dashboard
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 tabular-nums">
            {metrics.activeGoals} active {metrics.activeGoals === 1 ? 'goal' : 'goals'}
            <span aria-hidden="true" className="mx-2 text-slate-300 dark:text-slate-600">·</span>
            {metrics.openTasks} open {metrics.openTasks === 1 ? 'task' : 'tasks'}
            <span aria-hidden="true" className="mx-2 text-slate-300 dark:text-slate-600">·</span>
            {metrics.completionPct}% tasks completed
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onCreateTask('todo')}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            Add task
          </button>
          <button
            type="button"
            onClick={onCreateGoal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New goal</span>
          </button>
        </div>
      </div>

      {/* 4-column KPI strip separated by clean hairlines */}
      <section className="grid grid-cols-2 lg:grid-cols-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
        <div className="p-5 sm:p-6 space-y-1">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Active goals</p>
          <p className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white font-mono tabular-nums">
            {metrics.activeGoals}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {metrics.completedGoals} completed total
          </p>
        </div>

        <div className="p-5 sm:p-6 space-y-1 border-l border-slate-200 dark:border-slate-800 lg:border-l-0">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">In progress</p>
          <p className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white font-mono tabular-nums">
            {metrics.inProgress}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {metrics.openTasks} open across board
          </p>
        </div>

        <div className="p-5 sm:p-6 space-y-1">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Completed tasks</p>
          <p className="text-2xl sm:text-3xl font-bold tracking-tight text-emerald-700 dark:text-emerald-400 font-mono tabular-nums">
            {metrics.doneTasks}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {metrics.doneEffort} / {metrics.totalEffort} effort pts
          </p>
        </div>

        <div className="p-5 sm:p-6 space-y-1 border-l border-slate-200 dark:border-slate-800 lg:border-l-0">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Needs attention</p>
          <p
            className={`text-2xl sm:text-3xl font-bold tracking-tight font-mono tabular-nums ${
              metrics.overdue > 0
                ? 'text-red-600 dark:text-red-400'
                : metrics.dueSoon > 0
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-slate-900 dark:text-white'
            }`}
          >
            {metrics.overdue + metrics.dueSoon}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {metrics.overdue} overdue · {metrics.dueSoon} due within 7d
          </p>
        </div>
      </section>

      {/* Main Analytics + Focus Queue split */}
      <div className="grid lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Board Stage Chart + Life Areas Breakdown */}
        <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Tasks by Board Stage
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Current flow across your five Kanban columns
              </p>
            </div>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              {tasks.length} total
            </span>
          </div>

          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stageData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke={isDark ? '#1E293B' : '#E2E8F0'}
                />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: isDark ? '#94A3B8' : '#475569', fontSize: 12 }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: isDark ? '#64748B' : '#64748B', fontSize: 12 }}
                />
                <Tooltip
                  cursor={{ fill: isDark ? 'rgba(148,163,184,0.08)' : 'rgba(15,23,42,0.04)' }}
                  contentStyle={{
                    backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                    borderColor: isDark ? '#334155' : '#E2E8F0',
                    borderRadius: 8,
                    fontSize: 12,
                    color: isDark ? '#F1F5F9' : '#0F172A',
                  }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={52}>
                  {stageData.map((entry) => (
                    <Cell key={entry.status} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {areaStats.length > 0 && (
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Progress by life area
              </h3>
              <div className="grid sm:grid-cols-2 gap-x-6 gap-y-3">
                {areaStats.map((stat) => (
                  <div key={stat.area} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700 dark:text-slate-200">
                        {stat.label}
                      </span>
                      <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                        {stat.doneTasks}/{stat.totalTasks} · {stat.pct}%
                      </span>
                    </div>
                    <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-600 dark:bg-blue-500 rounded-full transition-all"
                        style={{ width: `${stat.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Right: Focus Queue */}
        <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col">
          <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Focus Queue
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Next highest-priority actionable steps
              </p>
            </div>
            <button
              type="button"
              onClick={() => onCreateTask('todo')}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap"
            >
              Add task
            </button>
          </div>

          {focusQueue.length === 0 ? (
            <div className="p-6 text-sm text-slate-500 dark:text-slate-400 flex-1 flex items-center justify-center text-center">
              All current tasks are completed. Add new steps to keep moving forward.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800 flex-1">
              {focusQueue.map((task) => {
                const goal = goalMap.get(task.goalId);
                const due = getDueInfo(task.dueDate);
                const next = NEXT_STATUS[task.status];
                return (
                  <li
                    key={task.id}
                    className="px-6 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors flex items-start justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenTask(task.id)}
                      className="text-left flex-1 min-w-0 space-y-1 cursor-pointer"
                    >
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono font-medium">{task.issueKey}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{goal?.title ?? 'Objective'}</span>
                      </div>
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {task.title}
                      </p>
                      <div className="flex items-center gap-2 text-xs">
                        <PriorityGlyph priority={task.priority} />
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                        <span className="text-slate-500 dark:text-slate-400">
                          {TASK_STATUS_LABELS[task.status]}
                        </span>
                        {due.label && (
                          <>
                            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                            <span
                              className={`font-mono tabular-nums ${
                                due.tone === 'overdue'
                                  ? 'text-red-600 dark:text-red-400 font-medium'
                                  : due.tone === 'soon'
                                    ? 'text-amber-600 dark:text-amber-400 font-medium'
                                    : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              {due.label}
                            </span>
                          </>
                        )}
                      </div>
                    </button>

                    {next && (
                      <button
                        type="button"
                        onClick={() => onQuickAdvanceTask(task)}
                        title={`Move to ${TASK_STATUS_LABELS[next]}`}
                        className="mt-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 rounded-md transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        {TASK_STATUS_LABELS[next]}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Active Objectives Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
            Active Objectives
          </h2>
          <button
            type="button"
            onClick={onGoToGoals}
            className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap"
          >
            <span>View all goals</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {activeObjectives.map(({ goal, total, done, pct }) => {
            const swatch = COLOR_MAP[goal.color];
            return (
              <article
                key={goal.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <span
                        className={`w-2 h-2 rounded-sm shrink-0 ${swatch.dot}`}
                        aria-hidden="true"
                      />
                      <span className="font-mono font-medium">{goal.keyPrefix}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{AREA_LABELS[goal.area]}</span>
                    </span>
                    <span className="shrink-0">{GOAL_STATUS_LABELS[goal.status]}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenGoal(goal.id)}
                    className="text-left block w-full cursor-pointer group"
                  >
                    <h3 className="text-base font-semibold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors leading-snug">
                      {goal.title}
                    </h3>
                  </button>

                  {goal.description && (
                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {goal.description}
                    </p>
                  )}
                </div>

                <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        {done}/{total} tasks done
                      </span>
                      <span className="font-semibold font-mono text-slate-900 dark:text-white tabular-nums">
                        {pct}%
                      </span>
                    </div>
                    <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${swatch.bar}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      {formatShortDate(goal.targetDate)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onFilterBoardByGoal(goal.id)}
                      className="font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap"
                    >
                      Open board
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
