/**
 * Tasks Repository
 *
 * Repository implementation for task management and to-do lists.
 */

import { SupabaseRepository } from '@/lib/data/supabase-repository';
import { getSupabaseClient } from '@/lib/data/client';
import { Filter, query, filters } from '@/lib/data';

export interface Task {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  due_date: string | null;
  priority: 'low' | 'medium' | 'high';
  status: 'active' | 'completed';
  project_id: string | null;
  parent_id: string | null;
  order: number;
  created_at: string;
  updated_at: string;
}

/**
 * Tasks Repository with additional helper methods
 */
export class TasksRepository extends SupabaseRepository<Task> {
  constructor() {
    super('tasks', getSupabaseClient());
  }

  /**
   * Find tasks by status
   */
  async findByStatus(status: 'active' | 'completed'): Promise<Task[]> {
    return this.findAll(
      query<Task>()
        .whereEquals('status', status)
        .orderBy('order', 'asc')
        .build()
    );
  }

  /**
   * Find active tasks
   */
  async findActive(): Promise<Task[]> {
    return this.findByStatus('active');
  }

  /**
   * Find completed tasks
   */
  async findCompleted(): Promise<Task[]> {
    return this.findByStatus('completed');
  }

  /**
   * Find tasks by priority
   */
  async findByPriority(priority: 'low' | 'medium' | 'high'): Promise<Task[]> {
    return this.findAll(
      query<Task>()
        .whereEquals('priority', priority)
        .whereEquals('status', 'active')
        .orderBy('order', 'asc')
        .build()
    );
  }

  /**
   * Find tasks by project
   */
  async findByProject(projectId: string): Promise<Task[]> {
    return this.findAll(
      query<Task>()
        .whereEquals('project_id', projectId)
        .orderBy('order', 'asc')
        .build()
    );
  }

  /**
   * Find top-level tasks (no parent)
   */
  async findTopLevelTasks(filter?: Partial<Task>): Promise<Task[]> {
    const baseQuery = query<Task>()
      .whereNull('parent_id')
      .orderBy('order', 'asc');

    if (filter?.status) {
      baseQuery.whereEquals('status', filter.status);
    }
    if (filter?.project_id) {
      baseQuery.whereEquals('project_id', filter.project_id);
    }

    return this.findAll(baseQuery.build());
  }

  /**
   * Find subtasks of a parent task
   */
  async findSubtasks(parentId: string): Promise<Task[]> {
    return this.findAll(
      query<Task>()
        .whereEquals('parent_id', parentId)
        .orderBy('order', 'asc')
        .build()
    );
  }

  /**
   * Get all unique projects
   */
  async getAllProjects(): Promise<string[]> {
    const tasks = await this.findAll();
    const projectSet = new Set<string>();
    tasks.forEach((task) => {
      if (task.project_id) {
        projectSet.add(task.project_id);
      }
    });
    return Array.from(projectSet).sort();
  }

  /**
   * Toggle task completion status
   */
  async toggleStatus(id: string): Promise<Task> {
    const task = await this.find(id);
    if (!task) {
      throw new Error('Task not found');
    }
    const newStatus = task.status === 'active' ? 'completed' : 'active';
    return this.update(id, { status: newStatus });
  }

  /**
   * Mark task as completed
   */
  async complete(id: string): Promise<Task> {
    return this.update(id, { status: 'completed' });
  }

  /**
   * Mark task as active
   */
  async reopen(id: string): Promise<Task> {
    return this.update(id, { status: 'active' });
  }

  /**
   * Reorder tasks
   */
  async reorder(taskIds: string[]): Promise<void> {
    const updates = taskIds.map((id, index) => ({
      id,
      data: { order: index } as Partial<Task>,
    }));

    await this.updateMany(updates);
  }

  /**
   * Move task to project
   */
  async moveToProject(id: string, projectId: string | null): Promise<Task> {
    return this.update(id, { project_id: projectId });
  }

  /**
   * Set task priority
   */
  async setPriority(id: string, priority: 'low' | 'medium' | 'high'): Promise<Task> {
    return this.update(id, { priority });
  }

