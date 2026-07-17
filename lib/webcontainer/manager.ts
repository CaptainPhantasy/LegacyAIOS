/**
 * WebContainer Manager Singleton
 * Manages WebContainer instance for code execution and file system access
 *
 * @debugTimestamp 2025-09-30 - Fixed WebContainer API signature mismatches
 */

import { WebContainer } from '@webcontainer/api';
import type { FileSystemTree, BufferEncoding } from '@webcontainer/api';
import type {
  CommandResult,
  FileStats,
  DirectoryEntry,
  ProcessInfo,
  WatchCallback,
  SpawnOptions,
  ExecuteOptions,
  Unsubscribe,
} from './types';
import { WebContainerError } from './types';
import { isCommandBlocked, getBlockedCommandMessage } from './blocked-commands';

class WebContainerManager {
  private static instance: WebContainerManager | null = null;
  private container: WebContainer | null = null;
  private bootPromise: Promise<void> | null = null;
  private isBooting = false;
  private processes: Map<number, ProcessInfo> = new Map();
  private nextPid = 1;
  private watchers: Map<string, Set<WatchCallback>> = new Map();

  /**
   * Private constructor for singleton pattern
   */
  private constructor() {}

  /**
   * Get singleton instance
   */
  static getInstance(): WebContainerManager {
    if (!WebContainerManager.instance) {
      WebContainerManager.instance = new WebContainerManager();
    }
    return WebContainerManager.instance;
  }

  /**
   * Boot WebContainer (lazy initialization)
   */
  async boot(): Promise<void> {
    // Already booted
    if (this.container) {
      return;
    }

    // Currently booting
    if (this.bootPromise) {
      return this.bootPromise;
    }

    // Start boot process
    this.isBooting = true;
    this.bootPromise = this._performBoot();

    try {
      await this.bootPromise;
    } finally {
      this.isBooting = false;
    }
  }

  /**
   * Internal boot process
   */
  private async _performBoot(): Promise<void> {
    try {
      console.log('[WebContainer] Booting...');
      this.container = await WebContainer.boot();
      console.log('[WebContainer] Boot successful');

      // Initialize with a basic file system
      await this._initializeFileSystem();
    } catch (error) {
      console.error('[WebContainer] Boot failed:', error);
      this.bootPromise = null;
      throw new WebContainerError(
        'Failed to boot WebContainer',
        'BOOT_ERROR',
        error
      );
    }
  }

  /**
   * Initialize basic file system structure
   */
  private async _initializeFileSystem(): Promise<void> {
    if (!this.container) return;

    const initialFiles: FileSystemTree = {
      'package.json': {
        file: {
          contents: JSON.stringify(
            {
              name: 'webcontainer-workspace',
              version: '1.0.0',
              description: 'WebContainer workspace for LegacyAI OS',
              type: 'module',
              scripts: {
                start: 'node index.js',
              },
            },
            null,
            2
          ),
        },
      },
      'index.js': {
        file: {
          contents: `console.log('Welcome to WebContainer!');
console.log('Node version:', process.version);
console.log('Platform:', process.platform);
`,
        },
      },
      'README.md': {
        file: {
          contents: `# WebContainer Workspace

Welcome to your WebContainer workspace!

## Available Commands

- \`node <file.js>\` - Run JavaScript files
- \`npm install <package>\` - Install npm packages
- \`ls\` - List files
- \`cat <file>\` - View file contents
- \`mkdir <dir>\` - Create directory
- \`echo "content" > file.txt\` - Write to file

## Getting Started

Try running:
\`\`\`bash
node index.js
\`\`\`

Happy coding!
`,
        },
      },
    };

    try {
      await this.container.mount(initialFiles);
      console.log('[WebContainer] File system initialized');
    } catch (error) {
      console.error('[WebContainer] File system initialization failed:', error);
    }
  }

  /**
   * Check if WebContainer is ready
   */
  isReady(): boolean {
    return this.container !== null;
  }

  /**
   * Execute a shell command
   */
  async execute(
    command: string,
    options: ExecuteOptions = {}
  ): Promise<CommandResult> {
    await this.boot();

    if (!this.container) {
      throw new WebContainerError(
        'WebContainer not initialized',
        'NOT_INITIALIZED'
      );
    }

    // Security check
    if (isCommandBlocked(command)) {
      return {
        stdout: '',
        stderr: getBlockedCommandMessage(command),
        exitCode: 1,
      };
    }

    try {
      const process = await this.container.spawn('jsh', ['-c', command], {
        cwd: options.cwd,
        env: options.env,
      });

      let stdout = '';
      let stderr = '';

      // Collect stdout
      process.output.pipeTo(
        new WritableStream({
          write(data) {
            stdout += data;
          },
        })
      );

      // Wait for process to complete with optional timeout
      const exitCode = options.timeout
        ? await Promise.race([
            process.exit,
            new Promise<number>((_, reject) =>
              setTimeout(
                () => reject(new Error('Command timeout')),
                options.timeout
              )
            ),
          ])
        : await process.exit;

      return { stdout, stderr, exitCode };
    } catch (error) {
      throw new WebContainerError(
        `Command execution failed: ${command}`,
        'EXECUTION_ERROR',
        error
      );
    }
  }

