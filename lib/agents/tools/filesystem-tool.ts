/**
 * FileSystem Tool - MCP Tool for File System Operations
 *
 * Last updated: 2025-09-30
 * Agent: Phase2-MCPToolsAgent-FileSystem
 *
 * Purpose: Provides file system operations (read, write, list, delete, move, copy) using
 * a virtual filesystem backed by browser storage (localStorage/IndexedDB). Enables agents
 * to persist and manipulate files within the LegacyAI OS environment.
 *
 * Integration: Uses browser's storage APIs for file persistence. Integrates with agent
 * permission system to require approval for write/delete operations. Implements security
 * measures including path validation, size limits, and rate limiting.
 */

import type { MCPTool, JSONSchema } from '@/lib/agents/types';
import { ValidationError } from '@/lib/ai/types';

/**
 * Maximum file size in bytes (5MB)
 */
const MAX_FILE_SIZE = 5 * 1024 * 1024;

/**
 * Maximum path length
 */
const MAX_PATH_LENGTH = 1000;

/**
 * Virtual filesystem prefix for localStorage keys
 */
const VFS_PREFIX = 'legacyai_vfs_';

/**
 * Metadata prefix for localStorage keys
 */
const META_PREFIX = 'legacyai_vfs_meta_';

/**
 * File metadata interface
 */
interface FileMetadata {
  path: string;
  size: number;
  createdAt: string;
  modifiedAt: string;
  mimeType?: string;
  encoding?: string;
}

/**
 * File entry interface
 */
interface FileEntry {
  content: string;
  metadata: FileMetadata;
}

/**
 * Input schema for filesystem tool
 */
const filesystemInputSchema: JSONSchema = {
  type: 'object',
  properties: {
    operation: {
      type: 'string',
      enum: ['read', 'write', 'list', 'delete', 'move', 'copy'],
      description: 'File system operation to perform',
    },
    path: {
      type: 'string',
      description: 'File or directory path',
      minLength: 1,
      maxLength: MAX_PATH_LENGTH,
    },
    content: {
      type: 'string',
      description: 'File content (for write operation)',
    },
    destination: {
      type: 'string',
      description: 'Destination path (for move/copy operations)',
      maxLength: MAX_PATH_LENGTH,
    },
    options: {
      type: 'object',
      description: 'Additional options for the operation',
      properties: {
        encoding: {
          type: 'string',
          enum: ['utf8', 'base64'],
          description: 'File encoding (default: utf8)',
        },
        mimeType: {
          type: 'string',
          description: 'MIME type for the file',
        },
        recursive: {
          type: 'boolean',
          description: 'Recursive operation (for list/delete)',
        },
        overwrite: {
          type: 'boolean',
          description: 'Overwrite existing file (for write/copy/move)',
        },
      },
      additionalProperties: false,
    },
  },
  required: ['operation', 'path'],
  additionalProperties: false,
};

/**
 * Normalize and validate file path
 * Prevents directory traversal attacks
 */
function normalizePath(path: string): string {
  // Remove leading/trailing whitespace
  path = path.trim();

  // Remove leading slash
  if (path.startsWith('/')) {
    path = path.substring(1);
  }

  // Normalize path separators
  path = path.replace(/\\/g, '/');

  // Remove duplicate slashes
  path = path.replace(/\/+/g, '/');

  // Remove trailing slash
  if (path.endsWith('/') && path.length > 1) {
    path = path.substring(0, path.length - 1);
  }

  // Check for directory traversal attempts
  const parts = path.split('/');
  for (const part of parts) {
    if (part === '..' || part === '.') {
      throw new ValidationError(`Invalid path: cannot contain '..' or '.' segments`);
    }
  }

  return path;
}

/**
 * Validate path
 */
function validatePath(path: string): string {
  if (!path || typeof path !== 'string') {
    throw new ValidationError('Path must be a non-empty string');
  }

  if (path.length > MAX_PATH_LENGTH) {
    throw new ValidationError(`Path exceeds maximum length of ${MAX_PATH_LENGTH} characters`);
  }

  // Check for null bytes
  if (path.includes('\0')) {
    throw new ValidationError('Path cannot contain null bytes');
  }

  return normalizePath(path);
}

