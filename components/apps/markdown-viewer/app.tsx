'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import Image from 'next/image';
import {
  Download,
  Eye,
  EyeOff,
  PanelLeftClose,
  PanelRightClose,
  FileText,
  Code2,
  Loader2,
  AlertCircle,
  Copy,
  Check,
  Wand2,
  List,
  FileUp,
} from 'lucide-react';
import { useAI } from '@/lib/ai/client';
import { webcontainer } from '@/lib/webcontainer/manager';

// Import highlight.js theme
import 'highlight.js/styles/github-dark.css';

const STORAGE_KEY = 'legacyai-markdown-viewer-content';
const SETTINGS_KEY = 'legacyai-markdown-viewer-settings';

type ViewMode = 'split' | 'editor' | 'preview';

interface MarkdownViewerSettings {
  viewMode: ViewMode;
  fontSize: number;
}

const DEFAULT_SETTINGS: MarkdownViewerSettings = {
  viewMode: 'split',
  fontSize: 14,
};

const DEFAULT_CONTENT = `# Welcome to Markdown Viewer

This is a **Markdown Viewer** app for LegacyAI OS with support for GitHub Flavored Markdown.

## Features

- Live preview mode with split editor + preview
- Syntax highlighting for code blocks
- Support for GitHub Flavored Markdown
- Export to HTML
- Responsive split view

## Code Example

\`\`\`typescript
interface User {
  id: string;
  name: string;
  email: string;
}

function greetUser(user: User): string {
  return \`Hello, \${user.name}!\`;
}
\`\`\`

## Lists

### Unordered List
- Item 1
- Item 2
  - Nested item 2.1
  - Nested item 2.2
- Item 3

### Ordered List
1. First item
2. Second item
3. Third item

## Tables

| Feature | Status | Priority |
|---------|--------|----------|
| Markdown parsing | ✅ Complete | High |
| Syntax highlighting | ✅ Complete | High |
| Export to HTML | ✅ Complete | Medium |
| Export to PDF | 🚧 Planned | Low |

## Task Lists

- [x] Implement markdown parsing
- [x] Add syntax highlighting
- [x] Create split view
- [ ] Add PDF export
- [ ] Add file system integration

## Quotes

> "The best way to predict the future is to invent it."
> — Alan Kay

## Links

Visit [LegacyAI OS Documentation](https://example.com) for more information.

## Images

![Placeholder](https://via.placeholder.com/600x200?text=Markdown+Viewer)

---

Start editing to see your markdown rendered in real-time!
`;

