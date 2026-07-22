# Event Bus System

A type-safe, performant global event bus for inter-app communication in LegacyAI OS.

## Overview

The Event Bus System enables apps to communicate with each other by emitting and subscribing to events. This allows for loose coupling between apps while maintaining a coordinated user experience.

## Features

- ✅ **Type-safe** - TypeScript types ensure event payloads match their definitions
- ✅ **Memory efficient** - Automatic cleanup prevents memory leaks
- ✅ **Performance optimized** - Efficient handling of many listeners
- ✅ **React integration** - Custom hooks for easy use in components
- ✅ **Event history** - Debug mode with event logging
- ✅ **Wildcard subscriptions** - Listen to all events for automation/logging

## Quick Start

### Emitting Events

```typescript
import { appEvents } from '@/lib/events';

// Create a contact and notify other apps
const contact = await createContact(data);

appEvents.emit('contact.created', {
  id: contact.id,
  name: contact.name,
  email: contact.email,
  phone: contact.phone,
  company: contact.company,
});
```

### Subscribing to Events

```typescript
import { appEvents } from '@/lib/events';

// Subscribe to contact creation events
const unsubscribe = appEvents.on('contact.created', (contact) => {
  console.log('New contact:', contact.name);
  // Maybe create a follow-up task?
  createTask(`Follow up with ${contact.name}`);
});

// Don't forget to cleanup
unsubscribe();
```

### React Hooks

```tsx
import { useEventBus, useEventBusEmit } from '@/lib/events';

function ContactManager() {
  // Listen to events (auto-cleanup on unmount)
  useEventBus('task.created', (task) => {
    if (task.title.includes('contact')) {
      toast.info('Task created for contact!');
    }
  });

  // Get an emit function
  const emitContactCreated = useEventBusEmit('contact.created');

  const handleSave = async (data) => {
    const contact = await saveContact(data);
    emitContactCreated({
      id: contact.id,
      name: contact.name,
      email: contact.email,
    });
  };

  return <div>...</div>;
}
```

## Available Events

### Contact Events

#### `contact.created`
Emitted when a new contact is created.

```typescript
{
  id: string;
  name: string;
  email?: string;
  phone?: string;
  company?: string;
}
```

**Use cases:**
- Create welcome task for new contacts
- Send to CRM system
- Update analytics

#### `contact.updated`
Emitted when a contact is modified.

```typescript
{
  id: string;
  name: string;
  email?: string;
  phone?: string;
  company?: string;
  changes: string[]; // ['name', 'email']
}
```

#### `contact.deleted`
Emitted when a contact is removed.

```typescript
{
  id: string;
  name: string;
}
```

### Task Events

#### `task.created`
Emitted when a new task is created.

```typescript
{
  id: string;
  title: string;
  description?: string;
  priority: 'low' | 'medium' | 'high';
  dueDate?: string;
  projectId?: string;
}
```

#### `task.completed`
Emitted when a task is marked complete.

```typescript
{
  id: string;
  title: string;
  completedAt: string;
  timeTaken?: number; // milliseconds
}
```

**Use cases:**
- Trigger automation workflows
- Update project progress
- Send notifications
- Analytics tracking

#### `task.updated`
Emitted when task details change.

```typescript
{
  id: string;
  title: string;
  changes: string[];
}
```

#### `task.deleted`
Emitted when a task is deleted.

```typescript
{
  id: string;
  title: string;
}
```

### Note Events

#### `note.created`
Emitted when a new note is created.

```typescript
{
  id: string;
  title: string;
  content: string;
  tags: string[];
}
```

**Use cases:**
- Auto-extract tasks from TODO notes
- Suggest related notes
- Backup to external storage

#### `note.shared`
Emitted when a note is shared.

```typescript
{
  id: string;
  title: string;
  sharedWith: string[];
}
```

#### `note.updated`
Emitted when note content changes.

```typescript
{
  id: string;
  title: string;
  changes: string[];
}
```

### Calendar Events

#### `calendar.event.created`
Emitted when a calendar event is created.

```typescript
{
  id: string;
  title: string;
  startTime: string;
  endTime: string;
  attendees?: string[];
  location?: string;
}
```

**Use cases:**
- Create preparation tasks
- Send to external calendars
- Block time in other apps

#### `calendar.event.starting`
Emitted shortly before an event starts.

```typescript
{
  id: string;
  title: string;
  startTime: string;
  minutesUntilStart: number;
}
```

**Use cases:**
- Show notifications
- Prepare meeting materials
- Join video calls automatically

### File Events

#### `file.uploaded`
Emitted when a file is uploaded.

```typescript
{
  id: string;
  name: string;
  size: number;
  type: string;
  path: string;
  url?: string;
}
```

#### `file.deleted`
Emitted when a file is removed.

```typescript
{
  id: string;
  name: string;
  path: string;
}
```

#### `file.shared`
Emitted when a file is shared.

```typescript
{
  id: string;
  name: string;
  path: string;
  sharedWith: string[];
  permissions: 'view' | 'edit';
}
```

### Chat Events

