import mongoose from 'mongoose';
import { Task, ITask } from '../models/Task.js';
import { TaskStatus, TaskPriority } from '@hini/shared';

export class TaskService {
  public async getEventTasks(eventId: string | mongoose.Types.ObjectId): Promise<ITask[]> {
    return await Task.find({ eventId }).sort({ dueDate: 1, priority: -1 });
  }

  public async createTask(params: {
    eventId: string | mongoose.Types.ObjectId;
    title: string;
    description?: string;
    dueDate?: Date;
    priority?: TaskPriority;
    assignedToUserId?: string | mongoose.Types.ObjectId;
    dependencies?: (string | mongoose.Types.ObjectId)[];
    linkedRequirementId?: string | mongoose.Types.ObjectId;
    linkedBookingId?: string | mongoose.Types.ObjectId;
  }): Promise<ITask> {
    const task = new Task(params);
    await task.save();
    return task;
  }

  public async updateTaskStatus(
    taskId: string | mongoose.Types.ObjectId,
    status: TaskStatus
  ): Promise<ITask | null> {
    const updateData: any = { status };
    if (status === 'completed') {
      updateData.completedAt = new Date();
    } else {
      updateData.completedAt = null;
    }

    return await Task.findByIdAndUpdate(taskId, { $set: updateData }, { new: true });
  }

  /**
   * Identifies overdue and blocked tasks based on dependencies
   */
  public async getOverdueAndBlockedTasks(eventId: string | mongoose.Types.ObjectId) {
    const tasks = await Task.find({ eventId });
    const now = new Date();

    const overdue: ITask[] = [];
    const blocked: ITask[] = [];

    const taskStatusMap = new Map(tasks.map(t => [t._id.toString(), t.status]));

    for (const t of tasks) {
      if (t.status !== 'completed') {
        if (t.dueDate && new Date(t.dueDate) < now) {
          overdue.push(t);
        }

        // Check if any dependencies are not completed
        if (t.dependencies && t.dependencies.length > 0) {
          const hasUnfinishedDependency = t.dependencies.some(
            depId => taskStatusMap.get(depId.toString()) !== 'completed'
          );
          if (hasUnfinishedDependency) {
            blocked.push(t);
          }
        }
      }
    }

    return { overdue, blocked };
  }
}

export const taskService = new TaskService();
