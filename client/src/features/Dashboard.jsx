import React, { useRef, useEffect } from 'react';
import { TrendingUp, Zap } from 'lucide-react';

const priorityConfig = {
  Low: { badge: 'atlas-badge-low', label: 'Low' },
  Medium: { badge: 'atlas-badge-medium', label: 'Medium' },
  High: { badge: 'atlas-badge-high', label: 'High' },
  Critical: { badge: 'atlas-badge-critical', label: 'Critical' },
};

const statusColors = {
  'To Do': { dot: 'bg-[#5B6573]', light: 'bg-slate-50' },
  'In Progress': { dot: 'bg-[#2F6F66]', light: 'bg-[#E4EFEC]' },
  'In Review': { dot: 'bg-[#D98E3B]', light: 'bg-amber-50' },
  Blocked: { dot: 'bg-[#C2542C]', light: 'bg-[#F7E4DB]' },
  Completed: { dot: 'bg-green-500', light: 'bg-green-50' },
};

function formatRelativeTime(date) {
  const now = new Date();
  const diff = now - date;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString();
}

function TaskCard({ task, columnStatus }) {
  const isBlocked = task.status === 'Blocked' && task.blocker;
  const shouldPulse = isBlocked;

  return (
    <div
      className={`atlas-card-compact card-hover-lift ${
        shouldPulse ? 'pulse-amber' : ''
      } space-y-3 min-w-max`}
    >
      {/* Title */}
      <h4 className="font-medium text-[#1B2430] line-clamp-2 text-sm">
        {task.title}
      </h4>

      {/* Priority badge - text only, no icon */}
      <div className="flex items-center justify-between">
        <span
          className={`atlas-badge ${
            priorityConfig[task.priority]?.badge || 'atlas-badge-low'
          }`}
        >
          {priorityConfig[task.priority]?.label || task.priority}
        </span>
        {task.progress > 0 && (
          <span className="text-xs text-[#5B6573] mono font-medium">
            {task.progress}%
          </span>
        )}
      </div>

      {/* Progress bar */}
      {task.progress > 0 && (
        <div className="w-full bg-[#F5F6F7] rounded-full h-1.5 overflow-hidden">
          <div
            className="h-full bg-[#2F6F66] rounded-full transition-all duration-300"
            style={{ width: `${task.progress}%` }}
          ></div>
        </div>
      )}

      {/* Blocked indicator - short truncated display only */}
      {isBlocked && (
        <div className="flex items-center gap-2 px-2 py-1.5 bg-[#F7E4DB] border border-[#C2542C]/30 rounded-md">
          <span className="text-xs font-semibold text-[#C2542C]">Blocked</span>
          <span className="text-xs text-[#C2542C] truncate">
            {task.blocker.split(' ').slice(0, 3).join(' ')}...
          </span>
        </div>
      )}

      {/* Assignee and timestamp */}
      <div className="flex items-center justify-between pt-2 border-t border-[#DCE1E6]">
        <div className="flex items-center gap-2">
          <img
            src={task.assignee.avatar}
            alt={task.assignee.name}
            className="h-6 w-6 rounded-full"
            title={task.assignee.name}
          />
          <span className="text-xs text-[#5B6573]">{task.assignee.name.split(' ')[0]}</span>
        </div>
        <span className="text-xs text-[#5B6573] mono">
          {formatRelativeTime(task.updatedAt)}
        </span>
      </div>
    </div>
  );
}

function KanbanColumn({ status, tasks }) {
  const columnConfig = statusColors[status] || statusColors['To Do'];
  const tasksInColumn = tasks.filter((t) => t.status === status);

  return (
    <div className="flex flex-col min-w-[280px] h-full">
      {/* Column header with dot, label, and count */}
      <div className="flex items-center gap-2 px-4 py-3 bg-[#F5F6F7] rounded-lg mb-4 sticky top-0 z-10">
        <div className={`h-2.5 w-2.5 rounded-full ${columnConfig.dot}`}></div>
        <span className="text-xs font-semibold uppercase text-[#5B6573] tracking-wider">
          {status}
        </span>
        <div className="ml-auto bg-white border border-[#DCE1E6] rounded-full px-2 py-0.5 text-xs font-semibold text-[#1B2430]">
          {tasksInColumn.length}
        </div>
      </div>

      {/* Task cards - scrollable */}
      <div className="flex-1 overflow-y-auto space-y-3 pr-2">
        {tasksInColumn.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-xs text-[#5B6573]">No tasks</p>
          </div>
        ) : (
          tasksInColumn.map((task) => (
            <TaskCard key={task.id} task={task} columnStatus={status} />
          ))
        )}
      </div>
    </div>
  );
}

