/**
 * Query Builder Utilities
 *
 * Helper functions for building common filters and queries.
 */

import {
  Filter,
  FilterCondition,
  FilterOperator,
  DateRange,
} from './types';

/**
 * Query builder fluent API
 */
export class QueryBuilder<T> {
  private filter: Filter<T> = {};

  /**
   * Add WHERE condition
   */
  where<K extends keyof T>(field: K, value: T[K] | FilterCondition<T[K]>): this {
    if (!this.filter.where) {
      this.filter.where = {};
    }
    this.filter.where[field] = value;
    return this;
  }

  /**
   * Add WHERE condition with operator
   */
  whereOperator<K extends keyof T>(
    field: K,
    operator: FilterOperator,
    value: any
  ): this {
    return this.where(field, { operator, value } as any);
  }

  /**
   * Add equality condition
   */
  whereEquals<K extends keyof T>(field: K, value: T[K]): this {
    return this.where(field, value);
  }

  /**
   * Add NOT equals condition
   */
  whereNotEquals<K extends keyof T>(field: K, value: T[K]): this {
    return this.whereOperator(field, 'neq', value);
  }

  /**
   * Add IN condition
   */
  whereIn<K extends keyof T>(field: K, values: Array<T[K]>): this {
    return this.whereOperator(field, 'in', values);
  }

  /**
   * Add LIKE condition (case-sensitive)
   */
  whereLike<K extends keyof T>(field: K, pattern: string): this {
    return this.whereOperator(field, 'like', pattern);
  }

  /**
   * Add ILIKE condition (case-insensitive)
   */
  whereILike<K extends keyof T>(field: K, pattern: string): this {
    return this.whereOperator(field, 'ilike', pattern);
  }

  /**
   * Add IS NULL condition
   */
  whereNull<K extends keyof T>(field: K): this {
    return this.whereOperator(field, 'is', null);
  }

  /**
   * Add IS NOT NULL condition
   */
  whereNotNull<K extends keyof T>(field: K): this {
    return this.whereOperator(field, 'neq', null);
  }

  /**
   * Add greater than condition
   */
  whereGreaterThan<K extends keyof T>(field: K, value: T[K]): this {
    return this.whereOperator(field, 'gt', value);
  }

  /**
   * Add greater than or equal condition
   */
  whereGreaterThanOrEqual<K extends keyof T>(field: K, value: T[K]): this {
    return this.whereOperator(field, 'gte', value);
  }

  /**
   * Add less than condition
   */
  whereLessThan<K extends keyof T>(field: K, value: T[K]): this {
    return this.whereOperator(field, 'lt', value);
  }

  /**
   * Add less than or equal condition
   */
  whereLessThanOrEqual<K extends keyof T>(field: K, value: T[K]): this {
    return this.whereOperator(field, 'lte', value);
  }

  /**
   * Add array contains condition
   */
  whereArrayContains<K extends keyof T>(field: K, value: any): this {
    return this.whereOperator(field, 'contains', value);
  }

  /**
   * Add date range condition
   */
  whereDateRange<K extends keyof T>(field: K, range: DateRange): this {
    if (range.from) {
      this.whereGreaterThanOrEqual(field, range.from as any);
    }
    if (range.to) {
      this.whereLessThanOrEqual(field, range.to as any);
    }
    return this;
  }

  /**
   * Add OR conditions
   */
  or(conditions: Array<{ [K in keyof T]?: T[K] | FilterCondition<T[K]> }>): this {
    if (!this.filter.or) {
      this.filter.or = [];
    }
    this.filter.or.push(...conditions);
    return this;
  }

  /**
   * Add text search
   */
  search<K extends keyof T>(field: K, query: string): this {
    this.filter.search = {
      field,
      query,
    };
    return this;
  }

  /**
   * Set ordering
   */
  orderBy<K extends keyof T>(field: K, direction: 'asc' | 'desc' = 'asc'): this {
    if (!this.filter.orderBy) {
      this.filter.orderBy = { field, direction };
    } else if (Array.isArray(this.filter.orderBy)) {
      this.filter.orderBy.push({ field, direction });
    } else {
      // Convert single order to array
      this.filter.orderBy = [this.filter.orderBy, { field, direction }];
    }
    return this;
  }

  /**
   * Set limit
   */
  limit(limit: number): this {
    this.filter.limit = limit;
    return this;
  }

  /**
   * Set offset
   */
  offset(offset: number): this {
    this.filter.offset = offset;
    return this;
  }

  /**
   * Set pagination
   */
  paginate(page: number, perPage: number = 20): this {
    this.filter.limit = perPage;
    this.filter.offset = (page - 1) * perPage;
    return this;
  }

  /**
   * Select specific columns
   */
  select(...columns: Array<keyof T>): this {
    this.filter.select = columns as any;
    return this;
  }

  /**
   * Build and return the filter
   */
  build(): Filter<T> {
    return this.filter;
  }
}

/**
 * Create a new query builder
 */
export function query<T>(): QueryBuilder<T> {
  return new QueryBuilder<T>();
}

/**
 * Common filter presets
 */
