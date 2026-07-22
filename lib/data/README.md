# Data Layer - Repository Pattern

The data layer provides a standardized interface for database access across all LegacyAI OS applications. It implements the **Repository Pattern** with a generic interface and Supabase-specific implementation.

## Architecture

```
┌─────────────────────────────────────────────────┐
│              Application Layer                   │
│  (Notes App, Contacts App, Tasks App, etc.)     │
└─────────────────┬───────────────────────────────┘
                  │
                  ├─ uses
                  ↓
┌─────────────────────────────────────────────────┐
│           Repository Layer                       │
│  (NotesRepository, ContactsRepository, etc.)     │
└─────────────────┬───────────────────────────────┘
                  │
                  ├─ extends
                  ↓
┌─────────────────────────────────────────────────┐
│          SupabaseRepository<T>                   │
│  (Generic Supabase implementation)               │
└─────────────────┬───────────────────────────────┘
                  │
                  ├─ implements
                  ↓
┌─────────────────────────────────────────────────┐
│           Repository<T> Interface                │
│  (Generic CRUD operations)                       │
└─────────────────┬───────────────────────────────┘
                  │
                  ├─ uses
                  ↓
┌─────────────────────────────────────────────────┐
│             Supabase Client                      │
│  (Database connection)                           │
└─────────────────────────────────────────────────┘
```

## Core Components

### 1. Repository Interface (`/lib/data/repository.ts`)

Defines the standard CRUD operations that all repositories must implement:

```typescript
interface Repository<T> {
  // Read operations
  find(id: string): Promise<T | null>
  findAll(filter?: Filter<T>): Promise<T[]>
  findOne(filter: Filter<T>): Promise<T | null>
  findPaginated(filter?: Filter<T>): Promise<PaginatedResult<T>>
  count(filter?: Filter<T>): Promise<number>
  exists(id: string): Promise<boolean>

  // Write operations
  create(data: Partial<T>): Promise<T>
  update(id: string, data: Partial<T>): Promise<T>
  delete(id: string): Promise<void>
  upsert(data: Partial<T> & { id?: string }): Promise<T>

  // Real-time
  subscribe(callback: SubscriptionCallback<T>, filter?: Filter<T>): Unsubscribe

  // Batch operations
  createMany(records: Array<Partial<T>>): Promise<BatchResult<T>>
  updateMany(updates: Array<{ id: string; data: Partial<T> }>): Promise<BatchResult<T>>
  deleteMany(ids: string[]): Promise<void>

  // Transactions
  transaction<R>(callback: TransactionCallback<R>): Promise<R>
}
```

### 2. Supabase Implementation (`/lib/data/supabase-repository.ts`)

Implements the Repository interface for Supabase with:
- Automatic RLS policy enforcement
- Advanced filtering with operators
- Full-text search support
- Real-time subscriptions via Supabase Realtime
- Pagination with metadata
- Batch operations

### 3. Types (`/lib/data/types.ts`)

Comprehensive type definitions for:
- Filter conditions and operators
- Pagination metadata
- Change events (real-time)
- Query options
- Custom errors (RepositoryError, ValidationError, NotFoundError, PermissionError)

### 4. Query Builder Utilities (`/lib/data/utils.ts`)

Helper functions and fluent API for building complex queries:

```typescript
// Fluent API
const filter = query<Note>()
  .whereEquals('status', 'active')
  .whereArrayContains('tags', ['important'])
  .orderBy('created_at', 'desc')
  .limit(20)
  .build();

// Pre-built filters
const activeNotes = await notesRepository.findAll(filters.active());
const favorites = await notesRepository.findAll(filters.favorites());
const recent = await notesRepository.findAll(filters.recent(7));

// Combine filters
const combined = combineFilters(
  filters.active(),
  filters.favorites(),
  { orderBy: { field: 'updated_at', direction: 'desc' } }
);
```

## Usage Examples

### Basic CRUD Operations

```typescript
import { notesRepository } from '@/lib/repositories/notes.repository';

// Create
const note = await notesRepository.create({
  title: 'My Note',
  content: { type: 'doc', content: [] },
  content_text: '',
  tags: ['personal'],
  is_favorite: false,
});

// Read
const foundNote = await notesRepository.find(note.id);
const allNotes = await notesRepository.findAll();

// Update
const updated = await notesRepository.update(note.id, {
  title: 'Updated Title',
});

// Delete
await notesRepository.delete(note.id);
```

