/**
 * Prompts Repository
 *
 * Supabase repository implementation for prompts and prompt tests
 *
 * Fixed 2025-09-30: Added type guards for union types, fixed PaginatedResult structure
 */

import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import type { SupabaseClient } from '@supabase/supabase-js';
import { BaseRepository } from './repository';
import type { Filter, PaginatedResult, SubscriptionCallback, Unsubscribe } from './types';

export interface PromptVariable {
  type: 'string' | 'number' | 'boolean' | 'enum';
  default?: any;
  required?: boolean;
  options?: string[]; // For enum type
  description?: string;
}

export interface PromptVariables {
  [key: string]: PromptVariable;
}

export interface PromptStats {
  total_tests?: number;
  avg_rating?: number;
  avg_tokens?: number;
  avg_cost?: number;
  avg_execution_time_ms?: number;
  last_test_at?: string;
}

export interface Prompt {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  system_prompt?: string;
  user_prompt_template: string;
  variables: PromptVariables;
  model: string;
  temperature: number;
  max_tokens: number;
  tags: string[];
  version: number;
  parent_id?: string;
  is_favorite: boolean;
  stats: PromptStats;
  created_at: string;
  updated_at: string;
}

export interface PromptTest {
  id: string;
  prompt_id: string;
  variables: Record<string, any>;
  output: string;
  model: string;
  temperature?: number;
  tokens_used?: number;
  cost?: number;
  execution_time_ms?: number;
  rating?: number;
  notes?: string;
  created_at: string;
}

export class PromptsRepository extends BaseRepository<Prompt> {
  constructor(private supabase: SupabaseClient) {
    super('prompts');
  }

  async find(id: string): Promise<Prompt | null> {
    const { data, error } = await this.supabase
      .from(this.tableName)
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      throw error;
    }