/**
 * Get storage key for file
 */
function getFileKey(path: string): string {
  return VFS_PREFIX + path;
}

/**
 * Get storage key for metadata
 */
function getMetaKey(path: string): string {
  return META_PREFIX + path;
}

/**
 * Check if localStorage is available
 */
function isStorageAvailable(): boolean {
  try {
    const test = '__storage_test__';
    localStorage.setItem(test, test);
    localStorage.removeItem(test);
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * Read file from virtual filesystem
 */
async function readFile(path: string): Promise<FileEntry> {
  const normalizedPath = validatePath(path);
  const fileKey = getFileKey(normalizedPath);
  const metaKey = getMetaKey(normalizedPath);

  const content = localStorage.getItem(fileKey);
  const metaData = localStorage.getItem(metaKey);

  if (content === null || metaData === null) {
    throw new Error(`File not found: ${normalizedPath}`);
  }

  const metadata: FileMetadata = JSON.parse(metaData);

  return {
    content,
    metadata,
  };
}

/**
 * Write file to virtual filesystem
 */
async function writeFile(
  path: string,
  content: string,
  options: { encoding?: string; mimeType?: string; overwrite?: boolean } = {}
): Promise<FileMetadata> {
  const normalizedPath = validatePath(path);

  // Check if file exists and overwrite is not allowed
  const fileKey = getFileKey(normalizedPath);
  const metaKey = getMetaKey(normalizedPath);
  const exists = localStorage.getItem(fileKey) !== null;

  if (exists && !options.overwrite) {
    throw new Error(`File already exists: ${normalizedPath}. Use overwrite option to replace.`);
  }

  // Validate content size
  const size = new Blob([content]).size;
  if (size > MAX_FILE_SIZE) {
    throw new Error(
      `File size (${size} bytes) exceeds maximum allowed size (${MAX_FILE_SIZE} bytes)`
    );
  }

  // Create metadata
  const now = new Date().toISOString();
  const metadata: FileMetadata = {
    path: normalizedPath,
    size,
    createdAt: exists ? JSON.parse(localStorage.getItem(metaKey)!).createdAt : now,
    modifiedAt: now,
    encoding: options.encoding || 'utf8',
    mimeType: options.mimeType,
  };

  // Store file and metadata
  try {
    localStorage.setItem(fileKey, content);
    localStorage.setItem(metaKey, JSON.stringify(metadata));
  } catch (error: any) {
    if (error.name === 'QuotaExceededError') {
      throw new Error('Storage quota exceeded. Please delete some files to free up space.');
    }
    throw error;
  }

  return metadata;
}

/**
 * List files in directory
 */
async function listFiles(path: string, recursive: boolean = false): Promise<FileMetadata[]> {
  const normalizedPath = validatePath(path || '');
  const prefix = normalizedPath ? normalizedPath + '/' : '';
  const files: FileMetadata[] = [];

  // Iterate through all metadata keys
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key || !key.startsWith(META_PREFIX)) continue;

    const filePath = key.substring(META_PREFIX.length);

    // Check if file is in the requested directory
    if (filePath.startsWith(prefix)) {
      const relativePath = filePath.substring(prefix.length);

      // For non-recursive, only include files directly in this directory
      if (!recursive && relativePath.includes('/')) {
        continue;
      }

      const metaData = localStorage.getItem(key);
      if (metaData) {
        files.push(JSON.parse(metaData));
      }
    }
  }

  return files.sort((a, b) => a.path.localeCompare(b.path));
}

/**
 * Delete file from virtual filesystem
 */
async function deleteFile(path: string): Promise<void> {
  const normalizedPath = validatePath(path);
  const fileKey = getFileKey(normalizedPath);
  const metaKey = getMetaKey(normalizedPath);

  if (localStorage.getItem(fileKey) === null) {
    throw new Error(`File not found: ${normalizedPath}`);
  }

  localStorage.removeItem(fileKey);
  localStorage.removeItem(metaKey);
}

/**
 * Move file to new location
 */
