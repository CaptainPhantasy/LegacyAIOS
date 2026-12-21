/**
 * DataStore Tool - MCP Tool for Supabase Data Access
 *
 * Last updated: 2025-09-30
 * Agent: Phase2-MCPToolsAgent-DataStore
 *
 * Purpose: Provides access to Supabase data collections (notes, tasks, contacts, calendar, chat).
 * Supports query, create, update, and delete operations with RLS enforcement and input validation.
 *
 * Integration: Uses Supabase client with Row Level Security (RLS) for secure data access.
 * Requires approval for create, update, and delete operations to prevent unintended data modifications.
 */

import { getSupabaseClient } from '@/lib/data/client';
import type { MCPTool, JSONSchema } from '@/lib/agents/types';
import { SupabaseClient } from '@supabase/supabase-js';

/**
 * Supported collections in the datastore
 */
export type DataStoreCollection = 'notes' | 'tasks' | 'contacts' | 'calendar' | 'chat';

/**
 * Supported operations
 */
export type DataStoreOperation = 'query' | 'create' | 'update' | 'delete';

/**
 * Input schema for datastore tool
 */
const dataStoreInputSchema: JSONSchema = {
  type: 'object',
  properties: {
    collection: {
      type: 'string',
      enum: ['notes', 'tasks', 'contacts', 'calendar', 'chat'],
      description: 'The data collection to access (notes, tasks, contacts, calendar, or chat)',
    },
    operation: {
      type: 'string',
      enum: ['query', 'create', 'update', 'delete'],
      description: 'The operation to perform (query, create, update, or delete)',
    },
    filter: {
      type: 'object',
      description: 'Filter criteria for query operations',
      properties: {
        id: {
          type: 'string',
          description: 'Filter by ID',
        },
        limit: {
          type: 'number',
          description: 'Maximum number of records to return',
          minimum: 1,
          maximum: 100,
        },
        offset: {
          type: 'number',
          description: 'Number of records to skip',
          minimum: 0,
        },
        orderBy: {
          type: 'object',
          description: 'Sort order for results',
          properties: {
            field: { type: 'string' },
            direction: {
              type: 'string',
              enum: ['asc', 'desc'],
            },
          },
          required: ['field'],
        },
        where: {
          type: 'object',
          description: 'Additional filter conditions',
          additionalProperties: true,
        },
      },
      additionalProperties: false,
    },
    data: {
      type: 'object',
      description: 'Data to create or update',
      additionalProperties: true,
    },
    id: {
      type: 'string',
      description: 'Record ID for update or delete operations',
    },
  },
  required: ['collection', 'operation'],
  additionalProperties: false,
};

/**
 * Collection table mapping
 */
const COLLECTION_TABLE_MAP: Record<DataStoreCollection, string> = {
  notes: 'notes',
  tasks: 'tasks',
  contacts: 'contacts',
  calendar: 'calendar_events',
  chat: 'ai_conversations',
};

/**
 * Validate input against schema and business rules
 */
function validateInput(input: any): void {
  if (!input || typeof input !== 'object') {
    throw new Error('Input must be an object');
  }

  // Validate collection
  const validCollections: DataStoreCollection[] = ['notes', 'tasks', 'contacts', 'calendar', 'chat'];
  if (!input.collection || !validCollections.includes(input.collection)) {
    throw new Error(
      `Collection must be one of: ${validCollections.join(', ')}. Got: ${input.collection}`
    );
  }

  // Validate operation
  const validOperations: DataStoreOperation[] = ['query', 'create', 'update', 'delete'];
  if (!input.operation || !validOperations.includes(input.operation)) {
    throw new Error(
      `Operation must be one of: ${validOperations.join(', ')}. Got: ${input.operation}`
    );
  }

  // Operation-specific validation
  switch (input.operation) {
    case 'create':
      if (!input.data || typeof input.data !== 'object' || Object.keys(input.data).length === 0) {
        throw new Error('Create operation requires non-empty data object');
      }
      break;

    case 'update':
      if (!input.id || typeof input.id !== 'string') {
        throw new Error('Update operation requires id as a string');
      }
      if (!input.data || typeof input.data !== 'object' || Object.keys(input.data).length === 0) {
        throw new Error('Update operation requires non-empty data object');
      }
      break;

    case 'delete':
      if (!input.id || typeof input.id !== 'string') {
        throw new Error('Delete operation requires id as a string');
      }
      break;

    case 'query':
      // Query is flexible, but validate filter if provided
      if (input.filter) {
        if (typeof input.filter !== 'object') {
          throw new Error('Filter must be an object');
        }
        if (input.filter.limit !== undefined) {
          if (typeof input.filter.limit !== 'number' || input.filter.limit < 1 || input.filter.limit > 100) {
            throw new Error('Limit must be a number between 1 and 100');
          }
        }
        if (input.filter.offset !== undefined) {
          if (typeof input.filter.offset !== 'number' || input.filter.offset < 0) {
            throw new Error('Offset must be a non-negative number');
          }
        }
      }
      break;
  }
}

