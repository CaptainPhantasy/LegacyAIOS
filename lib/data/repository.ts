/**
 * Generic Repository Interface
 *
 * Provides a standardized interface for data access across all apps.
 * Implementations can use Supabase, localStorage, or any other data source.
 */

import {
  Filter,
  PaginatedResult,
  SubscriptionCallback,
  Unsubscribe,
  BatchResult,
  TransactionCallback,
  QueryOptions,
} from './types';

/**
 * Generic Repository interface for CRUD operations
 *
 * @template T The record type
 */
export interface Repository<T> {
  /**
   * Find a single record by ID
   *
   * @param id Record ID
   * @returns Promise resolving to the record or null if not found
   */
  find(id: string): Promise<T | null>;

  /**
   * Find all records matching the filter
   *
   * @param filter Optional filter criteria
   * @returns Promise resolving to array of records
   */
  findAll(filter?: Filter<T>): Promise<T[]>;

  /**
   * Find one record matching the filter
   *
   * @param filter Filter criteria
   * @returns Promise resolving to the record or null if not found
   */
  findOne(filter: Filter<T>): Promise<T | null>;

  /**
   * Find records with pagination
   *
   * @param filter Optional filter criteria
   * @returns Promise resolving to paginated result
   */
  findPaginated(filter?: Filter<T>): Promise<PaginatedResult<T>>;

  /**
   * Count records matching the filter
   *
   * @param filter Optional filter criteria
   * @returns Promise resolving to count
   */
  count(filter?: Filter<T>): Promise<number>;

  /**
   * Check if a record exists
   *
   * @param id Record ID
   * @returns Promise resolving to boolean
   */
  exists(id: string): Promise<boolean>;

  /**
   * Create a new record
   *
   * @param data Record data (without id, created_at, updated_at)
   * @returns Promise resolving to the created record
   */
  create(data: Partial<T>): Promise<T>;

  /**
   * Update an existing record
   *
   * @param id Record ID
   * @param data Partial record data to update
   * @returns Promise resolving to the updated record
   */
  update(id: string, data: Partial<T>): Promise<T>;

  /**
   * Delete a record
   *
   * @param id Record ID
   * @returns Promise resolving when deleted
   */
  delete(id: string): Promise<void>;

  /**
   * Upsert (insert or update) a record
   *
   * @param data Record data (with or without id)
   * @returns Promise resolving to the upserted record
   */
  upsert(data: Partial<T> & { id?: string }): Promise<T>;

  /**
   * Subscribe to real-time changes
   *
   * @param callback Callback function called on each change
   * @param filter Optional filter to limit subscribed changes
   * @returns Unsubscribe function
   */
  subscribe(callback: SubscriptionCallback<T>, filter?: Filter<T>): Unsubscribe;

  /**
   * Batch create multiple records
   *
   * @param records Array of record data
   * @returns Promise resolving to batch result
   */
  createMany(records: Array<Partial<T>>): Promise<BatchResult<T>>;

  /**
   * Batch update multiple records
   *
   * @param updates Array of {id, data} pairs
   * @returns Promise resolving to batch result
   */
  updateMany(updates: Array<{ id: string; data: Partial<T> }>): Promise<BatchResult<T>>;

  /**
   * Batch delete multiple records
   *
   * @param ids Array of record IDs
   * @returns Promise resolving when all deleted
   */
  deleteMany(ids: string[]): Promise<void>;

  /**
   * Execute operations in a transaction
   * Note: Transaction support depends on the underlying data source
   *
   * @param callback Transaction callback
   * @returns Promise resolving to callback result
   */
  transaction<R>(callback: TransactionCallback<R>): Promise<R>;

  /**
   * Soft delete a record (if supported)
   *
   * @param id Record ID
   * @returns Promise resolving when soft deleted
   */
  softDelete?(id: string): Promise<void>;

  /**
   * Restore a soft-deleted record (if supported)
   *
   * @param id Record ID
   * @returns Promise resolving when restored
   */
  restore?(id: string): Promise<void>;

  /**
   * Execute a raw query (implementation-specific)
   *
   * @param query Query string or object
   * @param params Optional query parameters
   * @returns Promise resolving to query result
   */
  raw?<R = any>(query: any, params?: any): Promise<R>;
}

/**
 * Base repository class with common functionality
 *
 * Implementations should extend this class and implement the required methods
 */
export abstract class BaseRepository<T> implements Repository<T> {
  constructor(protected readonly tableName: string) {}

  abstract find(id: string): Promise<T | null>;
  abstract findAll(filter?: Filter<T>): Promise<T[]>;
  abstract findOne(filter: Filter<T>): Promise<T | null>;
  abstract findPaginated(filter?: Filter<T>): Promise<PaginatedResult<T>>;
  abstract count(filter?: Filter<T>): Promise<number>;
  abstract create(data: Partial<T>): Promise<T>;
  abstract update(id: string, data: Partial<T>): Promise<T>;
  abstract delete(id: string): Promise<void>;
  abstract subscribe(callback: SubscriptionCallback<T>, filter?: Filter<T>): Unsubscribe;

  async exists(id: string): Promise<boolean> {
    const record = await this.find(id);
    return record !== null;
  }

  async upsert(data: Partial<T> & { id?: string }): Promise<T> {
    if (data.id && (await this.exists(data.id))) {
      return this.update(data.id, data);
    } else {
      return this.create(data);
    }
  }

  async createMany(records: Array<Partial<T>>): Promise<BatchResult<T>> {
    const success: T[] = [];
    const errors: Array<{ index: number; error: Error }> = [];

    for (let i = 0; i < records.length; i++) {
      try {
        const created = await this.create(records[i]);
        success.push(created);
      } catch (error) {
        errors.push({ index: i, error: error as Error });
      }
    }

    return { success, errors };
  }

  async updateMany(updates: Array<{ id: string; data: Partial<T> }>): Promise<BatchResult<T>> {
    const success: T[] = [];
    const errors: Array<{ index: number; error: Error }> = [];

    for (let i = 0; i < updates.length; i++) {
      try {
        const updated = await this.update(updates[i].id, updates[i].data);
        success.push(updated);
      } catch (error) {
        errors.push({ index: i, error: error as Error });
      }
    }

    return { success, errors };
  }

  async deleteMany(ids: string[]): Promise<void> {
    await Promise.all(ids.map((id) => this.delete(id)));
  }

  async transaction<R>(callback: TransactionCallback<R>): Promise<R> {
    // Default implementation: no transaction support
    // Implementations can override this for proper transaction handling
    return callback();
  }
}
