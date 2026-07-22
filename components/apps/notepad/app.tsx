'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import {
  Save,
  Undo2,
  Wand2,
  Sparkle,
  ScanText,
  TextQuote,
  Search,
  Replace,
  AlignLeft,
  Loader2,
  AlertCircle,
  WrapText,
  FolderOpen,
  Download,
} from 'lucide-react';
import { webcontainer } from '@/lib/webcontainer/manager';

const STORAGE_KEY = 'legacyai-notepad-content';
const SETTINGS_KEY = 'legacyai-notepad-settings';
const AUTOSAVE_DEBOUNCE = 2000;

interface NotepadSettings {
  fontSize: number;
  showLineNumbers: boolean;
  wordWrap: boolean;
}

type AiMode = 'ask' | 'grammar' | 'summary' | 'expand' | 'condense' | 'simplify' | 'formalize';

interface AiPanelState {
  mode: AiMode | null;
  status: 'idle' | 'loading' | 'ready' | 'error';
  title: string;
  message: string;
}

const DEFAULT_SETTINGS: NotepadSettings = {
  fontSize: 16,
  showLineNumbers: true,
  wordWrap: true,
};

function formatTimestamp(value: number | null) {
  if (!value) return 'Unsaved';
  return new Date(value).toLocaleTimeString();
}