  /**
   * Spawn a long-running process with streaming output
   */
  async spawn(
    command: string,
    args: string[] = [],
    options: SpawnOptions = {}
  ): Promise<ProcessInfo> {
    await this.boot();

    if (!this.container) {
      throw new WebContainerError(
        'WebContainer not initialized',
        'NOT_INITIALIZED'
      );
    }

    // Security check
    const fullCommand = `${command} ${args.join(' ')}`;
    if (isCommandBlocked(fullCommand)) {
      throw new WebContainerError(
        getBlockedCommandMessage(fullCommand),
        'BLOCKED_COMMAND'
      );
    }

    try {
      const process = await this.container.spawn(command, args, {
        cwd: options.cwd,
        env: options.env,
      });

      const pid = this.nextPid++;
      const processInfo: ProcessInfo = {
        pid,
        command,
        args,
        startTime: new Date(),
        status: 'running',
      };

      this.processes.set(pid, processInfo);

      // Stream stdout
      if (options.onData) {
        process.output.pipeTo(
          new WritableStream({
            write(data) {
              options.onData?.(data);
            },
          })
        );
      }

      // Handle process completion
      process.exit.then((exitCode) => {
        processInfo.status = exitCode === 0 ? 'completed' : 'failed';
        this.processes.set(pid, processInfo);
      });

      return processInfo;
    } catch (error) {
      throw new WebContainerError(
        `Failed to spawn process: ${command}`,
        'SPAWN_ERROR',
        error
      );
    }
  }

  /**
   * Read file contents
   * @debugTimestamp 2025-09-30 - Fixed encoding parameter to use BufferEncoding type
   */
  async readFile(path: string, encoding?: BufferEncoding | null): Promise<string | Uint8Array> {
    await this.boot();

    if (!this.container) {
      throw new WebContainerError(
        'WebContainer not initialized',
        'NOT_INITIALIZED'
      );
    }

    try {
      if (encoding) {
        return await this.container.fs.readFile(path, encoding);
      } else {
        return await this.container.fs.readFile(path);
      }
    } catch (error) {
      throw new WebContainerError(
        `Failed to read file: ${path}`,
        'READ_ERROR',
        error
      );
    }
  }

  /**
   * Write file contents
   */
  async writeFile(path: string, content: string | Uint8Array): Promise<void> {
    await this.boot();

    if (!this.container) {
      throw new WebContainerError(
        'WebContainer not initialized',
        'NOT_INITIALIZED'
      );
    }

    try {
      await this.container.fs.writeFile(path, content);
    } catch (error) {
      throw new WebContainerError(
        `Failed to write file: ${path}`,
        'WRITE_ERROR',
        error
      );
    }
  }

  /**
   * Create directory
   * @debugTimestamp 2025-09-30 - Fixed mkdir to handle overload signatures correctly
   */
  async mkdir(path: string, options?: { recursive?: boolean }): Promise<void | string> {
    await this.boot();

    if (!this.container) {
      throw new WebContainerError(
        'WebContainer not initialized',
        'NOT_INITIALIZED'
      );
    }

    try {
      if (options?.recursive === true) {
        return await this.container.fs.mkdir(path, { recursive: true });
      } else {
        await this.container.fs.mkdir(path, { recursive: false });
      }
    } catch (error) {
      throw new WebContainerError(
        `Failed to create directory: ${path}`,
        'MKDIR_ERROR',
        error
      );
    }
  }

  /**
   * Read directory contents
   */
  async readdir(path: string): Promise<DirectoryEntry[]> {
    await this.boot();

    if (!this.container) {
      throw new WebContainerError(
        'WebContainer not initialized',
        'NOT_INITIALIZED'
      );
    }

    try {
      const entries = await this.container.fs.readdir(path, {
        withFileTypes: true,
      });

      return entries.map((entry) => ({
        name: entry.name,
        isDirectory: entry.isDirectory(),
        isFile: entry.isFile(),
      }));
    } catch (error) {
      throw new WebContainerError(
        `Failed to read directory: ${path}`,
        'READDIR_ERROR',
        error
      );
    }
  }

