import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { canUserAccessEvent } from '../middleware/rbac.js';
import { taskService } from '../services/taskService.js';
import { Task } from '../models/Task.js';

export const getEventTasks = async (req: AuthRequest, res: Response) => {
  try {
    const tasks = await taskService.getEventTasks(req.params.eventId);
    return res.json(tasks);
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to get tasks', error: error.message });
  }
};

export const createTask = async (req: AuthRequest, res: Response) => {
  try {
    const task = await taskService.createTask(req.body);
    return res.status(201).json(task);
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to create task', error: error.message });
  }
};

export const updateTask = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
    const existing = await Task.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: 'Task not found' });

    const allowed = await canUserAccessEvent(req.user, existing.eventId.toString(), 'edit');
    if (!allowed) {
      return res.status(403).json({ message: 'Forbidden: You do not have edit access to this task' });
    }

    const { status, ...rest } = req.body;
    let task: any = existing;

    if (status) {
      const updated = await taskService.updateTaskStatus(req.params.id, status);
      if (updated) task = updated;
    }
    if (Object.keys(rest).length > 0) {
      const updated = await Task.findByIdAndUpdate(req.params.id, { $set: rest }, { new: true });
      if (updated) task = updated;
    }

    return res.json(task);
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to update task', error: error.message });
  }
};

export const deleteTask = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
    const existing = await Task.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: 'Task not found' });

    const allowed = await canUserAccessEvent(req.user, existing.eventId.toString(), 'edit');
    if (!allowed) {
      return res.status(403).json({ message: 'Forbidden: You do not have edit access to this task' });
    }

    await Task.findByIdAndDelete(req.params.id);
    return res.json({ message: 'Task deleted successfully' });
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to delete task', error: error.message });
  }
};

export const getTaskAlerts = async (req: AuthRequest, res: Response) => {
  try {
    const alerts = await taskService.getOverdueAndBlockedTasks(req.params.eventId);
    return res.json(alerts);
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to get task alerts', error: error.message });
  }
};
