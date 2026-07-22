'use client';
/**
 * Terminal App with AI Diagnostics
 *
 * Last updated: 2025-09-30
 * Agent: Phase3-TerminalEnhancement
 *
 * Purpose: WebContainer-powered terminal with AI diagnostics features.
 * Provides command suggestions, error explanations, and intelligent analysis.
 *
 * Integration: Uses useAgentExecute hook from @/lib/agents/hooks/use-agent.ts
 * for AI features. Integrates webcontainer and analysis tools for diagnostics.
 */
export const dynamic = 'force-dynamic';

import { useState, useEffect, useRef } from 'react';
import webcontainer from '@/lib/webcontainer/manager';
import type { Terminal as XTerm } from '@xterm/xterm';
import type { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';
import { Loader2, X, Terminal as TerminalIcon, Info, Sparkles, AlertCircle, Lightbulb } from 'lucide-react';
import { useAgentExecute } from '@/lib/agents/hooks/use-agent';

interface HistoryEntry {
  command: string;
  output: string;
  timestamp: Date;
  exitCode: number;
  stderr?: string;
}

interface AIDiagnostic {
  command: string;
  error: string;
  suggestion: string;
  analysis: string;
  timestamp: Date;
}

export default function TerminalApp() {
  const [isBooting, setIsBooting] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentCommand, setCurrentCommand] = useState('');
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [processes, setProcesses] = useState(0);
  const [lastError, setLastError] = useState<HistoryEntry | null>(null);
  const [showAIPanel, setShowAIPanel] = useState(false);
  const [aiDiagnostics, setAiDiagnostics] = useState<AIDiagnostic[]>([]);

  const terminalRef = useRef<HTMLDivElement>(null);
  const xtermRef = useRef<XTerm | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);

  // AI agent hook for diagnostics
  const { execute: executeAgent, isLoading: aiLoading, response: aiResponse } = useAgentExecute();

  // Initialize WebContainer and XTerm
  useEffect(() => {
    let mounted = true;

    const initialize = async () => {
      try {
        console.log('[Terminal] Initializing WebContainer...');
        const [{ Terminal }, { FitAddon: FitAddonConstructor }] = await Promise.all([
          import('@xterm/xterm'),
          import('@xterm/addon-fit'),
        ]);
        await webcontainer.boot();

        if (!mounted) return;

        // Initialize XTerm terminal
        if (terminalRef.current && !xtermRef.current) {
          const term = new Terminal({
            cursorBlink: true,
            fontSize: 14,
            fontFamily: 'Menlo, Monaco, "Courier New", monospace',
            theme: {
              background: '#1a1a1a',
              foreground: '#e0e0e0',
              cursor: '#10b981',
              selectionBackground: '#10b98140',
            },
            rows: 30,
            cols: 100,
          });

          const fitAddon = new FitAddonConstructor();
          term.loadAddon(fitAddon);
          term.open(terminalRef.current);
          fitAddon.fit();

          xtermRef.current = term;
          fitAddonRef.current = fitAddon;

          // Welcome message
          term.writeln('\x1b[1;32m╔═══════════════════════════════════════════════════════╗\x1b[0m');
          term.writeln('\x1b[1;32m║     Welcome to LegacyAI OS WebContainer Terminal     ║\x1b[0m');
          term.writeln('\x1b[1;32m╚═══════════════════════════════════════════════════════╝\x1b[0m');
          term.writeln('');
          term.writeln('\x1b[36mNode version:\x1b[0m ' + 'v18+');
          term.writeln('\x1b[36mPlatform:\x1b[0m WebContainer (Browser-based)');
          term.writeln('');
          term.writeln('\x1b[33mTry commands:\x1b[0m');
          term.writeln('  • node -v          - Check Node version');
          term.writeln('  • ls               - List files');
          term.writeln('  • cat README.md    - View files');
          term.writeln('  • node index.js    - Run JavaScript');
          term.writeln('  • npm install      - Install packages');
          term.writeln('');
          term.write('$ ');

          // Handle terminal input
          let currentLine = '';
          term.onData((data) => {
            const code = data.charCodeAt(0);

            if (code === 13) {
              // Enter key
              term.writeln('');
              if (currentLine.trim()) {
                executeCommand(currentLine.trim(), term);
              } else {
                term.write('$ ');
              }
              currentLine = '';
            } else if (code === 127) {
              // Backspace
              if (currentLine.length > 0) {
                currentLine = currentLine.slice(0, -1);
                term.write('\b \b');
              }
            } else if (code === 3) {
              // Ctrl+C
              term.writeln('^C');
              term.write('$ ');
              currentLine = '';
            } else if (code >= 32 && code <= 126) {
              // Printable characters
              currentLine += data;
              term.write(data);
            }
          });
        }

        setIsBooting(false);
        console.log('[Terminal] WebContainer ready');
      } catch (err) {
        console.error('[Terminal] Initialization failed:', err);
        if (mounted) {
          setError(err instanceof Error ? err.message : 'Failed to initialize WebContainer');
          setIsBooting(false);
        }
      }
    };

    initialize();

    // Handle window resize
    const handleResize = () => {
      if (fitAddonRef.current) {
        fitAddonRef.current.fit();
      }
    };
    window.addEventListener('resize', handleResize);

    return () => {
      mounted = false;
      window.removeEventListener('resize', handleResize);
      if (xtermRef.current) {
        xtermRef.current.dispose();
        xtermRef.current = null;
      }
    };
  }, []);

  // Execute command in WebContainer
  const executeCommand = async (command: string, term: XTerm) => {
    const startTime = Date.now();

    try {
      // Show execution status
      term.writeln(`\x1b[90m[Running: ${command}]\x1b[0m`);

      const result = await webcontainer.execute(command);

      // Display output
      if (result.stdout) {
        const lines = result.stdout.split('\n');
        lines.forEach((line) => {
          if (line) term.writeln(line);
        });
      }

      if (result.stderr) {
        const lines = result.stderr.split('\n');
        lines.forEach((line) => {
          if (line) term.writeln(`\x1b[31m${line}\x1b[0m`);
        });
      }

      // Show execution time
      const duration = Date.now() - startTime;
      if (result.exitCode === 0) {
        term.writeln(`\x1b[90m[Completed in ${duration}ms]\x1b[0m`);
      } else {
        term.writeln(`\x1b[31m[Failed with exit code ${result.exitCode} in ${duration}ms]\x1b[0m`);
      }

      // Add to history
      const historyEntry: HistoryEntry = {
        command,
        output: result.stdout,
        stderr: result.stderr,
        timestamp: new Date(),
        exitCode: result.exitCode,
      };

      setHistory((prev) => [...prev, historyEntry]);

      // Track errors for AI diagnostics
      if (result.exitCode !== 0 && result.stderr) {
        setLastError(historyEntry);
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Command failed';
      term.writeln(`\x1b[31mError: ${errorMsg}\x1b[0m`);

      // Track exception errors
      const errorEntry: HistoryEntry = {
        command,
        output: '',
        stderr: errorMsg,
        timestamp: new Date(),
        exitCode: 1,
      };
      setHistory((prev) => [...prev, errorEntry]);
      setLastError(errorEntry);
    }

    term.write('$ ');
  };

  // AI Diagnostics - Analyze error and provide suggestions
  const analyzeError = async (entry: HistoryEntry) => {
    if (!entry.stderr) return;

    try {
      const prompt = `You are a terminal expert. Analyze this command error and provide:
1. A brief explanation of what went wrong
2. A specific fix or workaround
3. Alternative commands that might achieve the goal

Command: ${entry.command}
Error: ${entry.stderr}
Exit Code: ${entry.exitCode}

Provide a clear, concise response in markdown format.`;

      const result = await executeAgent({
        prompt,
        tools: ['analysis', 'webcontainer'],
        context: {
          command: entry.command,
          error: entry.stderr,
          exitCode: entry.exitCode,
          recentHistory: history.slice(-5).map(h => `$ ${h.command}`).join('\n'),
        },
      });

      if (result) {
        const diagnostic: AIDiagnostic = {
          command: entry.command,
          error: entry.stderr,
          suggestion: result.content,
          analysis: result.content,
          timestamp: new Date(),
        };

        setAiDiagnostics((prev) => [...prev, diagnostic]);
        setShowAIPanel(true);

        // Display in terminal
        if (xtermRef.current) {
          xtermRef.current.writeln('');
          xtermRef.current.writeln('\x1b[36m━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\x1b[0m');
          xtermRef.current.writeln('\x1b[1;36m✨ AI Diagnostic\x1b[0m');
          xtermRef.current.writeln('\x1b[36m━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\x1b[0m');
          result.content.split('\n').forEach(line => {
            xtermRef.current?.writeln(`\x1b[36m${line}\x1b[0m`);
          });
          xtermRef.current.writeln('\x1b[36m━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\x1b[0m');
          xtermRef.current.writeln('');
        }
      }
    } catch (err) {
      console.error('[Terminal AI] Analysis failed:', err);
      if (xtermRef.current) {
        xtermRef.current.writeln('\x1b[31m✗ AI analysis failed\x1b[0m');
      }
    }
  };

  // Command suggestions based on history
  const getSuggestions = async () => {
    if (history.length === 0) return;

    try {
      const recentCommands = history.slice(-10).map(h => h.command).join('\n');
      const prompt = `Based on these recent terminal commands, suggest 3 useful next commands:

${recentCommands}

Provide only the commands, one per line, no explanations.`;

      const result = await executeAgent({
        prompt,
        tools: ['analysis'],
        context: { recentHistory: recentCommands },
      });

      if (result && xtermRef.current) {
        xtermRef.current.writeln('');
        xtermRef.current.writeln('\x1b[33m💡 Suggested commands:\x1b[0m');
        result.content.split('\n').forEach(line => {
          if (line.trim()) {
            xtermRef.current?.writeln(`  \x1b[33m${line.trim()}\x1b[0m`);
          }
        });
        xtermRef.current.writeln('');
      }
    } catch (err) {
      console.error('[Terminal AI] Suggestions failed:', err);
    }
  };

  // Simple command input for fallback UI
  const handleSimpleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentCommand.trim()) return;

    try {
      const result = await webcontainer.execute(currentCommand);

      const entry: HistoryEntry = {
        command: currentCommand,
        output: result.stdout,
        stderr: result.stderr,
        timestamp: new Date(),
        exitCode: result.exitCode,
      };

      setHistory((prev) => [...prev, entry]);

      if (result.exitCode !== 0 && result.stderr) {
        setLastError(entry);
      }

      setCurrentCommand('');
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Command failed';
      const errorEntry: HistoryEntry = {
        command: currentCommand,
        output: '',
        stderr: errorMsg,
        timestamp: new Date(),
        exitCode: 1,
      };
      setHistory((prev) => [...prev, errorEntry]);
      setLastError(errorEntry);
    }
  };

  const clearHistory = () => {
    setHistory([]);
    if (xtermRef.current) {
      xtermRef.current.clear();
      xtermRef.current.write('$ ');
    }
  };

  const updateProcessCount = async () => {
    const procs = webcontainer.listProcesses();
    setProcesses(procs.filter((p) => p.status === 'running').length);
  };

  useEffect(() => {
    const interval = setInterval(updateProcessCount, 1000);
    return () => clearInterval(interval);
  }, []);

  if (error) {
    return (
      <div className="flex h-full items-center justify-center bg-slate-900 text-white">
        <div className="max-w-md text-center">
          <div className="mb-4 text-rose-400">
            <X size={48} className="mx-auto" />
          </div>
          <h2 className="mb-2 text-xl font-semibold">WebContainer Error</h2>
          <p className="mb-4 text-sm text-slate-400">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold hover:bg-emerald-400"
          >
            Reload Terminal
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full">
      {/* Sidebar */}
      <aside className="w-72 border-r border-black/20 bg-slate-900 text-slate-300 px-4 py-6">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-sm font-semibold text-white uppercase tracking-wide flex items-center gap-2">
            <TerminalIcon size={16} />
            Terminal
          </h1>
          <button
            onClick={clearHistory}
            className="rounded-md bg-emerald-500 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-400"
          >
            Clear
          </button>
        </div>

        {/* Status */}
        <div className="mb-6 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Status:</span>
            <span className={isBooting ? 'text-amber-400' : 'text-emerald-400'}>
              {isBooting ? 'Booting...' : 'Ready'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Running:</span>
            <span className="text-white">{processes} process(es)</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400">History:</span>
            <span className="text-white">{history.length} command(s)</span>
          </div>
        </div>

        {/* Info */}
        <div className="rounded-lg bg-blue-500/10 border border-blue-500/30 p-3 text-xs text-blue-300">
          <div className="flex items-start gap-2 mb-2">
            <Info size={14} className="mt-0.5 flex-shrink-0" />
            <div className="font-semibold">WebContainer Powered</div>
          </div>
          <ul className="space-y-1 text-blue-200/80">
            <li>✓ Real Node.js runtime</li>
            <li>✓ npm package support</li>
            <li>✓ File system access</li>
            <li>✓ Browser sandboxed</li>
          </ul>
        </div>

        {/* AI Diagnostics Panel */}
        {lastError && (
          <div className="mt-4 rounded-lg bg-amber-500/10 border border-amber-500/30 p-3 text-xs">
            <div className="flex items-start gap-2 mb-2">
              <AlertCircle size={14} className="mt-0.5 flex-shrink-0 text-amber-400" />
              <div className="font-semibold text-amber-300">Last Error Detected</div>
            </div>
            <div className="text-amber-200/80 mb-2 font-mono text-[10px]">
              $ {lastError.command}
            </div>
            <button
              onClick={() => analyzeError(lastError)}
              disabled={aiLoading}
              className="w-full rounded-md bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {aiLoading ? (
                <>
                  <Loader2 size={12} className="animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Sparkles size={12} />
                  Ask AI about this error
                </>
              )}
            </button>
          </div>
        )}

        {/* Command Suggestions */}
        <div className="mt-4">
          <button
            onClick={getSuggestions}
            disabled={aiLoading || history.length === 0}
            className="w-full rounded-md bg-purple-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-purple-400 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {aiLoading ? (
              <>
                <Loader2 size={12} className="animate-spin" />
                Thinking...
              </>
            ) : (
              <>
                <Lightbulb size={12} />
                Get AI Suggestions
              </>
            )}
          </button>
        </div>

        {/* AI Diagnostics History */}
        {aiDiagnostics.length > 0 && (
          <div className="mt-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
                AI Diagnostics
              </h3>
              <button
                onClick={() => setShowAIPanel(!showAIPanel)}
                className="text-xs text-emerald-400 hover:text-emerald-300"
              >
                {showAIPanel ? 'Hide' : 'Show'}
              </button>
            </div>
            {showAIPanel && (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {aiDiagnostics.slice(-3).reverse().map((diag, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg bg-slate-800 border border-slate-700 p-2 text-xs"
                  >
                    <div className="font-mono text-[10px] text-slate-400 mb-1">
                      $ {diag.command}
                    </div>
                    <div className="text-slate-300 text-[10px] line-clamp-3">
                      {diag.suggestion}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Blocked commands warning */}
        <div className="mt-4 rounded-lg bg-amber-500/10 border border-amber-500/30 p-3 text-xs text-amber-300">
          <div className="font-semibold mb-1">Security Restrictions</div>
          <div className="text-amber-200/80">
            Blocked: sudo, rm -rf /, curl, wget, pip, conda, and other destructive commands
          </div>
        </div>

        {/* Quick Commands */}
        <div className="mt-6">
          <h3 className="text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wide">
            Quick Commands
          </h3>
          <div className="space-y-1">
            {[
              'node -v',
              'ls -la',
              'cat package.json',
              'node index.js',
              'npm init -y',
            ].map((cmd) => (
              <button
                key={cmd}
                onClick={() => {
                  if (xtermRef.current) {
                    // Simulate typing the command
                    xtermRef.current.write(cmd);
                    setTimeout(() => {
                      xtermRef.current?.write('\r');
                    }, 100);
                  }
                }}
                className="w-full text-left px-3 py-1.5 rounded text-xs font-mono text-slate-300 hover:bg-white/5 hover:text-white transition"
              >
                {cmd}
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* Main Terminal */}
      <main className="flex-1 flex flex-col bg-slate-900">
        {isBooting ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center text-slate-400">
              <Loader2 size={48} className="animate-spin mx-auto mb-4 text-emerald-400" />
              <div className="text-lg font-semibold text-white mb-2">
                Booting WebContainer...
              </div>
              <div className="text-sm">
                Initializing Node.js runtime in your browser
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 p-4">
            <div
              ref={terminalRef}
              className="h-full rounded-lg border border-slate-700 overflow-hidden"
              style={{ backgroundColor: '#1a1a1a' }}
            />
          </div>
        )}
      </main>
    </div>
  );
}