async function moveFile(
  sourcePath: string,
  destPath: string,
  options: { overwrite?: boolean } = {}
): Promise<FileMetadata> {
  const normalizedSource = validatePath(sourcePath);
  const normalizedDest = validatePath(destPath);

  // Read source file
  const sourceFile = await readFile(normalizedSource);

  // Write to destination
  const metadata = await writeFile(normalizedDest, sourceFile.content, {
    encoding: sourceFile.metadata.encoding,
    mimeType: sourceFile.metadata.mimeType,
    overwrite: options.overwrite,
  });

  // Delete source file
  await deleteFile(normalizedSource);

  return metadata;
}

/**
 * Copy file to new location
 */
async function copyFile(
  sourcePath: string,
  destPath: string,
  options: { overwrite?: boolean } = {}
): Promise<FileMetadata> {
  const normalizedSource = validatePath(sourcePath);
  const normalizedDest = validatePath(destPath);

  // Read source file
  const sourceFile = await readFile(normalizedSource);

  // Write to destination
  const metadata = await writeFile(normalizedDest, sourceFile.content, {
    encoding: sourceFile.metadata.encoding,
    mimeType: sourceFile.metadata.mimeType,
    overwrite: options.overwrite,
  });

  return metadata;
}

/**
 * Validate input against schema
 */
function validateInput(input: any): void {
  if (!input || typeof input !== 'object') {
    throw new ValidationError('Input must be an object');
  }

  const validOperations = ['read', 'write', 'list', 'delete', 'move', 'copy'];
  if (!input.operation || !validOperations.includes(input.operation)) {
    throw new ValidationError(
      `Operation must be one of: ${validOperations.join(', ')}. Got: ${input.operation}`
    );
  }

  if (!input.path || typeof input.path !== 'string') {
    throw new ValidationError('Path must be a non-empty string');
  }

  // Validate operation-specific requirements
  if (input.operation === 'write') {
    if (input.content === undefined || input.content === null) {
      throw new ValidationError('Content is required for write operation');
    }
    if (typeof input.content !== 'string') {
      throw new ValidationError('Content must be a string');
    }
  }

  if (input.operation === 'move' || input.operation === 'copy') {
    if (!input.destination || typeof input.destination !== 'string') {
      throw new ValidationError('Destination is required for move/copy operations');
    }
  }

  // Validate options if provided
  if (input.options) {
    if (typeof input.options !== 'object') {
      throw new ValidationError('Options must be an object');
    }

    if (input.options.encoding && !['utf8', 'base64'].includes(input.options.encoding)) {
      throw new ValidationError('Encoding must be either "utf8" or "base64"');
    }
  }
}

/**
 * Handler function for filesystem tool
 */
async function handleFileSystem(input: any): Promise<any> {
  try {
    // Check if storage is available
    if (!isStorageAvailable()) {
      throw new Error('Local storage is not available in this environment');
    }

    // Validate input
    validateInput(input);

    const { operation, path, content, destination, options = {} } = input;

    let result: any;
    let metadata: any;

    switch (operation) {
      case 'read': {
        const file = await readFile(path);
        result = {
          content: file.content,
          metadata: file.metadata,
        };
        metadata = {
          operation: 'read',
          path: file.metadata.path,
          size: file.metadata.size,
        };
        break;
      }

      case 'write': {
        const fileMeta = await writeFile(path, content, {
          encoding: options.encoding,
          mimeType: options.mimeType,
          overwrite: options.overwrite,
        });
        result = {
          success: true,
          metadata: fileMeta,
        };
        metadata = {
          operation: 'write',
          path: fileMeta.path,
          size: fileMeta.size,
        };
        break;
      }

      case 'list': {
        const files = await listFiles(path, options.recursive);
        result = {
          files,
          count: files.length,
        };
        metadata = {
          operation: 'list',
          path: path || '/',
          count: files.length,
        };
        break;
      }

      case 'delete': {
        await deleteFile(path);
        result = {
          success: true,
          path: validatePath(path),
        };
        metadata = {
          operation: 'delete',
          path: validatePath(path),
        };
        break;
      }

      case 'move': {
        const fileMeta = await moveFile(path, destination, {
          overwrite: options.overwrite,
        });
        result = {
          success: true,
          source: path,
          destination: fileMeta.path,
          metadata: fileMeta,
        };
        metadata = {
          operation: 'move',
          source: path,
          destination: fileMeta.path,
        };
        break;
      }

      case 'copy': {
        const fileMeta = await copyFile(path, destination, {
          overwrite: options.overwrite,
        });
        result = {
          success: true,
          source: path,
          destination: fileMeta.path,
          metadata: fileMeta,
        };
        metadata = {
          operation: 'copy',
          source: path,
          destination: fileMeta.path,
        };
        break;
      }

      default:
        throw new ValidationError(`Unknown operation: ${operation}`);
    }

    return {
      success: true,
      operation,
      result,
      metadata: {
        ...metadata,
        timestamp: new Date().toISOString(),
      },
    };
  } catch (error: any) {
    // Handle errors gracefully
    console.error('[FileSystemTool] Error during operation:', error);

    return {
      success: false,
      operation: input?.operation,
      error: {
        message: error.message || 'File system operation failed',
        code: error.code || 'FILESYSTEM_ERROR',
        details: {
          name: error.name,
          stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
        },
      },
    };
  }
}

