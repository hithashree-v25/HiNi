import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Circle, Plus, Trash2 } from 'lucide-react';
import { taskSchema } from '@nihi/shared';
import toast from 'react-hot-toast';
import { tasksApi } from '../../api/endpoints';
import { extractErrorMessage } from '../../api/client';
import type { TaskRecord } from '../../types/api';
import { EmptyState, StatusBadge } from '../ui/States';

interface TasksTabProps {
  eventId: string;
  tasks: TaskRecord[];
  alerts: { overdue: TaskRecord[]; blocked: TaskRecord[] };
  onRefresh: () => Promise<void>;
}

export const TasksTab: React.FC<TasksTabProps> = ({ eventId, tasks, alerts, onRefresh }) => {
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high' | 'urgent'>('medium');
  const [dueDate, setDueDate] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      eventId,
      title,
      priority,
      dueDate: dueDate ? new Date(dueDate).toISOString() : undefined,
      dependencies: [],
    };
    const parsed = taskSchema.safeParse(payload);
    if (!parsed.success) {
      toast.error(parsed.error.errors[0]?.message || 'Invalid task');
      return;
    }

    setSubmitting(true);
    try {
      await tasksApi.create(parsed.data);
      toast.success('Task created');
      setTitle('');
      setDueDate('');
      await onRefresh();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const toggleStatus = async (task: TaskRecord) => {
    const nextStatus = task.status === 'completed' ? 'pending' : 'completed';
    try {
      await tasksApi.update(task._id, { status: nextStatus });
      await onRefresh();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const removeTask = async (id: string) => {
    try {
      await tasksApi.remove(id);
      toast.success('Task deleted');
      await onRefresh();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      {(alerts.overdue.length > 0 || alerts.blocked.length > 0) && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="h-4 w-4" />
            <span>
              {alerts.overdue.length} overdue task(s) • {alerts.blocked.length} blocked by dependencies
            </span>
          </div>
        </div>
      )}

      <form onSubmit={handleAddTask} className="card-surface flex flex-col gap-3 sm:flex-row">
        <input
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder="Add a milestone or checklist task..."
          className="input-field flex-1"
          required
        />
        <select
          value={priority}
          onChange={e => setPriority(e.target.value as typeof priority)}
          className="input-field sm:w-36"
        >
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>
        <input
          type="date"
          value={dueDate}
          onChange={e => setDueDate(e.target.value)}
          className="input-field sm:w-44"
        />
        <button type="submit" disabled={submitting} className="btn-primary text-xs">
          <Plus className="h-4 w-4" /> Add Task
        </button>
      </form>

      {tasks.length === 0 ? (
        <EmptyState
          title="No tasks yet"
          description="Add milestones manually or use the NiHi AI Advisor to generate a checklist."
        />
      ) : (
        <div className="card-surface divide-y divide-surface-100 p-0">
          {tasks.map(task => (
            <div key={task._id} className="flex items-center justify-between gap-4 px-5 py-3.5">
              <button
                onClick={() => toggleStatus(task)}
                className="flex flex-1 items-center gap-3 text-left"
              >
                {task.status === 'completed' ? (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                ) : (
                  <Circle className="h-5 w-5 shrink-0 text-slate-300" />
                )}
                <div>
                  <p
                    className={`text-sm font-medium ${
                      task.status === 'completed' ? 'line-through text-slate-400' : 'text-navy-950'
                    }`}
                  >
                    {task.title}
                  </p>
                  {task.dueDate && (
                    <p className="text-[11px] text-slate-500">
                      Due {new Date(task.dueDate).toLocaleDateString('en-IN')}
                    </p>
                  )}
                </div>
              </button>

              <div className="flex items-center gap-2">
                <StatusBadge status={task.priority} />
                <StatusBadge status={task.status} />
                <button
                  onClick={() => removeTask(task._id)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