export default function NotepadApp() {
  const [content, setContent] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [replaceTerm, setReplaceTerm] = useState('');
  const [settings, setSettings] = useState<NotepadSettings>(DEFAULT_SETTINGS);
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);
  const [autoSaveStatus, setAutoSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [currentFile, setCurrentFile] = useState<string | null>(null);
  const [aiPanel, setAiPanel] = useState<AiPanelState>({
    mode: null,
    status: 'idle',
    title: 'AI Assistant',
    message: 'Select text (or leave empty to use the entire document) and choose an AI action.',
  });

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lineNumbersRef = useRef<HTMLPreElement>(null);
  const findInputRef = useRef<HTMLInputElement>(null);
  const saveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const supabase = createClientComponentClient();

  // Load saved content/settings on mount
  useEffect(() => {
    try {
      const savedContent = localStorage.getItem(STORAGE_KEY);
      if (savedContent != null) {
        setContent(savedContent);
      }
      const savedSettings = localStorage.getItem(SETTINGS_KEY);
      if (savedSettings) {
        const parsed = JSON.parse(savedSettings) as Partial<NotepadSettings>;
        setSettings({ ...DEFAULT_SETTINGS, ...parsed });
      }
    } catch (error) {
      console.error('Failed to load notepad state:', error);
    }
  }, []);

  // Debounced save to localStorage
  const debouncedSave = useCallback((text: string) => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }
    setAutoSaveStatus('saving');
    saveTimerRef.current = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, text);
        setLastSavedAt(Date.now());
        setAutoSaveStatus('saved');
        setTimeout(() => setAutoSaveStatus('idle'), 1500);
      } catch (error) {
        console.error('Failed to save:', error);
        setAutoSaveStatus('error');
      }
    }, AUTOSAVE_DEBOUNCE);
  }, []);

  // Auto-save effect with cleanup
  useEffect(() => {
    debouncedSave(content);
    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, [content, debouncedSave]);

  // Save settings when changed
  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch (error) {
      console.error('Failed to save settings:', error);
    }
  }, [settings]);

  // Save to WebContainer file
  const saveToFile = useCallback(
    async (path?: string) => {
      const filePath = path || currentFile || 'notepad.txt';
      try {
        await webcontainer.writeFile(filePath, content);
        setCurrentFile(filePath);
        setLastSavedAt(Date.now());
      } catch (error) {
        console.error('Failed to save file:', error);
      }
    },
    [content, currentFile]
  );

  // Load from WebContainer file
  const loadFromFile = useCallback(async () => {
    const fileName = prompt('Enter file name to open:', currentFile || 'notepad.txt');
    if (!fileName) return;
    try {
      const fileContent = await webcontainer.readFile(fileName, 'utf-8');
      if (typeof fileContent === 'string') {
        setContent(fileContent);
        setCurrentFile(fileName);
      }
    } catch (error) {
      console.error('Failed to load file:', error);
      alert(`Failed to load file: ${fileName}`);
    }
  }, [currentFile]);

  // Download as file
  const downloadFile = useCallback(() => {
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = currentFile || 'notepad.txt';
    a.click();
    URL.revokeObjectURL(url);
  }, [content, currentFile]);

  // Keyboard shortcuts with cleanup
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        saveToFile();
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'f') {
        event.preventDefault();
        findInputRef.current?.focus();
        findInputRef.current?.select();
      }
    },
    [saveToFile]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const lineNumbers = useMemo(() => {
    const lines = content.split('\n').length;
    return Array.from({ length: lines }, (_, index) => index + 1).join('\n');
  }, [content]);

  const wordCount = useMemo(() => {
    const trimmed = content.trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).filter(Boolean).length;
  }, [content]);

  const charCount = content.length;

  const syncScroll = (event: React.UIEvent<HTMLTextAreaElement>) => {
    if (lineNumbersRef.current) {
      lineNumbersRef.current.scrollTop = event.currentTarget.scrollTop;
    }
  };

  const getSelectedText = () => {
    const textarea = textareaRef.current;
    if (!textarea) return '';
    const { selectionStart, selectionEnd, value } = textarea;
    if (selectionStart === selectionEnd) return '';
    return value.slice(selectionStart, selectionEnd);
  };

  const focusSelection = (start: number, end: number) => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.focus();
    requestAnimationFrame(() => {
      textarea.setSelectionRange(start, end);
    });
  };

  const handleFindNext = () => {
    if (!searchTerm) return;
    const textarea = textareaRef.current;
    if (!textarea) return;
    const { selectionEnd } = textarea;
    const nextIndex = content.indexOf(searchTerm, selectionEnd);
    const wrappedIndex = nextIndex === -1 ? content.indexOf(searchTerm) : nextIndex;
    if (wrappedIndex !== -1) {
      focusSelection(wrappedIndex, wrappedIndex + searchTerm.length);
    }
  };

  const handleReplace = () => {
    if (!searchTerm) return;
    const textarea = textareaRef.current;
    if (!textarea) return;
    const { selectionStart, selectionEnd } = textarea;
    const selected = content.slice(selectionStart, selectionEnd);
    if (selected === searchTerm) {
      const updated = `${content.slice(0, selectionStart)}${replaceTerm}${content.slice(selectionEnd)}`;
      setContent(updated);
      const cursor = selectionStart + replaceTerm.length;
      setTimeout(() => focusSelection(cursor, cursor + replaceTerm.length), 0);
    } else {
      handleFindNext();
    }
  };

  const handleReplaceAll = () => {
    if (!searchTerm) return;
    if (!content.includes(searchTerm)) return;
    const updated = content.split(searchTerm).join(replaceTerm);
    setContent(updated);
  };

  const runAiAction = useCallback(
    async (mode: AiMode) => {
      const selected = getSelectedText() || content;
      if (!selected.trim()) {
        setAiPanel({
          mode: null,
          status: 'error',
          title: 'AI Assistant',
          message: 'Add or select some text before asking the AI.',
        });
        return;
      }

      const prompts: Record<AiMode, { title: string; instruction: string }> = {
        ask: {
          title: 'Ask AI',
          instruction: 'Answer the following question or provide insight for the selected note. Be concise and actionable.',
        },
        grammar: {
          title: 'Grammar & Style Review',
          instruction:
            'Review the text for grammar, spelling, and style improvements. Provide corrected sentences and key suggestions.',
        },
        summary: {
          title: 'Summary',
          instruction: 'Summarize the selected text into 3-5 bullet points highlighting the most important details.',
        },
        expand: {
          title: 'Expand Text',
          instruction: 'Expand the following text to make it more detailed and comprehensive.',
        },
        condense: {
          title: 'Condense Text',
          instruction: 'Condense the following text to make it shorter and more concise.',
        },
        simplify: {
          title: 'Simplify Text',
          instruction: 'Simplify the following text to make it easier to understand.',
        },
        formalize: {
          title: 'Formalize Text',
          instruction: 'Rewrite the following text in a more formal tone.',
        },
      };

      const { title, instruction } = prompts[mode];

      setAiPanel({
        mode,
        status: 'loading',
        title,
        message: 'Thinking...',
      });

      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          throw new Error('Sign in is required to use AI features.');
        }

        const response = await fetch('/api/ai/respond', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            model: 'openai/gpt-4o-mini',
            messages: [
              { role: 'system', content: 'You are LegacyAI Notepad assistant. Provide clear, actionable responses.' },
              { role: 'user', content: `${instruction}\n\n-----\n${selected}` },
            ],
            max_tokens: 800,
            temperature: mode === 'summary' ? 0.3 : 0.5,
            stream: false,
            dry_run: true,
          }),
        });

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(errorText || 'AI request failed');
        }

        const payload = await response.json();
        const contentMessage = payload.completion?.choices?.[0]?.message?.content?.trim();

        if (!contentMessage) {
          throw new Error('AI returned an empty response.');
        }

        setAiPanel({
          mode,
          status: 'ready',
          title,
          message: contentMessage,
        });
      } catch (error: unknown) {
        console.error('AI action failed:', error);
        const errorMessage = error instanceof Error ? error.message : 'AI action failed. Please try again.';
        setAiPanel({
          mode: null,
          status: 'error',
          title: 'AI Assistant',
          message: errorMessage,
        });
      }
    },
    [content, supabase]
  );

  const handleNewDocument = () => {
    if (!content) return;
    if (confirm('Start a new document? Unsaved changes will be kept in history.')) {
      setContent('');
    }
  };

  const handleFontSizeChange = (delta: number) => {
    setSettings((prev) => {
      const nextSize = Math.min(32, Math.max(10, prev.fontSize + delta));
      return { ...prev, fontSize: nextSize };
    });
  };

  const handleToggleLineNumbers = () => {
    setSettings((prev) => ({ ...prev, showLineNumbers: !prev.showLineNumbers }));
  };

  const handleToggleWordWrap = () => {
    setSettings((prev) => ({ ...prev, wordWrap: !prev.wordWrap }));
  };

  return (
    <div className="flex h-full flex-col bg-slate-900 text-slate-100">
      <header className="flex flex-wrap items-center gap-3 border-b border-white/10 bg-slate-900/80 px-5 py-3">
        <h1 className="text-lg font-semibold text-slate-50">Notepad</h1>
        <div className="flex flex-1 flex-wrap items-center gap-2 text-sm text-slate-300">
          <button
            type="button"
            onClick={handleNewDocument}
            className="inline-flex items-center gap-2 rounded-md border border-white/10 bg-white/5 px-3 py-2 transition hover:border-white/20 hover:bg-white/10"
          >
            <Undo2 className="h-4 w-4" />
            New
          </button>
          <button
            type="button"
            onClick={loadFromFile}
            className="inline-flex items-center gap-2 rounded-md border border-white/10 bg-white/5 px-3 py-2 transition hover:border-white/20 hover:bg-white/10"
          >
            <FolderOpen className="h-4 w-4" />
            Open
          </button>
          <button
            type="button"
            onClick={() => saveToFile()}
            className="inline-flex items-center gap-2 rounded-md border border-emerald-400/40 bg-emerald-500/10 px-3 py-2 text-emerald-300 transition hover:bg-emerald-500/20"
          >
            <Save className="h-4 w-4" />
            Save
          </button>
          <button
            type="button"
            onClick={downloadFile}
            className="inline-flex items-center gap-2 rounded-md border border-white/10 bg-white/5 px-3 py-2 transition hover:border-white/20 hover:bg-white/10"
          >
            <Download className="h-4 w-4" />
            Download
          </button>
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
          <button
            type="button"
            onClick={handleToggleLineNumbers}
            className={`inline-flex items-center gap-2 rounded-md border px-3 py-2 transition ${
              settings.showLineNumbers
                ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/20 hover:bg-white/10'
            }`}
          >
            <AlignLeft className="h-4 w-4" />
            Line Numbers
          </button>
          <button
            type="button"
            onClick={handleToggleWordWrap}
            className={`inline-flex items-center gap-2 rounded-md border px-3 py-2 transition ${
              settings.wordWrap
                ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/20 hover:bg-white/10'
            }`}
          >
            <WrapText className="h-4 w-4" />
            Word Wrap
          </button>
          <div className="ml-auto flex items-center gap-4 text-xs text-slate-400">
            <span>{wordCount} words</span>
            <span>{charCount} characters</span>
            <span>Auto-save: {formatTimestamp(lastSavedAt)}</span>
            {autoSaveStatus === 'saving' && <Loader2 className="h-4 w-4 animate-spin" />}
            {autoSaveStatus === 'error' && (
              <span className="inline-flex items-center gap-1 text-rose-300">
                <AlertCircle className="h-3 w-3" /> Failed
              </span>
            )}
          </div>
        </div>
      </header>

      <div className="grid h-full flex-1 grid-cols-1 bg-slate-950/80 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        {/* Editor Panel */}
        <div className="flex h-full flex-col border-r border-slate-800/60">
          <div className="grid grid-cols-1 gap-3 border-b border-white/5 bg-slate-900/40 px-5 py-4 md:grid-cols-[1.5fr_1fr]">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 rounded-md border border-white/10 bg-white/5 px-3 py-2">
                <Search className="h-4 w-4 text-slate-400" />
                <input
                  ref={findInputRef}
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Find text"
                  className="flex-1 bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleFindNext}
                  className="rounded border border-white/10 px-2 py-1 text-xs uppercase tracking-wide text-slate-400 hover:border-white/20"
                >
                  Find Next
                </button>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex flex-1 items-center gap-2 rounded-md border border-white/10 bg-white/5 px-3 py-2">
                <Replace className="h-4 w-4 text-slate-400" />
                <input
                  value={replaceTerm}
                  onChange={(event) => setReplaceTerm(event.target.value)}
                  placeholder="Replace with"
                  className="flex-1 bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleReplace}
                  className="rounded border border-white/10 px-2 py-1 text-xs uppercase tracking-wide text-slate-400 hover:border-white/20"
                >
                  Replace
                </button>
                <button
                  type="button"
                  onClick={handleReplaceAll}
                  className="rounded border border-white/10 px-2 py-1 text-xs uppercase tracking-wide text-slate-400 hover:border-white/20"
                >
                  Replace All
                </button>
              </div>
            </div>
          </div>

          <div className="relative flex-1 overflow-hidden">
            <div className="absolute inset-0 flex">
              {settings.showLineNumbers && (
                <div className="hidden h-full w-16 select-none border-r border-slate-800/60 bg-slate-950/90 px-3 py-3 text-right text-xs leading-6 text-slate-600 md:block">
                  <pre ref={lineNumbersRef} className="h-full overflow-hidden whitespace-pre text-right">
                    {lineNumbers}
                  </pre>
                </div>
              )}
              <textarea
                ref={textareaRef}
                value={content}
                onChange={(event) => setContent(event.target.value)}
                onScroll={syncScroll}
                spellCheck
                className="flex-1 resize-none bg-transparent px-4 py-3 font-mono text-slate-100 focus:outline-none"
                style={{
                  fontSize: settings.fontSize,
                  whiteSpace: settings.wordWrap ? 'pre-wrap' : 'pre',
                  wordWrap: settings.wordWrap ? 'break-word' : 'normal',
                }}
                placeholder="Start typing..."
              />
            </div>
          </div>
        </div>

        {/* AI Panel */}
        <aside className="flex h-full flex-col bg-slate-900/60">
          <div className="border-b border-white/5 px-5 py-4">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">AI Enhancements</h2>
            <p className="mt-1 text-xs text-slate-500">Select text to get contextual AI assistance.</p>
          </div>

          <div className="flex flex-col gap-2 border-b border-white/5 px-5 py-4">
            <button
              type="button"
              onClick={() => runAiAction('ask')}
              className="inline-flex items-center gap-2 rounded-md border border-indigo-400/40 bg-indigo-500/10 px-4 py-2 text-indigo-200 transition hover:bg-indigo-500/20"
            >
              <Wand2 className="h-4 w-4" />
              Ask AI
            </button>
            <button
              type="button"
              onClick={() => runAiAction('grammar')}
              className="inline-flex items-center gap-2 rounded-md border border-emerald-400/40 bg-emerald-500/10 px-4 py-2 text-emerald-200 transition hover:bg-emerald-500/20"
            >
              <ScanText className="h-4 w-4" />
              Grammar & Spelling
            </button>
            <button
              type="button"
              onClick={() => runAiAction('summary')}
              className="inline-flex items-center gap-2 rounded-md border border-amber-400/40 bg-amber-500/10 px-4 py-2 text-amber-200 transition hover:bg-amber-500/20"
            >
              <Sparkle className="h-4 w-4" />
              Summarize
            </button>
            <button
              type="button"
              onClick={() => runAiAction('expand')}
              className="inline-flex items-center gap-2 rounded-md border border-blue-400/40 bg-blue-500/10 px-4 py-2 text-blue-200 transition hover:bg-blue-500/20"
            >
              <Sparkle className="h-4 w-4" />
              Expand
            </button>
            <button
              type="button"
              onClick={() => runAiAction('condense')}
              className="inline-flex items-center gap-2 rounded-md border border-violet-400/40 bg-violet-500/10 px-4 py-2 text-violet-200 transition hover:bg-violet-500/20"
            >
              <Sparkle className="h-4 w-4" />
              Condense
            </button>
            <button
              type="button"
              onClick={() => runAiAction('simplify')}
              className="inline-flex items-center gap-2 rounded-md border border-cyan-400/40 bg-cyan-500/10 px-4 py-2 text-cyan-200 transition hover:bg-cyan-500/20"
            >
              <Sparkle className="h-4 w-4" />
              Simplify
            </button>
            <button
              type="button"
              onClick={() => runAiAction('formalize')}
              className="inline-flex items-center gap-2 rounded-md border border-pink-400/40 bg-pink-500/10 px-4 py-2 text-pink-200 transition hover:bg-pink-500/20"
            >
              <Sparkle className="h-4 w-4" />
              Formalize
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-4">
            <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-slate-200">
              <div className="mb-3 flex items-center gap-2">
                {aiPanel.status === 'loading' ? (
                  <Loader2 className="h-4 w-4 animate-spin text-indigo-200" />
                ) : aiPanel.status === 'error' ? (
                  <AlertCircle className="h-4 w-4 text-rose-300" />
                ) : aiPanel.mode === 'grammar' ? (
                  <TextQuote className="h-4 w-4 text-emerald-200" />
                ) : aiPanel.mode === 'summary' ? (
                  <Sparkle className="h-4 w-4 text-amber-200" />
                ) : (
                  <Wand2 className="h-4 w-4 text-indigo-200" />
                )}
                <h3 className="text-sm font-semibold text-slate-100">{aiPanel.title}</h3>
              </div>
              <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-200">
                {aiPanel.message}
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
