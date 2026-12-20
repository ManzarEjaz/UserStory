import { AlertCircle, ArrowDown, ArrowUp, Equal } from 'lucide-react';
import { PRIORITY_MAP, type TaskPriority } from '../types';

export function PriorityGlyph({
  priority,
  showLabel = true,
  className = '',
}: {
  priority: TaskPriority;
  showLabel?: boolean;
  className?: string;
}) {
  const meta = PRIORITY_MAP[priority];
  const Icon =
    priority === 'urgent'
      ? AlertCircle
      : priority === 'high'
        ? ArrowUp
        : priority === 'medium'
          ? Equal
          : ArrowDown;

  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap ${meta.textClass} ${className}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      {showLabel && <span>{meta.label}</span>}
    </span>
  );
}
