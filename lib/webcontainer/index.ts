/**
 * WebContainer Manager
 * Main exports for WebContainer functionality
 */

export { webcontainer as default, webcontainer } from './manager';
export type {
  CommandResult,
  FileStats,
  DirectoryEntry,
  ProcessInfo,
  WatchCallback,
  SpawnOptions,
  ExecuteOptions,
  FileSystemTree,
  Unsubscribe,
} from './types';
export { WebContainerError } from './types';
export {
  BLOCKED_COMMANDS,
  BLOCKED_PATTERNS,
  isCommandBlocked,
  getBlockedCommandMessage,
  sanitizeCommand,
} from './blocked-commands';