/**
 * Normalize user input before it is stored.
 *
 * String contents are passed through untouched. Data is sent through the
 * Supabase client, which parameterizes every value, and React escapes at
 * render time, so stripping quote characters bought no protection — it only
 * corrupted stored data ("it's" became "its", quoted text lost its quotes).
 * Object keys are still restricted so callers cannot smuggle prototype keys.
 */
function sanitizeInput(input: any): any {
  if (typeof input === 'string') {
    return input;
  }
  if (Array.isArray(input)) {
    return input.map(sanitizeInput);
  }
  if (input && typeof input === 'object') {
    const sanitized: any = {};
    for (const [key, value] of Object.entries(input)) {
      // Only allow alphanumeric keys and underscores
      if (/^[a-zA-Z0-9_]+$/.test(key)) {
        sanitized[key] = sanitizeInput(value);
      }
    }
    return sanitized;
  }
  return input;
}

/**
 * Perform a query operation
 */
async function performQuery(
  supabase: SupabaseClient,
  collection: DataStoreCollection,
  filter: any = {}
): Promise<any> {
  const tableName = COLLECTION_TABLE_MAP[collection];
  let query = supabase.from(tableName).select('*');

  // Apply ID filter if provided
  if (filter.id) {
    query = query.eq('id', filter.id);
  }

  // Apply additional where conditions
  if (filter.where) {
    for (const [key, value] of Object.entries(filter.where)) {
      query = query.eq(key, value);
    }
  }

  // Apply ordering
  if (filter.orderBy) {
    const { field, direction = 'asc' } = filter.orderBy;
    query = query.order(field, { ascending: direction === 'asc' });
  } else {
    // Default ordering by created_at if available
    query = query.order('created_at', { ascending: false });
  }

  // Apply pagination
  const limit = filter.limit || 20;
  const offset = filter.offset || 0;
  query = query.range(offset, offset + limit - 1);

  const { data, error } = await query;

  if (error) {
    throw new Error(`Query failed: ${error.message}`);
  }

  return {
    success: true,
    operation: 'query',
    collection,
    data: data || [],
    count: data?.length || 0,
    metadata: {
      limit,
      offset,
      hasMore: (data?.length || 0) >= limit,
    },
  };
}

/**
 * Perform a create operation
 */
async function performCreate(
  supabase: SupabaseClient,
  collection: DataStoreCollection,
  data: any
): Promise<any> {
  const tableName = COLLECTION_TABLE_MAP[collection];

  // Sanitize input data
  const sanitizedData = sanitizeInput(data);

  // Row ownership comes from the authenticated session, never from
  // caller-supplied input: a client-chosen userId would set row owner.
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) {
    throw new Error('Create requires a signed-in user');
  }
  sanitizedData.user_id = auth.user.id;

  const { data: created, error } = await supabase
    .from(tableName)
    .insert(sanitizedData)
    .select()
    .single();

  if (error) {
    throw new Error(`Create failed: ${error.message}`);
  }

  return {
    success: true,
    operation: 'create',
    collection,
    data: created,
    metadata: {
      id: created?.id,
      timestamp: new Date().toISOString(),
    },
  };
}

/**
 * Perform an update operation
 */
async function performUpdate(
  supabase: SupabaseClient,
  collection: DataStoreCollection,
  id: string,
  data: any
): Promise<any> {
  const tableName = COLLECTION_TABLE_MAP[collection];

  // Sanitize input data
  const sanitizedData = sanitizeInput(data);

  // Remove id from update data if present
  delete sanitizedData.id;
  delete sanitizedData.user_id; // Prevent user_id modification

  const { data: updated, error } = await supabase
    .from(tableName)
    .update(sanitizedData)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      throw new Error(`Record with id ${id} not found`);
    }
    throw new Error(`Update failed: ${error.message}`);
  }

  return {
    success: true,
    operation: 'update',
    collection,
    data: updated,
    metadata: {
      id: updated?.id,
      timestamp: new Date().toISOString(),
    },
  };
}

