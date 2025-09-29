// lib/execution/engines/webcontainer.client.tsx
'use client';

import type { ExecutionEngine, SessionOptions, ExecutionSession, Command, ExecutionResult } from '../types';

type WebContainer = any; // We'll import it dynamically

export class WebContainerEngine implements ExecutionEngine {
  name = 'webcontainer';
  private containers = new Map<string, WebContainer>();
  
  capabilities = {
    languages: ['javascript', 'typescript', 'node'],
    packages: ['npm', 'pnpm', 'yarn'],
    filesystem: true,
    network: false,
    maxMemoryMB: 512,
    maxExecutionTimeMs: 30000
  };
  
  async isAvailable(): Promise<boolean> {
    if (typeof window === 'undefined') return false;
    if (!('Worker' in window)) return false;
    if ('ontouchstart' in window) return false; // Skip mobile
    return true;
  }
  
  async createSession(opts: SessionOptions): Promise<ExecutionSession> {
    // Dynamic import to avoid server-side issues
    const { WebContainer: WC } = await import('@webcontainer/api');
    
    const container = await WC.boot();
    const session: ExecutionSession = {
      id: crypto.randomUUID(),
      engineType: this.name,
      projectId: opts.projectId,
      userId: opts.userId,
      createdAt: new Date()
    };
    
    await container.mount({
      'package.json': {
        file: {
          contents: JSON.stringify({
            name: 'workspace',
            type: 'module',
            dependencies: {}
          }, null, 2)
        }
      }
    });
    
    this.containers.set(session.id, container);
    return session;
  }
  
  async execute(session: ExecutionSession, cmd: Command): Promise<ExecutionResult> {
    const container = this.containers.get(session.id);
    if (!container) throw new Error('Session not found');
    
    const startTime = Date.now();
    const process = await container.spawn(cmd.program, cmd.args || []);
    
    let stdout = '';
    const reader = process.output.getReader();
    const decoder = new TextDecoder();
    
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      stdout += typeof value === 'string' ? value : decoder.decode(value, { stream: true });
    }
    
    const exitCode = await process.exit;
    
    return {
      sessionId: session.id,
      exitCode: exitCode || 0,
      stdout,
      stderr: '',
      executionTimeMs: Date.now() - startTime
    };
  }
  
  async destroySession(sessionId: string): Promise<void> {
    const container = this.containers.get(sessionId);
    if (container) {
      await container.teardown();
      this.containers.delete(sessionId);
    }
  }
}