#### `chat.message.sent`
Emitted when a message is sent.

```typescript
{
  id: string;
  channelId: string;
  content: string;
  senderId: string;
  senderName: string;
  timestamp: string;
}
```

#### `chat.message.mention`
Emitted when a user is mentioned.

```typescript
{
  id: string;
  channelId: string;
  content: string;
  mentionedUserId: string;
  senderId: string;
  senderName: string;
}
```

### Window Events

#### `window.opened`
Emitted when an app window is opened.

```typescript
{
  windowId: string;
  appId: string;
  title: string;
  timestamp: string;
}
```

#### `window.closed`
Emitted when an app window is closed.

```typescript
{
  windowId: string;
  appId: string;
  title: string;
  timestamp: string;
}
```

#### `window.focused`
Emitted when a window gains focus.

```typescript
{
  windowId: string;
  appId: string;
  title: string;
  timestamp: string;
}
```

### Automation Events

#### `workflow.triggered`
Emitted when an automation workflow starts.

```typescript
{
  workflowId: string;
  workflowName: string;
  triggeredBy: string;
  timestamp: string;
}
```

#### `workflow.completed`
Emitted when a workflow finishes.

```typescript
{
  workflowId: string;
  workflowName: string;
  executionTime: number;
  success: boolean;
  error?: string;
}
```

## API Reference

### Core Event Bus

#### `appEvents.emit(eventName, payload)`
Emit an event to all subscribers.

```typescript
appEvents.emit('contact.created', {
  id: '123',
  name: 'John Doe',
  email: 'john@example.com'
});
```

#### `appEvents.on(eventName, handler)`
Subscribe to an event. Returns unsubscribe function.

```typescript
const unsubscribe = appEvents.on('contact.created', (contact) => {
  console.log('Contact:', contact.name);
});

// Later...
unsubscribe();
```

#### `appEvents.once(eventName, handler)`
Subscribe to an event for one-time execution.

```typescript
appEvents.once('contact.created', (contact) => {
  console.log('First contact!');
});
```

#### `appEvents.off(eventName, handler)`
Manually unsubscribe from an event.

```typescript
const handler = (contact) => console.log(contact);
appEvents.on('contact.created', handler);

// Later...
appEvents.off('contact.created', handler);
```

#### `appEvents.onAny(handler)`
Subscribe to all events (wildcard).

```typescript
const unsubscribe = appEvents.onAny((eventName, payload) => {
  console.log(`Event: ${eventName}`, payload);
});
```

#### `appEvents.clear(eventName?)`
Remove all listeners for an event (or all events).

```typescript
appEvents.clear('contact.created'); // Clear one event
appEvents.clear(); // Clear all events
```

### React Hooks

#### `useEventBus(eventName, handler, deps?)`
Subscribe to an event in a React component. Auto-cleanup on unmount.

```tsx
function MyComponent() {
  useEventBus('task.completed', (task) => {
    toast.success(`Completed: ${task.title}`);
  });

  return <div>...</div>;
}
```

#### `useEventBusOnce(eventName, handler, deps?)`
Subscribe to an event once.

```tsx
function WelcomeDialog() {
  useEventBusOnce('contact.created', (contact) => {
    showWelcomeMessage(contact.name);
  });

  return <div>...</div>;
}
```

#### `useEventBusAll(handler, deps?)`
Subscribe to all events.

```tsx
function EventLogger() {
  useEventBusAll((eventName, payload) => {
    logEvent(eventName, payload);
  });

  return <div>...</div>;
}
```

#### `useEventBusEmit(eventName)`
Get a memoized emit function.

```tsx
function ContactForm() {
  const emitContactCreated = useEventBusEmit('contact.created');

  const handleSubmit = (data) => {
    // Save contact...
    emitContactCreated({
      id: data.id,
      name: data.name,
      email: data.email
    });
  };

  return <form onSubmit={handleSubmit}>...</form>;
}
```

#### `useEventBusMultiple(subscriptions)`
Subscribe to multiple events at once.

```tsx
function Dashboard() {
  useEventBusMultiple({
    'contact.created': (contact) => {
      console.log('Contact:', contact.name);
    },
    'task.completed': (task) => {
      console.log('Task:', task.title);
    },
    'note.created': (note) => {
      console.log('Note:', note.title);
    }
  });

  return <div>...</div>;
}
```

## Best Practices

### 1. Always Clean Up Subscriptions

```typescript
// ✅ Good - using returned unsubscribe function
useEffect(() => {
  const unsubscribe = appEvents.on('contact.created', handler);
  return unsubscribe; // Cleanup
}, []);

// ✅ Better - use React hooks (auto-cleanup)
useEventBus('contact.created', handler);

// ❌ Bad - memory leak
useEffect(() => {
  appEvents.on('contact.created', handler);
  // No cleanup!
}, []);
```

### 2. Use Type-Safe Event Names

```typescript
// ✅ Good - autocomplete and type checking
appEvents.emit('contact.created', { ... });

// ❌ Bad - typo, runtime error
appEvents.emit('contacct.created', { ... });
```

### 3. Keep Event Payloads Minimal

