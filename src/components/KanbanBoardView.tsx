import { useMemo, useState } from 'react';
import { CheckSquare, Plus, Search, X } from 'lucide-react';
import {
  AREA_LABELS,
  COLOR_MAP,
  LIFE_AREAS,
  TASK_PRIORITIES,
  TASK_STATUSES,
  type Goal,
  type LifeArea,
  type Task,
  type TaskPriority,
  type TaskStatus,
} from '../types';
import { getDueInfo } from '../lib/dateUtils';
import { PriorityGlyph } from './PriorityGlyph';

interface KanbanBoardViewProps {
  goals: Goal[];
  tasks: Task[];
  selectedGoalId: string;
  selectedArea: LifeArea | 'all';
  onSelectGoal: (goalId: string) => void;
  onSelectArea: (area: LifeArea | 'all') => void;
  onCreateTask: (status: TaskStatus, prefillGoalId?: string) => void;
  onCreateGoal: () => void;
  onOpenTask: (taskId: string) => void;
  onMoveTask: (taskId: string, status: TaskStatus, order: number) => void;
}

export function KanbanBoardView({
  goals,
  tasks,
  selectedGoalId,
  selectedArea,
  onSelectGoal,
  onSelectArea,
  onCreateTask,
  onCreateGoal,
  onOpenTask,
  onMoveTask,
}: KanbanBoardViewProps) {
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'all'>('all');
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<TaskStatus | null>(null);

  const goalMap = useMemo(() => {
    const map = new Map<string, Goal>();
    goals.forEach((g) => map.set(g.id, g));
    return map;
  }, [goals]);

  const activeGoals = useMemo(
    () => goals.filter((g) => g.status !== 'archived'),
    [goals]
  );

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks
      .filter((t) => {
        if (selectedGoalId !== 'all' && t.goalId !== selectedGoalId) return false;
        if (selectedArea !== 'all' && t.area !== selectedArea) return false;
        if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
        if (q) {
          const goalTitle = goalMap.get(t.goalId)?.title.toLowerCase() ?? '';
          return (
            t.title.toLowerCase().includes(q) ||
            t.issueKey.toLowerCase().includes(q) ||
            t.description.toLowerCase().includes(q) ||
            goalTitle.includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => a.order - b.order);
  }, [tasks, selectedGoalId, selectedArea, priorityFilter, search, goalMap]);

  const tasksByStatus = useMemo(() => {
    const grouped: Record<TaskStatus, Task[]> = {
      backlog: [],
      todo: [],
      in_progress: [],
      review: [],
      done: [],
    };
    for (const task of filteredTasks) {
      grouped[task.status].push(task);
    }
    return grouped;
  }, [filteredTasks]);

  const hasFilters =
    search.trim() !== '' ||
    selectedGoalId !== 'all' ||
    selectedArea !== 'all' ||
    priorityFilter !== 'all';

  function clearFilters() {
    setSearch('');
    onSelectGoal('all');
    onSelectArea('all');
    setPriorityFilter('all');
  }

  function handleDrop(targetStatus: TaskStatus) {
    setDragOverStatus(null);
    if (!draggedTaskId) return;
    const task = tasks.find((t) => t.id === draggedTaskId);
    setDraggedTaskId(null);
    if (!task) return;
    if (task.status === targetStatus) return;
    const colTasks = tasksByStatus[targetStatus];
    const maxOrder = colTasks.length > 0 ? Math.max(...colTasks.map((t) => t.order)) : Math.floor(Date.now() / 1000);
    onMoveTask(task.id, targetStatus, maxOrder + 10);
  }

  if (goals.length === 0) {
    return (
      <div className="max-w-xl mx-auto py-16 px-4 text-center space-y-4">
        <h1 className="text-xl font-semibold text-slate-900 dark:text-white">
          Create a goal to start your Kanban board
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Every task belongs to a larger life objective so your board stays organized by outcome.
        </p>
        <button
          type="button"
          onClick={onCreateGoal}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New goal</span>
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 h-full">
      {/* Header & Filter Bar */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Kanban Board
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              Drag tasks between columns or click a card to edit details · Showing {filteredTasks.length} of {tasks.length} tasks
            </p>
          </div>
          <button
            type="button"
            onClick={() => onCreateTask('todo', selectedGoalId !== 'all' ? selectedGoalId : undefined)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New task</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search key or title..."
              aria-label="Search tasks"
              className="w-full pl-9 pr-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
            />
          </div>

          <select
            value={selectedGoalId}
            onChange={(e) => onSelectGoal(e.target.value)}
            aria-label="Filter by goal"
            className="px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 max-w-[220px]"
          >
            <option value="all">All goals</option>
            {activeGoals.map((g) => (
              <option key={g.id} value={g.id}>
                {g.keyPrefix} — {g.title}
              </option>
            ))}
          </select>

          <select
            value={selectedArea}
            onChange={(e) => onSelectArea(e.target.value as LifeArea | 'all')}
            aria-label="Filter by life area"
            className="px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
          >
            <option value="all">All life areas</option>
            {LIFE_AREAS.map((a) => (
              <option key={a.value} value={a.value}>
                {a.label}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as TaskPriority | 'all')}
            aria-label="Filter by priority"
            className="px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
          >
            <option value="all">All priorities</option>
            {TASK_PRIORITIES.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer whitespace-nowrap"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* 5-Column Horizontal Kanban Track */}
      <div className="flex-1 overflow-x-auto pb-4 kanban-scroll -mx-4 px-4 sm:mx-0 sm:px-0">
        <div className="grid grid-flow-col auto-cols-[minmax(268px,1fr)] gap-4 min-h-[540px] items-start">
          {TASK_STATUSES.map((col) => {
            const colTasks = tasksByStatus[col.value];
            const colPoints = colTasks.reduce((sum, t) => sum + t.effort, 0);
            const isOver = dragOverStatus === col.value;

            return (
              <section
                key={col.value}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  if (dragOverStatus !== col.value) setDragOverStatus(col.value);
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                    setDragOverStatus(null);
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  handleDrop(col.value);
                }}
                className={`rounded-xl border transition-colors p-3 flex flex-col gap-3 min-h-[480px] ${
                  isOver
                    ? 'bg-blue-50/70 dark:bg-blue-950/30 border-blue-400 dark:border-blue-600'
                    : 'bg-slate-100/80 dark:bg-slate-900/60 border-slate-200/80 dark:border-slate-800/80'
                }`}
              >
                {/* Column Header */}
                <div className="flex items-center justify-between px-1 pt-0.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: col.color }}
                      aria-hidden="true"
                    />
                    <h2 className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                      {col.label}
                    </h2>
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      {colTasks.length}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {colPoints > 0 && (
                      <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500 tabular-nums">
                        {colPoints}pt
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        onCreateTask(col.value, selectedGoalId !== 'all' ? selectedGoalId : undefined)
                      }
                      aria-label={`Add task to ${col.label}`}
                      className="p-1 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Column Cards */}
                <div className="flex flex-col gap-2.5 flex-1">
                  {colTasks.map((task) => {
                    const goal = goalMap.get(task.goalId);
                    const due = getDueInfo(task.dueDate, task.status === 'done');
                    const subDone = task.subtasks.filter((s) => s.done).length;
                    const subTotal = task.subtasks.length;
                    const swatch = goal ? COLOR_MAP[goal.color] : COLOR_MAP.slate;
                    const isDragging = draggedTaskId === task.id;

                    return (
                      <article
                        key={task.id}
                        draggable
                        onDragStart={(e) => {
                          setDraggedTaskId(task.id);
                          e.dataTransfer.effectAllowed = 'move';
                          e.dataTransfer.setData('text/plain', task.id);
                        }}
                        onDragEnd={() => {
                          setDraggedTaskId(null);
                          setDragOverStatus(null);
                        }}
                        onClick={() => onOpenTask(task.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onOpenTask(task.id);
                          }
                        }}
                        role="button"
                        tabIndex={0}
                        className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-3.5 space-y-2.5 cursor-grab active:cursor-grabbing hover:border-slate-300 dark:hover:border-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 transition-all select-none ${
                          isDragging ? 'opacity-40 scale-[0.98]' : ''
                        }`}
                      >
                        {/* Top metadata kicker (zero pill!) */}
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 min-w-0">
                          <span
                            className={`w-1.5 h-1.5 rounded-sm shrink-0 ${swatch.dot}`}
                            aria-hidden="true"
                          />
                          <span className="font-mono font-medium shrink-0">{task.issueKey}</span>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">{goal?.title ?? AREA_LABELS[task.area]}</span>
                        </div>

                        {/* Task title */}
                        <h3 className="text-[13px] font-medium text-slate-900 dark:text-slate-100 leading-snug">
                          {task.title}
                        </h3>

                        {/* Bottom quiet metadata row */}
                        <div className="flex items-center justify-between gap-2 pt-1 text-[11px]">
                          <div className="flex items-center gap-2 min-w-0">
                            <PriorityGlyph priority={task.priority} showLabel={true} className="text-[11px]" />
                            {subTotal > 0 && (
                              <span
                                className="inline-flex items-center gap-1 font-mono text-slate-500 dark:text-slate-400 tabular-nums shrink-0"
                                title={`${subDone} of ${subTotal} subtasks complete`}
                              >
                                <CheckSquare className="w-3 h-3" aria-hidden="true" />
                                {subDone}/{subTotal}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2 shrink-0 font-mono tabular-nums">
                            {due.label && (
                              <span
                                className={
                                  due.tone === 'overdue'
                                    ? 'text-red-600 dark:text-red-400 font-medium'
                                    : due.tone === 'soon'
                                      ? 'text-amber-600 dark:text-amber-400 font-medium'
                                      : 'text-slate-500 dark:text-slate-400'
                                }
                              >
                                {due.label}
                              </span>
                            )}
                            <span className="text-slate-400 dark:text-slate-500">
                              {task.effort}p
                            </span>
                          </div>
                        </div>
                      </article>
                    );
                  })}

                  {colTasks.length === 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        onCreateTask(col.value, selectedGoalId !== 'all' ? selectedGoalId : undefined)
                      }
                      className="flex-1 min-h-[88px] rounded-lg border border-dashed border-slate-300/80 dark:border-slate-700/70 hover:border-blue-400 dark:hover:border-blue-600 text-xs text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      Drop task or add item
                    </button>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