  /**
   * Remove file or directory
   */
  async rm(path: string, options?: { recursive?: boolean }): Promise<void> {
    await this.boot();

    if (!this.container) {
      throw new WebContainerError(
        'WebContainer not initialized',
        'NOT_INITIALIZED'
      );
    }

    // Safety check - prevent removing root
    if (path === '/' || path === '.') {
      throw new WebContainerError(
        'Cannot remove root directory',
        'INVALID_PATH'
      );
    }

    try {
      await this.container.fs.rm(path, { recursive: options?.recursive });
    } catch (error) {
      throw new WebContainerError(
        `Failed to remove: ${path}`,
        'REMOVE_ERROR',
        error
      );
    }
  }

  /**
   * Rename/move file or directory
   */
  async rename(oldPath: string, newPath: string): Promise<void> {
    await this.boot();

    if (!this.container) {
      throw new WebContainerError(
        'WebContainer not initialized',
        'NOT_INITIALIZED'
      );
    }

    try {
      // Read old file
      const content = await this.container.fs.readFile(oldPath);

      // Write to new location
      await this.container.fs.writeFile(newPath, content);

      // Remove old file
      await this.container.fs.rm(oldPath);
    } catch (error) {
      throw new WebContainerError(
        `Failed to rename: ${oldPath} -> ${newPath}`,
        'RENAME_ERROR',
        error
      );
    }
  }

  /**
   * Get file/directory stats
   * @debugTimestamp 2025-09-30 - Replaced stat() with readdir-based approach since FileSystemAPI doesn't have stat
   */
  async stat(path: string): Promise<FileStats> {
    await this.boot();

    if (!this.container) {
      throw new WebContainerError(
        'WebContainer not initialized',
        'NOT_INITIALIZED'
      );
    }

    try {
      // WebContainer FileSystemAPI doesn't have stat, so we use readdir on parent directory
      const parts = path.split('/').filter(Boolean);
      const fileName = parts.pop() || '';
      const parentDir = parts.length > 0 ? '/' + parts.join('/') : '/';

      const entries = await this.container.fs.readdir(parentDir, {
        withFileTypes: true,
      });

      const entry = entries.find((e) => e.name === fileName);

      if (!entry) {
        throw new Error('File or directory not found');
      }

      // Note: WebContainer's readdir doesn't provide size or mtime
      return {
        isFile: entry.isFile(),
        isDirectory: entry.isDirectory(),
        size: 0, // Not available via readdir
        mtime: undefined, // Not available via readdir
      };
    } catch (error) {
      throw new WebContainerError(
        `Failed to stat: ${path}`,
        'STAT_ERROR',
        error
      );
    }
  }

  /**
   * Watch for file changes
   */
  watch(path: string, callback: WatchCallback): Unsubscribe {
    const watchers = this.watchers.get(path) || new Set();
    watchers.add(callback);
    this.watchers.set(path, watchers);

    // Return unsubscribe function
    return () => {
      const watchers = this.watchers.get(path);
      if (watchers) {
        watchers.delete(callback);
        if (watchers.size === 0) {
          this.watchers.delete(path);
        }
      }
    };
  }

  /**
   * Trigger file change watchers
   */
  private triggerWatchers(path: string, event: 'change' | 'rename'): void {
    const watchers = this.watchers.get(path);
    if (watchers) {
      const filename = path.split('/').pop() || '';
      watchers.forEach((callback) => callback(event, filename));
    }
  }

  /**
   * List running processes
   */
  listProcesses(): ProcessInfo[] {
    return Array.from(this.processes.values());
  }

  /**
   * Kill a process
   */
  async killProcess(pid: number): Promise<void> {
    const processInfo = this.processes.get(pid);
    if (processInfo) {
      processInfo.status = 'failed';
      this.processes.delete(pid);
    }
  }

  /**
   * Mount a file system tree
   */
  async mount(tree: FileSystemTree): Promise<void> {
    await this.boot();

    if (!this.container) {
      throw new WebContainerError(
        'WebContainer not initialized',
        'NOT_INITIALIZED'
      );
    }

    try {
      await this.container.mount(tree);
    } catch (error) {
      throw new WebContainerError(
        'Failed to mount file system',
        'MOUNT_ERROR',
        error
      );
    }
  }

  /**
   * Get WebContainer instance (for advanced use)
   */
  getContainer(): WebContainer | null {
    return this.container;
  }

  /**
   * Reset WebContainer (for testing)
   */
  async reset(): Promise<void> {
    this.container = null;
    this.bootPromise = null;
    this.isBooting = false;
    this.processes.clear();
    this.watchers.clear();
    this.nextPid = 1;
  }
}

// Export singleton instance
export const webcontainer = WebContainerManager.getInstance();
export default webcontainer;