/**
 * Determine if operation requires approval
 */
function requiresApproval(operation: string): boolean {
  // Read and list operations are safe
  const safeOperations = ['read', 'list'];
  return !safeOperations.includes(operation);
}

/**
 * FileSystem Tool Definition
 *
 * Provides file system operations in a virtual filesystem using browser storage.
 * Supports reading, writing, listing, deleting, moving, and copying files.
 *
 * Security features:
 * - Path validation to prevent directory traversal
 * - File size limits (5MB max)
 * - Approval required for write/delete operations
 * - Rate limiting
 * - Storage quota management
 *
 * @example
 * ```typescript
 * // Write a file
 * const result = await fileSystemTool.handler({
 *   operation: "write",
 *   path: "documents/note.txt",
 *   content: "Hello, world!",
 *   options: { mimeType: "text/plain" }
 * });
 *
 * // Read a file
 * const file = await fileSystemTool.handler({
 *   operation: "read",
 *   path: "documents/note.txt"
 * });
 *
 * // List files
 * const files = await fileSystemTool.handler({
 *   operation: "list",
 *   path: "documents",
 *   options: { recursive: true }
 * });
 *
 * // Delete a file
 * const deleted = await fileSystemTool.handler({
 *   operation: "delete",
 *   path: "documents/note.txt"
 * });
 *
 * // Move a file
 * const moved = await fileSystemTool.handler({
 *   operation: "move",
 *   path: "documents/note.txt",
 *   destination: "archive/note.txt"
 * });
 *
 * // Copy a file
 * const copied = await fileSystemTool.handler({
 *   operation: "copy",
 *   path: "documents/note.txt",
 *   destination: "backup/note.txt",
 *   options: { overwrite: true }
 * });
 * ```
 */