### Advanced Filtering

```typescript
import { query } from '@/lib/data';

// Find notes with specific tags, created in last 7 days, sorted by date
const recentTaggedNotes = await notesRepository.findAll(
  query<Note>()
    .whereArrayContains('tags', ['work', 'important'])
    .whereGreaterThanOrEqual('created_at', sevenDaysAgo)
    .orderBy('created_at', 'desc')
    .limit(10)
    .build()
);

// Search notes by text
const searchResults = await notesRepository.searchNotes('project planning');

// Find favorites in a specific folder
const folderFavorites = await notesRepository.findAll(
  combineFilters(
    { where: { folder_id: 'folder-123' } },
    filters.favorites()
  )
);
```

### Pagination

```typescript
import { pagination } from '@/lib/data';

// Get first page (20 items)
const page1 = await notesRepository.findPaginated(
  query<Note>()
    .orderBy('updated_at', 'desc')
    .paginate(1, 20)
    .build()
);

console.log(page1.meta);
// {
//   total: 156,
//   limit: 20,
//   offset: 0,
//   page: 1,
//   totalPages: 8,
//   hasMore: true,
//   hasPrev: false
// }

// Get next page
const page2 = await notesRepository.findPaginated(
  pagination.nextPage(page1.meta)
);
```

### Real-time Subscriptions

```typescript
// Subscribe to all changes
const unsubscribe = notesRepository.subscribe((event) => {
  if (event.type === 'INSERT') {
    console.log('New note created:', event.record);
  } else if (event.type === 'UPDATE') {
    console.log('Note updated:', event.record);
    console.log('Old value:', event.old);
  } else if (event.type === 'DELETE') {
    console.log('Note deleted:', event.record.id);
  }
});

// Subscribe with filter (only favorites)
const unsubscribeFavorites = notesRepository.subscribe(
  (event) => {
    console.log('Favorite note changed:', event);
  },
  filters.favorites()
);

// Cleanup
unsubscribe();
```

### Batch Operations

```typescript
// Create multiple notes at once
const newNotes = [
  { title: 'Note 1', content: {}, content_text: '', tags: [] },
  { title: 'Note 2', content: {}, content_text: '', tags: [] },
  { title: 'Note 3', content: {}, content_text: '', tags: [] },
];

const result = await notesRepository.createMany(newNotes);
console.log(`Created: ${result.success.length}`);
console.log(`Errors: ${result.errors.length}`);

// Update multiple notes
await notesRepository.updateMany([
  { id: 'note-1', data: { is_favorite: true } },
  { id: 'note-2', data: { is_favorite: true } },
]);

// Delete multiple notes
await notesRepository.deleteMany(['note-1', 'note-2', 'note-3']);
```

### Custom Repository Methods

Each repository can add domain-specific methods:

```typescript
// Notes Repository
await notesRepository.toggleFavorite(noteId);
await notesRepository.addTag(noteId, 'important');
await notesRepository.moveToFolder(noteId, folderId);
const tags = await notesRepository.getAllTags();

// Contacts Repository
await contactsRepository.addToGroup(contactId, 'Friends');
const duplicates = await contactsRepository.findPotentialDuplicates();
const vcard = contactsRepository.exportToVCard(contacts);

// Tasks Repository
await tasksRepository.toggleStatus(taskId);
await tasksRepository.reorder(['task-1', 'task-2', 'task-3']);
const overdue = await tasksRepository.findOverdue();
const stats = await tasksRepository.getStatistics();
```

## Error Handling

The repository layer provides custom error types:

```typescript
import { RepositoryError, NotFoundError, ValidationError } from '@/lib/data';

try {
  const note = await notesRepository.find('invalid-id');
} catch (error) {
  if (error instanceof NotFoundError) {
    console.log('Record not found');
  } else if (error instanceof ValidationError) {
    console.log('Validation failed:', error.details);
  } else if (error instanceof RepositoryError) {
    console.log('Database error:', error.code, error.message);
  }
}
```

## Available Repositories

### Notes Repository
- **File**: `/lib/repositories/notes.repository.ts`
- **Tables**: `notes`, `notes_folders`
- **Features**: Tags, favorites, folders, search, AI summaries

