import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { AppEventBus } from '@/lib/events/app-event-bus';

/**
 * Event Bus Integration Tests
 *
 * Tests the global event bus system for inter-app communication
 * Covers:
 * - Event emission and subscription
 * - Type-safe event handling
 * - Wildcard subscriptions
 * - Event history
 * - Memory leak prevention
 * - Performance characteristics
 */

describe('Event Bus Integration', () => {
  let eventBus: AppEventBus;

  beforeEach(() => {
    eventBus = new AppEventBus({
      enableHistory: true,
      debug: false,
      historyLimit: 50,
    });
  });

  afterEach(() => {
    eventBus.clear();
  });

  describe('Basic Event Emission and Subscription', () => {
    it('should emit and receive events', () => {
      const handler = vi.fn();
      const payload = { id: '1', title: 'Test Task', completed: false };

      eventBus.on('task.created', handler);
      eventBus.emit('task.created', payload);

      expect(handler).toHaveBeenCalledTimes(1);
      expect(handler).toHaveBeenCalledWith(payload);
    });

    it('should support multiple handlers for same event', () => {
      const handler1 = vi.fn();
      const handler2 = vi.fn();
      const handler3 = vi.fn();
      const payload = { id: '1', title: 'Test' };

      eventBus.on('task.created', handler1);
      eventBus.on('task.created', handler2);
      eventBus.on('task.created', handler3);

      eventBus.emit('task.created', payload);

      expect(handler1).toHaveBeenCalledTimes(1);
      expect(handler2).toHaveBeenCalledTimes(1);
      expect(handler3).toHaveBeenCalledTimes(1);
    });

    it('should unsubscribe handlers', () => {
      const handler = vi.fn();
      const payload = { id: '1', title: 'Test' };

      const unsubscribe = eventBus.on('task.created', handler);

      eventBus.emit('task.created', payload);
      expect(handler).toHaveBeenCalledTimes(1);

      unsubscribe();
      eventBus.emit('task.created', payload);
      expect(handler).toHaveBeenCalledTimes(1); // Still 1, not called again
    });
  });

  describe('One-time Event Subscriptions', () => {
    it('should handle once() subscriptions', () => {
      const handler = vi.fn();
      const payload1 = { id: '1', title: 'First' };
      const payload2 = { id: '2', title: 'Second' };

      eventBus.once('task.created', handler);

      eventBus.emit('task.created', payload1);
      expect(handler).toHaveBeenCalledTimes(1);

      eventBus.emit('task.created', payload2);
      expect(handler).toHaveBeenCalledTimes(1); // Still 1, auto-unsubscribed
    });
  });

  describe('Wildcard Subscriptions', () => {
    it('should receive all events with wildcard handler', () => {
      const wildcardHandler = vi.fn();

      eventBus.onAny(wildcardHandler);

      eventBus.emit('task.created', { id: '1', title: 'Task' });
      eventBus.emit('contact.created', { id: '1', name: 'John', email: 'john@test.com' });
      eventBus.emit('file.saved', { path: '/test.txt', content: 'test' });

      expect(wildcardHandler).toHaveBeenCalledTimes(3);
    });

    it('should unsubscribe from wildcard events', () => {
      const wildcardHandler = vi.fn();

      const unsubscribe = eventBus.onAny(wildcardHandler);

      eventBus.emit('task.created', { id: '1', title: 'Task' });
      expect(wildcardHandler).toHaveBeenCalledTimes(1);

      unsubscribe();
      eventBus.emit('task.created', { id: '2', title: 'Task 2' });
      expect(wildcardHandler).toHaveBeenCalledTimes(1); // Still 1
    });
  });

  describe('Event History', () => {
    it('should track event history', () => {
      eventBus.emit('task.created', { id: '1', title: 'Task 1' });
      eventBus.emit('task.created', { id: '2', title: 'Task 2' });
      eventBus.emit('contact.created', { id: '1', name: 'John', email: 'john@test.com' });

      const history = eventBus.getHistory();

      expect(history.length).toBe(3);
      expect(history[0].eventName).toBe('task.created');
      expect(history[2].eventName).toBe('contact.created');
    });

    it('should filter history by event name', () => {
      eventBus.emit('task.created', { id: '1', title: 'Task 1' });
      eventBus.emit('task.created', { id: '2', title: 'Task 2' });
      eventBus.emit('contact.created', { id: '1', name: 'John', email: 'john@test.com' });

      const taskHistory = eventBus.getHistory('task.created');

      expect(taskHistory.length).toBe(2);
      expect(taskHistory.every((entry) => entry.eventName === 'task.created')).toBe(true);
    });

    it('should limit history size', () => {
      const limitedBus = new AppEventBus({
        enableHistory: true,
        historyLimit: 5,
      });

      // Emit 10 events
      for (let i = 0; i < 10; i++) {
        limitedBus.emit('task.created', { id: String(i), title: `Task ${i}` });
      }

      const history = limitedBus.getHistory();

      expect(history.length).toBe(5); // Should only keep last 5
      expect(history[0].payload).toMatchObject({ id: '5' }); // First in history is event 5
    });

    it('should clear history', () => {
      eventBus.emit('task.created', { id: '1', title: 'Task 1' });
      eventBus.emit('task.created', { id: '2', title: 'Task 2' });

      expect(eventBus.getHistory().length).toBe(2);

      eventBus.clearHistory();

      expect(eventBus.getHistory().length).toBe(0);
    });
  });

  describe('Listener Management', () => {
    it('should count listeners for specific event', () => {
      const handler1 = vi.fn();
      const handler2 = vi.fn();

      expect(eventBus.listenerCount('task.created')).toBe(0);

      eventBus.on('task.created', handler1);
      expect(eventBus.listenerCount('task.created')).toBe(1);

      eventBus.on('task.created', handler2);
      expect(eventBus.listenerCount('task.created')).toBe(2);
    });

    it('should count total listeners', () => {
      const handler = vi.fn();

      eventBus.on('task.created', handler);
      eventBus.on('contact.created', handler);

      expect(eventBus.listenerCount()).toBe(2);
    });

    it('should list all event names with listeners', () => {
      const handler = vi.fn();

      eventBus.on('task.created', handler);
      eventBus.on('contact.created', handler);
      eventBus.on('file.saved', handler);

      const eventNames = eventBus.eventNames();

      expect(eventNames).toContain('task.created');
      expect(eventNames).toContain('contact.created');
      expect(eventNames).toContain('file.saved');
      expect(eventNames.length).toBe(3);
    });

    it('should clear all listeners', () => {
      const handler = vi.fn();

      eventBus.on('task.created', handler);
      eventBus.on('contact.created', handler);

      expect(eventBus.listenerCount()).toBe(2);

      eventBus.clear();

      expect(eventBus.listenerCount()).toBe(0);
    });

    it('should clear listeners for specific event', () => {
      const handler = vi.fn();

      eventBus.on('task.created', handler);
      eventBus.on('contact.created', handler);

      expect(eventBus.listenerCount('task.created')).toBe(1);

      eventBus.clear('task.created');

      expect(eventBus.listenerCount('task.created')).toBe(0);
      expect(eventBus.listenerCount('contact.created')).toBe(1);
    });
  });

  describe('Error Handling', () => {
    it('should handle errors in event handlers gracefully', () => {
      const errorHandler = vi.fn(() => {
        throw new Error('Handler error');
      });
      const normalHandler = vi.fn();

      // Spy on console.error
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      eventBus.on('task.created', errorHandler);
      eventBus.on('task.created', normalHandler);

      eventBus.emit('task.created', { id: '1', title: 'Test' });

      // Error handler was called and threw
      expect(errorHandler).toHaveBeenCalledTimes(1);
      // Normal handler still executed despite error in first handler
      expect(normalHandler).toHaveBeenCalledTimes(1);
      // Error was logged
      expect(consoleErrorSpy).toHaveBeenCalled();

      consoleErrorSpy.mockRestore();
    });
  });

  describe('Diagnostics', () => {
    it('should provide diagnostic information', () => {
      const handler1 = vi.fn();
      const handler2 = vi.fn();

      eventBus.on('task.created', handler1);
      eventBus.on('task.created', handler2);
      eventBus.on('contact.created', handler1);
      eventBus.onAny(vi.fn());

      const diagnostics = eventBus.getDiagnostics();

      expect(diagnostics.totalListeners).toBe(4); // 3 specific + 1 wildcard
      expect(diagnostics.wildcardListeners).toBe(1);
      expect(diagnostics.eventCount).toBe(2); // 2 different event types
      expect(diagnostics.events.length).toBe(2);
    });
  });

  describe('Inter-App Communication Scenarios', () => {
    it('should enable task app to notify calendar app', () => {
      const calendarHandler = vi.fn();

      // Calendar app subscribes to task events
      eventBus.on('task.created', calendarHandler);

      // Task app creates a task with due date
      eventBus.emit('task.created', {
        id: '1',
        title: 'Important Meeting',
        dueDate: '2025-10-01T10:00:00Z',
      });

      expect(calendarHandler).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Important Meeting',
          dueDate: '2025-10-01T10:00:00Z',
        })
      );
    });

    it('should enable file manager to notify other apps of file changes', () => {
      const editorHandler = vi.fn();
      const imageViewerHandler = vi.fn();

      // Code editor subscribes to file saved events
      eventBus.on('file.saved', editorHandler);

      // Image viewer subscribes to file saved events
      eventBus.on('file.saved', imageViewerHandler);

      // File manager saves a file
      eventBus.emit('file.saved', {
        path: '/project/app.tsx',
        content: 'export default App;',
      });

      expect(editorHandler).toHaveBeenCalled();
      expect(imageViewerHandler).toHaveBeenCalled();
    });

    it('should enable AI chat to trigger automation workflows', () => {
      const automationHandler = vi.fn();

      // Automation studio listens for AI responses
      eventBus.on('ai.response', automationHandler);

      // AI chat emits response
      eventBus.emit('ai.response', {
        model: 'gpt-4',
        response: 'Task completed',
        toolCalls: [{ name: 'create_file', args: {} }],
      });

      expect(automationHandler).toHaveBeenCalledWith(
        expect.objectContaining({
          model: 'gpt-4',
          response: 'Task completed',
        })
      );
    });

    it('should enable system monitor to alert process manager', () => {
      const processManagerHandler = vi.fn();

      // Process manager subscribes to resource warnings
      eventBus.on('resource.warning', processManagerHandler);

      // System monitor detects high CPU
      eventBus.emit('resource.warning', {
        type: 'cpu',
        value: 95,
        threshold: 80,
        message: 'CPU usage critical',
      });

      expect(processManagerHandler).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'cpu',
          value: 95,
        })
      );
    });
  });

  describe('Performance', () => {
    it('should handle many listeners efficiently', () => {
      const handlers = Array.from({ length: 100 }, () => vi.fn());

      // Add 100 listeners
      handlers.forEach((handler) => {
        eventBus.on('task.created', handler);
      });

      const start = performance.now();
      eventBus.emit('task.created', { id: '1', title: 'Test' });
      const end = performance.now();

      // All handlers called
      handlers.forEach((handler) => {
        expect(handler).toHaveBeenCalledTimes(1);
      });

      // Should be fast (under 10ms for 100 handlers)
      expect(end - start).toBeLessThan(10);
    });

    it('should handle many events efficiently', () => {
      const handler = vi.fn();
      eventBus.on('task.created', handler);

      const start = performance.now();

      // Emit 1000 events
      for (let i = 0; i < 1000; i++) {
        eventBus.emit('task.created', { id: String(i), title: `Task ${i}` });
      }

      const end = performance.now();

      expect(handler).toHaveBeenCalledTimes(1000);

      // Should be fast (under 50ms for 1000 events)
      expect(end - start).toBeLessThan(50);
    });
  });

  describe('Memory Leak Prevention', () => {
    it('should clean up empty listener sets', () => {
      const handler = vi.fn();
      const unsubscribe = eventBus.on('task.created', handler);

      expect(eventBus.eventNames()).toContain('task.created');

      unsubscribe();

      // After removing last listener, event should be removed from registry
      expect(eventBus.eventNames()).not.toContain('task.created');
    });

    it('should not retain references to removed handlers', () => {
      const handler = vi.fn();
      const unsubscribe = eventBus.on('task.created', handler);

      expect(eventBus.listenerCount('task.created')).toBe(1);

      unsubscribe();

      expect(eventBus.listenerCount('task.created')).toBe(0);

      // Emit event - handler should not be called
      eventBus.emit('task.created', { id: '1', title: 'Test' });
      expect(handler).not.toHaveBeenCalled();
    });
  });

  describe('Type Safety', () => {
    it('should enforce correct payload types', () => {
      const handler = vi.fn();

      eventBus.on('task.created', handler);

      // Valid payload
      eventBus.emit('task.created', {
        id: '1',
        title: 'Test Task',
        completed: false,
      });

      expect(handler).toHaveBeenCalledWith(
        expect.objectContaining({
          id: '1',
          title: 'Test Task',
        })
      );
    });
  });
});