  /**
   * Set task due date
   */
  async setDueDate(id: string, dueDate: string | null): Promise<Task> {
    return this.update(id, { due_date: dueDate });
  }

  /**
   * Find tasks due soon (within N days)
   */
  async findDueSoon(days: number = 7): Promise<Task[]> {
    const today = new Date();
    const future = new Date();
    future.setDate(future.getDate() + days);

    return this.findAll(
      query<Task>()
        .whereEquals('status', 'active')
        .whereNotNull('due_date')
        .whereGreaterThanOrEqual('due_date', today.toISOString())
        .whereLessThanOrEqual('due_date', future.toISOString())
        .orderBy('due_date', 'asc')
        .build()
    );
  }

  /**
   * Find overdue tasks
   */
  async findOverdue(): Promise<Task[]> {
    const today = new Date().toISOString();

    return this.findAll(
      query<Task>()
        .whereEquals('status', 'active')
        .whereNotNull('due_date')
        .whereLessThan('due_date', today)
        .orderBy('due_date', 'asc')
        .build()
    );
  }

  /**
   * Get task statistics
   */
  async getStatistics(): Promise<{
    total: number;
    active: number;
    completed: number;
    overdue: number;
    highPriority: number;
  }> {
    const [total, active, completed, overdue, highPriority] = await Promise.all([
      this.count(),
      this.count(filters.active<Task>()),
      this.count(filters.completed<Task>()),
      this.findOverdue().then((tasks) => tasks.length),
      this.count(
        query<Task>()
          .whereEquals('priority', 'high')
          .whereEquals('status', 'active')
          .build()
      ),
    ]);

    return {
      total,
      active,
      completed,
      overdue,
      highPriority,
    };
  }

  /**
   * Create task from natural language input
   * (This would typically use AI to parse the input)
   */
  async createFromNaturalLanguage(input: string): Promise<Task> {
    // Simple implementation - in real app, this would use AI
    // For now, just extract basic info
    const title = input;
    let priority: 'low' | 'medium' | 'high' = 'medium';
    let dueDate: string | null = null;

    // Simple keyword detection
    if (input.toLowerCase().includes('urgent') || input.toLowerCase().includes('important')) {
      priority = 'high';
    }
    if (input.toLowerCase().includes('low priority')) {
      priority = 'low';
    }

    // Extract due date (very basic)
    if (input.toLowerCase().includes('tomorrow')) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      dueDate = tomorrow.toISOString();
    }
    if (input.toLowerCase().includes('next week')) {
      const nextWeek = new Date();
      nextWeek.setDate(nextWeek.getDate() + 7);
      dueDate = nextWeek.toISOString();
    }

    const maxOrder = await this.getMaxOrder();

    return this.create({
      title,
      priority,
      due_date: dueDate,
      status: 'active',
      order: maxOrder + 1,
    });
  }

  /**
   * Get maximum order value (for appending new tasks)
   */
  async getMaxOrder(): Promise<number> {
    const tasks = await this.findAll();
    if (tasks.length === 0) return 0;
    return Math.max(...tasks.map((t) => t.order));
  }

  /**
   * Delete task and all subtasks
   */
  async deleteWithSubtasks(id: string): Promise<void> {
    const subtasks = await this.findSubtasks(id);

    // Delete all subtasks first
    await this.deleteMany(subtasks.map((t) => t.id));

    // Delete the parent task
    await this.delete(id);
  }

  /**
   * Complete task and all subtasks
   */
  async completeWithSubtasks(id: string): Promise<void> {
    const subtasks = await this.findSubtasks(id);

    // Complete all subtasks
    const updates = subtasks.map((t) => ({
      id: t.id,
      data: { status: 'completed' as const },
    }));
    await this.updateMany(updates);

    // Complete the parent task
    await this.complete(id);
  }

  /**
   * Get completion rate for a project
   */
  async getProjectCompletionRate(projectId: string): Promise<number> {
    const tasks = await this.findByProject(projectId);
    if (tasks.length === 0) return 0;

    const completed = tasks.filter((t) => t.status === 'completed').length;
    return (completed / tasks.length) * 100;
  }
}

// Export singleton instance
export const tasksRepository = new TasksRepository();
