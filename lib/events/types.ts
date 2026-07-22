/**
 * Event Type Definitions for Inter-App Communication
 *
 * This file defines all event types and their payload structures
 * for the LegacyAI OS Event Bus system.
 */

// ========================================
// Contact Events
// ========================================

export interface ContactCreatedPayload {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  company?: string;
}

export interface ContactUpdatedPayload {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  company?: string;
  changes: string[]; // List of fields that changed
}

export interface ContactDeletedPayload {
  id: string;
  name: string;
}

// ========================================
// File Events
// ========================================

export interface FileUploadedPayload {
  id: string;
  name: string;
  size: number;
  type: string;
  path: string;
  url?: string;
}

export interface FileDeletedPayload {
  id: string;
  name: string;
  path: string;
}

export interface FileSharedPayload {
  id: string;
  name: string;
  path: string;
  sharedWith: string[]; // User IDs or emails
  permissions: 'view' | 'edit';
}

// ========================================
// Note Events
// ========================================

export interface NoteCreatedPayload {
  id: string;
  title: string;
  content: string;
  tags: string[];
}

export interface NoteSharedPayload {
  id: string;
  title: string;
  sharedWith: string[];
}

export interface NoteUpdatedPayload {
  id: string;
  title: string;
  changes: string[];
}

// ========================================
// Task Events
// ========================================

export interface TaskCreatedPayload {
  id: string;
  title: string;
  description?: string;
  priority: 'low' | 'medium' | 'high';
  dueDate?: string;
  projectId?: string;
}

export interface TaskCompletedPayload {
  id: string;
  title: string;
  completedAt: string;
  timeTaken?: number; // milliseconds from creation to completion
}

export interface TaskUpdatedPayload {
  id: string;
  title: string;
  changes: string[];
}

export interface TaskDeletedPayload {
  id: string;
  title: string;
}

// ========================================
// Calendar Events
// ========================================

export interface CalendarEventCreatedPayload {
  id: string;
  title: string;
  startTime: string;
  endTime: string;
  attendees?: string[];
  location?: string;
}

export interface CalendarEventStartingPayload {
  id: string;
  title: string;
  startTime: string;
  minutesUntilStart: number;
}

export interface CalendarEventUpdatedPayload {
  id: string;
  title: string;
  changes: string[];
}

// ========================================
// Clock/Alarm Events
// ========================================

export interface AlarmTriggeredPayload {
  id: string;
  title: string;
  time: string;
}

// ========================================
// Chat/Message Events
// ========================================

export interface MessageSentPayload {
  id: string;
  channelId: string;
  content: string;
  senderId: string;
  senderName: string;
  timestamp: string;
}

export interface MessageMentionPayload {
  id: string;
  channelId: string;
  content: string;
  mentionedUserId: string;
  senderId: string;
  senderName: string;
}

// ========================================
// Window/System Events
// ========================================

export interface WindowOpenedPayload {
  windowId: string;
  appId: string;
  title: string;
  timestamp: string;
}

export interface WindowClosedPayload {
  windowId: string;
  appId: string;
  title: string;
  timestamp: string;
}

export interface WindowFocusedPayload {
  windowId: string;
  appId: string;
  title: string;
  timestamp: string;
}

// ========================================
// Email Events
// ========================================

export interface EmailReceivedPayload {
  id: string;
  subject: string;
  from: string;
  preview: string;
  isImportant: boolean;
}

export interface EmailSentPayload {
  id: string;
  subject: string;
  to: string[];
  timestamp: string;
}

// ========================================
// AI/Automation Events
// ========================================

export interface WorkflowTriggeredPayload {
  workflowId: string;
  workflowName: string;
  triggeredBy: string; // event name or 'manual'
  timestamp: string;
}

export interface WorkflowCompletedPayload {
  workflowId: string;
  workflowName: string;
  executionTime: number;
  success: boolean;
  error?: string;
}

export interface AgentInvokedPayload {
  agentId: string;
  agentName: string;
  input: string;
  requestedBy: string; // app ID
}

// ========================================
// Event Type Registry
// ========================================

/**
 * Central registry of all event types and their payload structures.
 * This provides type safety when emitting and subscribing to events.
 */
export interface EventPayloadMap {
  // Contact events
  'contact.created': ContactCreatedPayload;
  'contact.updated': ContactUpdatedPayload;
  'contact.deleted': ContactDeletedPayload;

  // File events
  'file.uploaded': FileUploadedPayload;
  'file.deleted': FileDeletedPayload;
  'file.shared': FileSharedPayload;

  // Note events
  'note.created': NoteCreatedPayload;
  'note.shared': NoteSharedPayload;
  'note.updated': NoteUpdatedPayload;

  // Task events
  'task.created': TaskCreatedPayload;
  'task.completed': TaskCompletedPayload;
  'task.updated': TaskUpdatedPayload;
  'task.deleted': TaskDeletedPayload;

  // Calendar events
  'calendar.event.created': CalendarEventCreatedPayload;
  'calendar.event.starting': CalendarEventStartingPayload;
  'calendar.event.updated': CalendarEventUpdatedPayload;

  // Chat events
  'chat.message.sent': MessageSentPayload;
  'chat.message.mention': MessageMentionPayload;

  // Window events
  'window.opened': WindowOpenedPayload;
  'window.closed': WindowClosedPayload;
  'window.focused': WindowFocusedPayload;

  // Email events
  'email.received': EmailReceivedPayload;
  'email.sent': EmailSentPayload;

  // Automation events
  'workflow.triggered': WorkflowTriggeredPayload;
  'workflow.completed': WorkflowCompletedPayload;
  'agent.invoked': AgentInvokedPayload;

  // Clock/Alarm events
  'alarm.triggered': AlarmTriggeredPayload;
}

/**
 * Type-safe event names
 */
export type EventName = keyof EventPayloadMap;

/**
 * Get the payload type for a specific event
 */
export type EventPayload<T extends EventName> = EventPayloadMap[T];