### Contacts Repository
- **File**: `/lib/repositories/contacts.repository.ts`
- **Table**: `contacts`
- **Features**: Groups, vCard import/export, duplicate detection, search

### Tasks Repository
- **File**: `/lib/repositories/tasks.repository.ts`
- **Table**: `tasks`
- **Features**: Subtasks, projects, priorities, due dates, overdue detection

## Creating a New Repository

### 1. Define the interface

```typescript
export interface MyRecord {
  id: string;
  user_id: string;
  name: string;
  created_at: string;
  updated_at: string;
}
```

### 2. Create the repository class

```typescript
import { SupabaseRepository } from '@/lib/data/supabase-repository';
import { getSupabaseClient } from '@/lib/data/client';

export class MyRepository extends SupabaseRepository<MyRecord> {
  constructor() {
    super('my_table', getSupabaseClient());
  }

  // Add custom methods
  async findByName(name: string): Promise<MyRecord[]> {
    return this.findAll(
      query<MyRecord>()
        .whereILike('name', `%${name}%`)
        .build()
    );
  }
}

// Export singleton
export const myRepository = new MyRepository();
```

### 3. Use in your app

```typescript
import { myRepository } from '@/lib/repositories/my.repository';

const records = await myRepository.findAll();
const record = await myRepository.find('id');
await myRepository.create({ name: 'Test' });
```

## Filter Operators

Available operators in `FilterCondition`:

- `eq` - Equal to
- `neq` - Not equal to
- `gt` - Greater than
- `gte` - Greater than or equal to
- `lt` - Less than
- `lte` - Less than or equal to
- `like` - Pattern matching (case-sensitive)
- `ilike` - Pattern matching (case-insensitive)
- `in` - In array
- `is` - Is null/not null
- `contains` - Array contains
- `containedBy` - Array contained by
- `overlap` - Arrays overlap

## Benefits of Repository Pattern

1. **Separation of Concerns**: Business logic separated from data access
2. **Type Safety**: Full TypeScript support with generics
3. **Consistency**: All apps use the same data access patterns
4. **Testability**: Easy to mock repositories for testing
5. **Maintainability**: Changes to data layer don't affect apps
6. **Flexibility**: Can swap Supabase for another database
7. **Real-time**: Built-in real-time subscription support
8. **Performance**: Optimized batch operations
9. **Error Handling**: Consistent error types and handling
10. **Query Building**: Fluent API for complex queries

## Migration from Direct Supabase

### Before (Direct Supabase)

```typescript
const { data, error } = await supabase
  .from('notes')
  .select('*')
  .eq('is_favorite', true)
  .order('updated_at', { ascending: false });

if (error) throw error;
setNotes(data);
```

### After (Repository Pattern)

```typescript
const notes = await notesRepository.findAll(filters.favorites());
setNotes(notes);
```

## Performance Considerations

1. **Batch Operations**: Use `createMany`, `updateMany` for better performance
2. **Pagination**: Always paginate large result sets
3. **Selective Fields**: Use `select()` to fetch only needed columns
4. **Indexes**: Ensure database has indexes on filtered columns
5. **Caching**: Repository results can be cached at app level
6. **Subscriptions**: Clean up subscriptions to avoid memory leaks

## Best Practices

1. **Always use repositories** instead of direct Supabase calls
2. **Add domain-specific methods** to repositories for common operations
3. **Use query builder** for complex filters
4. **Handle errors properly** with custom error types
5. **Clean up subscriptions** in useEffect cleanup functions
6. **Use batch operations** for multiple records
7. **Paginate large datasets** to avoid performance issues
8. **Add JSDoc comments** to custom repository methods
9. **Test repositories** independently from UI
10. **Export singleton instances** for easy importing

## Future Enhancements

- Transaction support across multiple tables
- Optimistic updates with rollback
- Query result caching
- Offline support with sync
- Query performance monitoring
- Automatic retry on failure
- Connection pooling
- Read replicas support
- Multi-tenant isolation
- Audit logging

## Resources

- [Supabase Docs](https://supabase.com/docs)
- [Repository Pattern](https://martinfowler.com/eaaCatalog/repository.html)
- [TypeScript Generics](https://www.typescriptlang.org/docs/handbook/2/generics.html)
