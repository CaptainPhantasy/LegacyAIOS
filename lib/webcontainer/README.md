# WebContainer Manager

A comprehensive WebContainer management system for LegacyAI OS that enables browser-based code execution and file system access.

## Overview

The WebContainer Manager provides a singleton interface to interact with StackBlitz's WebContainer API, enabling:

- **Real-time code execution** in a Node.js environment running entirely in the browser
- **Virtual file system** with full CRUD operations
- **Process management** for long-running tasks
- **Security restrictions** to prevent dangerous operations
- **Streaming output** for real-time command feedback

## Architecture

```
lib/webcontainer/
├── manager.ts           # Main singleton manager class
├── types.ts             # TypeScript type definitions
├── blocked-commands.ts  # Security layer for command filtering
├── index.ts             # Public API exports
└── README.md           # This file
```

## Installation

The `@webcontainer/api` package is already installed. The manager is configured in `next.config.js`:

```javascript
experimental: {
  serverComponentsExternalPackages: ['@webcontainer/api']
}
```

## Usage

### Basic Example

```typescript
import webcontainer from '@/lib/webcontainer/manager';

// Boot WebContainer (lazy initialization)
await webcontainer.boot();

// Execute a command
const result = await webcontainer.execute('node -v');
console.log(result.stdout); // v18.x.x

// Read a file
const content = await webcontainer.readFile('/package.json', 'utf-8');

// Write a file
await webcontainer.writeFile('/hello.js', 'console.log("Hello World")');

// Execute the file
const { stdout } = await webcontainer.execute('node hello.js');
console.log(stdout); // Hello World
```

### API Reference

#### `boot(): Promise<void>`

Initializes the WebContainer instance. This is called automatically on first use.

```typescript
await webcontainer.boot();
```

#### `execute(command: string, options?: ExecuteOptions): Promise<CommandResult>`

Execute a shell command and wait for completion.

```typescript
const result = await webcontainer.execute('ls -la', {
  cwd: '/src',
  timeout: 5000
});

console.log(result.stdout);  // Command output
console.log(result.stderr);  // Error output
console.log(result.exitCode); // 0 for success
```

**Options:**
- `cwd?: string` - Working directory
- `env?: Record<string, string>` - Environment variables
- `timeout?: number` - Command timeout in milliseconds

#### `spawn(command: string, args: string[], options?: SpawnOptions): Promise<ProcessInfo>`

Spawn a long-running process with streaming output.

```typescript
const process = await webcontainer.spawn('npm', ['install'], {
  cwd: '/project',
  onData: (data) => console.log(data),
  onError: (error) => console.error(error)
});

console.log(`Process started with PID ${process.pid}`);
```

#### `readFile(path: string, encoding?: 'utf-8' | 'buffer'): Promise<string | Uint8Array>`

Read file contents.

```typescript
const content = await webcontainer.readFile('/README.md', 'utf-8');
```

#### `writeFile(path: string, content: string | Uint8Array): Promise<void>`

Write file contents.

```typescript
await webcontainer.writeFile('/config.json', JSON.stringify(config, null, 2));
```

#### `mkdir(path: string, options?: { recursive?: boolean }): Promise<void>`

Create a directory.

```typescript
await webcontainer.mkdir('/src/components', { recursive: true });
```

#### `readdir(path: string): Promise<DirectoryEntry[]>`

List directory contents.

```typescript
const entries = await webcontainer.readdir('/src');
entries.forEach(entry => {
  console.log(`${entry.name} (${entry.isDirectory ? 'dir' : 'file'})`);
});
```

#### `rm(path: string, options?: { recursive?: boolean }): Promise<void>`

Remove a file or directory.

```typescript
await webcontainer.rm('/temp/old-file.txt');
await webcontainer.rm('/temp', { recursive: true });
```

#### `rename(oldPath: string, newPath: string): Promise<void>`

Rename or move a file.

```typescript
await webcontainer.rename('/old-name.txt', '/new-name.txt');
```

#### `stat(path: string): Promise<FileStats>`

Get file/directory statistics.

```typescript
const stats = await webcontainer.stat('/package.json');
console.log(`Size: ${stats.size} bytes`);
console.log(`Is file: ${stats.isFile}`);
console.log(`Modified: ${stats.mtime}`);
```

#### `watch(path: string, callback: WatchCallback): Unsubscribe`

Watch for file changes.

```typescript
const unsubscribe = webcontainer.watch('/src', (event, filename) => {
  console.log(`${event}: ${filename}`);
});

// Later: unsubscribe()
```

#### `mount(tree: FileSystemTree): Promise<void>`

Mount a complete file system tree.

```typescript
await webcontainer.mount({
  'src': {
    directory: {
      'index.js': {
        file: {
          contents: 'console.log("Hello")'
        }
      }
    }
  },
  'package.json': {
    file: {
      contents: JSON.stringify({ name: 'my-app' })
    }
  }
});
```

#### `listProcesses(): ProcessInfo[]`

List all running processes.

```typescript
const processes = webcontainer.listProcesses();
processes.forEach(proc => {
  console.log(`PID ${proc.pid}: ${proc.command} ${proc.args.join(' ')}`);
});
```

#### `killProcess(pid: number): Promise<void>`

Kill a running process.

```typescript
await webcontainer.killProcess(12345);
```

## Security

The WebContainer Manager includes built-in security restrictions to prevent dangerous operations:

### Blocked Commands

The following commands are blocked by default:

