export interface ExecutionEngine {
  name: string;
  capabilities: EngineCapabilities;
  isAvailable(): Promise<boolean>;
  createSession(opts: SessionOptions): Promise<ExecutionSession>;
  execute(session: ExecutionSession, cmd: Command): Promise<ExecutionResult>;
  destroySession(sessionId: string): Promise<void>;
}

export interface EngineCapabilities {
  languages: string[];
  packages: string[];
  filesystem: boolean;
  network: boolean;
  maxMemoryMB: number;
  maxExecutionTimeMs: number;
}

export interface SessionOptions {
  projectId: string;
  userId: string;
  orgId?: string;
}

export interface ExecutionSession {
  id: string;
  engineType: string;
  projectId: string;
  userId: string;
  createdAt: Date;
}

export interface Command {
  program: string;
  args?: string[];
  cwd?: string;
  env?: Record<string, string>;
}

export interface ExecutionResult {
  sessionId: string;
  exitCode: number;
  stdout: string;
  stderr: string;
  executionTimeMs: number;
}

export const WEBCONTAINER_BLOCKED_COMMANDS = [
  'python', 'pip', 'conda', 'poetry',
  'apt', 'apt-get', 'yum', 'brew',
  'sudo', 'docker', 'systemctl',
  'curl', 'wget', 'ssh', 'scp'
] as const;
