/**
 * Supabase Repository Implementation
 *
 * Implements the Repository pattern for Supabase database operations.
 * Provides type-safe CRUD operations with automatic RLS enforcement.
 *
 * Fixed 2025-09-30: Added proper type conversions via 'as unknown as' for GenericStringError compatibility
 */

import { SupabaseClient, RealtimeChannel } from '@supabase/supabase-js';
import { BaseRepository } from './repository';
import {
  Filter,
  FilterCondition,
  FilterOperator,
  PaginatedResult,
  SubscriptionCallback,
  Unsubscribe,
  ChangeType,
  RepositoryError,
  NotFoundError,
  ValidationError,
  PaginationMeta,
  BatchResult,
} from './types';

/**
 * Supabase-specific repository implementation
 *
 * Features:
 * - Automatic RLS policy enforcement
 * - Real-time subscriptions via Supabase Realtime
 * - Advanced filtering with operators
 * - Full-text search support
 * - Pagination with metadata
 * - Batch operations
 */
export class SupabaseRepository<T extends { id?: string }> extends BaseRepository<T> {
  private subscriptions: Map<string, RealtimeChannel> = new Map();

  constructor(
    protected readonly tableName: string,
    private readonly supabase: SupabaseClient
  ) {
    super(tableName);
  }

  /**
   * Find a single record by ID
   */
  async find(id: string): Promise<T | null> {
    try {
      const { data, error } = await this.supabase
        .from(this.tableName)
        .select('*')
        .eq('id', id)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          // Not found
          return null;
        }
        throw new RepositoryError(error.message, error.code, error);
      }