- **Destructive operations**: `rm -rf /`, `dd`, `mkfs`, `fdisk`
- **System modifications**: `sudo`, `su`, `passwd`, `shutdown`, `reboot`
- **Package managers**: `pip`, `conda`, `poetry`, `brew`, `apt`, `yum`
- **Network operations**: `curl`, `wget`, `ssh`, `ftp` (can be configured)
- **Process manipulation**: `killall`, `pkill`

### Custom Security Checks

```typescript
import { isCommandBlocked, getBlockedCommandMessage } from '@/lib/webcontainer/blocked-commands';

if (isCommandBlocked('rm -rf /')) {
  console.error(getBlockedCommandMessage('rm -rf /'));
}
```

### Sanitization

```typescript
import { sanitizeCommand } from '@/lib/webcontainer/blocked-commands';

const safe = sanitizeCommand('echo "hello" && rm -rf /');
// Removes dangerous characters: echo hello  rm rf
```

## Integration Examples

### Terminal App

The Terminal app (`/app/apps/terminal/page.tsx`) demonstrates:
- XTerm.js integration for terminal UI
- Real-time command execution
- Streaming output
- Command history
- Error handling

```typescript
// Execute command in terminal
const result = await webcontainer.execute(command);
term.writeln(result.stdout);
```

### File Explorer App

The File Explorer app (`/app/apps/file-explorer/page.tsx`) demonstrates:
- File tree navigation
- CRUD operations on files/folders
- File preview
- Copy/paste operations
- Context menus

```typescript
// Load file system recursively
const buildTree = async (dirPath: string): Promise<FileNode> => {
  const entries = await webcontainer.readdir(dirPath);
  // Build tree structure...
};
```

## Demo Commands

Try these commands in the Terminal app:

### Basic Commands
```bash
# Check Node version
node -v

# List files
ls -la

# View a file
cat package.json

# Run JavaScript
node index.js
```

### File Operations
```bash
# Create a new file
echo "console.log('test')" > test.js

# Run the file
node test.js

# Create directory
mkdir myapp

# Navigate
cd myapp
```

### NPM Operations
```bash
# Initialize project
npm init -y

# Install package (if npm registry is configured)
npm install lodash

# Run scripts
npm run start
```

### Advanced Examples
```bash
# Create a simple web server
cat > server.js << 'EOF'
const http = require('http');
const server = http.createServer((req, res) => {
  res.writeHead(200, {'Content-Type': 'text/plain'});
  res.end('Hello from WebContainer!');
});
server.listen(3000, () => console.log('Server running on port 3000'));
EOF

# Run the server
node server.js
```

## Error Handling

All operations throw `WebContainerError` with detailed error information:

```typescript
import { WebContainerError } from '@/lib/webcontainer/manager';

try {
  await webcontainer.readFile('/nonexistent.txt');
} catch (error) {
  if (error instanceof WebContainerError) {
    console.error(`Error ${error.code}: ${error.message}`);
    console.error('Details:', error.details);
  }
}
```

### Error Codes

- `BOOT_ERROR` - WebContainer failed to boot
- `NOT_INITIALIZED` - Operation attempted before boot
- `EXECUTION_ERROR` - Command execution failed
- `SPAWN_ERROR` - Process spawn failed
- `READ_ERROR` - File read failed
- `WRITE_ERROR` - File write failed
- `MKDIR_ERROR` - Directory creation failed
- `READDIR_ERROR` - Directory read failed
- `REMOVE_ERROR` - File/directory removal failed
- `RENAME_ERROR` - Rename operation failed
- `STAT_ERROR` - File stat failed
- `MOUNT_ERROR` - File system mount failed
- `BLOCKED_COMMAND` - Command blocked by security
- `INVALID_PATH` - Invalid file path

## Performance Considerations

### Boot Time
- First boot takes ~1-2 seconds
- Subsequent operations are instant
- Boot is cached in singleton pattern

### File System
- Virtual file system is in-memory
- Fast read/write operations
- Limited by browser memory

### Process Execution
- Node.js runtime in browser
- Near-native performance for JS/TS
- No Python, Ruby, or other runtimes

## Limitations

1. **Browser-only**: WebContainer only works in browser environments
2. **Node.js only**: No Python, Ruby, Go, or other runtimes
3. **Network restrictions**: Limited outbound network access
4. **Memory limits**: Constrained by browser memory
5. **No sudo**: No system-level operations
6. **Package managers**: Only npm is fully supported

## Future Enhancements

- [ ] AI-powered command suggestions
- [ ] Command history persistence
- [ ] File watching with real-time updates
- [ ] Terminal multiplexing (multiple sessions)
- [ ] Port forwarding for web servers
- [ ] Package.json auto-install
- [ ] Git integration
- [ ] Collaborative editing
- [ ] Save/load workspace snapshots

## Troubleshooting

### WebContainer won't boot
- Check browser compatibility (Chrome, Edge, Firefox)
- Ensure secure context (HTTPS or localhost)
- Check browser console for errors

### Commands not working
- Verify command is not blocked
- Check working directory
- Ensure WebContainer is booted

### File operations failing
- Check file paths (use absolute paths)
- Verify file/directory exists
- Check permissions

## Resources

- [WebContainer API Documentation](https://webcontainers.io/api)
- [StackBlitz WebContainer](https://webcontainers.io/)
- [XTerm.js Documentation](https://xtermjs.org/)

## License

Part of LegacyAI OS - See project license for details.
