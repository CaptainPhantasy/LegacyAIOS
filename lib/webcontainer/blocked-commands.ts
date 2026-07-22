/**
 * Blocked Commands Security List
 * Prevents execution of dangerous or resource-intensive commands
 */

export const BLOCKED_COMMANDS = [
  // Destructive file operations
  'rm -rf /',
  'rm -rf ~',
  'rm -rf *',
  'sudo rm',
  'dd',

  // System modification
  'mkfs',
  'fdisk',
  'parted',
  'shutdown',
  'reboot',
  'halt',
  'poweroff',

  // Package managers that might be resource-intensive
  'pip',
  'pip3',
  'conda',
  'poetry',
  'gem',
  'brew',
  'apt',
  'apt-get',
  'yum',
  'dnf',
  'pacman',

  // System access
  'sudo',
  'su',
  'passwd',
  'chown',
  'chmod 777',

  // Network operations (can be restricted)
  'curl',
  'wget',
  'nc',
  'netcat',
  'telnet',
  'ssh',
  'ftp',
  'sftp',

  // Process manipulation
  'kill -9 -1',
  'killall',
  'pkill',

  // Infinite loops / resource exhaustion
  'fork bomb',
  ':(){ :|:& };:',
];

export const BLOCKED_PATTERNS = [
  /rm\s+-rf\s+\//,  // rm -rf with root path
  /sudo\s+/,         // Any sudo command
  /chmod\s+777/,     // Overly permissive chmod
  />\s*\/dev\//,     // Writing to device files
];

/**
 * Check if a command is blocked for security reasons
 */
export function isCommandBlocked(command: string): boolean {
  const normalizedCommand = command.trim().toLowerCase();

  // Check exact matches
  for (const blocked of BLOCKED_COMMANDS) {
    if (normalizedCommand.includes(blocked.toLowerCase())) {
      return true;
    }
  }

  // Check regex patterns
  for (const pattern of BLOCKED_PATTERNS) {
    if (pattern.test(command)) {
      return true;
    }
  }

  return false;
}

/**
 * Get a user-friendly error message for blocked commands
 */
export function getBlockedCommandMessage(command: string): string {
  return `Command blocked for security: "${command}"\n\nThis command has been blocked to protect the WebContainer environment.\nBlocked commands include:\n- Destructive file operations (rm -rf /)\n- System modifications (sudo, chmod 777)\n- Heavy package managers (pip, conda, brew)\n- Direct network operations (curl, wget)\n\nFor npm packages, use: npm install <package>\nFor file operations, use standard Unix commands without destructive flags.`;
}

/**
 * Sanitize command for safe execution
 */
export function sanitizeCommand(command: string): string {
  return command
    .replace(/[;&|`$()]/g, '') // Remove command injection characters
    .trim();
}
