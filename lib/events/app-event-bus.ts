/**
 * Global Event Bus for Inter-App Communication
 *
 * This module provides a type-safe, memory-efficient event bus system
 * for enabling communication between different apps in LegacyAI OS.
 *
 * Features:
 * - Type-safe event emission and subscription
 * - Automatic cleanup to prevent memory leaks
 * - Event history for debugging
 * - Performance optimized for many listeners
 * - Wildcard event subscriptions
 */

import type { EventName, EventPayload, EventPayloadMap } from './types';

/**
 * Unsubscribe function returned when subscribing to events
 */
export type Unsubscribe = () => void;

/**
 * Event handler callback function
 */
export type EventHandler<T extends EventName> = (payload: EventPayload<T>) => void | Promise<void>;

/**
 * Wildcard handler that receives all events
 */
export type WildcardHandler = <T extends EventName>(
  eventName: T,
  payload: EventPayload<T>
) => void | Promise<void>;

/**
 * Event history entry for debugging
 */
export interface EventHistoryEntry<T extends EventName = EventName> {
  eventName: T;
  payload: EventPayload<T>;
  timestamp: number;
  listenerCount: number;
}

/**
 * Event Bus configuration options
 */
export interface EventBusConfig {
  /**
   * Enable event history tracking for debugging
   * @default false in production, true in development
   */
  enableHistory?: boolean;

  /**
   * Maximum number of events to keep in history
   * @default 100
   */
  historyLimit?: number;

  /**
   * Log events to console for debugging
   * @default false
   */
  debug?: boolean;

  /**
   * Warn when there are too many listeners for an event
   * @default true
   */
  warnOnManyListeners?: boolean;

  /**
   * Threshold for "too many listeners" warning
   * @default 50
   */
  maxListeners?: number;
}

/**
 * Global Event Bus for Inter-App Communication
 */
class AppEventBus {
  private listeners: Map<EventName, Set<EventHandler<any>>> = new Map();
  private wildcardListeners: Set<WildcardHandler> = new Set();
  private history: EventHistoryEntry[] = [];
  private config: Required<EventBusConfig>;

  constructor(config: EventBusConfig = {}) {
    this.config = {
      enableHistory: process.env.NODE_ENV === 'development',
      historyLimit: 100,
      debug: false,
      warnOnManyListeners: true,
      maxListeners: 50,
      ...config,
    };
  }

  /**
   * Emit an event with typed payload
   *
   * @param eventName - The name of the event to emit
   * @param payload - The event payload (must match the event type)
   *
   * @example
   * ```ts
   * appEvents.emit('contact.created', {
   *   id: '123',
   *   name: 'John Doe',
   *   email: 'john@example.com'
   * });
   * ```
   */
  emit<T extends EventName>(eventName: T, payload: EventPayload<T>): void {
    const handlers = this.listeners.get(eventName);
    const listenerCount = (handlers?.size || 0) + this.wildcardListeners.size;

    // Debug logging
    if (this.config.debug) {
      console.log(`[EventBus] Emitting "${eventName}"`, {
        payload,
        listenerCount,
      });
    }

    // Add to history
    if (this.config.enableHistory) {
      this.addToHistory({
        eventName,
        payload,
        timestamp: Date.now(),
        listenerCount,
      });
    }

    // Call specific event handlers
    if (handlers && handlers.size > 0) {
      handlers.forEach((handler) => {
        try {
          handler(payload);
        } catch (error) {
          console.error(`[EventBus] Error in handler for "${eventName}":`, error);
        }
      });
    }

    // Call wildcard handlers
    if (this.wildcardListeners.size > 0) {
      this.wildcardListeners.forEach((handler) => {
        try {
          handler(eventName, payload);
        } catch (error) {
          console.error(`[EventBus] Error in wildcard handler for "${eventName}":`, error);
        }
      });
    }
  }