```typescript
// ✅ Good - only essential data
appEvents.emit('contact.created', {
  id: contact.id,
  name: contact.name,
  email: contact.email
});

// ❌ Bad - sending entire object with relations
appEvents.emit('contact.created', {
  ...contact,
  notes: [...allNotes],
  tasks: [...allTasks],
  // Huge payload!
});
```

### 4. Handle Errors in Event Handlers

```typescript
// ✅ Good - errors are caught
appEvents.on('task.completed', async (task) => {
  try {
    await sendNotification(task);
  } catch (error) {
    console.error('Failed to send notification:', error);
  }
});

// ❌ Bad - uncaught errors
appEvents.on('task.completed', async (task) => {
  await sendNotification(task); // Might throw!
});
```

### 5. Use Descriptive Event Names

```typescript
// ✅ Good - clear and specific
appEvents.emit('calendar.event.starting', { ... });

// ❌ Bad - vague
appEvents.emit('event', { ... });
```

## Integration Examples

### Contacts → Tasks Integration

```tsx
// In Tasks app
function TasksApp() {
  useEventBus('contact.created', (contact) => {
    // Auto-create follow-up task
    createTask({
      title: `Follow up with ${contact.name}`,
      description: `New contact: ${contact.email}`,
      priority: 'medium'
    });
  });
}
```

### Calendar → Tasks Integration

```tsx
// In Tasks app
function TasksApp() {
  useEventBus('calendar.event.starting', (event) => {
    if (event.minutesUntilStart <= 15) {
      showNotification(`Meeting "${event.title}" starts soon!`);
    }
  });
}
```

### Notes → Tasks Integration

```tsx
// In Tasks app
function TasksApp() {
  useEventBus('note.created', (note) => {
    if (note.title.toLowerCase().includes('todo')) {
      showDialog({
        title: 'Create tasks from note?',
        message: `Found TODO items in "${note.title}"`,
        onConfirm: () => extractTasksFromNote(note)
      });
    }
  });
}
```

### Automation → Everything

```tsx
// In Automation app
function AutomationStudio() {
  const [eventLog, setEventLog] = useState([]);

  // Listen to ALL events
  useEventBusAll((eventName, payload) => {
    setEventLog(prev => [...prev, { eventName, payload, time: Date.now() }]);

    // Check if any workflows should trigger
    checkWorkflowTriggers(eventName, payload);
  });

  return (
    <div>
      <h2>Event Log</h2>
      {eventLog.map((event, i) => (
        <div key={i}>{event.eventName}</div>
      ))}
    </div>
  );
}
```

## Debugging

### Enable Debug Mode

```typescript
import { AppEventBus } from '@/lib/events/app-event-bus';

const appEvents = new AppEventBus({
  debug: true, // Log all events to console
  enableHistory: true, // Track event history
  historyLimit: 200, // Keep last 200 events
});
```

### View Event History

```typescript
// Get all events
const history = appEvents.getHistory();

// Get specific event history
const contactEvents = appEvents.getHistory('contact.created', 50);

console.log(history);
```

### Get Diagnostics

```typescript
const diagnostics = appEvents.getDiagnostics();
console.log(diagnostics);
// {
//   totalListeners: 15,
//   wildcardListeners: 2,
//   eventCount: 8,
//   historySize: 100,
//   events: [
//     { name: 'contact.created', listeners: 5 },
//     { name: 'task.completed', listeners: 3 },
//     ...
//   ]
// }
```

### React Hook for Diagnostics

```tsx
import { useEventBusDiagnostics } from '@/lib/events';

function EventBusDebugPanel() {
  const diagnostics = useEventBusDiagnostics();

  return (
    <div>
      <h3>Event Bus Status</h3>
      <p>Total Listeners: {diagnostics.totalListeners}</p>
      <p>Wildcard Listeners: {diagnostics.wildcardListeners}</p>
      <p>Active Events: {diagnostics.eventCount}</p>

      <h4>Events:</h4>
      {diagnostics.events.map(event => (
        <div key={event.name}>
          {event.name}: {event.listeners} listeners
        </div>
      ))}
    </div>
  );
}
```

## Performance Considerations

- The event bus is optimized for many listeners (tested with 1000+ listeners)
- Events are synchronous - handlers execute immediately
- For heavy operations, use async handlers with error handling
- Wildcard listeners add minimal overhead
- Event history is disabled by default in production
- Memory leaks are prevented through automatic cleanup

## Adding New Events

To add a new event type:

1. Add the payload interface to `types.ts`:
```typescript
export interface MyCustomPayload {
  id: string;
  data: string;
}
```

2. Add to the `EventPayloadMap`:
```typescript
export interface EventPayloadMap {
  // ... existing events
  'my.custom.event': MyCustomPayload;
}
```

3. Use it anywhere:
```typescript
appEvents.emit('my.custom.event', {
  id: '123',
  data: 'Hello'
});

appEvents.on('my.custom.event', (payload) => {
  console.log(payload.data); // Type-safe!
});
```

## License

Part of LegacyAI OS - See project LICENSE
