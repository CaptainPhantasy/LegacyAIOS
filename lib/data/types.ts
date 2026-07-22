/**
 * Data Layer Types
 *
 * Type definitions for the Repository pattern, filters, queries, and pagination.
 */

/**
 * Base type for database records with common fields
 */
export interface BaseRecord {
  id: string;
  created_at: string;
  updated_at?: string;
}

/**
 * Comparison operators for filtering
 */
export type FilterOperator =
  | 'eq'      // Equal to
  | 'neq'     // Not equal to
  | 'gt'      // Greater than
  | 'gte'     // Greater than or equal to
  | 'lt'      // Less than
  | 'lte'     // Less than or equal to
  | 'like'    // Pattern matching (case-sensitive)
  | 'ilike'   // Pattern matching (case-insensitive)
  | 'in'      // In array
  | 'is'      // Is null/not null
  | 'contains' // Array contains
  | 'containedBy' // Array contained by
  | 'overlap' // Arrays overlap
  ;

/**
 * Filter condition for a single field
 */
export interface FilterCondition<T = any> {
  operator: FilterOperator;
  value: T;
}

/**
 * Filter options for querying records
 */
export interface Filter<T = any> {
  /** Field-level filters (AND condition) */
  where?: {
    [K in keyof T]?: T[K] | FilterCondition<T[K]>;
  };

  /** OR conditions - array of filter objects */
  or?: Array<{
    [K in keyof T]?: T[K] | FilterCondition<T[K]>;
  }>;

  /** Text search (full-text search if supported) */
  search?: {
    field: keyof T;
    query: string;
  };

  /** Sort order */
  orderBy?: {
    field: keyof T;
    direction: 'asc' | 'desc';
  } | Array<{
    field: keyof T;
    direction: 'asc' | 'desc';
  }>;

  /** Limit number of records */
  limit?: number;

  /** Offset for pagination */
  offset?: number;

  /** Select specific columns (defaults to all) */
  select?: string | Array<keyof T>;
}

/**
 * Pagination metadata
 */
export interface PaginationMeta {
  /** Total number of records matching the filter */
  total: number;

  /** Number of records per page */
  limit: number;

  /** Current offset */
  offset: number;

  /** Current page number (1-indexed) */
  page: number;

  /** Total number of pages */
  totalPages: number;

  /** Has more records after current page */
  hasMore: boolean;

  /** Has previous page */
  hasPrev: boolean;
}

/**
 * Paginated result set
 */
export interface PaginatedResult<T> {
  data: T[];
  meta: PaginationMeta;
}

/**
 * Real-time change event types
 */
export type ChangeType = 'INSERT' | 'UPDATE' | 'DELETE';

/**
 * Real-time change event
 */
export interface ChangeEvent<T> {
  type: ChangeType;
  record: T;
  old?: T; // For UPDATE and DELETE events
}

/**
 * Subscription callback
 */
export type SubscriptionCallback<T> = (event: ChangeEvent<T>) => void;

/**
 * Unsubscribe function
 */
export type Unsubscribe = () => void;

/**
 * Batch operation result
 */
export interface BatchResult<T> {
  success: T[];
  errors: Array<{
    index: number;
    error: Error;
  }>;
}

/**
 * Transaction callback
 */
export type TransactionCallback<T> = () => Promise<T>;

/**
 * Common date range filters
 */
export interface DateRange {
  from?: Date | string;
  to?: Date | string;
}

/**
 * Query builder options
 */
export interface QueryOptions<T> {
  /** Include soft-deleted records (if supported) */
  includeDeleted?: boolean;

  /** Include related records (foreign keys) */
  include?: Array<keyof T>;

  /** Count total records (useful for pagination) */
  count?: boolean;

  /** Use single record mode (returns T instead of T[]) */
  single?: boolean;

  /** Throw error if no records found */
  throwOnEmpty?: boolean;
}

/**
 * Repository error
 */
export class RepositoryError extends Error {
  constructor(
    message: string,
    public code?: string,
    public details?: any
  ) {
    super(message);
    this.name = 'RepositoryError';
  }
}

/**
 * Validation error
 */
export class ValidationError extends RepositoryError {
  constructor(message: string, details?: any) {
    super(message, 'VALIDATION_ERROR', details);
    this.name = 'ValidationError';
  }
}

/**
 * Not found error
 */
export class NotFoundError extends RepositoryError {
  constructor(message: string = 'Record not found') {
    super(message, 'NOT_FOUND');
    this.name = 'NotFoundError';
  }
}

/**
 * Permission error
 */
export class PermissionError extends RepositoryError {
  constructor(message: string = 'Permission denied') {
    super(message, 'PERMISSION_DENIED');
    this.name = 'PermissionError';
  }
}
