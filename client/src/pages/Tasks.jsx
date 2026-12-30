import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import API from '../api/axios';
import TaskItem from '../components/TaskItem';
import toast from 'react-hot-toast';
import { HiPlus } from 'react-icons/hi';

const Tasks = () => {
  const { id } = useParams();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', priority: 'medium', dueDate: '', assignedTo: '' });

  useEffect(() => { fetchTasks(); }, [id]);

  const fetchTasks = async () => {
    try {
      const res = await API.get(`/tasks/${id}`);
      setTasks(res.data);
    } catch { toast.error('Failed to load tasks'); }
    setLoading(false);
  };

  const addTask = async (e) => {
    e.preventDefault();
    try {
      const res = await API.post('/tasks', { ...form, event: id });
      setTasks([...tasks, res.data]);
      setForm({ title: '', priority: 'medium', dueDate: '', assignedTo: '' });
      setShowForm(false);
      toast.success('Task added');
    } catch { toast.error('Failed to add task'); }
  };

  const toggleTask = async (taskId, status) => {
    try {
      const res = await API.put(`/tasks/${taskId}`, { status });
      setTasks(tasks.map(t => t._id === taskId ? res.data : t));
    } catch { toast.error('Failed to update task'); }
  };

  const deleteTask = async (taskId) => {
    try {
      await API.delete(`/tasks/${taskId}`);
      setTasks(tasks.filter(t => t._id !== taskId));
      toast.success('Task deleted');
    } catch { toast.error('Failed to delete task'); }
  };

  const pending = tasks.filter(t => t.status !== 'done');
  const done = tasks.filter(t => t.status === 'done');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="section-heading">Tasks</h1>
          <p className="text-surface-400 mt-1">{pending.length} pending · {done.length} completed</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary flex items-center gap-2" id="add-task-btn">
          <HiPlus className="w-5 h-5" /> Add Task
        </button>
      </div>

      {showForm && (
        <form onSubmit={addTask} className="glass-strong rounded-2xl p-6 space-y-4 animate-slide-down">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input type="text" value={form.title} onChange={e => setForm({...form, title: e.target.value})}
              className="input-field" placeholder="Task title" required id="task-title" />
            <select value={form.priority} onChange={e => setForm({...form, priority: e.target.value})}
              className="input-field" id="task-priority">
              <option value="low">Low Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="high">High Priority</option>
              <option value="urgent">Urgent</option>
            </select>
            <input type="date" value={form.dueDate} onChange={e => setForm({...form, dueDate: e.target.value})}
              className="input-field" id="task-due-date" />
            <input type="text" value={form.assignedTo} onChange={e => setForm({...form, assignedTo: e.target.value})}
              className="input-field" placeholder="Assigned to" id="task-assigned" />
          </div>
          <div className="flex gap-3">
            <button type="submit" className="btn-primary" id="task-submit">Add Task</button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="space-y-3">
          {pending.map(task => (
            <TaskItem key={task._id} task={task} onToggle={toggleTask} onDelete={deleteTask} />
          ))}
          {done.length > 0 && (
            <div className="pt-4">
              <p className="text-sm text-surface-500 mb-3">Completed ({done.length})</p>
              {done.map(task => (
                <TaskItem key={task._id} task={task} onToggle={toggleTask} onDelete={deleteTask} />
              ))}
            </div>
          )}
          {tasks.length === 0 && (
            <div className="card text-center py-12">
              <p className="text-4xl mb-3">📋</p>
              <p className="text-surface-400">No tasks yet. Add your first task to get started!</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Tasks;