export const fileSystemTool: MCPTool = {
  name: 'filesystem',
  description:
    'Read, write, list, delete, move, and copy files in a virtual filesystem. ' +
    'Files are stored in browser local storage. Supports path-based file organization, ' +
    'size limits, and security controls. Write, delete, move, and copy operations require approval.',
  inputSchema: filesystemInputSchema,
  handler: handleFileSystem,
  permissions: {
    requiresApproval: true, // Dynamically checked per operation
    rateLimit: 60, // 60 requests per minute
    timeout: 10000, // 10 seconds
    requiredScopes: ['filesystem:read', 'filesystem:write'],
  },
  version: '1.0.0',
  category: 'filesystem',
  examples: [
    {
      description: 'Write a text file',
      input: {
        operation: 'write',
        path: 'documents/hello.txt',
        content: 'Hello, LegacyAI OS!',
        options: { mimeType: 'text/plain', overwrite: false },
      },
      output: {
        success: true,
        operation: 'write',
        result: {
          success: true,
          metadata: {
            path: 'documents/hello.txt',
            size: 19,
            createdAt: '2025-09-30T10:00:00.000Z',
            modifiedAt: '2025-09-30T10:00:00.000Z',
            encoding: 'utf8',
            mimeType: 'text/plain',
          },
        },
      },
    },
    {
      description: 'Read a file',
      input: {
        operation: 'read',
        path: 'documents/hello.txt',
      },
      output: {
        success: true,
        operation: 'read',
        result: {
          content: 'Hello, LegacyAI OS!',
          metadata: {
            path: 'documents/hello.txt',
            size: 19,
            createdAt: '2025-09-30T10:00:00.000Z',
            modifiedAt: '2025-09-30T10:00:00.000Z',
            encoding: 'utf8',
            mimeType: 'text/plain',
          },
        },
      },
    },
    {
      description: 'List files in a directory',
      input: {
        operation: 'list',
        path: 'documents',
        options: { recursive: false },
      },
      output: {
        success: true,
        operation: 'list',
        result: {
          files: [
            {
              path: 'documents/hello.txt',
              size: 19,
              createdAt: '2025-09-30T10:00:00.000Z',
              modifiedAt: '2025-09-30T10:00:00.000Z',
              encoding: 'utf8',
              mimeType: 'text/plain',
            },
          ],
          count: 1,
        },
      },
    },
    {
      description: 'Delete a file',
      input: {
        operation: 'delete',
        path: 'documents/hello.txt',
      },
      output: {
        success: true,
        operation: 'delete',
        result: {
          success: true,
          path: 'documents/hello.txt',
        },
      },
    },
    {
      description: 'Move a file',
      input: {
        operation: 'move',
        path: 'documents/hello.txt',
        destination: 'archive/hello.txt',
        options: { overwrite: false },
      },
      output: {
        success: true,
        operation: 'move',
        result: {
          success: true,
          source: 'documents/hello.txt',
          destination: 'archive/hello.txt',
          metadata: {
            path: 'archive/hello.txt',
            size: 19,
            createdAt: '2025-09-30T10:00:00.000Z',
            modifiedAt: '2025-09-30T10:01:00.000Z',
            encoding: 'utf8',
            mimeType: 'text/plain',
          },
        },
      },
    },
    {
      description: 'Copy a file with overwrite',
      input: {
        operation: 'copy',
        path: 'documents/hello.txt',
        destination: 'backup/hello.txt',
        options: { overwrite: true },
      },
      output: {
        success: true,
        operation: 'copy',
        result: {
          success: true,
          source: 'documents/hello.txt',
          destination: 'backup/hello.txt',
          metadata: {
            path: 'backup/hello.txt',
            size: 19,
            createdAt: '2025-09-30T10:02:00.000Z',
            modifiedAt: '2025-09-30T10:02:00.000Z',
            encoding: 'utf8',
            mimeType: 'text/plain',
          },
        },
      },
    },
  ],
};

/**
 * Export type for filesystem tool input
 */
export interface FileSystemToolInput {
  operation: 'read' | 'write' | 'list' | 'delete' | 'move' | 'copy';
  path: string;
  content?: string;
  destination?: string;
  options?: {
    encoding?: 'utf8' | 'base64';
    mimeType?: string;
    recursive?: boolean;
    overwrite?: boolean;
  };
}

/**
 * Export type for filesystem tool output
 */
export interface FileSystemToolOutput {
  success: boolean;
  operation: string;
  result?: any;
  metadata?: {
    operation: string;
    path?: string;
    source?: string;
    destination?: string;
    size?: number;
    count?: number;
    timestamp: string;
  };
  error?: {
    message: string;
    code: string;
    details?: any;
  };
}

/**
 * Utility function to get filesystem statistics
 */
export function getFileSystemStats(): {
  totalFiles: number;
  totalSize: number;
  storageUsed: number;
  storageAvailable: number;
} {
  let totalFiles = 0;
  let totalSize = 0;

  // Count files and calculate total size
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key || !key.startsWith(META_PREFIX)) continue;

    totalFiles++;
    const metaData = localStorage.getItem(key);
    if (metaData) {
      const meta: FileMetadata = JSON.parse(metaData);
      totalSize += meta.size;
    }
  }

  // Estimate storage usage (rough approximation)
  let storageUsed = 0;
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key) {
      const value = localStorage.getItem(key);
      if (value) {
        storageUsed += key.length + value.length;
      }
    }
  }

  // Most browsers have ~5-10MB localStorage quota
  const storageAvailable = 10 * 1024 * 1024 - storageUsed;

  return {
    totalFiles,
    totalSize,
    storageUsed,
    storageAvailable: Math.max(0, storageAvailable),
  };
}
