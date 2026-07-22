'use client';

import { useEffect, useState, useMemo } from 'react';
import {
  Search,
  BookOpen,
  Keyboard,
  HelpCircle,
  Video,
  ExternalLink,
  ChevronRight,
  ChevronDown,
  Bot,
  Loader2,
  AlertCircle,
  X,
  Sparkles,
  Rocket,
  Zap,
  Terminal,
  Code,
  MessageSquare,
  Send,
  Copy,
  Check,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import Image from 'next/image';

// Import highlight.js theme
import 'highlight.js/styles/github-dark.css';

// Help article categories
type ArticleCategory = 'getting-started' | 'ai-features' | 'apps' | 'automation' | 'keyboard-shortcuts' | 'faq';

interface HelpArticle {
  id: string;
  title: string;
  category: ArticleCategory;
  content: string;
  keywords: string[];
  lastUpdated: string;
}

interface KeyboardShortcut {
  keys: string[];
  description: string;
  category: string;
}

interface FAQItem {
  id: string;
  question: string;
  answer: string;
  category: string;
}

interface VideoTutorial {
  id: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  embedUrl: string;
  duration: string;
}

const HELP_ARTICLES: HelpArticle[] = [
  {
    id: 'introduction',
    title: 'Introduction to LegacyAI OS',
    category: 'getting-started',
    keywords: ['intro', 'introduction', 'overview', 'getting started', 'basics'],
    lastUpdated: '2025-09-29',
    content: `# Introduction to LegacyAI OS

LegacyAI OS is a Next.js 14-based AI-powered operating system - a web-native, AI-first computing environment that treats AI as a first-class system primitive. It provides developers, SMBs, and AI practitioners with a unified platform combining natural language, voice, and perceptual inputs.

## Key Features

- **Multi-App Workspace**: Modular app architecture with windowed interface
- **AI Fabric**: Central orchestration layer with multi-provider support
- **Execution Engine**: Browser-based code execution with WebContainer
- **Automation Studio**: Create multi-step workflows and runbooks
- **Agent Studio**: Design and tune reusable AI agents
- **Credit-Based Billing**: Transparent usage tracking

## Getting Started

1. Launch any app from the desktop
2. Use keyboard shortcuts for quick navigation
3. Try the AI Chat app to interact with the LegacyAI copilot
4. Explore automation and agent capabilities

## System Requirements

- Modern web browser (Chrome, Firefox, Safari, Edge)
- JavaScript enabled
- Stable internet connection`,
  },
  {
    id: 'ai-chat',
    title: 'Using AI Chat',
    category: 'ai-features',
    keywords: ['ai', 'chat', 'copilot', 'assistant', 'conversation'],
    lastUpdated: '2025-09-29',
    content: `# Using AI Chat

The AI Chat app is your gateway to LegacyAI's powerful AI capabilities. Chat with the copilot and orchestrate tool calls.

## Features

- Multi-provider support (OpenRouter, OpenAI, Anthropic)
- Streaming responses with real-time updates
- Tool calling with dry-run previews
- Conversation history
- Model switching

## How to Use

1. Open the AI Chat app from the desktop
2. Type your message in the input field
3. Press Enter or click Send
4. View streaming responses in real-time
5. Approve tool calls when prompted

## Tips

- Be specific in your requests
- Use natural language
- Review dry-run previews before approving actions
- Switch models for different use cases`,
  },
  {
    id: 'agent-studio',
    title: 'Agent Studio Guide',
    category: 'ai-features',
    keywords: ['agent', 'studio', 'builder', 'design', 'tune'],
    lastUpdated: '2025-09-29',
    content: `# Agent Studio Guide

Design, duplicate, and tune reusable AI agents with custom system prompts and tool access.

## Creating an Agent

1. Click "New" in the Agent Roster sidebar
2. Give your agent a descriptive name
3. Write a system prompt defining the agent's behavior
4. Select which tools the agent can access
5. Choose a model and temperature
6. Click "Save"

## Agent Configuration

- **Name**: Descriptive identifier for your agent
- **Description**: Brief explanation of the agent's purpose
- **System Prompt**: Instructions that define agent behavior
- **Tools**: Select which tools the agent can call
- **Model**: Choose the AI model (Claude, GPT-4, etc.)
- **Temperature**: Control randomness (0 = deterministic, 1 = creative)

## Best Practices

- Write clear, specific system prompts
- Start with low temperature for consistent behavior
- Test agents before using in production
- Use descriptive names for easy identification`,
  },
  {
    id: 'automation-studio',
    title: 'Automation Studio',
    category: 'automation',
    keywords: ['automation', 'workflow', 'runbook', 'tasks'],
    lastUpdated: '2025-09-29',
    content: `# Automation Studio

Author multi-step workflows and runbook-style automations to streamline repetitive tasks.

## Creating a Workflow

1. Open Automation Studio from the desktop
2. Click "New Workflow"
3. Add steps using the step palette
4. Configure each step's parameters
5. Test your workflow with sample data
6. Save and activate

## Available Steps

- **AI Request**: Call an AI model with a prompt
- **Tool Call**: Execute a registered tool
- **Condition**: Branch based on data
- **Loop**: Repeat steps multiple times
- **Transform**: Manipulate data
- **Wait**: Pause execution

## Running Workflows

- Manual trigger: Click "Run" in the workflow editor
- Scheduled: Set up recurring execution
- Event-based: Trigger on specific events`,
  },
  {
    id: 'terminal',
    title: 'Terminal App',
    category: 'apps',
    keywords: ['terminal', 'shell', 'webcontainer', 'cli', 'commands'],
    lastUpdated: '2025-09-29',
    content: `# Terminal App

Execute commands via a browser-based WebContainer terminal with full Node.js support.

## Features

- Browser-based terminal emulator
- WebContainer-powered execution
- npm package installation
- File system operations
- Sandboxed environment

## Usage

Type commands just like a regular terminal. Common commands:

\`\`\`bash
npm install <package>
node script.js
ls -la
cat file.txt
\`\`\`

## Limitations

- No system-level access
- Blocked dangerous commands (rm -rf /, format, etc.)
- Resource limits for browser safety
- Internet access via WebContainer APIs

## Tips

- Use for JavaScript/TypeScript development
- Install npm packages as needed
- Combine with Code Editor app for full workflow`,
  },
  {
    id: 'keyboard-shortcuts',
    title: 'Keyboard Shortcuts',
    category: 'keyboard-shortcuts',
    keywords: ['keyboard', 'shortcuts', 'hotkeys', 'commands'],
    lastUpdated: '2025-09-29',
    content: `# Keyboard Shortcuts

Master LegacyAI OS with these keyboard shortcuts for faster navigation and productivity.

## Window Management

| Shortcut | Action |
|----------|--------|
| \`Cmd/Ctrl + N\` | New window |
| \`Cmd/Ctrl + W\` | Close window |
| \`Cmd/Ctrl + Tab\` | Next window |
| \`Cmd/Ctrl + Shift + Tab\` | Previous window |
| \`Cmd/Ctrl + M\` | Minimize window |

## Application Shortcuts

| Shortcut | Action |
|----------|--------|
| \`Cmd/Ctrl + K\` | Open AI Chat |
| \`Cmd/Ctrl + T\` | Open Terminal |
| \`Cmd/Ctrl + E\` | Open Code Editor |
| \`Cmd/Ctrl + F\` | Open File Manager |

## Editing

| Shortcut | Action |
|----------|--------|
| \`Cmd/Ctrl + S\` | Save |
| \`Cmd/Ctrl + Z\` | Undo |
| \`Cmd/Ctrl + Shift + Z\` | Redo |
| \`Cmd/Ctrl + A\` | Select all |

See the Keyboard Shortcuts tab for the complete list.`,
  },
];

const KEYBOARD_SHORTCUTS: KeyboardShortcut[] = [
  // Window Management
  { keys: ['Cmd/Ctrl', 'N'], description: 'New window', category: 'Window Management' },
  { keys: ['Cmd/Ctrl', 'W'], description: 'Close active window', category: 'Window Management' },
  { keys: ['Cmd/Ctrl', 'Tab'], description: 'Next window', category: 'Window Management' },
  { keys: ['Cmd/Ctrl', 'Shift', 'Tab'], description: 'Previous window', category: 'Window Management' },
  { keys: ['Cmd/Ctrl', 'M'], description: 'Minimize window', category: 'Window Management' },
  { keys: ['F11'], description: 'Toggle fullscreen', category: 'Window Management' },

  // Applications
  { keys: ['Cmd/Ctrl', 'K'], description: 'Open AI Chat', category: 'Applications' },
  { keys: ['Cmd/Ctrl', 'T'], description: 'Open Terminal', category: 'Applications' },
  { keys: ['Cmd/Ctrl', 'E'], description: 'Open Code Editor', category: 'Applications' },
  { keys: ['Cmd/Ctrl', 'F'], description: 'Open File Manager', category: 'Applications' },
  { keys: ['Cmd/Ctrl', ','], description: 'Open Settings', category: 'Applications' },

  // Editing
  { keys: ['Cmd/Ctrl', 'S'], description: 'Save', category: 'Editing' },
  { keys: ['Cmd/Ctrl', 'Z'], description: 'Undo', category: 'Editing' },
  { keys: ['Cmd/Ctrl', 'Shift', 'Z'], description: 'Redo', category: 'Editing' },
  { keys: ['Cmd/Ctrl', 'A'], description: 'Select all', category: 'Editing' },
  { keys: ['Cmd/Ctrl', 'C'], description: 'Copy', category: 'Editing' },
  { keys: ['Cmd/Ctrl', 'V'], description: 'Paste', category: 'Editing' },
  { keys: ['Cmd/Ctrl', 'X'], description: 'Cut', category: 'Editing' },

  // Navigation
  { keys: ['Cmd/Ctrl', '/'], description: 'Toggle sidebar', category: 'Navigation' },
  { keys: ['Cmd/Ctrl', 'B'], description: 'Toggle file browser', category: 'Navigation' },
  { keys: ['Esc'], description: 'Close dialog/modal', category: 'Navigation' },

  // Terminal
  { keys: ['Ctrl', 'C'], description: 'Cancel command', category: 'Terminal' },
  { keys: ['Ctrl', 'L'], description: 'Clear terminal', category: 'Terminal' },
  { keys: ['Up/Down'], description: 'Command history', category: 'Terminal' },

  // AI Chat
  { keys: ['Enter'], description: 'Send message', category: 'AI Chat' },
  { keys: ['Shift', 'Enter'], description: 'New line', category: 'AI Chat' },
  { keys: ['Cmd/Ctrl', 'L'], description: 'Clear conversation', category: 'AI Chat' },
];

const FAQ_ITEMS: FAQItem[] = [
  {
    id: 'what-is-legacyai',
    question: 'What is LegacyAI OS?',
    answer: 'LegacyAI OS is a web-based AI-powered operating system built on Next.js 14. It provides a unified platform for AI interactions, automation, and development with a modular app architecture.',
    category: 'General',
  },
  {
    id: 'how-does-billing-work',
    question: 'How does billing work?',
    answer: 'LegacyAI OS uses a credit-based prepaid system. Credits are consumed based on AI model usage (tokens). You can purchase credits via Stripe integration and track usage in real-time.',
    category: 'Billing',
  },
  {
    id: 'which-ai-models',
    question: 'Which AI models are supported?',
    answer: 'LegacyAI OS supports multiple providers including OpenRouter, OpenAI, and Anthropic. Available models include Claude 3.5 Sonnet, GPT-4o, GPT-4o Mini, and more.',
    category: 'AI Features',
  },
  {
    id: 'is-data-secure',
    question: 'Is my data secure?',
    answer: 'Yes. LegacyAI OS uses Row Level Security (RLS) in Supabase, encrypts sensitive data, and never exposes service keys client-side. All API routes include rate limiting and input validation.',
    category: 'Security',
  },
  {
    id: 'can-i-run-code',
    question: 'Can I execute code in the browser?',
    answer: 'Yes, through the Terminal app powered by WebContainer. You can run Node.js, install npm packages, and execute JavaScript/TypeScript in a sandboxed environment.',
    category: 'Development',
  },
  {
    id: 'what-are-agents',
    question: 'What are agents?',
    answer: 'Agents are reusable AI configurations with custom system prompts, tool access, and model settings. Create agents in Agent Studio for specific tasks or workflows.',
    category: 'AI Features',
  },
  {
    id: 'offline-support',
    question: 'Does LegacyAI OS work offline?',
    answer: 'No, LegacyAI OS requires an internet connection for AI model access, database operations, and WebContainer functionality.',
    category: 'General',
  },
  {
    id: 'browser-support',
    question: 'Which browsers are supported?',
    answer: 'LegacyAI OS works best on modern browsers: Chrome, Firefox, Safari, and Edge. JavaScript must be enabled.',
    category: 'Technical',
  },
  {
    id: 'api-access',
    question: 'Can I access LegacyAI via API?',
    answer: 'Yes, LegacyAI OS exposes REST APIs for AI interactions, automation execution, and data management. See the API documentation for details.',
    category: 'Development',
  },
  {
    id: 'customize-apps',
    question: 'Can I customize or create apps?',
    answer: 'Yes, LegacyAI OS has a modular architecture. You can create custom apps following the existing patterns and register them in the window registry.',
    category: 'Development',
  },
];

const VIDEO_TUTORIALS: VideoTutorial[] = [
  {
    id: 'getting-started',
    title: 'Getting Started with LegacyAI OS',
    description: 'Learn the basics of navigating LegacyAI OS and launching your first apps.',
    thumbnailUrl: 'https://via.placeholder.com/320x180?text=Getting+Started',
    embedUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
    duration: '5:32',
  },
  {
    id: 'ai-chat-tutorial',
    title: 'AI Chat Deep Dive',
    description: 'Master AI Chat with tool calling, model switching, and conversation management.',
    thumbnailUrl: 'https://via.placeholder.com/320x180?text=AI+Chat',
    embedUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
    duration: '8:15',
  },
  {
    id: 'agent-studio',
    title: 'Building Custom Agents',
    description: 'Create and configure AI agents in Agent Studio for specialized tasks.',
    thumbnailUrl: 'https://via.placeholder.com/320x180?text=Agent+Studio',
    embedUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
    duration: '12:40',
  },
  {
    id: 'automation',
    title: 'Workflow Automation',
    description: 'Automate repetitive tasks with the Automation Studio.',
    thumbnailUrl: 'https://via.placeholder.com/320x180?text=Automation',
    embedUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
    duration: '10:22',
  },
];

type Tab = 'getting-started' | 'articles' | 'shortcuts' | 'faq' | 'ai-help' | 'videos' | 'external';

export default function HelpApp() {
  const [activeTab, setActiveTab] = useState<Tab>('getting-started');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedArticle, setSelectedArticle] = useState<HelpArticle | null>(HELP_ARTICLES[0]);
  const [selectedCategory, setSelectedCategory] = useState<ArticleCategory | 'all'>('all');
  const [expandedFAQs, setExpandedFAQs] = useState<Set<string>>(new Set());
  const [selectedVideo, setSelectedVideo] = useState<VideoTutorial | null>(null);
  const [aiQuery, setAiQuery] = useState('');
  const [aiResponse, setAiResponse] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiMessages, setAiMessages] = useState<Array<{ role: 'user' | 'assistant'; content: string }>>([]);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Filter articles based on search and category
  const filteredArticles = useMemo(() => {
    let filtered = HELP_ARTICLES;

    if (selectedCategory !== 'all') {
      filtered = filtered.filter((article) => article.category === selectedCategory);
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (article) =>
          article.title.toLowerCase().includes(query) ||
          article.content.toLowerCase().includes(query) ||
          article.keywords.some((keyword) => keyword.toLowerCase().includes(query))
      );
    }

    return filtered;
  }, [searchQuery, selectedCategory]);

  // Group shortcuts by category
  const groupedShortcuts = useMemo(() => {
    const groups: Record<string, KeyboardShortcut[]> = {};
    KEYBOARD_SHORTCUTS.forEach((shortcut) => {
      if (!groups[shortcut.category]) {
        groups[shortcut.category] = [];
      }
      groups[shortcut.category].push(shortcut);
    });
    return groups;
  }, []);

  // Group FAQs by category
  const groupedFAQs = useMemo(() => {
    const groups: Record<string, FAQItem[]> = {};
    FAQ_ITEMS.forEach((faq) => {
      if (!groups[faq.category]) {
        groups[faq.category] = [];
      }
      groups[faq.category].push(faq);
    });
    return groups;
  }, []);

  const toggleFAQ = (id: string) => {
    setExpandedFAQs((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleAIHelp = async (query?: string) => {
    const queryText = query || aiQuery;
    if (!queryText.trim()) return;

    setAiLoading(true);
    setAiError(null);

    // Add user message to chat
    const userMessage = { role: 'user' as const, content: queryText };
    const updatedMessages = [...aiMessages, userMessage];
    setAiMessages(updatedMessages);
    setAiQuery('');

    try {
      const response = await fetch('/api/ai/respond', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [
            {
              role: 'system',
              content: `You are a helpful assistant for LegacyAI OS, an AI-first operating system.
Help users understand features, troubleshoot issues, and accomplish tasks.
Be concise, friendly, and provide step-by-step guidance when needed.
Always reference specific apps by name and provide exact steps.
Use markdown formatting for better readability.`,
            },
            ...updatedMessages.map(m => ({ role: m.role, content: m.content })),
          ],
          model: 'anthropic/claude-3.5-sonnet',
          max_tokens: 1024,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to get AI response');
      }

      const data = await response.json();
      const assistantContent = data?.completion?.choices?.[0]?.message?.content || 'No response received.';

      // Add assistant message to chat
      setAiMessages([...updatedMessages, { role: 'assistant', content: assistantContent }]);
    } catch (error) {
      console.error('AI help error:', error);
      setAiError(error instanceof Error ? error.message : 'Failed to get AI help');
    } finally {
      setAiLoading(false);
    }
  };

  const handleExampleQuery = (query: string) => {
    setAiQuery(query);
    handleAIHelp(query);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(text);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className="flex h-full flex-col bg-slate-900 text-slate-100">
      {/* Header */}
      <header className="flex items-center gap-4 border-b border-white/10 bg-slate-900/80 px-5 py-3">
        <BookOpen className="h-5 w-5 text-indigo-400" />
        <h1 className="text-lg font-semibold text-slate-50">Help & Documentation</h1>

        {/* Search */}
        <div className="relative ml-auto w-80">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search help articles..."
            className="w-full rounded-md border border-white/10 bg-white/5 py-2 pl-10 pr-3 text-sm text-slate-100 placeholder-slate-400 focus:border-indigo-400/50 focus:outline-none"
          />
        </div>
      </header>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-white/10 bg-slate-900/60 px-5 overflow-x-auto">
        <button
          onClick={() => setActiveTab('getting-started')}
          className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition whitespace-nowrap ${
            activeTab === 'getting-started'
              ? 'border-indigo-400 text-indigo-300'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Rocket className="h-4 w-4" />
          Getting Started
        </button>
        <button
          onClick={() => setActiveTab('articles')}
          className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition whitespace-nowrap ${
            activeTab === 'articles'
              ? 'border-indigo-400 text-indigo-300'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <BookOpen className="h-4 w-4" />
          Documentation
        </button>
        <button
          onClick={() => setActiveTab('shortcuts')}
          className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition whitespace-nowrap ${
            activeTab === 'shortcuts'
              ? 'border-indigo-400 text-indigo-300'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Keyboard className="h-4 w-4" />
          Shortcuts
        </button>
        <button
          onClick={() => setActiveTab('faq')}
          className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition whitespace-nowrap ${
            activeTab === 'faq'
              ? 'border-indigo-400 text-indigo-300'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <HelpCircle className="h-4 w-4" />
          FAQ
        </button>
        <button
          onClick={() => setActiveTab('ai-help')}
          className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition whitespace-nowrap ${
            activeTab === 'ai-help'
              ? 'border-emerald-400 text-emerald-300'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Bot className="h-4 w-4" />
          AI Help
        </button>
        <button
          onClick={() => setActiveTab('videos')}
          className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition whitespace-nowrap ${
            activeTab === 'videos'
              ? 'border-indigo-400 text-indigo-300'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Video className="h-4 w-4" />
          Videos
        </button>
        <button
          onClick={() => setActiveTab('external')}
          className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition whitespace-nowrap ${
            activeTab === 'external'
              ? 'border-indigo-400 text-indigo-300'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <ExternalLink className="h-4 w-4" />
          External Docs
        </button>
      </div>

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar (for articles tab) */}
        {activeTab === 'articles' && (
          <aside className="w-72 border-r border-white/10 bg-slate-900/40 overflow-y-auto">
            <div className="p-4 space-y-4">
              {/* Category Filter */}
              <div>
                <label className="text-xs uppercase tracking-wide text-slate-400 mb-2 block">Category</label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value as ArticleCategory | 'all')}
                  className="w-full rounded-md border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-100 focus:border-indigo-400/50 focus:outline-none"
                >
                  <option value="all">All Categories</option>
                  <option value="getting-started">Getting Started</option>
                  <option value="ai-features">AI Features</option>
                  <option value="apps">Apps</option>
                  <option value="automation">Automation</option>
                  <option value="keyboard-shortcuts">Keyboard Shortcuts</option>
                  <option value="faq">FAQ</option>
                </select>
              </div>

              {/* Articles List */}
              <div className="space-y-2">
                {filteredArticles.map((article) => (
                  <button
                    key={article.id}
                    onClick={() => setSelectedArticle(article)}
                    className={`w-full rounded-lg border px-3 py-2 text-left transition ${
                      selectedArticle?.id === article.id
                        ? 'border-indigo-400/50 bg-indigo-500/10 text-indigo-200'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/20 hover:bg-white/10'
                    }`}
                  >
                    <div className="text-sm font-medium">{article.title}</div>
                    <div className="text-xs text-slate-400 mt-1">
                      Updated {article.lastUpdated}
                    </div>
                  </button>
                ))}
                {filteredArticles.length === 0 && (
                  <p className="text-sm text-slate-400">No articles found.</p>
                )}
              </div>
            </div>
          </aside>
        )}

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto bg-slate-950/40">
          {/* Getting Started Tab */}
          {activeTab === 'getting-started' && (
            <div className="max-w-4xl mx-auto p-8">
              {/* Welcome Hero */}
              <div className="mb-8 rounded-xl border border-indigo-400/30 bg-gradient-to-br from-indigo-500/10 to-purple-500/10 p-8">
                <div className="flex items-center gap-3 mb-4">
                  <Sparkles className="h-8 w-8 text-indigo-400" />
                  <h1 className="text-3xl font-bold text-slate-50">Welcome to LegacyAI OS</h1>
                </div>
                <p className="text-lg text-slate-300 leading-relaxed">
                  LegacyAI OS is a Next.js 14-based AI-powered operating system - a web-native, AI-first computing
                  environment that treats AI as a first-class system primitive. Get started with these essential steps.
                </p>
              </div>

              {/* Quick Start Steps */}
              <div className="mb-8">
                <h2 className="text-2xl font-bold text-slate-50 mb-6">Quick Start Guide</h2>
                <div className="space-y-4">
                  <div className="flex gap-4 rounded-lg border border-white/10 bg-white/5 p-6">
                    <div className="flex-shrink-0">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-500/20 text-lg font-bold text-indigo-400">
                        1
                      </div>
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-slate-100 mb-2">Launch Your First App</h3>
                      <p className="text-sm text-slate-300 mb-3">
                        Click any app icon from the desktop or use the Start Menu (bottom-left) to browse available applications.
                        Try opening AI Chat, Terminal, or Agent Studio.
                      </p>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setActiveTab('ai-help')}
                          className="rounded-md border border-white/20 bg-white/5 px-3 py-1 text-xs text-slate-300 hover:bg-white/10"
                        >
                          Open AI Chat
                        </button>
                        <button
                          onClick={() => setActiveTab('articles')}
                          className="rounded-md border border-white/20 bg-white/5 px-3 py-1 text-xs text-slate-300 hover:bg-white/10"
                        >
                          View Documentation
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-4 rounded-lg border border-white/10 bg-white/5 p-6">
                    <div className="flex-shrink-0">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-500/20 text-lg font-bold text-indigo-400">
                        2
                      </div>
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-slate-100 mb-2">Configure API Keys</h3>
                      <p className="text-sm text-slate-300 mb-3">
                        Open Workspace Settings to configure your AI provider API keys (OpenRouter, Anthropic, or OpenAI).
                        This enables AI features across all apps.
                      </p>
                      <button
                        onClick={() => setActiveTab('articles')}
                        className="rounded-md border border-white/20 bg-white/5 px-3 py-1 text-xs text-slate-300 hover:bg-white/10"
                      >
                        View Settings Guide
                      </button>
                    </div>
                  </div>

                  <div className="flex gap-4 rounded-lg border border-white/10 bg-white/5 p-6">
                    <div className="flex-shrink-0">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-500/20 text-lg font-bold text-indigo-400">
                        3
                      </div>
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-slate-100 mb-2">Learn Keyboard Shortcuts</h3>
                      <p className="text-sm text-slate-300 mb-3">
                        Master essential keyboard shortcuts for window management and quick app access. Check the Shortcuts
                        tab for a complete reference.
                      </p>
                      <button
                        onClick={() => setActiveTab('shortcuts')}
                        className="rounded-md border border-white/20 bg-white/5 px-3 py-1 text-xs text-slate-300 hover:bg-white/10"
                      >
                        View Shortcuts
                      </button>
                    </div>
                  </div>

                  <div className="flex gap-4 rounded-lg border border-white/10 bg-white/5 p-6">
                    <div className="flex-shrink-0">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-500/20 text-lg font-bold text-indigo-400">
                        4
                      </div>
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-slate-100 mb-2">Explore AI Features</h3>
                      <p className="text-sm text-slate-300 mb-3">
                        Try AI Chat for conversations, Agent Studio to build custom agents, or Automation Studio to create
                        workflows. AI is integrated throughout the platform.
                      </p>
                      <button
                        onClick={() => setActiveTab('ai-help')}
                        className="rounded-md bg-emerald-500 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-400"
                      >
                        Ask AI for Help
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Key Features */}
              <div className="mb-8">
                <h2 className="text-2xl font-bold text-slate-50 mb-6">Key Features</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-lg border border-white/10 bg-white/5 p-6">
                    <div className="flex items-center gap-3 mb-3">
                      <MessageSquare className="h-6 w-6 text-emerald-400" />
                      <h3 className="text-lg font-semibold text-slate-100">AI Chat</h3>
                    </div>
                    <p className="text-sm text-slate-300">
                      Chat with the LegacyAI copilot, execute tool calls, and get AI-powered assistance with streaming responses.
                    </p>
                  </div>

                  <div className="rounded-lg border border-white/10 bg-white/5 p-6">
                    <div className="flex items-center gap-3 mb-3">
                      <Zap className="h-6 w-6 text-amber-400" />
                      <h3 className="text-lg font-semibold text-slate-100">Agent Studio</h3>
                    </div>
                    <p className="text-sm text-slate-300">
                      Design and tune reusable AI agents with custom system prompts, tool access, and model configurations.
                    </p>
                  </div>

                  <div className="rounded-lg border border-white/10 bg-white/5 p-6">
                    <div className="flex items-center gap-3 mb-3">
                      <Terminal className="h-6 w-6 text-cyan-400" />
                      <h3 className="text-lg font-semibold text-slate-100">WebContainer Terminal</h3>
                    </div>
                    <p className="text-sm text-slate-300">
                      Execute commands in a browser-based terminal with full Node.js support and npm package installation.
                    </p>
                  </div>

                  <div className="rounded-lg border border-white/10 bg-white/5 p-6">
                    <div className="flex items-center gap-3 mb-3">
                      <Code className="h-6 w-6 text-purple-400" />
                      <h3 className="text-lg font-semibold text-slate-100">Code Editor</h3>
                    </div>
                    <p className="text-sm text-slate-300">
                      Monaco editor with AI-assisted code actions like explain, generate tests, and fix errors.
                    </p>
                  </div>
                </div>
              </div>

              {/* System Requirements */}
              <div className="rounded-lg border border-white/10 bg-white/5 p-6">
                <h2 className="text-xl font-semibold text-slate-100 mb-4">System Requirements</h2>
                <ul className="space-y-2 text-sm text-slate-300">
                  <li className="flex items-center gap-2">
                    <ChevronRight className="h-4 w-4 text-indigo-400" />
                    Modern web browser (Chrome, Firefox, Safari, Edge)
                  </li>
                  <li className="flex items-center gap-2">
                    <ChevronRight className="h-4 w-4 text-indigo-400" />
                    JavaScript enabled
                  </li>
                  <li className="flex items-center gap-2">
                    <ChevronRight className="h-4 w-4 text-indigo-400" />
                    Stable internet connection
                  </li>
                  <li className="flex items-center gap-2">
                    <ChevronRight className="h-4 w-4 text-indigo-400" />
                    API keys for AI providers (optional but recommended)
                  </li>
                </ul>
              </div>
            </div>
          )}

          {activeTab === 'articles' && selectedArticle && (
            <div className="max-w-4xl mx-auto p-8">
              <div className="prose prose-invert prose-indigo max-w-none">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  rehypePlugins={[rehypeHighlight]}
                  components={{
                    h1: ({ node, ...props }) => (
                      <h1 className="mb-4 mt-6 text-3xl font-bold text-slate-50" {...props} />
                    ),
                    h2: ({ node, ...props }) => (
                      <h2 className="mb-3 mt-5 text-2xl font-semibold text-slate-100" {...props} />
                    ),
                    h3: ({ node, ...props }) => (
                      <h3 className="mb-2 mt-4 text-xl font-semibold text-slate-200" {...props} />
                    ),
                    p: ({ node, ...props }) => <p className="mb-4 leading-relaxed text-slate-300" {...props} />,
                    a: ({ node, ...props }) => (
                      <a className="text-indigo-400 underline hover:text-indigo-300" {...props} />
                    ),
                    ul: ({ node, ...props }) => <ul className="mb-4 ml-6 list-disc space-y-2 text-slate-300" {...props} />,
                    ol: ({ node, ...props }) => (
                      <ol className="mb-4 ml-6 list-decimal space-y-2 text-slate-300" {...props} />
                    ),
                    code: ({ node, inline, className, children, ...props }: any) => {
                      if (inline) {
                        return (
                          <code
                            className="rounded bg-slate-800/60 px-1.5 py-0.5 font-mono text-sm text-emerald-300"
                            {...props}
                          >
                            {children}
                          </code>
                        );
                      }
                      return (
                        <code className={`${className} text-sm`} {...props}>
                          {children}
                        </code>
                      );
                    },
                    pre: ({ node, ...props }) => (
                      <pre className="mb-4 overflow-x-auto rounded-lg bg-slate-900 p-4" {...props} />
                    ),
                    table: ({ node, ...props }) => (
                      <div className="mb-4 overflow-x-auto">
                        <table className="min-w-full border-collapse border border-slate-700" {...props} />
                      </div>
                    ),
                    thead: ({ node, ...props }) => <thead className="bg-slate-800/60" {...props} />,
                    th: ({ node, ...props }) => (
                      <th className="border border-slate-700 px-4 py-2 text-left font-semibold text-slate-200" {...props} />
                    ),
                    td: ({ node, ...props }) => (
                      <td className="border border-slate-700 px-4 py-2 text-slate-300" {...props} />
                    ),
                  }}
                >
                  {selectedArticle.content}
                </ReactMarkdown>
              </div>

              {/* AI Help Section */}
              <div className="mt-8 rounded-lg border border-indigo-400/30 bg-indigo-500/5 p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Bot className="h-5 w-5 text-indigo-400" />
                  <h3 className="text-lg font-semibold text-slate-100">Ask AI for Help</h3>
                </div>
                <p className="text-sm text-slate-400 mb-4">
                  Have a specific question about this topic? Ask the AI assistant for personalized help.
                </p>
                <div className="flex gap-2 mb-4">
                  <input
                    type="text"
                    value={aiQuery}
                    onChange={(e) => setAiQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAIHelp()}
                    placeholder="Ask a question..."
                    className="flex-1 rounded-md border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-100 placeholder-slate-400 focus:border-indigo-400/50 focus:outline-none"
                  />
                  <button
                    onClick={() => handleAIHelp()}
                    disabled={aiLoading || !aiQuery.trim()}
                    className="rounded-md bg-indigo-500 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-400 disabled:opacity-50"
                  >
                    {aiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Ask'}
                  </button>
                </div>
                {aiError && (
                  <div className="flex items-center gap-2 text-sm text-red-400">
                    <AlertCircle className="h-4 w-4" />
                    {aiError}
                  </div>
                )}
                {aiResponse && (
                  <div className="rounded-md border border-white/10 bg-white/5 p-4">
                    <p className="text-sm text-slate-300 whitespace-pre-wrap">{aiResponse}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'shortcuts' && (
            <div className="max-w-4xl mx-auto p-8">
              <h2 className="text-2xl font-bold text-slate-50 mb-6">Keyboard Shortcuts</h2>
              <div className="space-y-6">
                {Object.entries(groupedShortcuts).map(([category, shortcuts]) => (
                  <div key={category}>
                    <h3 className="text-lg font-semibold text-slate-200 mb-3">{category}</h3>
                    <div className="space-y-2">
                      {shortcuts.map((shortcut, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-4 py-3"
                        >
                          <span className="text-sm text-slate-300">{shortcut.description}</span>
                          <div className="flex items-center gap-1">
                            {shortcut.keys.map((key, i) => (
                              <span key={i} className="flex items-center gap-1">
                                <kbd className="rounded bg-slate-800 px-2 py-1 text-xs font-mono text-slate-200 border border-slate-700">
                                  {key}
                                </kbd>
                                {i < shortcut.keys.length - 1 && (
                                  <span className="text-slate-400">+</span>
                                )}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'faq' && (
            <div className="max-w-4xl mx-auto p-8">
              <h2 className="text-2xl font-bold text-slate-50 mb-6">Frequently Asked Questions</h2>
              <div className="space-y-6">
                {Object.entries(groupedFAQs).map(([category, faqs]) => (
                  <div key={category}>
                    <h3 className="text-lg font-semibold text-slate-200 mb-3">{category}</h3>
                    <div className="space-y-2">
                      {faqs.map((faq) => {
                        const isExpanded = expandedFAQs.has(faq.id);
                        return (
                          <div
                            key={faq.id}
                            className="rounded-lg border border-white/10 bg-white/5 overflow-hidden"
                          >
                            <button
                              onClick={() => toggleFAQ(faq.id)}
                              className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-white/5 transition"
                            >
                              <span className="text-sm font-medium text-slate-200">{faq.question}</span>
                              {isExpanded ? (
                                <ChevronDown className="h-4 w-4 text-slate-400" />
                              ) : (
                                <ChevronRight className="h-4 w-4 text-slate-400" />
                              )}
                            </button>
                            {isExpanded && (
                              <div className="px-4 pb-4 pt-2 border-t border-white/5">
                                <p className="text-sm text-slate-300 leading-relaxed">{faq.answer}</p>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* AI Help Tab */}
          {activeTab === 'ai-help' && (
            <div className="max-w-4xl mx-auto p-8">
              <div className="mb-8">
                <div className="flex items-center gap-3 mb-4">
                  <Bot className="h-7 w-7 text-emerald-400" />
                  <h1 className="text-3xl font-bold text-slate-50">AI Help Assistant</h1>
                </div>
                <p className="text-slate-300">
                  Get personalized help from the AI assistant. Ask questions about features, troubleshooting, or how to
                  accomplish specific tasks.
                </p>
              </div>

              {/* Example Queries */}
              {aiMessages.length === 0 && (
                <div className="mb-6">
                  <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-400 mb-3">
                    Try These Examples
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <button
                      onClick={() => handleExampleQuery('How do I create an AI agent in Agent Studio?')}
                      disabled={aiLoading}
                      className="rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-left text-sm text-slate-300 hover:border-emerald-400/50 hover:bg-emerald-500/5 transition disabled:opacity-50"
                    >
                      <MessageSquare className="h-4 w-4 inline-block mr-2 text-emerald-400" />
                      How do I create an AI agent?
                    </button>
                    <button
                      onClick={() => handleExampleQuery('How do I use the Terminal app?')}
                      disabled={aiLoading}
                      className="rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-left text-sm text-slate-300 hover:border-emerald-400/50 hover:bg-emerald-500/5 transition disabled:opacity-50"
                    >
                      <Terminal className="h-4 w-4 inline-block mr-2 text-cyan-400" />
                      How do I use the Terminal?
                    </button>
                    <button
                      onClick={() => handleExampleQuery('What apps are available in LegacyAI OS?')}
                      disabled={aiLoading}
                      className="rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-left text-sm text-slate-300 hover:border-emerald-400/50 hover:bg-emerald-500/5 transition disabled:opacity-50"
                    >
                      <Sparkles className="h-4 w-4 inline-block mr-2 text-purple-400" />
                      What apps are available?
                    </button>
                    <button
                      onClick={() => handleExampleQuery('How do I configure my API keys?')}
                      disabled={aiLoading}
                      className="rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-left text-sm text-slate-300 hover:border-emerald-400/50 hover:bg-emerald-500/5 transition disabled:opacity-50"
                    >
                      <Code className="h-4 w-4 inline-block mr-2 text-amber-400" />
                      How do I configure API keys?
                    </button>
                  </div>
                </div>
              )}

              {/* Chat Messages */}
              <div className="mb-6 space-y-4 min-h-[300px] max-h-[500px] overflow-y-auto rounded-lg border border-white/10 bg-white/5 p-6">
                {aiMessages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <Bot className="h-16 w-16 text-slate-600 mb-4" />
                    <p className="text-slate-400">No messages yet. Ask a question to get started!</p>
                  </div>
                ) : (
                  aiMessages.map((message, index) => (
                    <div
                      key={index}
                      className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[80%] rounded-lg px-4 py-3 ${
                          message.role === 'user'
                            ? 'bg-emerald-500/20 border border-emerald-400/40 text-slate-100'
                            : 'bg-slate-800/60 border border-white/10 text-slate-200'
                        }`}
                      >
                        {message.role === 'assistant' ? (
                          <div className="prose prose-invert prose-sm max-w-none">
                            <ReactMarkdown
                              remarkPlugins={[remarkGfm]}
                              components={{
                                code: ({ node, inline, className, children, ...props }: any) => {
                                  const codeString = String(children).replace(/\n$/, '');
                                  if (inline) {
                                    return (
                                      <code
                                        className="rounded bg-slate-900/60 px-1.5 py-0.5 font-mono text-xs text-emerald-300"
                                        {...props}
                                      >
                                        {children}
                                      </code>
                                    );
                                  }
                                  return (
                                    <div className="relative group">
                                      <button
                                        onClick={() => copyToClipboard(codeString)}
                                        className="absolute right-2 top-2 rounded bg-slate-700 p-1.5 opacity-0 group-hover:opacity-100 transition"
                                      >
                                        {copiedCode === codeString ? (
                                          <Check className="h-3 w-3 text-emerald-400" />
                                        ) : (
                                          <Copy className="h-3 w-3 text-slate-300" />
                                        )}
                                      </button>
                                      <pre className="bg-slate-900/60 rounded p-3 overflow-x-auto">
                                        <code className={`text-xs ${className}`} {...props}>
                                          {children}
                                        </code>
                                      </pre>
                                    </div>
                                  );
                                },
                              }}
                            >
                              {message.content}
                            </ReactMarkdown>
                          </div>
                        ) : (
                          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                        )}
                      </div>
                    </div>
                  ))
                )}
                {aiLoading && (
                  <div className="flex justify-start">
                    <div className="rounded-lg bg-slate-800/60 border border-white/10 px-4 py-3">
                      <Loader2 className="h-5 w-5 animate-spin text-emerald-400" />
                    </div>
                  </div>
                )}
              </div>

              {/* Error Display */}
              {aiError && (
                <div className="mb-4 flex items-center gap-2 rounded-lg border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm text-red-400">
                  <AlertCircle className="h-4 w-4" />
                  {aiError}
                </div>
              )}

              {/* Input Area */}
              <div className="flex gap-3">
                <input
                  type="text"
                  value={aiQuery}
                  onChange={(e) => setAiQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleAIHelp()}
                  placeholder="Ask a question about LegacyAI OS..."
                  disabled={aiLoading}
                  className="flex-1 rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-100 placeholder-slate-400 focus:border-emerald-400/50 focus:outline-none disabled:opacity-50"
                />
                <button
                  onClick={() => handleAIHelp()}
                  disabled={aiLoading || !aiQuery.trim()}
                  className="rounded-lg bg-emerald-500 px-6 py-3 font-semibold text-white hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center gap-2"
                >
                  {aiLoading ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      Send
                    </>
                  )}
                </button>
              </div>

              {/* Tips */}
              <div className="mt-6 rounded-lg border border-indigo-400/30 bg-indigo-500/5 p-4">
                <h3 className="text-sm font-semibold text-slate-200 mb-2">Tips for Better Responses</h3>
                <ul className="space-y-1 text-xs text-slate-400">
                  <li className="flex items-start gap-2">
                    <ChevronRight className="h-3 w-3 mt-0.5 flex-shrink-0 text-indigo-400" />
                    Be specific about what you want to accomplish
                  </li>
                  <li className="flex items-start gap-2">
                    <ChevronRight className="h-3 w-3 mt-0.5 flex-shrink-0 text-indigo-400" />
                    Mention specific app names when relevant
                  </li>
                  <li className="flex items-start gap-2">
                    <ChevronRight className="h-3 w-3 mt-0.5 flex-shrink-0 text-indigo-400" />
                    Ask follow-up questions to dive deeper
                  </li>
                </ul>
              </div>
            </div>
          )}

          {activeTab === 'videos' && (
            <div className="max-w-6xl mx-auto p-8">
              <h2 className="text-2xl font-bold text-slate-50 mb-6">Video Tutorials</h2>
              {selectedVideo ? (
                <div>
                  <button
                    onClick={() => setSelectedVideo(null)}
                    className="flex items-center gap-2 text-sm text-indigo-400 hover:text-indigo-300 mb-4"
                  >
                    <ChevronRight className="h-4 w-4 rotate-180" />
                    Back to videos
                  </button>
                  <div className="rounded-lg border border-white/10 bg-white/5 overflow-hidden">
                    <div className="aspect-video bg-slate-900">
                      <iframe
                        src={selectedVideo.embedUrl}
                        title={selectedVideo.title}
                        className="w-full h-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                    <div className="p-6">
                      <h3 className="text-xl font-semibold text-slate-100 mb-2">{selectedVideo.title}</h3>
                      <p className="text-sm text-slate-300">{selectedVideo.description}</p>
                      <div className="flex items-center gap-4 mt-4 text-xs text-slate-400">
                        <span>Duration: {selectedVideo.duration}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {VIDEO_TUTORIALS.map((video) => (
                    <button
                      key={video.id}
                      onClick={() => setSelectedVideo(video)}
                      className="rounded-lg border border-white/10 bg-white/5 overflow-hidden hover:border-indigo-400/50 hover:bg-white/10 transition text-left"
                    >
                      <div className="aspect-video bg-slate-900">
                        <Image
                          src={video.thumbnailUrl}
                          alt={video.title}
                          width={320}
                          height={180}
                          className="w-full h-full object-cover"
                          unoptimized
                        />
                      </div>
                      <div className="p-4">
                        <h3 className="text-sm font-semibold text-slate-100 mb-1">{video.title}</h3>
                        <p className="text-xs text-slate-400 mb-2">{video.description}</p>
                        <div className="flex items-center gap-2 text-xs text-slate-400">
                          <Video className="h-3 w-3" />
                          <span>{video.duration}</span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'external' && (
            <div className="max-w-4xl mx-auto p-8">
              <h2 className="text-2xl font-bold text-slate-50 mb-6">External Documentation</h2>
              <div className="space-y-4">
                <a
                  href="https://nextjs.org/docs"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-6 py-4 hover:border-indigo-400/50 hover:bg-white/10 transition"
                >
                  <div>
                    <h3 className="text-sm font-semibold text-slate-100">Next.js Documentation</h3>
                    <p className="text-xs text-slate-400 mt-1">Official Next.js framework documentation</p>
                  </div>
                  <ExternalLink className="h-5 w-5 text-slate-400" />
                </a>

                <a
                  href="https://supabase.com/docs"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-6 py-4 hover:border-indigo-400/50 hover:bg-white/10 transition"
                >
                  <div>
                    <h3 className="text-sm font-semibold text-slate-100">Supabase Documentation</h3>
                    <p className="text-xs text-slate-400 mt-1">Database and authentication platform docs</p>
                  </div>
                  <ExternalLink className="h-5 w-5 text-slate-400" />
                </a>

                <a
                  href="https://docs.anthropic.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-6 py-4 hover:border-indigo-400/50 hover:bg-white/10 transition"
                >
                  <div>
                    <h3 className="text-sm font-semibold text-slate-100">Anthropic API Documentation</h3>
                    <p className="text-xs text-slate-400 mt-1">Claude AI model API reference</p>
                  </div>
                  <ExternalLink className="h-5 w-5 text-slate-400" />
                </a>

                <a
                  href="https://platform.openai.com/docs"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-6 py-4 hover:border-indigo-400/50 hover:bg-white/10 transition"
                >
                  <div>
                    <h3 className="text-sm font-semibold text-slate-100">OpenAI API Documentation</h3>
                    <p className="text-xs text-slate-400 mt-1">GPT models and API reference</p>
                  </div>
                  <ExternalLink className="h-5 w-5 text-slate-400" />
                </a>

                <a
                  href="https://webcontainers.io/guides/introduction"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-6 py-4 hover:border-indigo-400/50 hover:bg-white/10 transition"
                >
                  <div>
                    <h3 className="text-sm font-semibold text-slate-100">WebContainer Documentation</h3>
                    <p className="text-xs text-slate-400 mt-1">Browser-based Node.js runtime</p>
                  </div>
                  <ExternalLink className="h-5 w-5 text-slate-400" />
                </a>

                <a
                  href="https://tailwindcss.com/docs"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-6 py-4 hover:border-indigo-400/50 hover:bg-white/10 transition"
                >
                  <div>
                    <h3 className="text-sm font-semibold text-slate-100">Tailwind CSS Documentation</h3>
                    <p className="text-xs text-slate-400 mt-1">Utility-first CSS framework</p>
                  </div>
                  <ExternalLink className="h-5 w-5 text-slate-400" />
                </a>

                <div className="mt-8 rounded-lg border border-indigo-400/30 bg-indigo-500/5 p-6">
                  <h3 className="text-lg font-semibold text-slate-100 mb-2">Need More Help?</h3>
                  <p className="text-sm text-slate-300 mb-4">
                    Can&apos;t find what you&apos;re looking for? Contact support or join our community.
                  </p>
                  <div className="flex gap-3">
                    <button className="rounded-md border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-200 hover:border-white/20 hover:bg-white/10">
                      Contact Support
                    </button>
                    <button className="rounded-md bg-indigo-500 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-400">
                      Join Community
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}