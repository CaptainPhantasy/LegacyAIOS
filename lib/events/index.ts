/**
 * Event Bus System - Public API
 *
 * This module provides a global event bus for inter-app communication
 * in LegacyAI OS. Apps can emit and subscribe to events to coordinate
 * actions and share data.
 *
 * @example Basic Usage
 * ```ts
 * import { appEvents } from '@/lib/events';
 *
 * // Emit an event
 * appEvents.emit('contact.created', {
 *   id: '123',
 *   name: 'John Doe',
 *   email: 'john@example.com'
 * });
 *
 * // Subscribe to an event
 * const unsubscribe = appEvents.on('contact.created', (contact) => {
 *   console.log('New contact:', contact.name);
 * });
 *
 * // Cleanup
 * unsubscribe();
 * ```
 *
 * @example React Usage
 * ```tsx
 * import { useEventBus, useEventBusEmit } from '@/lib/events';
 *
 * function MyComponent() {
 *   // Listen to events
 *   useEventBus('task.completed', (task) => {
 *     toast.success(`Task "${task.title}" completed!`);
 *   });
 *
 *   // Emit events
 *   const emitContactCreated = useEventBusEmit('contact.created');
 *
 *   const handleCreate = (contact) => {
 *     emitContactCreated({
 *       id: contact.id,
 *       name: contact.name,
 *       email: contact.email
 *     });
 *   };
 *
 *   return <div>...</div>;
 * }
 * ```
 */

// Core event bus
export { appEvents, AppEventBus } from './app-event-bus';
export type { Unsubscribe, EventHandler, WildcardHandler } from './app-event-bus';

// Event types
export type {
  EventName,
  EventPayload,
  EventPayloadMap,
  ContactCreatedPayload,
  ContactUpdatedPayload,
  ContactDeletedPayload,
  FileUploadedPayload,
  FileDeletedPayload,
  FileSharedPayload,
  NoteCreatedPayload,
  NoteSharedPayload,
  NoteUpdatedPayload,
  TaskCreatedPayload,
  TaskCompletedPayload,
  TaskUpdatedPayload,
  TaskDeletedPayload,
  CalendarEventCreatedPayload,
  CalendarEventStartingPayload,
  CalendarEventUpdatedPayload,
  MessageSentPayload,
  MessageMentionPayload,
  WindowOpenedPayload,
  WindowClosedPayload,
  WindowFocusedPayload,
  EmailReceivedPayload,
  EmailSentPayload,
  WorkflowTriggeredPayload,
  WorkflowCompletedPayload,
  AgentInvokedPayload,
} from './types';

// React hooks
export {
  useEventBus,
  useEventBusOnce,
  useEventBusAll,
  useEventBusEmit,
  useEventBusMultiple,
  useEventBusDiagnostics,
} from './use-event-bus';