/**
 * Perform a delete operation
 */
async function performDelete(
  supabase: SupabaseClient,
  collection: DataStoreCollection,
  id: string
): Promise<any> {
  const tableName = COLLECTION_TABLE_MAP[collection];

  const { error } = await supabase.from(tableName).delete().eq('id', id);

  if (error) {
    throw new Error(`Delete failed: ${error.message}`);
  }

  return {
    success: true,
    operation: 'delete',
    collection,
    metadata: {
      id,
      timestamp: new Date().toISOString(),
    },
  };
}

/**
 * Handler function for datastore tool
 */
async function handleDataStore(input: any): Promise<any> {
  try {
    // Validate input
    validateInput(input);

    const { collection, operation, filter, data, id } = input;

    // Get Supabase client (uses RLS)
    const supabase = getSupabaseClient();

    // Perform operation based on type
    switch (operation) {
      case 'query':
        return await performQuery(supabase, collection, filter);

      case 'create':
        return await performCreate(supabase, collection, data);

      case 'update':
        return await performUpdate(supabase, collection, id, data);

      case 'delete':
        return await performDelete(supabase, collection, id);

      default:
        throw new Error(`Unsupported operation: ${operation}`);
    }
  } catch (error: any) {
    // Handle errors gracefully
    console.error('[DataStoreTool] Error during operation:', error);

    return {
      success: false,
      error: {
        message: error.message || 'DataStore operation failed',
        code: error.code || 'DATASTORE_ERROR',
        details: {
          name: error.name,
          stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
        },
      },
    };
  }
}

/**
 * DataStore Tool Definition
 *
 * Access Supabase data collections with full CRUD operations.
 * All operations respect Row Level Security (RLS) policies.
 *
 * Supported collections:
 * - notes: User notes with rich text content
 * - tasks: Task management (to-do items)
 * - contacts: Contact information
 * - calendar: Calendar events
 * - chat: AI conversation history
 *
 * @example
 * ```typescript
 * // Query notes
 * const result = await dataStoreTool.handler({
 *   collection: "notes",
 *   operation: "query",
 *   filter: { limit: 10, orderBy: { field: "updated_at", direction: "desc" } }
 * });
 *
 * // Create a task
 * const task = await dataStoreTool.handler({
 *   collection: "tasks",
 *   operation: "create",
 *   data: {
 *     title: "Complete project",
 *     description: "Finish the DataStore tool implementation",
 *     priority: "high",
 *     status: "active"
 *   }
 * });
 * // user_id is taken from the signed-in session, not from the caller
 *
 * // Update a contact
 * const updated = await dataStoreTool.handler({
 *   collection: "contacts",
 *   operation: "update",
 *   id: "contact-id",
 *   data: { phone: "+1234567890" }
 * });
 *
 * // Delete a calendar event
 * const deleted = await dataStoreTool.handler({
 *   collection: "calendar",
 *   operation: "delete",
 *   id: "event-id"
 * });
 * ```
 */
