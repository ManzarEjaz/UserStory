import { addDays, format } from 'date-fns';
import type { GoalColor, GoalStatus, LifeArea, TaskPriority, TaskStatus, EffortPoints } from '../types';

export interface StarterGoalDef {
  localKey: string;
  keyPrefix: string;
  title: string;
  description: string;
  area: LifeArea;
  status: GoalStatus;
  color: GoalColor;
  daysOut: number;
}

export interface StarterTaskDef {
  goalLocalKey: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  effort: EffortPoints;
  daysOut: number;
  subtasks: { title: string; done: boolean }[];
}

function futureDate(days: number): string {
  return format(addDays(new Date(), days), 'yyyy-MM-dd');
}

export function getStarterGoals(): (Omit<StarterGoalDef, 'daysOut'> & { targetDate: string })[] {
  return [
    {
      localKey: 'run',
      keyPrefix: 'RUN',
      title: 'Finish First Half Marathon',
      description: 'Follow a consistent 12-week progression building weekly mileage safely, prioritizing mobility, hydration, and race-day pacing.',
      area: 'health',
      status: 'active',
      color: 'emerald',
      targetDate: futureDate(78),
    },
    {
      localKey: 'fin',
      keyPrefix: 'FIN',
      title: 'Build 6-Month Emergency Fund',
      description: 'Automate monthly transfers into a high-yield savings account, trim recurring unused subscriptions, and review quarterly targets.',
      area: 'finance',
      status: 'active',
      color: 'cobalt',
      targetDate: futureDate(140),
    },
    {
      localKey: 'spa',
      keyPrefix: 'SPA',
      title: 'Conversational Spanish (B1)',
      description: 'Reach comfortable everyday speaking fluency through spaced repetition vocabulary, weekly tutor conversations, and listening practice.',
      area: 'learning',
      status: 'active',
      color: 'amber',
      targetDate: futureDate(110),
    },
    {
      localKey: 'hom',
      keyPrefix: 'HOM',
      title: 'Refresh Home Studio & Desk',
      description: 'Declutter workspace, upgrade ergonomic lighting and seating, manage cables cleanly, and establish a quiet focus corner.',
      area: 'home',
      status: 'active',
      color: 'teal',
      targetDate: futureDate(32),
    },
  ];
}

export function getStarterTasks(): (Omit<StarterTaskDef, 'daysOut'> & { dueDate: string })[] {
  return [
    {
      goalLocalKey: 'run',
      title: 'Register for local spring half marathon',
      description: 'Confirm course elevation map, packet pickup logistics, and lock in early-bird entry.',
      status: 'done',
      priority: 'high',
      effort: 1,
      dueDate: futureDate(-2),
      subtasks: [
        { title: 'Compare two nearby race dates', done: true },
        { title: 'Submit registration and save confirmation', done: true },
      ],
    },
    {
      goalLocalKey: 'run',
      title: 'Complete Week 4 long run (10 km)',
      description: 'Hold an easy conversational pace throughout. Test hydration belt on the last 3 km.',
      status: 'in_progress',
      priority: 'high',
      effort: 5,
      dueDate: futureDate(3),
      subtasks: [
        { title: 'Map flat riverside route', done: true },
        { title: 'Prep electrolytes night before', done: false },
        { title: 'Log post-run soreness & cadence', done: false },
      ],
    },
    {
      goalLocalKey: 'run',
      title: 'Replace worn running shoes',
      description: 'Visit a specialty running store for a gait check before weekly mileage crosses 35 km.',
      status: 'todo',
      priority: 'medium',
      effort: 2,
      dueDate: futureDate(9),
      subtasks: [],
    },
    {
      goalLocalKey: 'run',
      title: 'Plan race-week taper & breakfast',
      description: 'Dial in carb-loading meals and sleep schedule 5 days before race morning.',
      status: 'backlog',
      priority: 'low',
      effort: 3,
      dueDate: futureDate(68),
      subtasks: [],
    },
    {
      goalLocalKey: 'fin',
      title: 'Audit monthly bank & card subscriptions',
      description: 'Export the last 90 days of statements and cancel any dormant recurring charges.',
      status: 'done',
      priority: 'high',
      effort: 2,
      dueDate: futureDate(-4),
      subtasks: [
        { title: 'List recurring software and streaming', done: true },
        { title: 'Cancel unused services', done: true },
      ],
    },
    {
      goalLocalKey: 'fin',
      title: 'Set up automated payday transfer',
      description: 'Route 18% of net income directly into the dedicated high-yield emergency reserve.',
      status: 'review',
      priority: 'urgent',
      effort: 2,
      dueDate: futureDate(2),
      subtasks: [
        { title: 'Confirm target APY account details', done: true },
        { title: 'Verify first scheduled transfer settles', done: false },
      ],
    },
    {
      goalLocalKey: 'fin',
      title: 'Calculate true 6-month baseline expenses',
      description: 'Sum rent, utilities, groceries, insurance, and minimum obligations to finalize exact target figure.',
      status: 'todo',
      priority: 'high',
      effort: 3,
      dueDate: futureDate(7),
      subtasks: [],
    },
    {
      goalLocalKey: 'spa',
      title: 'Book weekly 30-minute conversation session',
      description: 'Find a consistent morning tutor slot focused strictly on speaking without English fallback.',
      status: 'in_progress',
      priority: 'high',
      effort: 2,
      dueDate: futureDate(4),
      subtasks: [
        { title: 'Shortlist three tutor profiles', done: true },
        { title: 'Complete trial session', done: false },
      ],
    },
    {
      goalLocalKey: 'spa',
      title: 'Build 500 high-frequency verb deck',
      description: 'Focus on present, preterite, and imperfect conjugations for everyday scenarios.',
      status: 'todo',
      priority: 'medium',
      effort: 5,
      dueDate: futureDate(18),
      subtasks: [],
    },
    {
      goalLocalKey: 'hom',
      title: 'Install under-desk cable tray',
      description: 'Route monitor power, USB-C hub, and charger bricks completely off the floor.',
      status: 'todo',
      priority: 'medium',
      effort: 2,
      dueDate: futureDate(6),
      subtasks: [],
    },
    {
      goalLocalKey: 'hom',
      title: 'Donate unused books and office gear',
      description: 'Clear top shelves and drop off the sorted box at the neighborhood library.',
      status: 'done',
      priority: 'low',
      effort: 3,
      dueDate: futureDate(-1),
      subtasks: [],
    },
  ];
}
