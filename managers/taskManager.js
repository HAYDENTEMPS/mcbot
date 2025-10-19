// taskManager.js - Task System with Dependencies and Persistence

export class TaskManager {
  constructor(brainMemory) {
    this.memory = brainMemory;
  }

  /**
   * Create a new task
   */
  createTask(description, dependencies = [], preconditions = {}, successCriteria = {}) {
    const brain = this.memory.getBrain();
    const taskId = `task_${brain.tasks.nextTaskId}`;
    
    const task = {
      id: taskId,
      description,
      status: 'queued',
      dependencies,
      preconditions,
      successCriteria,
      createdAt: new Date().toISOString(),
      startedAt: null,
      completedAt: null,
      outcome: null,
      attempts: 0,
      errors: []
    };

    brain.tasks.queue.push(task);
    brain.tasks.nextTaskId++;
    
    console.log(`📋 New task: ${taskId} - ${description}`);
    return task;
  }

  /**
   * Get next available task (first queued task with satisfied dependencies)
   */
  getNextTask() {
    const brain = this.memory.getBrain();
    
    // Check if there's a task in progress
    if (brain.tasks.inProgress) {
      return brain.tasks.inProgress;
    }

    // Find first queued task with satisfied dependencies
    for (const task of brain.tasks.queue) {
      if (task.status === 'queued' && this.areDependenciesSatisfied(task)) {
        return task;
      }
    }

    return null;
  }

  /**
   * Check if all dependencies for a task are satisfied
   */
  areDependenciesSatisfied(task) {
    if (!task.dependencies || task.dependencies.length === 0) {
      return true;
    }

    const brain = this.memory.getBrain();
    
    for (const depId of task.dependencies) {
      const completedTask = brain.tasks.completed.find(t => t.id === depId);
      if (!completedTask) {
        return false;
      }
    }

    return true;
  }

  /**
   * Start a task
   */
  startTask(taskId) {
    const brain = this.memory.getBrain();
    const task = brain.tasks.queue.find(t => t.id === taskId);
    
    if (!task) {
      console.warn(`⚠️ Task ${taskId} not found`);
      return false;
    }

    if (!this.areDependenciesSatisfied(task)) {
      console.warn(`⚠️ Task ${taskId} dependencies not satisfied`);
      return false;
    }

    task.status = 'in_progress';
    task.startedAt = new Date().toISOString();
    task.attempts++;
    
    brain.tasks.inProgress = task;
    brain.tasks.queue = brain.tasks.queue.filter(t => t.id !== taskId);
    
    console.log(`▶️ Starting task: ${taskId} - ${task.description}`);
    return true;
  }

  /**
   * Complete a task successfully
   */
  completeTask(taskId, outcome = null) {
    const brain = this.memory.getBrain();
    const task = brain.tasks.inProgress;
    
    if (!task || task.id !== taskId) {
      console.warn(`⚠️ Task ${taskId} is not in progress`);
      return false;
    }

    task.status = 'completed';
    task.completedAt = new Date().toISOString();
    task.outcome = outcome || 'success';
    
    brain.tasks.completed.push(task);
    brain.tasks.inProgress = null;
    
    // Calculate duration
    const duration = new Date(task.completedAt) - new Date(task.startedAt);
    const durationSec = Math.round(duration / 1000);
    
    console.log(`✅ Completed task: ${taskId} - ${task.description} (${durationSec}s)`);
    return true;
  }

  /**
   * Fail a task
   */
  failTask(taskId, reason = null) {
    const brain = this.memory.getBrain();
    const task = brain.tasks.inProgress;
    
    if (!task || task.id !== taskId) {
      console.warn(`⚠️ Task ${taskId} is not in progress`);
      return false;
    }

    task.status = 'failed';
    task.completedAt = new Date().toISOString();
    task.outcome = reason || 'failed';
    
    if (reason) {
      task.errors.push({
        timestamp: new Date().toISOString(),
        reason
      });
    }

    brain.tasks.failed.push(task);
    brain.tasks.inProgress = null;
    
    console.log(`❌ Failed task: ${taskId} - ${task.description} (${reason})`);
    return true;
  }

