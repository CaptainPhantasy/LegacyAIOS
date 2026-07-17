/**
 * Context Manager for Agent SDK
 *
 * Last updated: 2025-09-30
 * Agent: Phase-1-Agent-SDK-Implementation
 *
 * Purpose: Provides persistent context storage for agent sessions using localStorage
 * with TTL expiry, validation, and error handling.
 *
 * Integration: Part of Agent SDK Phase 1, used by AgentService to maintain
 * session state across interactions.
 */

/**
 * Context entry with metadata
 */
interface ContextEntry {
  /**
   * Session identifier
   */
  sessionId: string;

  /**
   * Context data
   */
  data: Record<string, any>;

  /**
   * Timestamp when context was created
   */
  createdAt: number;

  /**
   * Timestamp when context was last updated
   */
  updatedAt: number;

  /**
   * Expiry timestamp (Unix timestamp in ms)
   */
  expiresAt: number;
}

/**
 * Context manager configuration
 */
interface ContextManagerConfig {
  /**
   * Storage key prefix for localStorage
   */
  storagePrefix?: string;

  /**
   * Default TTL in milliseconds (default: 24 hours)
   */
  defaultTTL?: number;

  /**
   * Maximum context size in bytes (default: 5MB)
   */
  maxContextSize?: number;

  /**
   * Enable automatic cleanup of expired contexts
   */
  autoCleanup?: boolean;
}

/**
 * Error thrown when context operation fails
 */
export class ContextError extends Error {
  constructor(
    message: string,
    public code: string,
    public sessionId?: string,
    public originalError?: Error
  ) {
    super(message);
    this.name = 'ContextError';
  }
}

/**
 * Context Manager for persistent agent context storage
 *
 * Provides session-based context storage using browser localStorage
 * with automatic expiry, size validation, and error handling.
 */
export class ContextManager {
  private config: Required<ContextManagerConfig>;
  private storage: Storage | null = null;

  /**
   * Default configuration values
   */
  private static readonly DEFAULT_CONFIG: Required<ContextManagerConfig> = {
    storagePrefix: 'legacyai_agent_context_',
    defaultTTL: 24 * 60 * 60 * 1000, // 24 hours
    maxContextSize: 5 * 1024 * 1024, // 5MB
    autoCleanup: true,
  };

  /**
   * Creates a new ContextManager instance
   *
   * @param config - Optional configuration overrides
   */
  constructor(config?: ContextManagerConfig) {
    this.config = {
      ...ContextManager.DEFAULT_CONFIG,
      ...config,
    };

    // Initialize storage (check if localStorage is available)
    if (typeof window !== 'undefined' && window.localStorage) {
      this.storage = window.localStorage;
    }

    // Run initial cleanup if enabled
    if (this.config.autoCleanup) {
      this.cleanup().catch((error) => {
        console.warn('[ContextManager] Initial cleanup failed:', error);
      });
    }
  }

  /**
   * Saves context for a session
   *
   * @param sessionId - Unique session identifier
   * @param context - Context data to save
   * @param ttl - Optional TTL override in milliseconds
   * @throws {ContextError} If storage is unavailable or validation fails
   */
  async save(
    sessionId: string,
    context: Record<string, any>,
    ttl?: number
  ): Promise<void> {
    try {
      // Validate inputs
      this.validateSessionId(sessionId);
      this.validateContext(context);

      // Check storage availability
      if (!this.storage) {
        throw new ContextError(
          'Storage is not available (localStorage not supported)',
          'STORAGE_UNAVAILABLE',
          sessionId
        );
      }

      const now = Date.now();
      const expiryTTL = ttl ?? this.config.defaultTTL;

      // Load existing entry to preserve created timestamp
      const existingEntry = await this.loadEntry(sessionId);
      const createdAt = existingEntry?.createdAt ?? now;

      // Create context entry
      const entry: ContextEntry = {
        sessionId,
        data: context,
        createdAt,
        updatedAt: now,
        expiresAt: now + expiryTTL,
      };

      // Validate size
      const serialized = JSON.stringify(entry);
      const size = new Blob([serialized]).size;

      if (size > this.config.maxContextSize) {
        throw new ContextError(
          `Context size (${size} bytes) exceeds maximum (${this.config.maxContextSize} bytes)`,
          'CONTEXT_TOO_LARGE',
          sessionId
        );
      }

      // Save to storage
      const storageKey = this.getStorageKey(sessionId);
      this.storage.setItem(storageKey, serialized);

      console.log(`[ContextManager] Saved context for session: ${sessionId}`);
    } catch (error: any) {
      if (error instanceof ContextError) {
        throw error;
      }

      // Handle quota exceeded errors
      if (error.name === 'QuotaExceededError') {
        throw new ContextError(
          'Storage quota exceeded',
          'QUOTA_EXCEEDED',
          sessionId,
          error
        );
      }

      throw new ContextError(
        `Failed to save context: ${error.message}`,
        'SAVE_FAILED',
        sessionId,
        error
      );
    }
  }

