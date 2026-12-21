/**
 * React Hook for Event Bus Integration
 *
 * Provides easy-to-use React hooks for subscribing to events
 * with automatic cleanup on unmount to prevent memory leaks.
 */

'use client';

import { useEffect, useRef, useCallback } from 'react';
import { appEvents } from './app-event-bus';
import type { EventName, EventPayload } from './types';
import type { EventHandler, WildcardHandler } from './app-event-bus';

/**
 * Subscribe to a specific event with automatic cleanup
 *
 * @param eventName - The name of the event to subscribe to
 * @param handler - The callback function to invoke when the event is emitted
 * @param _deps - Accepted for backwards compatibility and ignored: the handler is
 *               read through a ref, so the subscription only depends on the event name
 *
 * @example
 * ```tsx
 * function MyComponent() {
 *   useEventBus('contact.created', (contact) => {
 *     toast.success(`New contact: ${contact.name}`);
 *   });
 *
 *   return <div>...</div>;
 * }
 * ```
 */
export function useEventBus<T extends EventName>(
  eventName: T,
  handler: EventHandler<T>,
  _deps: React.DependencyList = []
): void {
  const handlerRef = useRef(handler);

  // Keep handler ref up to date
  useEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  useEffect(() => {
    // Wrapper to use the latest handler
    const wrappedHandler: EventHandler<T> = (payload) => {
      handlerRef.current(payload);
    };

    const unsubscribe = appEvents.on(eventName, wrappedHandler);

    // Cleanup on unmount
    return () => {
      unsubscribe();
    };
  }, [eventName]);
}

/**
 * Subscribe to an event for one-time execution with automatic cleanup
 *
 * @param eventName - The name of the event to subscribe to
 * @param handler - The callback function (will be called once and then removed)
 * @param _deps - Accepted for backwards compatibility and ignored: the handler is
 *               read through a ref, so the subscription only depends on the event name
 *
 * @example
 * ```tsx
 * function WelcomeDialog() {
 *   useEventBusOnce('contact.created', (contact) => {
 *     alert(`Welcome ${contact.name}! This is your first contact.`);
 *   });
 *
 *   return <div>...</div>;
 * }
 * ```
 */
export function useEventBusOnce<T extends EventName>(
  eventName: T,
  handler: EventHandler<T>,
  _deps: React.DependencyList = []
): void {
  const handlerRef = useRef(handler);
  const hasExecutedRef = useRef(false);

  useEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  useEffect(() => {
    if (hasExecutedRef.current) return;

    const wrappedHandler: EventHandler<T> = (payload) => {
      if (!hasExecutedRef.current) {
        hasExecutedRef.current = true;
        handlerRef.current(payload);
      }
    };

    const unsubscribe = appEvents.once(eventName, wrappedHandler);

    return () => {
      unsubscribe();
    };
  }, [eventName]);
}

/**
 * Subscribe to all events (wildcard) with automatic cleanup
 *
 * Useful for logging, analytics, or automation components.
 *
 * @param handler - The callback function that receives all events
 * @param _deps - Accepted for backwards compatibility and ignored: the handler is
 *               read through a ref, so the subscription only depends on the event name
 *
 * @example
 * ```tsx
 * function EventLogger() {
 *   useEventBusAll((eventName, payload) => {
 *     console.log(`Event: ${eventName}`, payload);
 *   });
 *
 *   return <div>...</div>;
 * }
 * ```
 */
export function useEventBusAll(
  handler: WildcardHandler,
  _deps: React.DependencyList = []
): void {
  const handlerRef = useRef(handler);

  useEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  useEffect(() => {
    const wrappedHandler: WildcardHandler = (eventName, payload) => {
      handlerRef.current(eventName, payload);
    };

    const unsubscribe = appEvents.onAny(wrappedHandler);

    return () => {
      unsubscribe();
    };
  }, []);
}

/**
 * Get a memoized emit function for a specific event
 *
 * @param eventName - The name of the event to emit
 * @returns A function to emit the event
 *
 * @example
 * ```tsx
 * function ContactForm() {
 *   const emitContactCreated = useEventBusEmit('contact.created');
 *
 *   const handleSubmit = (data) => {
 *     // Save to database...
 *     emitContactCreated({
 *       id: data.id,
 *       name: data.name,
 *       email: data.email
 *     });
 *   };
 *
 *   return <form onSubmit={handleSubmit}>...</form>;
 * }
 * ```
 */
export function useEventBusEmit<T extends EventName>(
  eventName: T
): (payload: EventPayload<T>) => void {
  return useCallback(
    (payload: EventPayload<T>) => {
      appEvents.emit(eventName, payload);
    },
    [eventName]
  );
}

/**
 * Subscribe to multiple events with automatic cleanup
 *
 * @param subscriptions - Object mapping event names to handlers
 *
 * @example
 * ```tsx
 * function Dashboard() {
 *   useEventBusMultiple({
 *     'contact.created': (contact) => {
 *       console.log('Contact created:', contact.name);
 *     },
 *     'task.completed': (task) => {
 *       console.log('Task completed:', task.title);
 *     },
 *     'note.created': (note) => {
 *       console.log('Note created:', note.title);
 *     }
 *   });
 *
 *   return <div>...</div>;
 * }
 * ```
 */
export function useEventBusMultiple<T extends EventName>(
  subscriptions: Partial<{
    [K in EventName]: EventHandler<K>;
  }>
): void {
  const subscriptionsRef = useRef(subscriptions);

  useEffect(() => {
    subscriptionsRef.current = subscriptions;
  }, [subscriptions]);

  useEffect(() => {
    const unsubscribers: Array<() => void> = [];

    Object.entries(subscriptionsRef.current).forEach(([eventName, handler]) => {
      if (handler) {
        const wrappedHandler = (payload: any) => {
          handler(payload);
        };

        const unsubscribe = appEvents.on(eventName as EventName, wrappedHandler);
        unsubscribers.push(unsubscribe);
      }
    });

    return () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
    };
  }, []);
}

/**
 * Get event bus diagnostics (useful for debugging)
 *
 * @returns Event bus diagnostic information
 *
 * @example
 * ```tsx
 * function EventBusDebugPanel() {
 *   const diagnostics = useEventBusDiagnostics();
 *
 *   return (
 *     <div>
 *       <p>Total Listeners: {diagnostics.totalListeners}</p>
 *       <p>Wildcard Listeners: {diagnostics.wildcardListeners}</p>
 *       <p>Event Count: {diagnostics.eventCount}</p>
 *     </div>
 *   );
 * }
 * ```
 */
export function useEventBusDiagnostics() {
  const [diagnostics, setDiagnostics] = React.useState(appEvents.getDiagnostics());

  useEffect(() => {
    const interval = setInterval(() => {
      setDiagnostics(appEvents.getDiagnostics());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  return diagnostics;
}

/**
 * Import React for diagnostics hook
 */
import * as React from 'react';