export const dataStoreTool: MCPTool = {
  name: 'datastore',
  description:
    'Access and manage Supabase data collections including notes, tasks, contacts, calendar events, ' +
    'and chat conversations. Supports query, create, update, and delete operations. All operations ' +
    'enforce Row Level Security (RLS) to ensure users can only access their own data. Create, update, ' +
    'and delete operations require user approval for safety.',
  inputSchema: dataStoreInputSchema,
  handler: handleDataStore,
  permissions: {
    requiresApproval: true, // Require approval for create/update/delete
    rateLimit: 60, // 60 requests per minute
    timeout: 10000, // 10 seconds
    requiredScopes: ['database:read', 'database:write'],
  },
  version: '1.0.0',
  category: 'database',
  examples: [
    {
      description: 'Query recent notes',
      input: {
        collection: 'notes',
        operation: 'query',
        filter: {
          limit: 10,
          orderBy: { field: 'updated_at', direction: 'desc' },
        },
      },
      output: {
        success: true,
        operation: 'query',
        collection: 'notes',
        data: [
          {
            id: 'note-1',
            title: 'Meeting Notes',
            content: { type: 'doc', content: [] },
            created_at: '2025-09-30T10:00:00Z',
            updated_at: '2025-09-30T10:30:00Z',
          },
        ],
        count: 1,
        metadata: { limit: 10, offset: 0, hasMore: false },
      },
    },
    {
      description: 'Create a new task',
      input: {
        collection: 'tasks',
        operation: 'create',
        data: {
          title: 'Complete DataStore tool',
          description: 'Implement the MCP tool for database access',
          priority: 'high',
          status: 'active',
          due_date: '2025-10-01T12:00:00Z',
        },
      },
      output: {
        success: true,
        operation: 'create',
        collection: 'tasks',
        data: {
          id: 'task-1',
          title: 'Complete DataStore tool',
          description: 'Implement the MCP tool for database access',
          priority: 'high',
          status: 'active',
          user_id: 'user-123',
          created_at: '2025-09-30T12:00:00Z',
        },
        metadata: {
          id: 'task-1',
          timestamp: '2025-09-30T12:00:00Z',
        },
      },
    },
    {
      description: 'Update contact information',
      input: {
        collection: 'contacts',
        operation: 'update',
        id: 'contact-abc',
        data: {
          phone: '+1-555-0123',
          company: 'Anthropic',
        },
      },
      output: {
        success: true,
        operation: 'update',
        collection: 'contacts',
        data: {
          id: 'contact-abc',
          name: 'John Doe',
          email: 'john@example.com',
          phone: '+1-555-0123',
          company: 'Anthropic',
          updated_at: '2025-09-30T12:30:00Z',
        },
        metadata: {
          id: 'contact-abc',
          timestamp: '2025-09-30T12:30:00Z',
        },
      },
    },
    {
      description: 'Delete a calendar event',
      input: {
        collection: 'calendar',
        operation: 'delete',
        id: 'event-xyz',
      },
      output: {
        success: true,
        operation: 'delete',
        collection: 'calendar',
        metadata: {
          id: 'event-xyz',
          timestamp: '2025-09-30T13:00:00Z',
        },
      },
    },
    {
      description: 'Query tasks by status',
      input: {
        collection: 'tasks',
        operation: 'query',
        filter: {
          where: { status: 'active' },
          orderBy: { field: 'priority', direction: 'desc' },
          limit: 5,
        },
      },
      output: {
        success: true,
        operation: 'query',
        collection: 'tasks',
        data: [
          {
            id: 'task-1',
            title: 'High priority task',
            priority: 'high',
            status: 'active',
          },
        ],
        count: 1,
        metadata: { limit: 5, offset: 0, hasMore: false },
      },
    },
    {
      description: 'Query chat conversations',
      input: {
        collection: 'chat',
        operation: 'query',
        filter: {
          limit: 10,
          orderBy: { field: 'updated_at', direction: 'desc' },
        },
      },
      output: {
        success: true,
        operation: 'query',
        collection: 'chat',
        data: [
          {
            id: 'conv-1',
            title: 'Programming Help',
            model: 'anthropic/claude-3.5-sonnet',
            created_at: '2025-09-30T09:00:00Z',
            updated_at: '2025-09-30T11:00:00Z',
          },
        ],
        count: 1,
        metadata: { limit: 10, offset: 0, hasMore: false },
      },
    },
  ],
};

/**
 * Export type for datastore tool input
 */
export interface DataStoreToolInput {
  collection: DataStoreCollection;
  operation: DataStoreOperation;
  filter?: {
    id?: string;
    limit?: number;
    offset?: number;
    orderBy?: {
      field: string;
      direction?: 'asc' | 'desc';
    };
    where?: Record<string, any>;
  };
  data?: Record<string, any>;
  id?: string;
}

/**
 * Export type for datastore tool output
 */
export interface DataStoreToolOutput {
  success: boolean;
  operation?: DataStoreOperation;
  collection?: DataStoreCollection;
  data?: any | any[];
  count?: number;
  metadata?: {
    id?: string;
    timestamp?: string;
    limit?: number;
    offset?: number;
    hasMore?: boolean;
  };
  error?: {
    message: string;
    code: string;
    details?: any;
  };
}
