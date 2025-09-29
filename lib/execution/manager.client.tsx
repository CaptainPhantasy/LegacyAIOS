// lib/execution/manager.client.tsx
'use client';

import { WebContainerEngine } from './engines/webcontainer.client';
import type { ExecutionEngine, Command, ExecutionResult, SessionOptions } from './types';

export class ExecutionManager {
  private engines: ExecutionEngine[] = [];
  private sessions = new Map<string, any>();
  
  constructor() {
    // Only initialize engines on client side
    if (typeof window !== 'undefined') {
      this.engines.push(new WebContainerEngine());
    }
  }
  
  async getAvailableEngine(): Promise<ExecutionEngine | null> {
    for (const engine of this.engines) {
      if (await engine.isAvailable()) {
        return engine;
      }
    }
    return null;
  }
  
  async executeCommand(
    commandLine: string, 
    opts: SessionOptions & { user: { plan: string } }
  ): Promise<ExecutionResult> {
    const engine = await this.getAvailableEngine();
    if (!engine) {
      throw new Error('No execution engine available');
    }
    
    // Parse command line
    const [program, ...args] = commandLine.trim().split(/\s+/);
    
    // Create or get session
    let session = this.sessions.get(opts.projectId);
    if (!session) {
      session = await engine.createSession(opts);
      this.sessions.set(opts.projectId, session);
    }
    
    const cmd: Command = {
      program,
      args
    };
    
    return await engine.execute(session, cmd);
  }
  
  async cleanup(projectId: string): Promise<void> {
    const session = this.sessions.get(projectId);
    if (session) {
      const engine = this.engines.find(e => e.name === session.engineType);
      if (engine) {
        await engine.destroySession(session.id);
      }
      this.sessions.delete(projectId);
    }
  }
}