    return data as Prompt;
  }

  async findAll(filter?: Filter<Prompt>): Promise<Prompt[]> {
    let query = this.supabase.from(this.tableName).select('*');

    if (filter?.where) {
      Object.entries(filter.where).forEach(([key, value]) => {
        query = query.eq(key, value);
      });
    }

    if (filter?.orderBy) {
      if (Array.isArray(filter.orderBy)) {
        // Handle array of order by clauses
        filter.orderBy.forEach(orderClause => {
          query = query.order(orderClause.field as string, {
            ascending: orderClause.direction === 'asc',
          });
        });
      } else {
        // Handle single order by clause
        query = query.order(filter.orderBy.field as string, {
          ascending: filter.orderBy.direction === 'asc',
        });
      }
    } else {
      query = query.order('updated_at', { ascending: false });
    }

    if (filter?.limit) {
      query = query.limit(filter.limit);
    }

    if (filter?.offset) {
      query = query.range(filter.offset, filter.offset + (filter.limit || 10) - 1);
    }

    const { data, error } = await query;

    if (error) throw error;

    return (data as Prompt[]) || [];
  }

  async findOne(filter: Filter<Prompt>): Promise<Prompt | null> {
    const results = await this.findAll({ ...filter, limit: 1 });
    return results[0] || null;
  }

  async findPaginated(filter?: Filter<Prompt>): Promise<PaginatedResult<Prompt>> {
    const limit = filter?.limit || 10;
    const offset = filter?.offset || 0;

    const [data, totalCount] = await Promise.all([
      this.findAll(filter),
      this.count(filter),
    ]);

    return {
      data,
      meta: {
        total: totalCount,
        limit,
        offset,
        page: Math.floor(offset / limit) + 1,
        totalPages: Math.ceil(totalCount / limit),
        hasMore: offset + limit < totalCount,
        hasPrev: offset > 0,
      },
    };
  }

  async count(filter?: Filter<Prompt>): Promise<number> {
    let query = this.supabase.from(this.tableName).select('*', { count: 'exact', head: true });

    if (filter?.where) {
      Object.entries(filter.where).forEach(([key, value]) => {
        query = query.eq(key, value);
      });
    }

    const { count, error } = await query;

    if (error) throw error;

    return count || 0;
  }

  async create(data: Partial<Prompt>): Promise<Prompt> {
    const { data: created, error } = await this.supabase
      .from(this.tableName)
      .insert([data])
      .select()
      .single();

    if (error) throw error;

    return created as Prompt;
  }

  async update(id: string, data: Partial<Prompt>): Promise<Prompt> {
    const { data: updated, error } = await this.supabase
      .from(this.tableName)
      .update(data)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    return updated as Prompt;
  }

  async delete(id: string): Promise<void> {
    const { error } = await this.supabase
      .from(this.tableName)
      .delete()
      .eq('id', id);

    if (error) throw error;
  }

  subscribe(callback: SubscriptionCallback<Prompt>, filter?: Filter<Prompt>): Unsubscribe {
    const channel = this.supabase
      .channel(`${this.tableName}:changes`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: this.tableName },
        (payload) => {
          callback({
            type: payload.eventType as 'INSERT' | 'UPDATE' | 'DELETE',
            record: payload.new as Prompt,
            old: payload.old as Prompt,
          });
        }
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }

  /**
   * Duplicate a prompt (create a copy)
   */
  async duplicate(id: string): Promise<Prompt> {
    const original = await this.find(id);
    if (!original) {
      throw new Error('Prompt not found');
    }

    const copy: Partial<Prompt> = {
      user_id: original.user_id,
      name: `${original.name} (Copy)`,
      description: original.description,
      system_prompt: original.system_prompt,
      user_prompt_template: original.user_prompt_template,
      variables: original.variables,
      model: original.model,
      temperature: original.temperature,
      max_tokens: original.max_tokens,
      tags: [...original.tags],
      version: 1,
      is_favorite: false,
      stats: {},
    };

    return this.create(copy);
  }

  /**
   * Create a new version of a prompt
   */
  async createVersion(id: string, updates: Partial<Prompt>): Promise<Prompt> {
    const original = await this.find(id);
    if (!original) {
      throw new Error('Prompt not found');
    }

    const newVersion: Partial<Prompt> = {
      ...original,
      ...updates,
      version: original.version + 1,
      parent_id: original.parent_id || id,
      stats: {},
    };

    delete (newVersion as any).id;
    delete (newVersion as any).created_at;
    delete (newVersion as any).updated_at;

    return this.create(newVersion);
  }

  /**
   * Get all versions of a prompt
   */
  async getVersions(promptId: string): Promise<Prompt[]> {
    const prompt = await this.find(promptId);
    if (!prompt) return [];

    const parentId = prompt.parent_id || promptId;

    return this.findAll({
      where: { parent_id: parentId } as any,
      orderBy: { field: 'version', direction: 'desc' },
    });
  }

  /**
   * Toggle favorite status
   */
  async toggleFavorite(id: string): Promise<Prompt> {
    const prompt = await this.find(id);
    if (!prompt) {
      throw new Error('Prompt not found');
    }

    return this.update(id, { is_favorite: !prompt.is_favorite });
  }

  /**
   * Search prompts by name, description, or tags
   */
  async search(query: string): Promise<Prompt[]> {
    const { data, error } = await this.supabase
      .from(this.tableName)
      .select('*')
      .or(`name.ilike.%${query}%,description.ilike.%${query}%,tags.cs.{${query}}`)
      .order('updated_at', { ascending: false });

    if (error) throw error;

    return (data as Prompt[]) || [];
  }

  /**
   * Get prompts by tags
   */
  async findByTags(tags: string[]): Promise<Prompt[]> {
    const { data, error } = await this.supabase
      .from(this.tableName)
      .select('*')
      .contains('tags', tags)
      .order('updated_at', { ascending: false });

    if (error) throw error;

    return (data as Prompt[]) || [];
  }

  /**
   * Update prompt statistics
   */
  async updateStats(id: string): Promise<Prompt> {
    const { data, error } = await this.supabase.rpc('calculate_prompt_stats', {
      prompt_uuid: id,
    });

    if (error) throw error;

    return this.update(id, { stats: data });
  }
}

export class PromptTestsRepository extends BaseRepository<PromptTest> {
  constructor(private supabase: SupabaseClient) {
    super('prompt_tests');
  }

  async find(id: string): Promise<PromptTest | null> {
    const { data, error } = await this.supabase
      .from(this.tableName)
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw error;
    }