  /**
   * Loads context for a session
   *
   * @param sessionId - Unique session identifier
   * @returns Context data or empty object if not found/expired
   * @throws {ContextError} If storage is unavailable
   */
  async load(sessionId: string): Promise<Record<string, any>> {
    try {
      // Validate input
      this.validateSessionId(sessionId);

      // Check storage availability
      if (!this.storage) {
        throw new ContextError(
          'Storage is not available (localStorage not supported)',
          'STORAGE_UNAVAILABLE',
          sessionId
        );
      }

      const entry = await this.loadEntry(sessionId);

      // Return empty object if not found or expired
      if (!entry || this.isExpired(entry)) {
        if (entry && this.isExpired(entry)) {
          console.log(`[ContextManager] Context expired for session: ${sessionId}`);
          // Clean up expired entry
          await this.clear(sessionId);
        }
        return {};
      }

      console.log(`[ContextManager] Loaded context for session: ${sessionId}`);
      return entry.data;
    } catch (error: any) {
      if (error instanceof ContextError) {
        throw error;
      }

      throw new ContextError(
        `Failed to load context: ${error.message}`,
        'LOAD_FAILED',
        sessionId,
        error
      );
    }
  }

  /**
   * Clears context for a session
   *
   * @param sessionId - Unique session identifier
   * @throws {ContextError} If storage is unavailable
   */
  async clear(sessionId: string): Promise<void> {
    try {
      // Validate input
      this.validateSessionId(sessionId);

      // Check storage availability
      if (!this.storage) {
        throw new ContextError(
          'Storage is not available (localStorage not supported)',
          'STORAGE_UNAVAILABLE',
          sessionId
        );
      }

      const storageKey = this.getStorageKey(sessionId);
      this.storage.removeItem(storageKey);

      console.log(`[ContextManager] Cleared context for session: ${sessionId}`);
    } catch (error: any) {
      if (error instanceof ContextError) {
        throw error;
      }

      throw new ContextError(
        `Failed to clear context: ${error.message}`,
        'CLEAR_FAILED',
        sessionId,
        error
      );
    }
  }

  /**
   * Clears all contexts
   *
   * @throws {ContextError} If storage is unavailable
   */
  async clearAll(): Promise<void> {
    try {
      if (!this.storage) {
        throw new ContextError(
          'Storage is not available (localStorage not supported)',
          'STORAGE_UNAVAILABLE'
        );
      }

      const keys = this.getAllStorageKeys();
      let cleared = 0;

      for (const key of keys) {
        this.storage.removeItem(key);
        cleared++;
      }

      console.log(`[ContextManager] Cleared all contexts (${cleared} sessions)`);
    } catch (error: any) {
      if (error instanceof ContextError) {
        throw error;
      }

      throw new ContextError(
        `Failed to clear all contexts: ${error.message}`,
        'CLEAR_ALL_FAILED',
        undefined,
        error
      );
    }
  }

  /**
   * Cleans up expired contexts
   *
   * @returns Number of contexts cleaned up
   */
  async cleanup(): Promise<number> {
    try {
      if (!this.storage) {
        return 0;
      }

      const keys = this.getAllStorageKeys();
      let cleaned = 0;

      for (const key of keys) {
        try {
          const data = this.storage.getItem(key);
          if (!data) continue;

          const entry: ContextEntry = JSON.parse(data);

          if (this.isExpired(entry)) {
            this.storage.removeItem(key);
            cleaned++;
          }
        } catch (error) {
          // Invalid entry, remove it
          this.storage.removeItem(key);
          cleaned++;
        }
      }

      if (cleaned > 0) {
        console.log(`[ContextManager] Cleaned up ${cleaned} expired contexts`);
      }

      return cleaned;
    } catch (error: any) {
      console.error('[ContextManager] Cleanup failed:', error);
      return 0;
    }
  }