  /**
   * Subscribe to an event
   *
   * @param eventName - The name of the event to listen for
   * @param handler - The callback function to invoke when the event is emitted
   * @returns Unsubscribe function
   *
   * @example
   * ```ts
   * const unsubscribe = appEvents.on('contact.created', (contact) => {
   *   console.log('New contact:', contact.name);
   * });
   *
   * // Later, to unsubscribe:
   * unsubscribe();
   * ```
   */
  on<T extends EventName>(eventName: T, handler: EventHandler<T>): Unsubscribe {
    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, new Set());
    }

    const handlers = this.listeners.get(eventName)!;
    handlers.add(handler);

    // Warn if too many listeners
    if (
      this.config.warnOnManyListeners &&
      handlers.size > this.config.maxListeners
    ) {
      console.warn(
        `[EventBus] Warning: "${eventName}" has ${handlers.size} listeners. ` +
        `This may indicate a memory leak.`
      );
    }

    if (this.config.debug) {
      console.log(`[EventBus] Subscribed to "${eventName}" (${handlers.size} listeners)`);
    }

    // Return unsubscribe function
    return () => this.off(eventName, handler);
  }

  /**
   * Unsubscribe from an event
   *
   * @param eventName - The name of the event to unsubscribe from
   * @param handler - The handler function to remove
   */
  off<T extends EventName>(eventName: T, handler: EventHandler<T>): void {
    const handlers = this.listeners.get(eventName);
    if (handlers) {
      handlers.delete(handler);

      // Clean up empty sets
      if (handlers.size === 0) {
        this.listeners.delete(eventName);
      }

      if (this.config.debug) {
        console.log(
          `[EventBus] Unsubscribed from "${eventName}" (${handlers.size} listeners remaining)`
        );
      }
    }
  }

  /**
   * Subscribe to an event for one-time execution
   *
   * @param eventName - The name of the event to listen for
   * @param handler - The callback function (will be called once and then removed)
   * @returns Unsubscribe function
   *
   * @example
   * ```ts
   * appEvents.once('contact.created', (contact) => {
   *   console.log('First contact created:', contact.name);
   * });
   * ```
   */
  once<T extends EventName>(eventName: T, handler: EventHandler<T>): Unsubscribe {
    const onceHandler: EventHandler<T> = (payload) => {
      handler(payload);
      this.off(eventName, onceHandler);
    };

    return this.on(eventName, onceHandler);
  }

  /**
   * Subscribe to all events (wildcard subscription)
   *
   * Useful for logging, analytics, or automation systems that need to
   * react to any system event.
   *
   * @param handler - The callback function that receives all events
   * @returns Unsubscribe function
   *
   * @example
   * ```ts
   * const unsubscribe = appEvents.onAny((eventName, payload) => {
   *   console.log(`Event: ${eventName}`, payload);
   * });
   * ```
   */
  onAny(handler: WildcardHandler): Unsubscribe {
    this.wildcardListeners.add(handler);

    if (this.config.debug) {
      console.log(
        `[EventBus] Subscribed to all events (${this.wildcardListeners.size} wildcard listeners)`
      );
    }

    return () => this.offAny(handler);
  }

  /**
   * Unsubscribe from wildcard events
   *
   * @param handler - The wildcard handler to remove
   */
  offAny(handler: WildcardHandler): void {
    this.wildcardListeners.delete(handler);

    if (this.config.debug) {
      console.log(
        `[EventBus] Unsubscribed from all events (${this.wildcardListeners.size} wildcard listeners remaining)`
      );
    }
  }

  /**
   * Remove all listeners for a specific event
   *
   * @param eventName - The event to clear listeners for (optional)
   */
  clear(eventName?: EventName): void {
    if (eventName) {
      this.listeners.delete(eventName);
      if (this.config.debug) {
        console.log(`[EventBus] Cleared all listeners for "${eventName}"`);
      }
    } else {
      this.listeners.clear();
      this.wildcardListeners.clear();
      if (this.config.debug) {
        console.log(`[EventBus] Cleared all listeners`);
      }
    }
  }

  /**
   * Get the number of listeners for an event
   *
   * @param eventName - The event name (optional, if omitted returns total)
   * @returns Number of listeners
   */
  listenerCount(eventName?: EventName): number {
    if (eventName) {
      return this.listeners.get(eventName)?.size || 0;
    }

    let total = 0;
    this.listeners.forEach((handlers) => {
      total += handlers.size;
    });
    return total + this.wildcardListeners.size;
  }

  /**
   * Get all event names that have listeners
   */
  eventNames(): EventName[] {
    return Array.from(this.listeners.keys());
  }

  /**
   * Get event history (if enabled)
   *
   * @param eventName - Filter by specific event name (optional)
   * @param limit - Maximum number of entries to return
   * @returns Array of event history entries
   */
  getHistory(eventName?: EventName, limit?: number): EventHistoryEntry[] {
    if (!this.config.enableHistory) {
      console.warn('[EventBus] Event history is disabled');
      return [];
    }

    let history = this.history;

    if (eventName) {
      history = history.filter((entry) => entry.eventName === eventName);
    }

    if (limit) {
      history = history.slice(-limit);
    }

    return history;
  }

  /**
   * Clear event history
   */
  clearHistory(): void {
    this.history = [];
    if (this.config.debug) {
      console.log('[EventBus] Cleared event history');
    }
  }

  /**
   * Add an event to history
   */
  private addToHistory(entry: EventHistoryEntry): void {
    this.history.push(entry);

    // Maintain history limit
    if (this.history.length > this.config.historyLimit) {
      this.history.shift();
    }
  }

  /**
   * Get diagnostic information about the event bus
   */
  getDiagnostics(): {
    totalListeners: number;
    wildcardListeners: number;
    eventCount: number;
    historySize: number;
    events: Array<{ name: EventName; listeners: number }>;
  } {
    const events: Array<{ name: EventName; listeners: number }> = [];

    this.listeners.forEach((handlers, eventName) => {
      events.push({
        name: eventName,
        listeners: handlers.size,
      });
    });

    return {
      totalListeners: this.listenerCount(),
      wildcardListeners: this.wildcardListeners.size,
      eventCount: this.listeners.size,
      historySize: this.history.length,
      events: events.sort((a, b) => b.listeners - a.listeners),
    };
  }
}

/**
 * Global singleton instance of the event bus
 *
 * Import this to emit or subscribe to events throughout your application.
 *
 * @example
 * ```ts
 * import { appEvents } from '@/lib/events/app-event-bus';
 *
 * // Emit an event
 * appEvents.emit('contact.created', { id: '123', name: 'John' });
 *
 * // Subscribe to an event
 * const unsubscribe = appEvents.on('contact.created', (contact) => {
 *   console.log('New contact:', contact.name);
 * });
 * ```
 */
export const appEvents = new AppEventBus({
  enableHistory: process.env.NODE_ENV === 'development',
  debug: false, // Set to true for debugging
});

/**
 * Export the class for testing or custom instances
 */
export { AppEventBus };
