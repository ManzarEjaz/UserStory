import { useState } from 'react';
import { CheckSquare, Kanban, LayoutDashboard, Target } from 'lucide-react';

interface SignInScreenProps {
  onSignIn: () => Promise<void>;
  error: string | null;
  loading: boolean;
}

export function SignInScreen({ onSignIn, error, loading }: SignInScreenProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="min-h-screen bg-white dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 grid lg:grid-cols-12 items-stretch">
      {/* Left calm editorial login column */}
      <div className="lg:col-span-5 flex flex-col justify-between px-8 py-10 sm:px-12 lg:px-16">
        <div>
          <span className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            UserStory
          </span>
        </div>

        <div className="my-12 max-w-md space-y-8">
          <div className="space-y-3">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white leading-[1.15]">
              Turn ambitious life goals into daily progress.
            </h1>
            <p className="text-[15px] text-slate-600 dark:text-slate-400 leading-relaxed">
              Divide major personal objectives into clear, actionable tasks, track momentum across a focused Kanban board, and review every area of life from one calm dashboard.
            </p>
          </div>

          <div className="space-y-3 pt-1">
            <button
              type="button"
              onClick={onSignIn}
              disabled={loading}
              className="w-full sm:w-auto min-w-[240px] flex items-center justify-center gap-3 px-6 py-3 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M21.35 11.1h-9.18v2.73h5.51c-.24 1.27-.96 2.34-2.04 3.06v2.54h3.3c1.93-1.78 3.05-4.4 3.05-7.53 0-.27-.02-.54-.06-.8h-.58z"
                />
                <path
                  fill="currentColor"
                  opacity="0.88"
                  d="M12.17 21c2.75 0 5.06-.91 6.75-2.47l-3.3-2.54c-.91.61-2.07.98-3.45.98-2.65 0-4.9-1.79-5.7-4.2H3.06v2.62C4.74 18.73 8.19 21 12.17 21z"
                />
                <path
                  fill="currentColor"
                  opacity="0.72"
                  d="M6.47 12.77a5.9 5.9 0 0 1 0-3.74V6.41H3.06a9.86 9.86 0 0 0 0 8.98l3.41-2.62z"
                />
                <path
                  fill="currentColor"
                  opacity="0.92"
                  d="M12.17 4.83c1.5 0 2.84.51 3.9 1.52l2.92-2.92C17.22 1.79 14.92.8 12.17.8 8.19.8 4.74 3.07 3.06 6.41l3.41 2.62c.8-2.41 3.05-4.2 5.7-4.2z"
                />
              </svg>
              <span>{loading ? 'Signing in...' : 'Continue with Google'}</span>
            </button>
            {error && (
              <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                {error}
              </p>
            )}
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Private workspace synced directly to your Firebase database.
            </p>
          </div>

          <div className="pt-6 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-4 text-xs text-slate-600 dark:text-slate-400">
            <div className="flex items-start gap-2.5">
              <Target className="w-4 h-4 text-slate-500 dark:text-slate-400 mt-0.5 shrink-0" />
              <span>Big objectives with keys &amp; target dates</span>
            </div>
            <div className="flex items-start gap-2.5">
              <Kanban className="w-4 h-4 text-slate-500 dark:text-slate-400 mt-0.5 shrink-0" />
              <span>5-stage drag-and-drop Kanban board</span>
            </div>
            <div className="flex items-start gap-2.5">
              <CheckSquare className="w-4 h-4 text-slate-500 dark:text-slate-400 mt-0.5 shrink-0" />
              <span>Subtasks, effort points &amp; progress notes</span>
            </div>
            <div className="flex items-start gap-2.5">
              <LayoutDashboard className="w-4 h-4 text-slate-500 dark:text-slate-400 mt-0.5 shrink-0" />
              <span>Life-area progress dashboard</span>
            </div>
          </div>
        </div>

        <div className="text-xs text-slate-500 dark:text-slate-500">
          UserStory Personal Workspace
        </div>
      </div>

      {/* Right full-height architectural photography */}
      <div className="hidden lg:block lg:col-span-7 relative overflow-hidden bg-slate-100 dark:bg-slate-900">
        {!imgFailed ? (
          <img
            src="/src/assets/images/signin_workspace_1797803316739.jpg"
            alt="Minimalist sunlit desk with a ruled planning notebook, matte black pen, and ceramic cup"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-slate-200 via-slate-100 to-blue-50 dark:from-slate-800 dark:via-slate-900 dark:to-slate-950 flex items-center justify-center">
            <Kanban className="w-20 h-20 text-slate-400/50" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-slate-950/10 to-transparent" />
        <div className="absolute bottom-10 left-10 right-10 text-white max-w-lg space-y-2">
          <p className="text-xl font-display font-semibold tracking-tight leading-snug">
            &ldquo;Big milestones feel effortless once every step has a clear next state.&rdquo;
          </p>
          <p className="text-xs text-slate-200">
            Structured planning for health, career, finances, learning, and home.
          </p>
        </div>
      </div>
    </div>
  );
}