    return data as PromptTest;
  }

  async findAll(filter?: Filter<PromptTest>): Promise<PromptTest[]> {
    let query = this.supabase.from(this.tableName).select('*');

    if (filter?.where) {
      Object.entries(filter.where).forEach(([key, value]) => {
        query = query.eq(key, value);
      });
    }

    if (filter?.orderBy) {
      if (Array.isArray(filter.orderBy)) {
        // Handle array of order by clauses
        filter.orderBy.forEach(orderClause => {
          query = query.order(orderClause.field as string, {
            ascending: orderClause.direction === 'asc',
          });
        });
      } else {
        // Handle single order by clause
        query = query.order(filter.orderBy.field as string, {
          ascending: filter.orderBy.direction === 'asc',
        });
      }
    } else {
      query = query.order('created_at', { ascending: false });
    }

    if (filter?.limit) {
      query = query.limit(filter.limit);
    }

    if (filter?.offset) {
      query = query.range(filter.offset, filter.offset + (filter.limit || 10) - 1);
    }

    const { data, error } = await query;

    if (error) throw error;

    return (data as PromptTest[]) || [];
  }

  async findOne(filter: Filter<PromptTest>): Promise<PromptTest | null> {
    const results = await this.findAll({ ...filter, limit: 1 });
    return results[0] || null;
  }

  async findPaginated(filter?: Filter<PromptTest>): Promise<PaginatedResult<PromptTest>> {
    const limit = filter?.limit || 10;
    const offset = filter?.offset || 0;

    const [data, totalCount] = await Promise.all([
      this.findAll(filter),
      this.count(filter),
    ]);

    return {
      data,
      meta: {
        total: totalCount,
        limit,
        offset,
        page: Math.floor(offset / limit) + 1,
        totalPages: Math.ceil(totalCount / limit),
        hasMore: offset + limit < totalCount,
        hasPrev: offset > 0,
      },
    };
  }

  async count(filter?: Filter<PromptTest>): Promise<number> {
    let query = this.supabase.from(this.tableName).select('*', { count: 'exact', head: true });

    if (filter?.where) {
      Object.entries(filter.where).forEach(([key, value]) => {
        query = query.eq(key, value);
      });
    }

    const { count, error } = await query;

    if (error) throw error;

    return count || 0;
  }

  async create(data: Partial<PromptTest>): Promise<PromptTest> {
    const { data: created, error } = await this.supabase
      .from(this.tableName)
      .insert([data])
      .select()
      .single();

    if (error) throw error;

    return created as PromptTest;
  }

  async update(id: string, data: Partial<PromptTest>): Promise<PromptTest> {
    const { data: updated, error } = await this.supabase
      .from(this.tableName)
      .update(data)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    return updated as PromptTest;
  }

  async delete(id: string): Promise<void> {
    const { error } = await this.supabase
      .from(this.tableName)
      .delete()
      .eq('id', id);

    if (error) throw error;
  }

  subscribe(callback: SubscriptionCallback<PromptTest>, filter?: Filter<PromptTest>): Unsubscribe {
    const channel = this.supabase
      .channel(`${this.tableName}:changes`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: this.tableName },
        (payload) => {
          callback({
            type: payload.eventType as 'INSERT' | 'UPDATE' | 'DELETE',
            record: payload.new as PromptTest,
            old: payload.old as PromptTest,
          });
        }
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }

  /**
   * Get tests for a specific prompt
   */
  async getTestsForPrompt(promptId: string, limit = 50): Promise<PromptTest[]> {
    return this.findAll({
      where: { prompt_id: promptId } as any,
      orderBy: { field: 'created_at', direction: 'desc' },
      limit,
    });
  }

  /**
   * Get statistics for tests
   */
  async getStatistics(promptId: string): Promise<{
    total: number;
    avgRating: number;
    avgTokens: number;
    avgCost: number;
    avgExecutionTime: number;
  }> {
    const tests = await this.getTestsForPrompt(promptId);

    if (tests.length === 0) {
      return {
        total: 0,
        avgRating: 0,
        avgTokens: 0,
        avgCost: 0,
        avgExecutionTime: 0,
      };
    }

    const ratedTests = tests.filter((t) => t.rating !== undefined && t.rating !== null);
    const testsWithTokens = tests.filter((t) => t.tokens_used !== undefined);
    const testsWithCost = tests.filter((t) => t.cost !== undefined);
    const testsWithTime = tests.filter((t) => t.execution_time_ms !== undefined);

    return {
      total: tests.length,
      avgRating:
        ratedTests.length > 0
          ? ratedTests.reduce((sum, t) => sum + (t.rating || 0), 0) / ratedTests.length
          : 0,
      avgTokens:
        testsWithTokens.length > 0
          ? testsWithTokens.reduce((sum, t) => sum + (t.tokens_used || 0), 0) /
            testsWithTokens.length
          : 0,
      avgCost:
        testsWithCost.length > 0
          ? testsWithCost.reduce((sum, t) => sum + (t.cost || 0), 0) / testsWithCost.length
          : 0,
      avgExecutionTime:
        testsWithTime.length > 0
          ? testsWithTime.reduce((sum, t) => sum + (t.execution_time_ms || 0), 0) /
            testsWithTime.length
          : 0,
    };
  }
}

// Create singleton instances
let promptsRepo: PromptsRepository;
let promptTestsRepo: PromptTestsRepository;

export function getPromptsRepository(): PromptsRepository {
  if (!promptsRepo) {
    const supabase = createClientComponentClient();
    promptsRepo = new PromptsRepository(supabase);
  }
  return promptsRepo;
}

export function getPromptTestsRepository(): PromptTestsRepository {
  if (!promptTestsRepo) {
    const supabase = createClientComponentClient();
    promptTestsRepo = new PromptTestsRepository(supabase);
  }
  return promptTestsRepo;
}