  /**
   * Gets all active session IDs
   *
   * @returns Array of active session IDs
   */
  async getActiveSessions(): Promise<string[]> {
    try {
      if (!this.storage) {
        return [];
      }

      const keys = this.getAllStorageKeys();
      const sessions: string[] = [];

      for (const key of keys) {
        try {
          const data = this.storage.getItem(key);
          if (!data) continue;

          const entry: ContextEntry = JSON.parse(data);

          if (!this.isExpired(entry)) {
            sessions.push(entry.sessionId);
          }
        } catch (error) {
          // Skip invalid entries
        }
      }

      return sessions;
    } catch (error: any) {
      console.error('[ContextManager] Failed to get active sessions:', error);
      return [];
    }
  }

  /**
   * Gets statistics about stored contexts
   */
  async getStats(): Promise<{
    total: number;
    active: number;
    expired: number;
    totalSize: number;
  }> {
    try {
      if (!this.storage) {
        return { total: 0, active: 0, expired: 0, totalSize: 0 };
      }

      const keys = this.getAllStorageKeys();
      let active = 0;
      let expired = 0;
      let totalSize = 0;

      for (const key of keys) {
        try {
          const data = this.storage.getItem(key);
          if (!data) continue;

          const entry: ContextEntry = JSON.parse(data);
          totalSize += new Blob([data]).size;

          if (this.isExpired(entry)) {
            expired++;
          } else {
            active++;
          }
        } catch (error) {
          // Skip invalid entries
        }
      }

      return {
        total: keys.length,
        active,
        expired,
        totalSize,
      };
    } catch (error: any) {
      console.error('[ContextManager] Failed to get stats:', error);
      return { total: 0, active: 0, expired: 0, totalSize: 0 };
    }
  }

  /**
   * Loads context entry from storage
   */
  private async loadEntry(sessionId: string): Promise<ContextEntry | null> {
    if (!this.storage) {
      return null;
    }

    const storageKey = this.getStorageKey(sessionId);
    const data = this.storage.getItem(storageKey);

    if (!data) {
      return null;
    }

    try {
      const entry: ContextEntry = JSON.parse(data);
      return entry;
    } catch (error) {
      console.error(`[ContextManager] Failed to parse context for session ${sessionId}:`, error);
      return null;
    }
  }

  /**
   * Checks if a context entry is expired
   */
  private isExpired(entry: ContextEntry): boolean {
    return Date.now() > entry.expiresAt;
  }

  /**
   * Gets storage key for a session
   */
  private getStorageKey(sessionId: string): string {
    return `${this.config.storagePrefix}${sessionId}`;
  }

  /**
   * Gets all storage keys managed by this context manager
   */
  private getAllStorageKeys(): string[] {
    if (!this.storage) {
      return [];
    }

    const keys: string[] = [];
    const prefix = this.config.storagePrefix;

    for (let i = 0; i < this.storage.length; i++) {
      const key = this.storage.key(i);
      if (key && key.startsWith(prefix)) {
        keys.push(key);
      }
    }

    return keys;
  }

  /**
   * Validates session ID
   */
  private validateSessionId(sessionId: string): void {
    if (!sessionId || typeof sessionId !== 'string') {
      throw new ContextError(
        'Session ID must be a non-empty string',
        'INVALID_SESSION_ID',
        sessionId
      );
    }

    if (sessionId.length > 256) {
      throw new ContextError(
        'Session ID must be 256 characters or less',
        'INVALID_SESSION_ID',
        sessionId
      );
    }

    // Prevent path traversal or invalid characters
    if (!/^[a-zA-Z0-9_-]+$/.test(sessionId)) {
      throw new ContextError(
        'Session ID must contain only alphanumeric characters, hyphens, and underscores',
        'INVALID_SESSION_ID',
        sessionId
      );
    }
  }

  /**
   * Validates context data
   */
  private validateContext(context: Record<string, any>): void {
    if (!context || typeof context !== 'object' || Array.isArray(context)) {
      throw new ContextError(
        'Context must be a non-null object',
        'INVALID_CONTEXT'
      );
    }

    // Check for circular references
    try {
      JSON.stringify(context);
    } catch (error: any) {
      throw new ContextError(
        'Context contains circular references or non-serializable data',
        'INVALID_CONTEXT',
        undefined,
        error
      );
    }
  }
}

/**
 * Default context manager instance (singleton pattern)
 */
let defaultInstance: ContextManager | null = null;

/**
 * Gets the default context manager instance
 *
 * @param config - Optional configuration for first initialization
 * @returns Default ContextManager instance
 */
export function getContextManager(config?: ContextManagerConfig): ContextManager {
  if (!defaultInstance) {
    defaultInstance = new ContextManager(config);
  }
  return defaultInstance;
}

/**
 * Resets the default context manager instance
 * Useful for testing or reconfiguration
 */
export function resetContextManager(): void {
  defaultInstance = null;
}