export default function MarkdownViewerApp() {
  const [content, setContent] = useState(DEFAULT_CONTENT);
  const [settings, setSettings] = useState<MarkdownViewerSettings>(DEFAULT_SETTINGS);
  const [copied, setCopied] = useState(false);
  const [exportStatus, setExportStatus] = useState<'idle' | 'exporting' | 'success' | 'error'>('idle');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [showAIMenu, setShowAIMenu] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const aiClient = useAI();

  // Load saved content/settings on mount
  useEffect(() => {
    try {
      const savedContent = localStorage.getItem(STORAGE_KEY);
      if (savedContent != null) {
        setContent(savedContent);
      }
      const savedSettings = localStorage.getItem(SETTINGS_KEY);
      if (savedSettings) {
        const parsed = JSON.parse(savedSettings) as Partial<MarkdownViewerSettings>;
        setSettings({ ...DEFAULT_SETTINGS, ...parsed });
      }
    } catch (error) {
      console.error('Failed to load markdown viewer state:', error);
    }
  }, []);

  // Auto-save content and settings
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, content);
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch (error) {
      console.error('Failed to save markdown viewer state:', error);
    }
  }, [content, settings]);

  const handleViewModeChange = useCallback((mode: ViewMode) => {
    setSettings((prev) => ({ ...prev, viewMode: mode }));
  }, []);

  const handleFontSizeChange = useCallback((delta: number) => {
    setSettings((prev) => {
      const nextSize = Math.min(24, Math.max(10, prev.fontSize + delta));
      return { ...prev, fontSize: nextSize };
    });
  }, []);

  const handleCopyToClipboard = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy to clipboard:', error);
    }
  }, [content]);

  // AI-powered markdown generation from plain text
  const generateMarkdownFromText = useCallback(async (plainText: string) => {
    setAiLoading(true);
    setAiError(null);
    try {
      const result = await aiClient.transform(
        plainText,
        'formalize',
        { model: 'openai/gpt-4o-mini', maxTokens: 2000 }
      );
      setContent(result);
    } catch (error) {
      console.error('Failed to generate markdown:', error);
      setAiError('Failed to generate markdown. Please try again.');
    } finally {
      setAiLoading(false);
    }
  }, [aiClient]);

  // Generate table of contents
  const generateTOC = useCallback(async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const result = await aiClient.analyze(
        `Extract all headings from this markdown and create a table of contents with anchor links:\n\n${content}`,
        'summary',
        { model: 'openai/gpt-4o-mini' }
      );

      // Insert TOC at the beginning
      const toc = `## Table of Contents\n\n${typeof result === 'object' && 'summary' in result ? result.summary : JSON.stringify(result)}\n\n---\n\n`;
      setContent(toc + content);
    } catch (error) {
      console.error('Failed to generate TOC:', error);
      setAiError('Failed to generate table of contents. Please try again.');
    } finally {
      setAiLoading(false);
    }
  }, [aiClient, content]);

  // Generate summary of markdown content
  const generateSummary = useCallback(async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const result = await aiClient.analyze(
        content,
        'summary',
        { model: 'openai/gpt-4o-mini', maxLength: 200 }
      );

      // Add summary at the top
      const summaryText = typeof result === 'object' && 'summary' in result ? result.summary : JSON.stringify(result);
      const summary = `> **Summary:** ${summaryText}\n\n---\n\n`;
      setContent(summary + content);
    } catch (error) {
      console.error('Failed to generate summary:', error);
      setAiError('Failed to generate summary. Please try again.');
    } finally {
      setAiLoading(false);
    }
  }, [aiClient, content]);

  // Load markdown file from WebContainer
  const loadMarkdownFile = useCallback(async (path: string) => {
    setAiLoading(true);
    setAiError(null);
    try {
      const fileContent = await webcontainer.readFile(path, 'utf-8');
      if (typeof fileContent === 'string') {
        setContent(fileContent);
      }
    } catch (error) {
      console.error('Failed to load file:', error);
      setAiError(`Failed to load file: ${path}`);
    } finally {
      setAiLoading(false);
    }
  }, []);

  // Save markdown to WebContainer
  const saveMarkdownFile = useCallback(async (path: string) => {
    setAiLoading(true);
    setAiError(null);
    try {
      await webcontainer.writeFile(path, content);
      alert(`File saved to ${path}`);
    } catch (error) {
      console.error('Failed to save file:', error);
      setAiError(`Failed to save file: ${path}`);
    } finally {
      setAiLoading(false);
    }
  }, [content]);

  const handleExportHTML = useCallback(() => {
    setExportStatus('exporting');
    try {
      // Get the rendered HTML from the preview
      const previewElement = previewRef.current;
      if (!previewElement) {
        throw new Error('Preview element not found');
      }

      const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Markdown Export</title>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/github-dark.min.css">
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
      line-height: 1.6;
      max-width: 900px;
      margin: 0 auto;
      padding: 2rem;
      color: #e2e8f0;
      background-color: #0f172a;
    }
    pre {
      background: #1e293b;
      padding: 1rem;
      border-radius: 0.5rem;
      overflow-x: auto;
    }
    code {
      font-family: 'Monaco', 'Courier New', monospace;
      font-size: 0.875rem;
    }
    table {
      border-collapse: collapse;
      width: 100%;
      margin: 1rem 0;
    }
    table th, table td {
      border: 1px solid #334155;
      padding: 0.5rem;
      text-align: left;
    }
    table th {
      background-color: #1e293b;
      font-weight: 600;
    }
    blockquote {
      border-left: 4px solid #3b82f6;
      padding-left: 1rem;
      margin-left: 0;
      color: #94a3b8;
    }
    img {
      max-width: 100%;
      height: auto;
    }
    a {
      color: #3b82f6;
      text-decoration: none;
    }
    a:hover {
      text-decoration: underline;
    }
  </style>
</head>
<body>
${previewElement.innerHTML}
</body>
</html>`;

      const blob = new Blob([html], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `markdown-export-${Date.now()}.html`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setExportStatus('success');
      setTimeout(() => setExportStatus('idle'), 2000);
    } catch (error) {
      console.error('Failed to export HTML:', error);
      setExportStatus('error');
      setTimeout(() => setExportStatus('idle'), 2000);
    }
  }, []);

  const wordCount = useMemo(() => {
    const trimmed = content.trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).filter(Boolean).length;
  }, [content]);

  const lineCount = useMemo(() => {
    return content.split('\n').length;
  }, [content]);

  const showEditor = settings.viewMode === 'editor' || settings.viewMode === 'split';
  const showPreview = settings.viewMode === 'preview' || settings.viewMode === 'split';

  return (
    <div className="flex h-full flex-col bg-slate-900 text-slate-100">
      {/* Header */}
      <header className="relative flex flex-wrap items-center gap-3 border-b border-white/10 bg-slate-900/80 px-5 py-3">
        <h1 className="text-lg font-semibold text-slate-50">Markdown Viewer</h1>
        <div className="flex flex-1 flex-wrap items-center gap-2 text-sm text-slate-300">
          {/* View Mode Buttons */}
          <div className="flex items-center gap-1 rounded-md border border-white/10 bg-white/5 p-1">
            <button
              type="button"
              onClick={() => handleViewModeChange('editor')}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs transition ${
                settings.viewMode === 'editor'
                  ? 'bg-indigo-500/20 text-indigo-200 border border-indigo-400/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Editor only"
            >
              <Code2 className="h-3.5 w-3.5" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => handleViewModeChange('split')}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs transition ${
                settings.viewMode === 'split'
                  ? 'bg-indigo-500/20 text-indigo-200 border border-indigo-400/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Split view"
            >
              <PanelRightClose className="h-3.5 w-3.5" />
              Split
            </button>
            <button
              type="button"
              onClick={() => handleViewModeChange('preview')}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs transition ${
                settings.viewMode === 'preview'
                  ? 'bg-indigo-500/20 text-indigo-200 border border-indigo-400/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Preview only"
            >
              <Eye className="h-3.5 w-3.5" />
              Preview
            </button>
          </div>

          {/* Font Size */}
          <div className="flex items-center gap-2 rounded-md border border-white/10 bg-white/5 px-3 py-2">
            <span className="text-xs uppercase tracking-wide text-slate-400">Font</span>
            <button
              type="button"
              onClick={() => handleFontSizeChange(-2)}
              className="rounded border border-white/10 px-2 py-1 text-sm hover:border-white/20"
            >
              -
            </button>
            <span className="min-w-[2.5rem] text-center text-sm">{settings.fontSize}px</span>
            <button
              type="button"
              onClick={() => handleFontSizeChange(2)}
              className="rounded border border-white/10 px-2 py-1 text-sm hover:border-white/20"
            >
              +
            </button>
          </div>

          {/* Actions */}
          <button
            type="button"
            onClick={handleCopyToClipboard}
            className="inline-flex items-center gap-2 rounded-md border border-white/10 bg-white/5 px-3 py-2 transition hover:border-white/20 hover:bg-white/10"
            title="Copy markdown to clipboard"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Copied' : 'Copy'}
          </button>

          <button
            type="button"
            onClick={handleExportHTML}
            disabled={exportStatus === 'exporting'}
            className="inline-flex items-center gap-2 rounded-md border border-emerald-400/40 bg-emerald-500/10 px-3 py-2 text-emerald-300 transition hover:bg-emerald-500/20 disabled:opacity-50"
            title="Export to HTML file"
          >
            {exportStatus === 'exporting' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : exportStatus === 'success' ? (
              <Check className="h-4 w-4" />
            ) : exportStatus === 'error' ? (
              <AlertCircle className="h-4 w-4" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {exportStatus === 'exporting'
              ? 'Exporting...'
              : exportStatus === 'success'
                ? 'Exported!'
                : exportStatus === 'error'
                  ? 'Failed'
                  : 'Export HTML'}
          </button>

          {/* AI Features */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowAIMenu(!showAIMenu)}
              disabled={aiLoading}
              className="inline-flex items-center gap-2 rounded-md border border-purple-400/40 bg-purple-500/10 px-3 py-2 text-purple-300 transition hover:bg-purple-500/20 disabled:opacity-50"
              title="AI features"
            >
              {aiLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Wand2 className="h-4 w-4" />
              )}
              AI Tools
            </button>

            {/* AI Menu Dropdown */}
            {showAIMenu && (
              <div className="absolute right-0 top-full mt-2 w-56 rounded-lg border border-white/10 bg-slate-800 shadow-xl z-50">
                <div className="p-2 space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      generateTOC();
                      setShowAIMenu(false);
                    }}
                    disabled={aiLoading}
                    className="w-full text-left px-3 py-2 rounded-md hover:bg-white/10 text-sm text-slate-200 disabled:opacity-50 flex items-center gap-2"
                  >
                    <List className="h-4 w-4" />
                    Generate TOC
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      generateSummary();
                      setShowAIMenu(false);
                    }}
                    disabled={aiLoading}
                    className="w-full text-left px-3 py-2 rounded-md hover:bg-white/10 text-sm text-slate-200 disabled:opacity-50 flex items-center gap-2"
                  >
                    <FileText className="h-4 w-4" />
                    Generate Summary
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const path = prompt('Enter file path to load (e.g., README.md):');
                      if (path) {
                        loadMarkdownFile(path);
                        setShowAIMenu(false);
                      }
                    }}
                    disabled={aiLoading}
                    className="w-full text-left px-3 py-2 rounded-md hover:bg-white/10 text-sm text-slate-200 disabled:opacity-50 flex items-center gap-2"
                  >
                    <FileUp className="h-4 w-4" />
                    Load from WebContainer
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Stats */}
          <div className="ml-auto flex items-center gap-4 text-xs text-slate-400">
            <span>{lineCount} lines</span>
            <span>{wordCount} words</span>
          </div>

          {/* AI Error Display */}
          {aiError && (
            <div className="absolute top-full left-0 right-0 mt-2 mx-5 px-4 py-2 bg-red-500/20 border border-red-400/40 text-red-300 text-sm rounded-md flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              {aiError}
              <button
                type="button"
                onClick={() => setAiError(null)}
                className="ml-auto hover:text-red-200"
              >
                ×
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <div
        className={`grid h-full flex-1 bg-slate-950/80 ${
          settings.viewMode === 'split' ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
        }`}
      >
        {/* Editor Panel */}
        {showEditor && (
          <div className="flex h-full flex-col border-r border-slate-800/60">
            <div className="flex items-center gap-2 border-b border-white/5 bg-slate-900/40 px-5 py-3">
              <FileText className="h-4 w-4 text-slate-400" />
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">Editor</h2>
            </div>
            <div className="relative flex-1 overflow-hidden">
              <textarea
                ref={textareaRef}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                spellCheck
                className="h-full w-full resize-none bg-transparent px-4 py-3 font-mono text-slate-100 focus:outline-none"
                style={{ fontSize: settings.fontSize }}
                placeholder="Start typing your markdown..."
              />
            </div>
          </div>
        )}

        {/* Preview Panel */}
        {showPreview && (
          <div className="flex h-full flex-col">
            <div className="flex items-center gap-2 border-b border-white/5 bg-slate-900/40 px-5 py-3">
              <Eye className="h-4 w-4 text-slate-400" />
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">Preview</h2>
            </div>
            <div
              ref={previewRef}
              className="markdown-preview flex-1 overflow-y-auto bg-slate-950/40 px-6 py-4"
              style={{ fontSize: settings.fontSize }}
            >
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
                  h4: ({ node, ...props }) => (
                    <h4 className="mb-2 mt-3 text-lg font-semibold text-slate-200" {...props} />
                  ),
                  h5: ({ node, ...props }) => (
                    <h5 className="mb-2 mt-3 text-base font-semibold text-slate-300" {...props} />
                  ),
                  h6: ({ node, ...props }) => (
                    <h6 className="mb-2 mt-3 text-sm font-semibold text-slate-300" {...props} />
                  ),
                  p: ({ node, ...props }) => <p className="mb-4 leading-relaxed text-slate-300" {...props} />,
                  a: ({ node, ...props }) => (
                    <a className="text-indigo-400 underline hover:text-indigo-300" {...props} />
                  ),
                  ul: ({ node, ...props }) => <ul className="mb-4 ml-6 list-disc space-y-2 text-slate-300" {...props} />,
                  ol: ({ node, ...props }) => (
                    <ol className="mb-4 ml-6 list-decimal space-y-2 text-slate-300" {...props} />
                  ),
                  li: ({ node, ...props }) => <li className="leading-relaxed" {...props} />,
                  blockquote: ({ node, ...props }) => (
                    <blockquote
                      className="mb-4 border-l-4 border-indigo-500 bg-indigo-500/5 py-2 pl-4 pr-4 italic text-slate-400"
                      {...props}
                    />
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
                  tbody: ({ node, ...props }) => <tbody {...props} />,
                  tr: ({ node, ...props }) => <tr className="border-b border-slate-700" {...props} />,
                  th: ({ node, ...props }) => (
                    <th className="border border-slate-700 px-4 py-2 text-left font-semibold text-slate-200" {...props} />
                  ),
                  td: ({ node, ...props }) => (
                    <td className="border border-slate-700 px-4 py-2 text-slate-300" {...props} />
                  ),
                  hr: ({ node, ...props }) => <hr className="my-6 border-slate-700" {...props} />,
                  img: ({ node, src, alt, ...props }: any) => {
                    // Use Next.js Image for better optimization
                    if (src) {
                      return (
                        <span className="my-4 block">
                          <Image
                            src={src}
                            alt={alt || 'Markdown image'}
                            width={800}
                            height={400}
                            className="rounded-lg"
                            style={{ maxWidth: '100%', height: 'auto' }}
                            unoptimized={src.startsWith('http')}
                          />
                        </span>
                      );
                    }
                    return null;
                  },
                  input: ({ node, ...props }: any) => {
                    if (props.type === 'checkbox') {
                      return (
                        <input
                          type="checkbox"
                          className="mr-2 h-4 w-4 rounded border-slate-600 bg-slate-800 text-indigo-500"
                          disabled
                          {...props}
                        />
                      );
                    }
                    return <input {...props} />;
                  },
                }}
              >
                {content}
              </ReactMarkdown>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}