export const filters = {
  /**
   * Filter for active records
   */
  active<T extends { status?: string }>(status: string = 'active'): Filter<T> {
    return {
      where: { status } as any,
    };
  },

  /**
   * Filter for completed records
   */
  completed<T extends { status?: string }>(status: string = 'completed'): Filter<T> {
    return {
      where: { status } as any,
    };
  },

  /**
   * Filter for favorite records
   */
  favorites<T extends { is_favorite?: boolean }>(): Filter<T> {
    return {
      where: { is_favorite: true } as any,
    };
  },

  /**
   * Filter by user ID
   */
  byUser<T extends { user_id?: string }>(userId: string): Filter<T> {
    return {
      where: { user_id: userId } as any,
    };
  },

  /**
   * Filter by date range
   */
  dateRange<T, K extends keyof T>(field: K, range: DateRange): Filter<T> {
    return query<T>().whereDateRange(field, range).build();
  },

  /**
   * Filter by tags (array contains)
   */
  byTags<T extends { tags?: string[] }>(tags: string[]): Filter<T> {
    return {
      where: {
        tags: {
          operator: 'overlap',
          value: tags,
        },
      } as any,
    };
  },

  /**
   * Recent records (last N days)
   */
  recent<T extends { created_at?: string }>(days: number = 7): Filter<T> {
    const date = new Date();
    date.setDate(date.getDate() - days);

    return {
      where: {
        created_at: {
          operator: 'gte',
          value: date.toISOString(),
        },
      } as any,
      orderBy: { field: 'created_at' as keyof T, direction: 'desc' },
    };
  },

  /**
   * Search across multiple fields
   */
  searchMultiple<T>(fields: Array<keyof T>, searchQuery: string): Filter<T> {
    const pattern = `%${searchQuery}%`;
    const or = fields.map((field) => ({
      [field]: {
        operator: 'ilike' as FilterOperator,
        value: pattern,
      },
    }));

    return { or } as any;
  },

  /**
   * Paginated with default sorting
   */
  paginated<T>(
    page: number = 1,
    perPage: number = 20,
    orderBy?: keyof T,
    direction: 'asc' | 'desc' = 'desc'
  ): Filter<T> {
    const filter: Filter<T> = {
      limit: perPage,
      offset: (page - 1) * perPage,
    };

    if (orderBy) {
      filter.orderBy = { field: orderBy, direction };
    }

    return filter;
  },
};

/**
 * Combine multiple filters (AND logic)
 */
export function combineFilters<T>(...filters: Array<Filter<T>>): Filter<T> {
  const combined: Filter<T> = {};

  filters.forEach((filter) => {
    // Merge where conditions
    if (filter.where) {
      combined.where = { ...combined.where, ...filter.where };
    }

    // Merge OR conditions
    if (filter.or) {
      if (!combined.or) {
        combined.or = [];
      }
      combined.or.push(...filter.or);
    }

    // Last search wins
    if (filter.search) {
      combined.search = filter.search;
    }

    // Last orderBy wins (or could be merged into array)
    if (filter.orderBy) {
      combined.orderBy = filter.orderBy;
    }

    // Last limit/offset wins
    if (filter.limit !== undefined) {
      combined.limit = filter.limit;
    }
    if (filter.offset !== undefined) {
      combined.offset = filter.offset;
    }

    // Merge select
    if (filter.select) {
      combined.select = filter.select;
    }
  });

  return combined;
}

/**
 * Pagination helpers
 */
export const pagination = {
  /**
   * Calculate page from offset and limit
   */
  pageFromOffset(offset: number, limit: number): number {
    return Math.floor(offset / limit) + 1;
  },

  /**
   * Calculate offset from page and limit
   */
  offsetFromPage(page: number, limit: number): number {
    return (page - 1) * limit;
  },

  /**
   * Calculate total pages
   */
  totalPages(total: number, limit: number): number {
    return Math.ceil(total / limit);
  },

  /**
   * Get next page filter
   */
  nextPage<T>(currentFilter: Filter<T>): Filter<T> {
    const limit = currentFilter.limit || 20;
    const offset = (currentFilter.offset || 0) + limit;
    return { ...currentFilter, offset };
  },

  /**
   * Get previous page filter
   */
  prevPage<T>(currentFilter: Filter<T>): Filter<T> {
    const limit = currentFilter.limit || 20;
    const offset = Math.max(0, (currentFilter.offset || 0) - limit);
    return { ...currentFilter, offset };
  },

  /**
   * Get first page filter
   */
  firstPage<T>(currentFilter: Filter<T>): Filter<T> {
    return { ...currentFilter, offset: 0 };
  },

  /**
   * Get last page filter
   */
  lastPage<T>(currentFilter: Filter<T>, total: number): Filter<T> {
    const limit = currentFilter.limit || 20;
    const totalPages = this.totalPages(total, limit);
    const offset = this.offsetFromPage(totalPages, limit);
    return { ...currentFilter, offset };
  },
};

/**
 * Sorting helpers
 */
export const sorting = {
  /**
   * Sort by created date (newest first)
   */
  newest<T extends { created_at?: string }>(): Filter<T> {
    return {
      orderBy: { field: 'created_at' as keyof T, direction: 'desc' },
    };
  },

  /**
   * Sort by created date (oldest first)
   */
  oldest<T extends { created_at?: string }>(): Filter<T> {
    return {
      orderBy: { field: 'created_at' as keyof T, direction: 'asc' },
    };
  },

  /**
   * Sort by updated date (recently updated first)
   */
  recentlyUpdated<T extends { updated_at?: string }>(): Filter<T> {
    return {
      orderBy: { field: 'updated_at' as keyof T, direction: 'desc' },
    };
  },

  /**
   * Sort alphabetically
   */
  alphabetical<T>(field: keyof T, direction: 'asc' | 'desc' = 'asc'): Filter<T> {
    return {
      orderBy: { field, direction },
    };
  },
};