export default function Dashboard({ tasks, setTasks, team, onSimulate }) {
  const kanbanRef = useRef(null);
  const blockedTasks = tasks.filter((t) => t.blocker);
  const completedThisWeek = tasks.filter((t) => t.status === 'Completed').length;
  const totalTasks = tasks.length;
  const completionRate = totalTasks > 0 ? Math.round((completedThisWeek / totalTasks) * 100) : 0;

  useEffect(() => {
    // Ensure independent scrolling for kanban area
    if (kanbanRef.current) {
      kanbanRef.current.addEventListener('wheel', (e) => {
        if (kanbanRef.current.scrollWidth > kanbanRef.current.clientWidth) {
          kanbanRef.current.scrollLeft += e.deltaY;
          if (kanbanRef.current.scrollLeft !== 0) {
            e.preventDefault();
          }
        }
      });
    }
  }, []);

  return (
    <div className="flex flex-col h-full overflow-hidden bg-[#EEF1F4]">
      {/* Header */}
      <div className="bg-white border-b border-[#DCE1E6] px-8 py-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-[#1B2430]">Team Pulse</h1>
          <p className="text-sm text-[#5B6573] mt-1">Live team dashboard and task management</p>
        </div>
        <button
          onClick={onSimulate}
          className="atlas-btn-primary flex items-center gap-2"
        >
          <Zap className="h-4 w-4" />
          Simulate teammate update
        </button>
      </div>

      {/* Content area - scrollable */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-8 space-y-6">
          {/* Metrics Row */}
          <div className="grid grid-cols-3 gap-6">
            {/* Total Active Tasks */}
            <div className="atlas-card">
              <p className="text-sm text-[#5B6573] font-medium uppercase tracking-wide mb-3">
                Active Tasks
              </p>
              <p className="text-4xl font-bold text-[#1B2430]">
                {tasks.filter((t) => t.status !== 'Completed').length}
              </p>
              <p className="text-xs text-[#5B6573] mt-2">
                {tasks.length} total in pipeline
              </p>
            </div>

            {/* Completion Rate */}
            <div className="atlas-card">
              <p className="text-sm text-[#5B6573] font-medium uppercase tracking-wide mb-3">
                Completion Rate (This Week)
              </p>
              <p className="text-4xl font-bold text-[#2F6F66]">{completionRate}%</p>
              <p className="text-xs text-[#5B6573] mt-2">
                {completedThisWeek} of {totalTasks} complete
              </p>
            </div>

            {/* Blockers Count */}
            <div className="atlas-card">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm text-[#5B6573] font-medium uppercase tracking-wide">
                  Current Blockers
                </p>
                <TrendingUp className="h-4 w-4 text-[#C2542C]" />
              </div>
              <p className="text-4xl font-bold text-[#C2542C]">
                {blockedTasks.length}
              </p>
              <p className="text-xs text-[#5B6573] mt-2">
                Needs immediate attention
              </p>
            </div>
          </div>

          {/* Blockers Spotlight */}
          {blockedTasks.length > 0 && (
            <div className="atlas-card bg-gradient-to-br from-[#F7E4DB] to-[#FFFAF7] border-[#C2542C] border-2">
              <div className="flex items-center gap-3 mb-4">
                <div className="h-8 w-8 rounded-lg bg-[#C2542C]/10 flex items-center justify-center">
                  <Zap className="h-5 w-5 text-[#C2542C]" />
                </div>
                <h2 className="text-lg font-bold text-[#C2542C]">Blockers Spotlight</h2>
              </div>
              <div className="space-y-3">
                {blockedTasks.map((task) => (
                  <div
                    key={task.id}
                    className="bg-white border border-[#C2542C]/20 rounded-lg p-4"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <p className="font-medium text-[#1B2430]">{task.title}</p>
                        <p className="text-sm text-[#C2542C] mt-1">
                          {task.blocker}
                        </p>
                      </div>
                      <div className="text-right text-xs text-[#5B6573]">
                        <p className="font-medium">{task.assignee.name}</p>
                        <p className="mono">{formatRelativeTime(task.updatedAt)}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Kanban Board - Horizontally Scrollable */}
          <div className="atlas-card">
            <h2 className="text-lg font-bold text-[#1B2430] mb-4">Kanban Board</h2>
            <div
              ref={kanbanRef}
              className="overflow-x-auto pb-4 -mx-6 px-6"
            >
              <div className="flex gap-4 min-w-min">
                <KanbanColumn status="To Do" tasks={tasks} />
                <KanbanColumn status="In Progress" tasks={tasks} />
                <KanbanColumn status="In Review" tasks={tasks} />
                <KanbanColumn status="Blocked" tasks={tasks} />
                <KanbanColumn status="Completed" tasks={tasks} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
