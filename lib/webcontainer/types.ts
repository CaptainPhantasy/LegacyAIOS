/**
 * WebContainer Manager Types
 * Type definitions for WebContainer operations
 */

export interface CommandResult {
  stdout: string;
  stderr: string;
  exitCode: number;
}

export interface FileStats {
  isFile: boolean;
  isDirectory: boolean;
  size: number;
  mtime?: Date;
}

export interface DirectoryEntry {
  name: string;
  isDirectory: boolean;
  isFile: boolean;
}

export interface ProcessInfo {
  pid: number;
  command: string;
  args: string[];
  startTime: Date;
  status: 'running' | 'completed' | 'failed';
}

export interface WatchCallback {
  (event: 'change' | 'rename', filename: string): void;
}

export interface SpawnOptions {
  cwd?: string;
  env?: Record<string, string>;
  onData?: (data: string) => void;
  onError?: (data: string) => void;
}

export interface ExecuteOptions {
  cwd?: string;
  env?: Record<string, string>;
  timeout?: number;
}

export interface FileSystemTree {
  [key: string]: {
    file?: {
      contents: string;
    };
    directory?: FileSystemTree;
  };
}

export type Unsubscribe = () => void;

export class WebContainerError extends Error {
  constructor(
    message: string,
    public code: string,
    public details?: unknown
  ) {
    super(message);
    this.name = 'WebContainerError';
  }
}