      return data as T;
    } catch (error) {
      if (error instanceof RepositoryError) throw error;
      throw new RepositoryError('Failed to find record', undefined, error);
    }
  }

  /**
   * Find all records matching the filter
   */
  async findAll(filter?: Filter<T>): Promise<T[]> {
    try {
      let query = this.supabase.from(this.tableName).select(this.buildSelect(filter));

      query = this.applyFilter(query, filter);

      const { data, error } = await query;

      if (error) {
        throw new RepositoryError(error.message, error.code, error);
      }

      return (data || []) as unknown as T[];
    } catch (error) {
      if (error instanceof RepositoryError) throw error;
      throw new RepositoryError('Failed to find records', undefined, error);
    }
  }

  /**
   * Find one record matching the filter
   */
  async findOne(filter: Filter<T>): Promise<T | null> {
    try {
      let query = this.supabase.from(this.tableName).select(this.buildSelect(filter));

      query = this.applyFilter(query, { ...filter, limit: 1 });

      const { data, error } = await query.single();

      if (error) {
        if (error.code === 'PGRST116') {
          return null;
        }
        throw new RepositoryError(error.message, error.code, error);
      }

      return data as unknown as T;
    } catch (error) {
      if (error instanceof RepositoryError) throw error;
      throw new RepositoryError('Failed to find record', undefined, error);
    }
  }

  /**
   * Find records with pagination
   */
  async findPaginated(filter?: Filter<T>): Promise<PaginatedResult<T>> {
    try {
      const limit = filter?.limit || 20;
      const offset = filter?.offset || 0;

      // Get total count
      const { count: total } = await this.supabase
        .from(this.tableName)
        .select('*', { count: 'exact', head: true })
        .then((res) => {
          if (res.error) throw res.error;
          return { count: res.count || 0 };
        });

      // Get paginated data
      let query = this.supabase.from(this.tableName).select(this.buildSelect(filter));

      query = this.applyFilter(query, filter);

      const { data, error } = await query;

      if (error) {
        throw new RepositoryError(error.message, error.code, error);
      }

      const meta: PaginationMeta = {
        total: total || 0,
        limit,
        offset,
        page: Math.floor(offset / limit) + 1,
        totalPages: Math.ceil((total || 0) / limit),
        hasMore: offset + limit < (total || 0),
        hasPrev: offset > 0,
      };

      return {
        data: (data || []) as unknown as T[],
        meta,
      };
    } catch (error) {
      if (error instanceof RepositoryError) throw error;
      throw new RepositoryError('Failed to find paginated records', undefined, error);
    }
  }

  /**
   * Count records matching the filter
   */
  async count(filter?: Filter<T>): Promise<number> {
    try {
      let query = this.supabase
        .from(this.tableName)
        .select('*', { count: 'exact', head: true });

      // Apply where conditions only (not ordering or pagination)
      if (filter?.where) {
        Object.entries(filter.where).forEach(([key, value]) => {
          query = this.applyWhereCondition(query, key, value);
        });
      }

      const { count, error } = await query;

      if (error) {
        throw new RepositoryError(error.message, error.code, error);
      }

      return count || 0;
    } catch (error) {
      if (error instanceof RepositoryError) throw error;
      throw new RepositoryError('Failed to count records', undefined, error);
    }
  }

  /**
   * Create a new record
   */
  async create(data: Partial<T>): Promise<T> {
    try {
      if (!data || Object.keys(data).length === 0) {
        throw new ValidationError('Cannot create record with empty data');
      }

      const { data: created, error } = await this.supabase
        .from(this.tableName)
        .insert(data as any)
        .select()
        .single();

      if (error) {
        throw new RepositoryError(error.message, error.code, error);
      }

      return created as T;
    } catch (error) {
      if (error instanceof RepositoryError) throw error;
      throw new RepositoryError('Failed to create record', undefined, error);
    }
  }

  /**
   * Update an existing record
   */
  async update(id: string, data: Partial<T>): Promise<T> {
    try {
      if (!data || Object.keys(data).length === 0) {
        throw new ValidationError('Cannot update record with empty data');
      }

      const { data: updated, error } = await this.supabase
        .from(this.tableName)
        .update(data as any)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          throw new NotFoundError(`Record with id ${id} not found`);
        }
        throw new RepositoryError(error.message, error.code, error);
      }

      return updated as T;
    } catch (error) {
      if (error instanceof RepositoryError) throw error;
      throw new RepositoryError('Failed to update record', undefined, error);
    }
  }

  /**
   * Delete a record
   */
  async delete(id: string): Promise<void> {
    try {
      const { error } = await this.supabase.from(this.tableName).delete().eq('id', id);

      if (error) {
        throw new RepositoryError(error.message, error.code, error);
      }
    } catch (error) {
      if (error instanceof RepositoryError) throw error;
      throw new RepositoryError('Failed to delete record', undefined, error);
    }
  }

  /**
   * Batch create multiple records (optimized)
   */
  async createMany(records: Array<Partial<T>>): Promise<BatchResult<T>> {
    try {
      if (records.length === 0) {
        return { success: [], errors: [] };
      }

      const { data, error } = await this.supabase
        .from(this.tableName)
        .insert(records as any)
        .select();

      if (error) {
        // If batch insert fails, fall back to individual inserts
        return super.createMany(records);
      }

      return {
        success: (data || []) as T[],
        errors: [],
      };
    } catch (error) {
      // Fall back to individual inserts on error
      return super.createMany(records);
    }
  }

  /**
   * Batch update multiple records (optimized)
   */
  async updateMany(updates: Array<{ id: string; data: Partial<T> }>): Promise<BatchResult<T>> {
    // Supabase doesn't support batch updates directly, so we do them individually
    return super.updateMany(updates);
  }

  /**
   * Subscribe to real-time changes
   */
  subscribe(callback: SubscriptionCallback<T>, filter?: Filter<T>): Unsubscribe {
    const channelName = `${this.tableName}:${Math.random().toString(36).substring(7)}`;

    const channel = this.supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: this.tableName,
          filter: this.buildRealtimeFilter(filter),
        },
        (payload) => {
          const eventType = payload.eventType.toUpperCase() as ChangeType;

          callback({
            type: eventType,
            record: payload.new as T,
            old: payload.old as T,
          });
        }
      )
      .subscribe();

    this.subscriptions.set(channelName, channel);

    // Return unsubscribe function
    return () => {
      const ch = this.subscriptions.get(channelName);
      if (ch) {
        this.supabase.removeChannel(ch);
        this.subscriptions.delete(channelName);
      }
    };
  }

  /**
   * Build SELECT clause
   */
  private buildSelect(filter?: Filter<T>): string {
    if (filter?.select) {
      if (typeof filter.select === 'string') {
        return filter.select;
      }
      return filter.select.join(',');
    }
    return '*';
  }

  /**
   * Apply filter to query
   */
  private applyFilter(query: any, filter?: Filter<T>): any {
    if (!filter) return query;

    // Apply where conditions
    if (filter.where) {
      Object.entries(filter.where).forEach(([key, value]) => {
        query = this.applyWhereCondition(query, key, value);
      });
    }

    // Apply OR conditions
    if (filter.or && filter.or.length > 0) {
      const orClauses = filter.or
        .map((orCondition) => {
          return Object.entries(orCondition)
            .map(([key, value]) => {
              if (this.isFilterCondition(value)) {
                return `${key}.${value.operator}.${this.formatValue(value.value)}`;
              }
              return `${key}.eq.${this.formatValue(value)}`;
            })
            .join(',');
        })
        .join(',');

      query = query.or(orClauses);
    }

    // Apply text search
    if (filter.search) {
      const { field, query: searchQuery } = filter.search;
      query = query.textSearch(field as string, searchQuery, {
        type: 'websearch',
        config: 'english',
      });
    }

    // Apply ordering
    if (filter.orderBy) {
      if (Array.isArray(filter.orderBy)) {
        filter.orderBy.forEach(({ field, direction }) => {
          query = query.order(field as string, { ascending: direction === 'asc' });
        });
      } else {
        const { field, direction } = filter.orderBy;
        query = query.order(field as string, { ascending: direction === 'asc' });
      }
    }

    // Apply pagination
    if (filter.limit !== undefined) {
      query = query.limit(filter.limit);
    }
    if (filter.offset !== undefined) {
      query = query.range(filter.offset, filter.offset + (filter.limit || 10) - 1);
    }

    return query;
  }

  /**
   * Apply WHERE condition to query
   */
  private applyWhereCondition(query: any, key: string, value: any): any {
    if (this.isFilterCondition(value)) {
      const condition = value as FilterCondition;
      return this.applyOperator(query, key, condition.operator, condition.value);
    }

    // Simple equality
    return query.eq(key, value);
  }

  /**
   * Apply operator to query
   */
  private applyOperator(query: any, key: string, operator: FilterOperator, value: any): any {
    switch (operator) {
      case 'eq':
        return query.eq(key, value);
      case 'neq':
        return query.neq(key, value);
      case 'gt':
        return query.gt(key, value);
      case 'gte':
        return query.gte(key, value);
      case 'lt':
        return query.lt(key, value);
      case 'lte':
        return query.lte(key, value);
      case 'like':
        return query.like(key, value);
      case 'ilike':
        return query.ilike(key, value);
      case 'in':
        return query.in(key, value);
      case 'is':
        return query.is(key, value);
      case 'contains':
        return query.contains(key, value);
      case 'containedBy':
        return query.containedBy(key, value);
      case 'overlap':
        return query.overlaps(key, value);
      default:
        return query;
    }
  }

  /**
   * Check if value is a FilterCondition
   */
  private isFilterCondition(value: any): value is FilterCondition {
    return (
      value &&
      typeof value === 'object' &&
      'operator' in value &&
      'value' in value
    );
  }

  /**
   * Format value for Supabase query
   */
  private formatValue(value: any): string {
    if (value === null) return 'null';
    if (typeof value === 'string') return value;
    if (typeof value === 'number') return value.toString();
    if (typeof value === 'boolean') return value.toString();
    if (Array.isArray(value)) return `{${value.join(',')}}`;
    return JSON.stringify(value);
  }

  /**
   * Build realtime filter string
   */
  private buildRealtimeFilter(filter?: Filter<T>): string | undefined {
    if (!filter?.where) return undefined;

    // Supabase realtime filters are limited, only simple equality
    const entries = Object.entries(filter.where);
    if (entries.length === 0) return undefined;

    const [key, value] = entries[0];
    if (this.isFilterCondition(value)) return undefined;

    return `${key}=eq.${value}`;
  }

  /**
   * Cleanup all subscriptions
   */
  cleanup(): void {
    this.subscriptions.forEach((channel) => {
      this.supabase.removeChannel(channel);
    });
    this.subscriptions.clear();
  }
}
