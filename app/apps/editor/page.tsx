/**
 * Code Editor App - Enhanced with AI Agent SDK
 *
 * Last updated: 2025-09-30
 * Agent: Phase3-EditorEnhancement
 *
 * Purpose: Monaco-based code editor with WebContainer integration and AI-powered
 * code assistance using the Agent SDK.
 *
 * Integration: Uses AgentService via useAgentExecute hook for AI code assistance,
 * refactoring, bug detection, and code explanation features.
 */

'use client';
export const dynamic = 'force-dynamic';

import { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import Editor, { OnMount, Monaco } from '@monaco-editor/react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { webcontainer } from '@/lib/webcontainer';
import { UnifiedAIService } from '@/lib/ai/unified-service';
import { useAgentExecute } from '@/lib/agents/hooks/use-agent';
import {
  Play,
  Save,
  FolderOpen,
  X,
  Settings,
  ChevronRight,
  ChevronDown,
  File,
  Folder,
  Plus,
  Terminal as TerminalIcon,
  Sparkles,
  GitBranch,
  GitCommit,
  GitPullRequest,
  Users,
  Lightbulb,
  MousePointer2,
  AlertCircle,
} from 'lucide-react';

interface AiPanelState {
  title: string;
  status: 'idle' | 'loading' | 'ready' | 'error';
  message: string;
  code?: string;
}

interface OpenFile {
  path: string;
  content: string;
  language: string;
  isDirty: boolean;
}

interface FileTreeNode {
  name: string;
  path: string;
  isDirectory: boolean;
  children?: FileTreeNode[];
  isExpanded?: boolean;
}

interface ExecutionOutput {
  stdout: string;
  stderr: string;
  exitCode: number;
  executionTime?: number;
}

interface GitStatus {
  branch: string;
  modified: string[];
  untracked: string[];
  ahead: number;
  behind: number;
}

interface CollaboratorCursor {
  id: string;
  name: string;
  color: string;
  line: number;
  column: number;
}

interface ErrorDiagnostic {
  message: string;
  line: number;
  column: number;
  severity: 'error' | 'warning' | 'info';
}

const DEFAULT_CODE = `// Welcome to LegacyAI Code Editor with WebContainer
// Your files are saved in the WebContainer file system

function helloWorld() {
  console.log('Hello, LegacyAI OS!');
  console.log('Node version:', process.version);
}

helloWorld();
`;

const LANGUAGE_EXTENSIONS: { [key: string]: string } = {
  javascript: 'js',
  typescript: 'ts',
  python: 'py',
  java: 'java',
  cpp: 'cpp',
  html: 'html',
  css: 'css',
  json: 'json',
  markdown: 'md',
};

const EXTENSION_TO_LANGUAGE: { [key: string]: string } = {
  js: 'javascript',
  ts: 'typescript',
  py: 'python',
  java: 'java',
  cpp: 'cpp',
  html: 'html',
  css: 'css',
  json: 'json',
  md: 'markdown',
};

export default function CodeEditorApp() {
  const editorRef = useRef<any>(null);
  const [openFiles, setOpenFiles] = useState<OpenFile[]>([
    {
      path: '/workspace/index.js',
      content: DEFAULT_CODE,
      language: 'javascript',
      isDirty: false,
    },
  ]);
  const [activeFileIndex, setActiveFileIndex] = useState(0);
  const [fileTree, setFileTree] = useState<FileTreeNode[]>([]);
  const [showFilePicker, setShowFilePicker] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showOutput, setShowOutput] = useState(false);
  const [executionOutput, setExecutionOutput] = useState<ExecutionOutput | null>(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [webcontainerReady, setWebcontainerReady] = useState(false);

  // Advanced features state
  const [showGitPanel, setShowGitPanel] = useState(false);
  const [gitStatus, setGitStatus] = useState<GitStatus | null>(null);
  const [showCollabPanel, setShowCollabPanel] = useState(false);
  const [collaborators] = useState<CollaboratorCursor[]>([
    { id: '1', name: 'Alice', color: '#3b82f6', line: 10, column: 5 },
    { id: '2', name: 'Bob', color: '#10b981', line: 25, column: 12 },
  ]);
  const [multiCursorMode, setMultiCursorMode] = useState(false);
  const [errorDiagnostics, setErrorDiagnostics] = useState<ErrorDiagnostic[]>([]);
  const [aiCompletionLoading, setAiCompletionLoading] = useState(false);

  // Editor settings
  const [fontSize, setFontSize] = useState(14);
  const [editorTheme, setEditorTheme] = useState<'vs-dark' | 'light' | 'vs'>('vs-dark');
  const [minimap, setMinimap] = useState(true);
  const [wordWrap, setWordWrap] = useState<'off' | 'on'>('off');

  const [aiPanel, setAiPanel] = useState<AiPanelState>({
    title: 'AI Assistant',
    status: 'idle',
    message: 'Select code and choose an AI action to see insights.',
  });
  const supabase = createClientComponentClient();
  const aiService = useRef(new UnifiedAIService()).current;

  // Agent SDK integration for enhanced AI features
  const { execute: executeAgent, isLoading: isAgentLoading, error: agentError } = useAgentExecute();
  const [showAgentPanel, setShowAgentPanel] = useState(false);
  const [agentFeature, setAgentFeature] = useState<'completion' | 'refactor' | 'bug' | 'explain' | null>(null);

  // Compute active file
  const activeFile = useMemo(() => openFiles[activeFileIndex], [openFiles, activeFileIndex]);

  const buildFileTree = useCallback(async (path: string): Promise<FileTreeNode[]> => {
    try {
      const entries = await webcontainer.readdir(path);
      const nodes: FileTreeNode[] = [];

      for (const entry of entries) {
        const fullPath = path === '/' ? `/${entry.name}` : `${path}/${entry.name}`;
        const node: FileTreeNode = {
          name: entry.name,
          path: fullPath,
          isDirectory: entry.isDirectory,
          isExpanded: false,
        };

        if (entry.isDirectory) {
          node.children = [];
        }

        nodes.push(node);
      }

      return nodes.sort((a, b) => {
        if (a.isDirectory && !b.isDirectory) return -1;
        if (!a.isDirectory && b.isDirectory) return 1;
        return a.name.localeCompare(b.name);
      });
    } catch (error) {
      console.error(`[Editor] Failed to build tree for ${path}:`, error);
      return [];
    }
  }, []);

  const toggleDirectory = useCallback(async (node: FileTreeNode) => {
    if (!node.isDirectory) return;

    const updateTree = (nodes: FileTreeNode[]): FileTreeNode[] => {
      return nodes.map((n) => {
        if (n.path === node.path) {
          return {
            ...n,
            isExpanded: !n.isExpanded,
            children: n.isExpanded ? n.children : [],
          };
        }
        if (n.children) {
          return { ...n, children: updateTree(n.children) };
        }
        return n;
      });
    };

    if (!node.isExpanded) {
      const children = await buildFileTree(node.path);
      const updateTreeWithChildren = (nodes: FileTreeNode[]): FileTreeNode[] => {
        return nodes.map((n) => {
          if (n.path === node.path) {
            return { ...n, isExpanded: true, children };
          }
          if (n.children) {
            return { ...n, children: updateTreeWithChildren(n.children) };
          }
          return n;
        });
      };
      setFileTree((prev) => updateTreeWithChildren(prev));
    } else {
      setFileTree((prev) => updateTree(prev));
    }
  }, [buildFileTree]);

  // Boot WebContainer on mount
  const loadFileTree = useCallback(async () => {
    try {
      const tree = await buildFileTree('/');
      setFileTree(tree);
    } catch (error) {
      console.error('[Editor] Failed to load file tree:', error);
    }
  }, [buildFileTree]);

  useEffect(() => {
    const bootContainer = async () => {
      try {
        console.log('[Editor] Booting WebContainer...');
        await webcontainer.boot();
        setWebcontainerReady(true);
        console.log('[Editor] WebContainer ready');

        // Load initial file tree
        await loadFileTree();
      } catch (error) {
        console.error('[Editor] Failed to boot WebContainer:', error);
      }
    };

    bootContainer();
  }, [loadFileTree]);

  // Auto-save current file on content change (debounced)
  useEffect(() => {
    if (!webcontainerReady || activeFileIndex < 0) return;

    const activeFile = openFiles[activeFileIndex];
    if (!activeFile || !activeFile.isDirty) return;

    const timer = setTimeout(async () => {
      try {
        await webcontainer.writeFile(activeFile.path, activeFile.content);
        console.log('[Editor] Auto-saved:', activeFile.path);

        // Mark as clean
        setOpenFiles((prev) =>
          prev.map((f, i) =>
            i === activeFileIndex ? { ...f, isDirty: false } : f
          )
        );
      } catch (error) {
        console.error('[Editor] Auto-save failed:', error);
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [openFiles, activeFileIndex, webcontainerReady]);

  const openFile = useCallback(async (path: string) => {
    // Check if already open
    const existingIndex = openFiles.findIndex((f) => f.path === path);
    if (existingIndex >= 0) {
      setActiveFileIndex(existingIndex);
      setShowFilePicker(false);
      return;
    }

    try {
      const content = await webcontainer.readFile(path, 'utf-8');
      const ext = path.split('.').pop() || 'txt';
      const language = EXTENSION_TO_LANGUAGE[ext] || 'plaintext';

      setOpenFiles((prev) => [
        ...prev,
        {
          path,
          content: content as string,
          language,
          isDirty: false,
        },
      ]);
      setActiveFileIndex(openFiles.length);
      setShowFilePicker(false);
    } catch (error) {
      console.error('[Editor] Failed to open file:', error);
    }
  }, [openFiles]);

  const closeFile = useCallback((index: number) => {
    const file = openFiles[index];

    if (file.isDirty) {
      const confirmed = window.confirm(
        `"${file.path}" has unsaved changes. Close anyway?`
      );
      if (!confirmed) return;
    }

    setOpenFiles((prev) => prev.filter((_, i) => i !== index));

    if (activeFileIndex >= index && activeFileIndex > 0) {
      setActiveFileIndex(activeFileIndex - 1);
    }
  }, [openFiles, activeFileIndex]);

  const createNewFile = useCallback(async () => {
    const filename = prompt('Enter filename (e.g., script.js):');
    if (!filename) return;

    const path = `/workspace/${filename}`;
    const ext = filename.split('.').pop() || 'txt';
    const language = EXTENSION_TO_LANGUAGE[ext] || 'plaintext';

    try {
      await webcontainer.writeFile(path, '');
      await loadFileTree();

      setOpenFiles((prev) => [
        ...prev,
        {
          path,
          content: '',
          language,
          isDirty: false,
        },
      ]);
      setActiveFileIndex(openFiles.length);
    } catch (error) {
      console.error('[Editor] Failed to create file:', error);
    }
  }, [openFiles, loadFileTree]);

  const saveCurrentFile = useCallback(async () => {
    if (activeFileIndex < 0) return;

    const activeFile = openFiles[activeFileIndex];
    try {
      await webcontainer.writeFile(activeFile.path, activeFile.content);
      console.log('[Editor] Saved:', activeFile.path);

      setOpenFiles((prev) =>
        prev.map((f, i) =>
          i === activeFileIndex ? { ...f, isDirty: false } : f
        )
      );
    } catch (error) {
      console.error('[Editor] Save failed:', error);
    }
  }, [activeFileIndex, openFiles]);

  const runCode = useCallback(async () => {
    if (activeFileIndex < 0) return;

    const activeFile = openFiles[activeFileIndex];
    setIsExecuting(true);
    setShowOutput(true);

    try {
      // Save file first
      await webcontainer.writeFile(activeFile.path, activeFile.content);

      const startTime = Date.now();
      let command = '';

      // Determine command based on language
      if (activeFile.language === 'javascript' || activeFile.language === 'typescript') {
        command = `node ${activeFile.path}`;
      } else if (activeFile.language === 'python') {
        command = `python ${activeFile.path}`;
      } else {
        setExecutionOutput({
          stdout: '',
          stderr: `Unsupported language: ${activeFile.language}`,
          exitCode: 1,
        });
        setIsExecuting(false);
        return;
      }

      const result = await webcontainer.execute(command);
      const endTime = Date.now();

      setExecutionOutput({
        stdout: result.stdout,
        stderr: result.stderr,
        exitCode: result.exitCode,
        executionTime: endTime - startTime,
      });
    } catch (error: any) {
      setExecutionOutput({
        stdout: '',
        stderr: error.message || 'Execution failed',
        exitCode: 1,
      });
    } finally {
      setIsExecuting(false);
    }
  }, [activeFileIndex, openFiles]);

  const onEditorMount: OnMount = useCallback((instance) => {
    editorRef.current = instance;
  }, []);

  const handleEditorChange = useCallback((value: string | undefined) => {
    if (activeFileIndex < 0) return;

    setOpenFiles((prev) =>
      prev.map((f, i) =>
        i === activeFileIndex
          ? { ...f, content: value || '', isDirty: true }
          : f
      )
    );
  }, [activeFileIndex]);

  const getSelectedCode = useCallback(() => {
    const selection = editorRef.current?.getSelection();
    if (selection && !selection.isEmpty()) {
      const model = editorRef.current?.getModel();
      if (model) {
        return model.getValueInRange(selection);
      }
    }
    return openFiles[activeFileIndex]?.content || '';
  }, [openFiles, activeFileIndex]);

  // Advanced Features

  // AI Code Completion - Suggest next line
  const getCodeCompletion = useCallback(async (code: string, cursorPosition: number) => {
    if (!code || aiCompletionLoading) return null;

    setAiCompletionLoading(true);
    try {
      const context = code.substring(Math.max(0, cursorPosition - 1000), cursorPosition);
      const language = activeFile?.language || 'javascript';

      const result = await aiService.complete(
        `Complete this ${language} code (return only the next line, no explanation):\n\n${context}\n\n// Next line:`,
        { model: 'openai/gpt-4o-mini', maxTokens: 100, temperature: 0.3 }
      );

      return result.content.trim();
    } catch (error) {
      console.error('Code completion failed:', error);
      return null;
    } finally {
      setAiCompletionLoading(false);
    }
  }, [aiService, activeFile, aiCompletionLoading]);

  // AI Debugging Assistance - Explain errors
  const explainError = useCallback(async (error: string, code: string) => {
    try {
      const language = activeFile?.language || 'javascript';
      const result = await aiService.chat(
        [
          {
            role: 'user',
            content: `Explain this ${language} error and suggest a fix (max 300 chars):\n\nError: ${error}\n\nCode:\n${code.substring(0, 1000)}`
          }
        ],
        {
          model: 'anthropic/claude-3.5-sonnet',
          maxTokens: 300,
          temperature: 0.4
        }
      );

      return result.content;
    } catch (error) {
      console.error('Error explanation failed:', error);
      return 'Failed to generate explanation. Please check your AI configuration.';
    }
  }, [aiService, activeFile]);

  // Analyze code for errors
  const analyzeCodeForErrors = useCallback(async () => {
    if (!activeFile || !activeFile.content) return;

    try {
      const language = activeFile.language;
      const code = activeFile.content;

      // Simple syntax check for JavaScript/TypeScript
      if (language === 'javascript' || language === 'typescript') {
        const diagnostics: ErrorDiagnostic[] = [];

        // Check for common patterns
        const lines = code.split('\n');
        lines.forEach((line: string, idx: number) => {
          if (line.includes('console.log') && line.includes('undefined')) {
            diagnostics.push({
              message: 'Potential undefined value logged',
              line: idx + 1,
              column: line.indexOf('undefined'),
              severity: 'warning'
            });
          }
          if (line.match(/var\s+\w+\s*=/)) {
            diagnostics.push({
              message: 'Consider using let or const instead of var',
              line: idx + 1,
              column: line.indexOf('var'),
              severity: 'info'
            });
          }
        });

        setErrorDiagnostics(diagnostics);
      }
    } catch (error) {
      console.error('Code analysis failed:', error);
    }
  }, [activeFile]);

  // Git Operations
  const refreshGitStatus = useCallback(async () => {
    try {
      // Get current branch
      const branchResult = await webcontainer.execute('git branch --show-current');
      const branch = branchResult.stdout.trim() || 'main';

      // Get modified files
      const statusResult = await webcontainer.execute('git status --porcelain');
      const statusLines = statusResult.stdout.split('\n').filter(l => l.trim());

      const modified: string[] = [];
      const untracked: string[] = [];

      statusLines.forEach(line => {
        if (line.startsWith(' M ')) {
          modified.push(line.substring(3).trim());
        } else if (line.startsWith('??')) {
          untracked.push(line.substring(3).trim());
        }
      });

      setGitStatus({
        branch,
        modified,
        untracked,
        ahead: 0,
        behind: 0
      });
    } catch (error) {
      // Git not initialized or error
      setGitStatus(null);
    }
  }, []);

  const initGit = useCallback(async () => {
    try {
      await webcontainer.execute('git init');
      await webcontainer.execute('git config user.name "LegacyAI User"');
      await webcontainer.execute('git config user.email "user@legacyai.dev"');
      await refreshGitStatus();
    } catch (error) {
      console.error('Git init failed:', error);
    }
  }, [refreshGitStatus]);

  const gitCommit = useCallback(async () => {
    const message = prompt('Enter commit message:');
    if (!message) return;

    try {
      await webcontainer.execute('git add .');
      await webcontainer.execute(`git commit -m "${message}"`);
      await refreshGitStatus();
      alert('Changes committed successfully!');
    } catch (error) {
      alert('Commit failed. Make sure git is initialized.');
    }
  }, [refreshGitStatus]);

  const gitPush = useCallback(async () => {
    try {
      await webcontainer.execute('git push');
      await refreshGitStatus();
      alert('Pushed to remote successfully!');
    } catch (error) {
      alert('Push failed. This is a simulated environment.');
    }
  }, [refreshGitStatus]);

  // Multi-cursor editing
  const addCursorAtNextMatch = useCallback(() => {
    if (!editorRef.current) return;

    const editor = editorRef.current;
    const selection = editor.getSelection();

    if (selection && !selection.isEmpty()) {
      const model = editor.getModel();
      if (model) {
        const selectedText = model.getValueInRange(selection);
        // Find next occurrence
        const matches = model.findMatches(
          selectedText,
          true,
          false,
          false,
          null,
          false
        );

        if (matches.length > 1) {
          // Add cursor at second match
          const secondMatch = matches[1];
          editor.setSelections([
            selection,
            {
              startLineNumber: secondMatch.range.startLineNumber,
              startColumn: secondMatch.range.startColumn,
              endLineNumber: secondMatch.range.endLineNumber,
              endColumn: secondMatch.range.endColumn
            }
          ]);
          setMultiCursorMode(true);
        }
      }
    }
  }, []);

  // Trigger code completion on Ctrl+Space
  useEffect(() => {
    if (!editorRef.current) return;

    const editor = editorRef.current;
    const disposable = editor.onKeyDown((e: any) => {
      if (e.ctrlKey && e.keyCode === 49) { // Ctrl+Space
        e.preventDefault();
        const position = editor.getPosition();
        if (position) {
          const model = editor.getModel();
          if (model) {
            const code = model.getValue();
            const offset = model.getOffsetAt(position);
            getCodeCompletion(code, offset).then(completion => {
              if (completion) {
                editor.trigger('keyboard', 'type', { text: completion });
              }
            });
          }
        }
      }
    });

    return () => disposable?.dispose();
  }, [getCodeCompletion]);

  // Analyze code on content change
  useEffect(() => {
    const timer = setTimeout(() => {
      analyzeCodeForErrors();
    }, 2000);
    return () => clearTimeout(timer);
  }, [activeFile?.content, analyzeCodeForErrors]);

  // Agent SDK-powered AI code assistance functions
  const runAgentCodeCompletion = useCallback(async () => {
    const snippet = getSelectedCode();
    if (!snippet.trim()) {
      alert('Please select code to get AI completion suggestions');
      return;
    }

    setAgentFeature('completion');
    setShowAgentPanel(true);
    setAiPanel({
      title: 'AI Code Completion',
      status: 'loading',
      message: 'Analyzing code and generating completion...',
    });

    try {
      const response = await executeAgent({
        prompt: `Analyze this ${activeFile?.language || 'code'} code and suggest the next logical lines of code. Consider best practices, patterns, and context:\n\n${snippet}\n\nProvide only the code completion, no explanations.`,
        tools: ['analysis'],
        context: {
          language: activeFile?.language || 'javascript',
          filename: activeFile?.path,
        },
        model: 'claude-3-5-sonnet-20241022',
        temperature: 0.3,
      });

      setAiPanel({
        title: 'AI Code Completion',
        status: 'ready',
        message: 'Here\'s the suggested code completion based on your context:',
        code: response.content,
      });
    } catch (error: any) {
      setAiPanel({
        title: 'AI Code Completion',
        status: 'error',
        message: error.message || 'Failed to generate code completion',
      });
    }
  }, [activeFile, getSelectedCode, executeAgent]);

  const runAgentRefactoring = useCallback(async () => {
    const snippet = getSelectedCode();
    if (!snippet.trim()) {
      alert('Please select code to refactor');
      return;
    }

    setAgentFeature('refactor');
    setShowAgentPanel(true);
    setAiPanel({
      title: 'AI Code Refactoring',
      status: 'loading',
      message: 'Analyzing code structure and generating refactoring suggestions...',
    });

    try {
      const response = await executeAgent({
        prompt: `Refactor this ${activeFile?.language || 'code'} code to improve:
1. Readability and maintainability
2. Performance and efficiency
3. Code organization
4. Error handling
5. Best practices compliance

Original code:
\`\`\`
${snippet}
\`\`\`

Provide the refactored code with a brief explanation of changes.`,
        tools: ['analysis'],
        context: {
          language: activeFile?.language || 'javascript',
          filename: activeFile?.path,
        },
        model: 'claude-3-5-sonnet-20241022',
        temperature: 0.4,
      });

      // Try to extract code from response
      const codeMatch = response.content.match(/```[\w]*\n([\s\S]*?)```/);
      const refactoredCode = codeMatch ? codeMatch[1].trim() : snippet;

      setAiPanel({
        title: 'AI Code Refactoring',
        status: 'ready',
        message: response.content,
        code: refactoredCode,
      });
    } catch (error: any) {
      setAiPanel({
        title: 'AI Code Refactoring',
        status: 'error',
        message: error.message || 'Failed to refactor code',
      });
    }
  }, [activeFile, getSelectedCode, executeAgent]);

  const runAgentBugDetection = useCallback(async () => {
    const snippet = getSelectedCode();
    if (!snippet.trim()) {
      alert('Please select code to analyze for bugs');
      return;
    }

    setAgentFeature('bug');
    setShowAgentPanel(true);
    setAiPanel({
      title: 'AI Bug Detection',
      status: 'loading',
      message: 'Analyzing code for potential bugs and issues...',
    });

    try {
      const response = await executeAgent({
        prompt: `Analyze this ${activeFile?.language || 'code'} code for potential bugs, errors, and issues:

\`\`\`
${snippet}
\`\`\`

Check for:
1. Syntax errors
2. Logic errors
3. Type mismatches
4. Null/undefined handling
5. Edge cases
6. Performance issues
7. Security vulnerabilities
8. Memory leaks

Provide specific fixes for any issues found.`,
        tools: ['analysis'],
        context: {
          language: activeFile?.language || 'javascript',
          filename: activeFile?.path,
        },
        model: 'claude-3-5-sonnet-20241022',
        temperature: 0.3,
      });

      // Try to extract fixed code if provided
      const codeMatch = response.content.match(/```[\w]*\n([\s\S]*?)```/);
      const fixedCode = codeMatch ? codeMatch[1].trim() : undefined;

      setAiPanel({
        title: 'AI Bug Detection',
        status: 'ready',
        message: response.content,
        code: fixedCode,
      });
    } catch (error: any) {
      setAiPanel({
        title: 'AI Bug Detection',
        status: 'error',
        message: error.message || 'Failed to detect bugs',
      });
    }
  }, [activeFile, getSelectedCode, executeAgent]);

  const runAgentExplanation = useCallback(async () => {
    const snippet = getSelectedCode();
    if (!snippet.trim()) {
      alert('Please select code to explain');
      return;
    }

    setAgentFeature('explain');
    setShowAgentPanel(true);
    setAiPanel({
      title: 'AI Code Explanation',
      status: 'loading',
      message: 'Analyzing code and generating explanation...',
    });

    try {
      const response = await executeAgent({
        prompt: `Explain this ${activeFile?.language || 'code'} code in detail:

\`\`\`
${snippet}
\`\`\`

Provide:
1. High-level overview of what the code does
2. Line-by-line explanation of key parts
3. Explanation of any algorithms or patterns used
4. Potential use cases
5. Suggestions for improvement`,
        tools: ['analysis'],
        context: {
          language: activeFile?.language || 'javascript',
          filename: activeFile?.path,
        },
        model: 'claude-3-5-sonnet-20241022',
        temperature: 0.5,
      });

      setAiPanel({
        title: 'AI Code Explanation',
        status: 'ready',
        message: response.content,
      });
    } catch (error: any) {
      setAiPanel({
        title: 'AI Code Explanation',
        status: 'error',
        message: error.message || 'Failed to explain code',
      });
    }
  }, [activeFile, getSelectedCode, executeAgent]);

  const runAiAction = async (
    action: 'explain' | 'tests' | 'fix' | 'refactor' | 'comments' | 'security'
  ) => {
    const snippet = getSelectedCode();
    if (!snippet.trim()) return;

    const activeFile = openFiles[activeFileIndex];
    const actionTitles = {
      explain: 'Explanation',
      tests: 'Generated Tests',
      fix: 'Proposed Fix',
      refactor: 'Refactoring Suggestions',
      comments: 'Code with Comments',
      security: 'Security Analysis',
    };

    setAiPanel({
      title: actionTitles[action],
      status: 'loading',
      message: 'Thinking...',
      code: undefined,
    });

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('You must be signed in to use AI actions.');
      }

      const messages = buildAIMessages(action, snippet, activeFile.language);

      const response = await aiService.chat(messages, {
        model: 'anthropic/claude-3.5-sonnet',
        maxTokens: 2000,
        temperature: action === 'tests' ? 0.2 : 0.4,
      });

      const content = response.content;

      if (action === 'fix' || action === 'refactor' || action === 'comments') {
        try {
          const parsed = JSON.parse(content);
          setAiPanel({
            title: actionTitles[action],
            status: 'ready',
            message: parsed.summary || parsed.explanation || 'Review the updated code before applying.',
            code: parsed.updated_code || parsed.code || snippet,
          });
        } catch {
          setAiPanel({
            title: actionTitles[action],
            status: 'ready',
            message: content,
          });
        }
      } else {
        setAiPanel({
          title: actionTitles[action],
          status: 'ready',
          message: content,
        });
      }
    } catch (error: any) {
      setAiPanel({
        title: 'AI Assistant',
        status: 'error',
        message: error.message || 'AI action failed.',
      });
    }
  };

  const applyAICode = () => {
    if (!aiPanel.code || activeFileIndex < 0) return;

    const selection = editorRef.current?.getSelection();
    if (selection && !selection.isEmpty()) {
      // Replace selection
      editorRef.current?.executeEdits('ai-apply', [
        {
          range: selection,
          text: aiPanel.code,
        },
      ]);
    } else {
      // Replace entire content
      setOpenFiles((prev) =>
        prev.map((f, i) =>
          i === activeFileIndex ? { ...f, content: aiPanel.code!, isDirty: true } : f
        )
      );
    }

    setAiPanel((prev) => ({
      ...prev,
      status: 'ready',
      message: 'Code applied to editor successfully.',
    }));
  };

  const renderFileTree = (nodes: FileTreeNode[]) => {
    return nodes.map((node) => (
      <div key={node.path}>
        <div
          className="flex items-center gap-1 px-2 py-1 text-sm hover:bg-white/10 cursor-pointer"
          onClick={() =>
            node.isDirectory ? toggleDirectory(node) : openFile(node.path)
          }
        >
          {node.isDirectory ? (
            <>
              {node.isExpanded ? (
                <ChevronDown className="w-3 h-3" />
              ) : (
                <ChevronRight className="w-3 h-3" />
              )}
              <Folder className="w-4 h-4 text-yellow-400" />
            </>
          ) : (
            <>
              <div className="w-3" />
              <File className="w-4 h-4 text-slate-400" />
            </>
          )}
          <span>{node.name}</span>
        </div>
        {node.isExpanded && node.children && (
          <div className="ml-4">{renderFileTree(node.children)}</div>
        )}
      </div>
    ));
  };

  return (
    <div className="flex h-full flex-col">
      {/* Toolbar */}
      <div className="border-b border-black/10 bg-black/5 text-slate-800 px-4 py-3 flex items-center gap-3 flex-wrap">
        <button
          onClick={() => setShowFilePicker(!showFilePicker)}
          className="flex items-center gap-2 rounded-md border border-black/10 bg-white/5 px-3 py-1.5 text-sm hover:border-emerald-400/50 hover:bg-emerald-500/10"
          title="File Picker"
        >
          <FolderOpen className="w-4 h-4" />
          Files
        </button>

        <button
          onClick={createNewFile}
          className="flex items-center gap-2 rounded-md border border-black/10 bg-white/5 px-3 py-1.5 text-sm hover:border-emerald-400/50 hover:bg-emerald-500/10"
          title="New File"
        >
          <Plus className="w-4 h-4" />
          New
        </button>

        <button
          onClick={saveCurrentFile}
          className="flex items-center gap-2 rounded-md border border-black/10 bg-white/5 px-3 py-1.5 text-sm hover:border-emerald-400/50 hover:bg-emerald-500/10"
          title="Save (Ctrl+S)"
        >
          <Save className="w-4 h-4" />
          Save
        </button>

        <button
          onClick={runCode}
          disabled={isExecuting || !webcontainerReady}
          className="flex items-center gap-2 rounded-md border border-emerald-400/50 bg-emerald-500/10 px-3 py-1.5 text-sm text-emerald-600 hover:bg-emerald-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
          title="Run Code"
        >
          <Play className="w-4 h-4" />
          {isExecuting ? 'Running...' : 'Run'}
        </button>

        {/* Advanced Features */}
        <button
          onClick={addCursorAtNextMatch}
          className={`flex items-center gap-2 rounded-md border border-black/10 bg-white/5 px-3 py-1.5 text-sm hover:border-emerald-400/50 hover:bg-emerald-500/10 ${multiCursorMode ? 'border-emerald-400/50 bg-emerald-500/10' : ''}`}
          title="Multi-Cursor Mode (select text first)"
        >
          <MousePointer2 className="w-4 h-4" />
          {multiCursorMode ? 'Multi' : 'Single'}
        </button>

        <button
          onClick={() => setShowGitPanel(!showGitPanel)}
          className="flex items-center gap-2 rounded-md border border-black/10 bg-white/5 px-3 py-1.5 text-sm hover:border-emerald-400/50 hover:bg-emerald-500/10"
          title="Git Integration"
        >
          <GitBranch className="w-4 h-4" />
          Git
        </button>

        <button
          onClick={() => setShowCollabPanel(!showCollabPanel)}
          className="flex items-center gap-2 rounded-md border border-black/10 bg-white/5 px-3 py-1.5 text-sm hover:border-emerald-400/50 hover:bg-emerald-500/10"
          title="Collaborators (Mock)"
        >
          <Users className="w-4 h-4" />
          <span className="hidden md:inline">Collab</span>
        </button>

        {errorDiagnostics.length > 0 && (
          <button
            onClick={() => {
              const firstError = errorDiagnostics[0];
              if (firstError && editorRef.current) {
                editorRef.current.revealLineInCenter(firstError.line);
                explainError(firstError.message, activeFile?.content || '').then(explanation => {
                  alert(`Line ${firstError.line}: ${firstError.message}\n\nAI Suggestion:\n${explanation}`);
                });
              }
            }}
            className="flex items-center gap-2 rounded-md border border-amber-400/50 bg-amber-500/10 px-3 py-1.5 text-sm text-amber-700 hover:bg-amber-500/20"
            title="Code Issues Detected"
          >
            <AlertCircle className="w-4 h-4" />
            {errorDiagnostics.length}
          </button>
        )}

        <div className="flex-1" />

        {/* Agent SDK AI Actions - New enhanced features */}
        <div className="flex gap-2 text-sm border-l border-black/10 pl-3 ml-3">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 flex items-center">
            Agent AI:
          </span>
          <button
            onClick={runAgentCodeCompletion}
            disabled={isAgentLoading}
            className="flex items-center gap-1 rounded-md border border-violet-400/50 bg-violet-500/10 px-3 py-1.5 text-violet-600 hover:bg-violet-500/20 disabled:opacity-50"
            title="AI Code Completion"
          >
            <Sparkles className="w-3 h-3" />
            Complete
          </button>
          <button
            onClick={runAgentRefactoring}
            disabled={isAgentLoading}
            className="flex items-center gap-1 rounded-md border border-violet-400/50 bg-violet-500/10 px-3 py-1.5 text-violet-600 hover:bg-violet-500/20 disabled:opacity-50"
            title="AI Refactoring"
          >
            <Lightbulb className="w-3 h-3" />
            Refactor
          </button>
          <button
            onClick={runAgentBugDetection}
            disabled={isAgentLoading}
            className="flex items-center gap-1 rounded-md border border-violet-400/50 bg-violet-500/10 px-3 py-1.5 text-violet-600 hover:bg-violet-500/20 disabled:opacity-50"
            title="AI Bug Detection"
          >
            <AlertCircle className="w-3 h-3" />
            Find Bugs
          </button>
          <button
            onClick={runAgentExplanation}
            disabled={isAgentLoading}
            className="flex items-center gap-1 rounded-md border border-violet-400/50 bg-violet-500/10 px-3 py-1.5 text-violet-600 hover:bg-violet-500/20 disabled:opacity-50"
            title="AI Code Explanation"
          >
            Explain
          </button>
        </div>

        {/* Legacy AI Actions */}
        <div className="flex gap-2 text-sm border-l border-black/10 pl-3 ml-3">
          <button
            onClick={() => runAiAction('comments')}
            className="rounded-md border border-black/10 bg-white/5 px-3 py-1.5 hover:border-emerald-400/50 hover:bg-emerald-500/10"
          >
            Add Comments
          </button>
          <button
            onClick={() => runAiAction('tests')}
            className="rounded-md border border-black/10 bg-white/5 px-3 py-1.5 hover:border-emerald-400/50 hover:bg-emerald-500/10"
          >
            Tests
          </button>
          <button
            onClick={() => runAiAction('security')}
            className="rounded-md border border-black/10 bg-white/5 px-3 py-1.5 hover:border-emerald-400/50 hover:bg-emerald-500/10"
          >
            Security
          </button>
        </div>

        <button
          onClick={() => setShowSettings(!showSettings)}
          className="flex items-center gap-2 rounded-md border border-black/10 bg-white/5 px-3 py-1.5 text-sm hover:border-emerald-400/50 hover:bg-emerald-500/10"
          title="Settings"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>

      {/* File Tabs */}
      {openFiles.length > 0 && (
        <div className="flex items-center gap-1 border-b border-black/10 bg-black/5 px-2 overflow-x-auto">
          {openFiles.map((file, index) => (
            <div
              key={file.path}
              className={`flex items-center gap-2 px-3 py-2 text-sm cursor-pointer border-b-2 ${
                index === activeFileIndex
                  ? 'border-emerald-500 bg-white/10'
                  : 'border-transparent hover:bg-white/5'
              }`}
              onClick={() => setActiveFileIndex(index)}
            >
              <span>
                {file.path.split('/').pop()}
                {file.isDirty && '*'}
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  closeFile(index);
                }}
                className="hover:text-rose-500"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* File Picker Sidebar */}
        {showFilePicker && (
          <div className="w-64 border-r border-black/10 bg-black/5 overflow-y-auto">
            <div className="p-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                WebContainer Files
              </h3>
              {!webcontainerReady ? (
                <p className="text-xs text-slate-500">Loading...</p>
              ) : (
                renderFileTree(fileTree)
              )}
            </div>
          </div>
        )}

        {/* Editor */}
        <div className="flex-1 flex flex-col">
          {activeFile ? (
            <Editor
              onMount={onEditorMount}
              height="100%"
              language={activeFile.language}
              value={activeFile.content}
              onChange={handleEditorChange}
              theme={editorTheme}
              options={{
                minimap: { enabled: minimap },
                fontSize,
                lineNumbers: 'on',
                roundedSelection: false,
                scrollBeyondLastLine: false,
                automaticLayout: true,
                wordWrap,
              }}
            />
          ) : (
            <div className="flex items-center justify-center h-full text-slate-500">
              <div className="text-center">
                <p className="text-lg mb-2">No file open</p>
                <p className="text-sm">Create a new file or open an existing one</p>
              </div>
            </div>
          )}

          {/* Output Panel */}
          {showOutput && executionOutput && (
            <div className="border-t border-black/10 bg-black/5 h-64 overflow-y-auto">
              <div className="flex items-center justify-between px-4 py-2 border-b border-black/10">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Output
                  {executionOutput.executionTime && (
                    <span className="ml-2 text-emerald-600">
                      ({executionOutput.executionTime}ms)
                    </span>
                  )}
                </h3>
                <button
                  onClick={() => setShowOutput(false)}
                  className="text-slate-500 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-4 font-mono text-xs">
                {executionOutput.stdout && (
                  <div className="mb-2">
                    <div className="text-emerald-600 mb-1">stdout:</div>
                    <pre className="whitespace-pre-wrap text-slate-700">
                      {executionOutput.stdout}
                    </pre>
                  </div>
                )}
                {executionOutput.stderr && (
                  <div className="mb-2">
                    <div className="text-rose-600 mb-1">stderr:</div>
                    <pre className="whitespace-pre-wrap text-rose-600">
                      {executionOutput.stderr}
                    </pre>
                  </div>
                )}
                <div
                  className={`${
                    executionOutput.exitCode === 0
                      ? 'text-emerald-600'
                      : 'text-rose-600'
                  }`}
                >
                  Exit code: {executionOutput.exitCode}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Settings Panel */}
        {showSettings && (
          <aside className="w-72 border-l border-black/10 bg-black/5 p-4 overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Editor Settings
              </h2>
              <button
                onClick={() => setShowSettings(false)}
                className="text-slate-500 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs text-slate-600 block mb-1">
                  Font Size: {fontSize}px
                </label>
                <input
                  type="range"
                  min="10"
                  max="24"
                  value={fontSize}
                  onChange={(e) => setFontSize(Number(e.target.value))}
                  className="w-full"
                />
              </div>

              <div>
                <label className="text-xs text-slate-600 block mb-1">Theme</label>
                <select
                  value={editorTheme}
                  onChange={(e) => setEditorTheme(e.target.value as any)}
                  className="w-full rounded-md border border-black/10 bg-white/5 px-3 py-2 text-sm"
                >
                  <option value="vs-dark">Dark</option>
                  <option value="light">Light</option>
                  <option value="vs">Classic</option>
                </select>
              </div>

              <div>
                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={minimap}
                    onChange={(e) => setMinimap(e.target.checked)}
                  />
                  Show Minimap
                </label>
              </div>

              <div>
                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={wordWrap === 'on'}
                    onChange={(e) => setWordWrap(e.target.checked ? 'on' : 'off')}
                  />
                  Word Wrap
                </label>
              </div>
            </div>
          </aside>
        )}

        {/* AI Panel */}
        <aside className="hidden lg:flex w-96 flex-col border-l border-black/10 bg-black/5 px-6 py-6 text-sm text-slate-700">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {aiPanel.title}
            </h2>
            {showAgentPanel && (
              <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-violet-500/10 border border-violet-400/50">
                <Sparkles className="w-3 h-3 text-violet-600" />
                <span className="text-xs font-semibold text-violet-600">Agent SDK</span>
              </div>
            )}
          </div>
          <div className="mt-3 flex-1 overflow-y-auto rounded-xl border border-black/10 bg-black/5 text-slate-800 p-4">
            {aiPanel.status === 'loading' ? (
              <div className="flex flex-col items-center justify-center gap-3 py-8">
                <Sparkles className="w-8 h-8 text-violet-600 animate-pulse" />
                <p className="text-xs text-slate-500">{aiPanel.message}</p>
                {isAgentLoading && (
                  <div className="text-xs text-violet-600 font-semibold">
                    Agent processing...
                  </div>
                )}
              </div>
            ) : aiPanel.status === 'error' ? (
              <div className="flex flex-col gap-2">
                <p className="text-xs text-rose-600">{aiPanel.message}</p>
                {agentError && (
                  <div className="mt-2 p-2 rounded bg-rose-50 border border-rose-200">
                    <p className="text-xs text-rose-700">Agent Error: {agentError.message}</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3 text-sm text-slate-700">
                <p className="whitespace-pre-wrap text-sm text-slate-700">
                  {aiPanel.message}
                </p>
                {aiPanel.code && (
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {showAgentPanel ? 'Agent-Generated Code' : 'Proposed Code'}
                    </h3>
                    <pre className={`mt-2 max-h-72 overflow-auto rounded-lg border p-3 text-xs ${
                      showAgentPanel
                        ? 'border-violet-400/50 bg-violet-500/5 text-violet-600'
                        : 'border-black/10 bg-black/10 text-emerald-600'
                    }`}>
                      {aiPanel.code}
                    </pre>
                    <button
                      onClick={applyAICode}
                      className={`mt-3 w-full rounded-md px-3 py-2 text-sm font-semibold text-white ${
                        showAgentPanel
                          ? 'bg-violet-500 hover:bg-violet-400'
                          : 'bg-emerald-500 hover:bg-emerald-400'
                      }`}
                    >
                      Apply Code
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* AI Completion Status */}
          {aiCompletionLoading && (
            <div className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/50 px-3 py-2 text-xs text-emerald-700">
              <Sparkles className="w-4 h-4 animate-pulse" />
              Generating code completion...
            </div>
          )}

          {/* Agent SDK Status Indicator */}
          {isAgentLoading && (
            <div className="mt-3 flex items-center gap-2 rounded-lg border border-violet-200 bg-violet-50/50 px-3 py-2 text-xs text-violet-700">
              <Sparkles className="w-4 h-4 animate-pulse" />
              Agent SDK processing {agentFeature ? `(${agentFeature})` : ''}...
            </div>
          )}
        </aside>
      </div>

      {/* Git Panel Modal */}
      {showGitPanel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-lg border border-black/10 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-black/10 px-6 py-4">
              <div className="flex items-center gap-2">
                <GitBranch size={20} className="text-emerald-600" />
                <h2 className="text-lg font-semibold text-slate-900">Git Integration</h2>
              </div>
              <button onClick={() => setShowGitPanel(false)} className="rounded p-1 hover:bg-black/5">
                <X size={20} />
              </button>
            </div>
            <div className="p-6">
              {!gitStatus ? (
                <div className="text-center py-8">
                  <p className="text-sm text-slate-500 mb-4">Git repository not initialized</p>
                  <button
                    onClick={initGit}
                    className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-400"
                  >
                    Initialize Git Repository
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2 rounded-lg border border-black/10 bg-black/5 px-3 py-2">
                      <GitBranch size={16} />
                      <span className="text-sm font-medium">{gitStatus.branch}</span>
                    </div>
                    <button
                      onClick={refreshGitStatus}
                      className="rounded-lg border border-black/10 bg-white px-3 py-2 text-sm hover:bg-black/5"
                    >
                      Refresh
                    </button>
                  </div>

                  {gitStatus.modified.length > 0 && (
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                        Modified Files ({gitStatus.modified.length})
                      </div>
                      <div className="space-y-1">
                        {gitStatus.modified.map((file, idx) => (
                          <div key={idx} className="flex items-center gap-2 rounded bg-amber-50 px-3 py-2 text-sm text-amber-800">
                            <File size={14} />
                            {file}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {gitStatus.untracked.length > 0 && (
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                        Untracked Files ({gitStatus.untracked.length})
                      </div>
                      <div className="space-y-1">
                        {gitStatus.untracked.map((file, idx) => (
                          <div key={idx} className="flex items-center gap-2 rounded bg-blue-50 px-3 py-2 text-sm text-blue-800">
                            <File size={14} />
                            {file}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {gitStatus.modified.length === 0 && gitStatus.untracked.length === 0 && (
                    <div className="text-center py-8 text-sm text-slate-500">
                      Working tree clean - no changes to commit
                    </div>
                  )}

                  <div className="flex gap-3 pt-4">
                    <button
                      onClick={gitCommit}
                      disabled={gitStatus.modified.length === 0 && gitStatus.untracked.length === 0}
                      className="flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-400 disabled:opacity-50"
                    >
                      <GitCommit size={16} />
                      Commit Changes
                    </button>
                    <button
                      onClick={gitPush}
                      className="flex items-center gap-2 rounded-lg border border-black/10 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-black/5"
                    >
                      <GitPullRequest size={16} />
                      Push (Simulated)
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Collaboration Panel Modal */}
      {showCollabPanel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-lg border border-black/10 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-black/10 px-6 py-4">
              <div className="flex items-center gap-2">
                <Users size={20} className="text-emerald-600" />
                <h2 className="text-lg font-semibold text-slate-900">Active Collaborators</h2>
              </div>
              <button onClick={() => setShowCollabPanel(false)} className="rounded p-1 hover:bg-black/5">
                <X size={20} />
              </button>
            </div>
            <div className="p-6">
              <div className="space-y-3">
                {collaborators.map((collab) => (
                  <div
                    key={collab.id}
                    className="flex items-center gap-3 rounded-lg border border-black/10 bg-white p-3"
                  >
                    <div
                      className="h-10 w-10 rounded-full flex items-center justify-center text-white font-semibold"
                      style={{ backgroundColor: collab.color }}
                    >
                      {collab.name[0]}
                    </div>
                    <div className="flex-1">
                      <div className="text-sm font-semibold text-slate-900">{collab.name}</div>
                      <div className="text-xs text-slate-500">
                        Line {collab.line}, Column {collab.column}
                      </div>
                    </div>
                    <div
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: collab.color }}
                      title="Active"
                    />
                  </div>
                ))}
              </div>
              <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-700">
                <strong>Note:</strong> This is a simulated collaboration view. Real-time collaboration would require WebSocket integration.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Status Bar */}
      <div className="border-t border-black/10 bg-black/5 px-4 py-1 flex items-center gap-4 text-xs text-slate-600">
        <span>{activeFile?.path || 'No file open'}</span>
        <span>{activeFile?.language || '-'}</span>
        {activeFile?.isDirty && <span className="text-emerald-600">● Modified</span>}
        <div className="flex-1" />
        {webcontainerReady ? (
          <span className="text-emerald-600">WebContainer Ready</span>
        ) : (
          <span className="text-amber-600">WebContainer Loading...</span>
        )}
      </div>
    </div>
  );
}

function buildAIMessages(
  action: 'explain' | 'tests' | 'fix' | 'refactor' | 'comments' | 'security',
  snippet: string,
  language: string
): Array<{ role: 'system' | 'user'; content: string }> {
  const systemPrompts = {
    explain: 'You are a senior engineer explaining code to a teammate. Respond with clear markdown.',
    tests: 'You write comprehensive unit tests. Respond with test code in a markdown ``` block.',
    fix: 'You fix code and return JSON with keys "summary" and "updated_code".',
    refactor:
      'You refactor code for better readability and performance. Return JSON with keys "explanation" and "updated_code".',
    comments:
      'You add helpful inline comments to code. Return JSON with keys "summary" and "updated_code".',
    security:
      'You analyze code for security vulnerabilities. Respond with detailed findings in markdown.',
  };

  const userPrompts = {
    explain: `Explain the following ${language} code in concise bullet points and call out any risky patterns:\n\n${snippet}`,
    tests: `Generate comprehensive unit tests for this ${language} code:\n\n${snippet}`,
    fix: `Review and improve this ${language} code. Fix obvious issues and return JSON:\n\n${snippet}`,
    refactor: `Refactor this ${language} code for better readability and performance. Return JSON:\n\n${snippet}`,
    comments: `Add helpful inline comments explaining this ${language} code. Return JSON:\n\n${snippet}`,
    security: `Analyze this ${language} code for security vulnerabilities (SQL injection, XSS, hardcoded secrets, etc.):\n\n${snippet}`,
  };

  return [
    { role: 'system', content: systemPrompts[action] },
    { role: 'user', content: userPrompts[action] },
  ];
}
