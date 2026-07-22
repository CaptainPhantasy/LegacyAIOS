/**
 * Data Layer Entry Point
 *
 * Exports all data layer components for easy importing.
 *
 * Fixed 2025-09-30: Changed BaseRepository to type-only export for isolatedModules
 */

// Core repository
export type { Repository } from './repository';
export { BaseRepository } from './repository';
export { SupabaseRepository } from './supabase-repository';

// Types
export type {
  BaseRecord,
  Filter,
  FilterOperator,
  FilterCondition,
  PaginatedResult,
  PaginationMeta,
  ChangeEvent,
  ChangeType,
  SubscriptionCallback,
  Unsubscribe,
  BatchResult,
  TransactionCallback,
  DateRange,
  QueryOptions,
} from './types';

export {
  RepositoryError,
  ValidationError,
  NotFoundError,
  PermissionError,
} from './types';

// Utilities
export {
  QueryBuilder,
  query,
  filters,
  combineFilters,
  pagination,
  sorting,
} from './utils';

// Client
export {
  getSupabaseClient,
  createSupabaseClient,
  resetSupabaseClient,
} from './client';
