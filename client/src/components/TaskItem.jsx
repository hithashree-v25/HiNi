import { HiCheck, HiClock, HiFlag } from 'react-icons/hi';

const priorityColors = {
  low: 'text-surface-400',
  medium: 'text-blue-400',
  high: 'text-amber-400',
  urgent: 'text-red-400',
};

const TaskItem = ({ task, onToggle, onDelete }) => {
  return (
    <div className={`glass rounded-xl p-4 flex items-center gap-4 group transition-all duration-200 hover:bg-white/[0.07] ${
      task.status === 'done' ? 'opacity-60' : ''
    }`}>
      <button
        onClick={() => onToggle(task._id, task.status === 'done' ? 'pending' : 'done')}
        className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${
          task.status === 'done'
            ? 'bg-emerald-500 border-emerald-500 text-white'
            : 'border-surface-600 hover:border-primary-500'
        }`}
      >
        {task.status === 'done' && <HiCheck className="w-4 h-4" />}
      </button>

      <div className="flex-1 min-w-0">
        <p className={`font-medium ${task.status === 'done' ? 'line-through text-surface-500' : 'text-white'}`}>
          {task.title}
        </p>
        <div className="flex items-center gap-3 mt-1 text-xs">
          <span className={`flex items-center gap-1 ${priorityColors[task.priority]}`}>
            <HiFlag className="w-3 h-3" />
            {task.priority}
          </span>
          {task.dueDate && (
            <span className="flex items-center gap-1 text-surface-500">
              <HiClock className="w-3 h-3" />
              {new Date(task.dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
            </span>
          )}
          {task.assignedTo && (
            <span className="text-surface-500">→ {task.assignedTo}</span>
          )}
        </div>
      </div>

      <button
        onClick={() => onDelete(task._id)}
        className="opacity-0 group-hover:opacity-100 text-surface-500 hover:text-red-400 transition-all text-sm"
      >
        ✕
      </button>
    </div>
  );
};

export default TaskItem;