  /**
   * Retry a failed task
   */
  retryTask(taskId) {
    const brain = this.memory.getBrain();
    const task = brain.tasks.failed.find(t => t.id === taskId);
    
    if (!task) {
      console.warn(`⚠️ Failed task ${taskId} not found`);
      return false;
    }

    task.status = 'queued';
    task.startedAt = null;
    task.completedAt = null;
    
    brain.tasks.failed = brain.tasks.failed.filter(t => t.id !== taskId);
    brain.tasks.queue.push(task);
    
    console.log(`🔄 Retrying task: ${taskId} - ${task.description}`);
    return true;
  }

  /**
   * Block a task (dependencies not yet ready)
   */
  blockTask(taskId, reason = null) {
    const brain = this.memory.getBrain();
    const task = brain.tasks.queue.find(t => t.id === taskId) || brain.tasks.inProgress;
    
    if (!task) {
      console.warn(`⚠️ Task ${taskId} not found`);
      return false;
    }

    task.status = 'blocked';
    if (reason) {
      task.outcome = reason;
    }
    
    console.log(`⏸️ Blocked task: ${taskId} - ${task.description} (${reason})`);
    return true;
  }

  /**
   * Get task by ID
   */
  getTask(taskId) {
    const brain = this.memory.getBrain();
    
    // Check in progress
    if (brain.tasks.inProgress?.id === taskId) {
      return brain.tasks.inProgress;
    }
    
    // Check queue
    let task = brain.tasks.queue.find(t => t.id === taskId);
    if (task) return task;
    
    // Check completed
    task = brain.tasks.completed.find(t => t.id === taskId);
    if (task) return task;
    
    // Check failed
    task = brain.tasks.failed.find(t => t.id === taskId);
    if (task) return task;
    
    return null;
  }

  /**
   * Get all tasks with a specific status
   */
  getTasksByStatus(status) {
    const brain = this.memory.getBrain();
    
    switch (status) {
      case 'in_progress':
        return brain.tasks.inProgress ? [brain.tasks.inProgress] : [];
      case 'queued':
        return brain.tasks.queue.filter(t => t.status === 'queued');
      case 'blocked':
        return brain.tasks.queue.filter(t => t.status === 'blocked');
      case 'completed':
        return brain.tasks.completed;
      case 'failed':
        return brain.tasks.failed;
      default:
        return [];
    }
  }

  /**
   * Clear completed tasks (keep last N)
   */
  clearCompletedTasks(keepLast = 50) {
    const brain = this.memory.getBrain();
    
    if (brain.tasks.completed.length > keepLast) {
      const removed = brain.tasks.completed.length - keepLast;
      brain.tasks.completed = brain.tasks.completed.slice(-keepLast);
      console.log(`🧹 Cleared ${removed} old completed tasks`);
    }
  }

  /**
   * Get task statistics
   */
  getStats() {
    const brain = this.memory.getBrain();
    
    return {
      queued: brain.tasks.queue.filter(t => t.status === 'queued').length,
      blocked: brain.tasks.queue.filter(t => t.status === 'blocked').length,
      inProgress: brain.tasks.inProgress ? 1 : 0,
      completed: brain.tasks.completed.length,
      failed: brain.tasks.failed.length,
      total: brain.tasks.nextTaskId - 1
    };
  }

  /**
   * Create a task chain for complex operations
   */
  createTaskChain(taskDescriptions) {
    const tasks = [];
    let previousTaskId = null;

    for (const desc of taskDescriptions) {
      const dependencies = previousTaskId ? [previousTaskId] : [];
      const task = this.createTask(desc, dependencies);
      tasks.push(task);
      previousTaskId = task.id;
    }

    console.log(`⛓️ Created task chain with ${tasks.length} tasks`);
    return tasks;
  }
}
