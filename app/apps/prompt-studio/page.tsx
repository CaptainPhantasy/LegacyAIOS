'use client';
// Fixed: Type 'Prompt' is not callable - changed prompt() to window.prompt() at line 584
// Debugged: 2025-09-30T00:00:00.000Z

import { useEffect, useState, useMemo, useCallback, useRef } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { UnifiedAIService } from '@/lib/ai/unified-service';
import {
  getPromptsRepository,
  getPromptTestsRepository,
  type Prompt,
  type PromptTest,
  type PromptVariable,
  type PromptVariables,
} from '@/lib/data/prompts-repository';
import { Star, Play, Copy, Trash2, Plus, Search, Tag, TrendingUp, Clock, DollarSign, Zap, GitBranch, ChevronDown, ChevronUp } from 'lucide-react';

const PROMPT_TEMPLATES = [
  {
    name: 'Code Explainer',
    description: 'Explains code in simple terms',
    category: 'Code',
    system_prompt: 'You are an expert programmer who excels at explaining code clearly and concisely.',
    user_prompt_template: 'Explain this {{language}} code:\n\n```{{language}}\n{{code}}\n```\n\nExplanation level: {{level}}',
    variables: {
      code: { type: 'string' as const, required: true, description: 'The code to explain' },
      language: { type: 'string' as const, default: 'JavaScript', description: 'Programming language' },
      level: { type: 'enum' as const, default: 'beginner', options: ['beginner', 'intermediate', 'advanced'], description: 'Explanation depth' },
    },
    tags: ['code', 'education', 'programming'],
  },
  {
    name: 'Bug Fixer',
    description: 'Analyzes and fixes bugs in code',
    category: 'Code',
    system_prompt: 'You are an expert debugger. Identify bugs and provide fixes with clear explanations.',
    user_prompt_template: 'Find and fix bugs in this {{language}} code:\n\n```{{language}}\n{{code}}\n```\n\nError message (if any): {{error}}',
    variables: {
      code: { type: 'string' as const, required: true, description: 'The buggy code' },
      language: { type: 'string' as const, default: 'JavaScript' },
      error: { type: 'string' as const, default: '', description: 'Error message or description' },
    },
    tags: ['code', 'debugging', 'troubleshooting'],
  },
  {
    name: 'Test Generator',
    description: 'Generates unit tests for code',
    category: 'Code',
    system_prompt: 'You are an expert at writing comprehensive unit tests. Generate thorough test cases.',
    user_prompt_template: 'Generate {{framework}} unit tests for this {{language}} code:\n\n```{{language}}\n{{code}}\n```\n\nCoverage goal: {{coverage}}%',
    variables: {
      code: { type: 'string' as const, required: true },
      language: { type: 'string' as const, default: 'JavaScript' },
      framework: { type: 'string' as const, default: 'Jest', description: 'Testing framework' },
      coverage: { type: 'number' as const, default: 80, description: 'Target coverage percentage' },
    },
    tags: ['code', 'testing', 'quality'],
  },
  {
    name: 'Email Composer',
    description: 'Drafts professional emails',
    category: 'Writing',
    system_prompt: 'You are a professional communication expert. Write clear, concise, and effective emails.',
    user_prompt_template: 'Write a {{tone}} email about:\n\nSubject: {{subject}}\n\nKey points:\n{{points}}\n\nRecipient: {{recipient}}',
    variables: {
      subject: { type: 'string' as const, required: true, description: 'Email subject' },
      points: { type: 'string' as const, required: true, description: 'Key points to include' },
      tone: { type: 'enum' as const, default: 'professional', options: ['formal', 'professional', 'friendly', 'casual'] },
      recipient: { type: 'string' as const, default: 'colleague', description: 'Who is receiving this email' },
    },
    tags: ['writing', 'email', 'communication'],
  },
  {
    name: 'Content Summarizer',
    description: 'Creates concise summaries',
    category: 'Analysis',
    system_prompt: 'You are an expert at distilling complex content into clear, concise summaries.',
    user_prompt_template: 'Summarize this content in {{format}}:\n\n{{content}}\n\nLength: {{length}} words',
    variables: {
      content: { type: 'string' as const, required: true, description: 'Content to summarize' },
      format: { type: 'enum' as const, default: 'paragraph', options: ['paragraph', 'bullet points', 'key takeaways'] },
      length: { type: 'number' as const, default: 100, description: 'Approximate word count' },
    },
    tags: ['analysis', 'summary', 'content'],
  },
  {
    name: 'Language Translator',
    description: 'Translates text between languages',
    category: 'Writing',
    system_prompt: 'You are an expert translator. Provide accurate, natural translations while preserving tone and context.',
    user_prompt_template: 'Translate from {{source_language}} to {{target_language}}:\n\n{{text}}\n\nTone: {{tone}}',
    variables: {
      text: { type: 'string' as const, required: true, description: 'Text to translate' },
      source_language: { type: 'string' as const, default: 'English' },
      target_language: { type: 'string' as const, required: true, description: 'Destination language' },
      tone: { type: 'enum' as const, default: 'neutral', options: ['formal', 'neutral', 'casual'] },
    },
    tags: ['translation', 'language', 'localization'],
  },
  {
    name: 'Creative Writer',
    description: 'Generates creative content',
    category: 'Creative',
    system_prompt: 'You are a creative writer with a vivid imagination. Generate engaging, original content.',
    user_prompt_template: 'Write a {{type}} about {{topic}}.\n\nStyle: {{style}}\nLength: {{length}} words\nAudience: {{audience}}',
    variables: {
      topic: { type: 'string' as const, required: true, description: 'What to write about' },
      type: { type: 'enum' as const, default: 'story', options: ['story', 'poem', 'script', 'article'] },
      style: { type: 'string' as const, default: 'engaging', description: 'Writing style or tone' },
      length: { type: 'number' as const, default: 500 },
      audience: { type: 'string' as const, default: 'general', description: 'Target audience' },
    },
    tags: ['creative', 'writing', 'content'],
  },
];

export default function PromptStudio() {
  const [user, setUser] = useState<any>(null);
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [selectedPromptId, setSelectedPromptId] = useState<string | null>(null);
  const [view, setView] = useState<'edit' | 'test' | 'analytics' | 'history' | 'compare'>('edit');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTag, setFilterTag] = useState<string | null>(null);
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const promptsRepo = useMemo(() => getPromptsRepository(), []);
  const testsRepo = useMemo(() => getPromptTestsRepository(), []);

  // The mount effect loads prompts once after sign-in; the loader is read
  // through a ref so selecting a different prompt (which the loader reads)
  // cannot re-run the mount effect.
  const loadPromptsRef = useRef<() => Promise<void>>(async () => {});
  useEffect(() => {
    const supabase = createClientComponentClient();
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUser(user);
      if (user) {
        loadPromptsRef.current();
      } else {
        setLoading(false);
        setError('Please sign in to use Prompt Studio');
      }
    });
  }, []);

  const loadPrompts = async () => {
    try {
      setLoading(true);
      const data = await promptsRepo.findAll();
      setPrompts(data);
      if (data.length > 0 && !selectedPromptId) {
        setSelectedPromptId(data[0].id);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };
  loadPromptsRef.current = loadPrompts;

  const selectedPrompt = useMemo(
    () => prompts.find((p) => p.id === selectedPromptId) || null,
    [prompts, selectedPromptId]
  );

  const filteredPrompts = useMemo(() => {
    let filtered = prompts;

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (p) =>
          p.name.toLowerCase().includes(query) ||
          p.description?.toLowerCase().includes(query) ||
          p.tags.some((t) => t.toLowerCase().includes(query))
      );
    }

    if (filterTag) {
      filtered = filtered.filter((p) => p.tags.includes(filterTag));
    }

    if (showFavoritesOnly) {
      filtered = filtered.filter((p) => p.is_favorite);
    }

    return filtered;
  }, [prompts, searchQuery, filterTag, showFavoritesOnly]);

  const allTags = useMemo(() => {
    const tags = new Set<string>();
    prompts.forEach((p) => p.tags.forEach((t) => tags.add(t)));
    return Array.from(tags).sort();
  }, [prompts]);

  const createPrompt = async () => {
    if (!user) return;

    try {
      const newPrompt = await promptsRepo.create({
        user_id: user.id,
        name: 'New Prompt',
        description: '',
        system_prompt: '',
        user_prompt_template: 'Enter your prompt template here...',
        variables: {},
        model: 'openai/gpt-4o-mini',
        temperature: 0.7,
        max_tokens: 1000,
        tags: [],
        version: 1,
        is_favorite: false,
        stats: {},
      });

      setPrompts([newPrompt, ...prompts]);
      setSelectedPromptId(newPrompt.id);
      setView('edit');
    } catch (err: any) {
      setError(err.message);
    }
  };

  const createFromTemplate = async (template: typeof PROMPT_TEMPLATES[0]) => {
    if (!user) return;

    try {
      const newPrompt = await promptsRepo.create({
        user_id: user.id,
        name: template.name,
        description: template.description,
        system_prompt: template.system_prompt,
        user_prompt_template: template.user_prompt_template,
        variables: template.variables as unknown as PromptVariables,
        model: 'openai/gpt-4o-mini',
        temperature: 0.7,
        max_tokens: 1000,
        tags: template.tags,
        version: 1,
        is_favorite: false,
        stats: {},
      });

      setPrompts([newPrompt, ...prompts]);
      setSelectedPromptId(newPrompt.id);
      setView('edit');
    } catch (err: any) {
      setError(err.message);
    }
  };

  const duplicatePrompt = async (prompt: Prompt) => {
    try {
      const copy = await promptsRepo.duplicate(prompt.id);
      setPrompts([copy, ...prompts]);
      setSelectedPromptId(copy.id);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const deletePrompt = async (id: string) => {
    if (!confirm('Are you sure you want to delete this prompt?')) return;

    try {
      await promptsRepo.delete(id);
      const next = prompts.filter((p) => p.id !== id);
      setPrompts(next);
      if (selectedPromptId === id) {
        setSelectedPromptId(next[0]?.id || null);
      }
    } catch (err: any) {
      setError(err.message);
    }
  };

  const toggleFavorite = async (id: string) => {
    try {
      const updated = await promptsRepo.toggleFavorite(id);
      setPrompts(prompts.map((p) => (p.id === id ? updated : p)));
    } catch (err: any) {
      setError(err.message);
    }
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-sm text-gray-500">Loading prompts...</div>
      </div>
    );
  }

  if (error && !user) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center">
          <p className="text-sm text-red-600">{error}</p>
          <p className="mt-2 text-xs text-gray-500">Authentication required</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full">
      {/* Left Sidebar - Prompt List */}
      <aside className="w-80 border-r border-gray-200 bg-gray-50 flex flex-col">
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between mb-3">
            <h1 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">
              Prompt Library
            </h1>
            <button
              onClick={createPrompt}
              className="rounded-md bg-blue-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-600 flex items-center gap-1"
            >
              <Plus className="w-3 h-3" />
              New
            </button>
          </div>

          <div className="relative mb-3">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search prompts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowFavoritesOnly(!showFavoritesOnly)}
              className={`text-xs px-2 py-1 rounded ${
                showFavoritesOnly ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-200 text-gray-600'
              }`}
            >
              <Star className="w-3 h-3 inline mr-1" />
              Favorites
            </button>
            {filterTag && (
              <button
                onClick={() => setFilterTag(null)}
                className="text-xs px-2 py-1 rounded bg-blue-100 text-blue-800"
              >
                {filterTag} ×
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {filteredPrompts.map((prompt) => (
            <div
              key={prompt.id}
              className={`rounded-lg border p-3 cursor-pointer transition ${
                selectedPromptId === prompt.id
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 bg-white hover:border-gray-300'
              }`}
              onClick={() => setSelectedPromptId(prompt.id)}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-medium text-sm text-gray-900 truncate">
                      {prompt.name}
                    </h3>
                    {prompt.is_favorite && (
                      <Star className="w-3 h-3 fill-yellow-400 text-yellow-400 flex-shrink-0" />
                    )}
                  </div>
                  {prompt.description && (
                    <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                      {prompt.description}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 mt-2">
                {prompt.tags.slice(0, 3).map((tag) => (
                  <span
                    key={tag}
                    onClick={(e) => {
                      e.stopPropagation();
                      setFilterTag(tag);
                    }}
                    className="text-xs px-2 py-0.5 rounded-full bg-gray-200 text-gray-600 hover:bg-gray-300"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              {prompt.stats.total_tests !== undefined && prompt.stats.total_tests > 0 && (
                <div className="flex items-center gap-3 mt-2 text-xs text-gray-500">
                  <span>{prompt.stats.total_tests} tests</span>
                  {prompt.stats.avg_rating && (
                    <span className="flex items-center gap-1">
                      <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                      {prompt.stats.avg_rating.toFixed(1)}
                    </span>
                  )}
                </div>
              )}
            </div>
          ))}

          {filteredPrompts.length === 0 && (
            <p className="text-xs text-gray-400 text-center py-8">
              No prompts found. Create one or use a template below.
            </p>
          )}
        </div>

        {/* Template Library */}
        <div className="border-t border-gray-200 p-4">
          <details className="group">
            <summary className="text-xs font-semibold text-gray-900 uppercase tracking-wide cursor-pointer flex items-center justify-between">
              <span>Template Library</span>
              <ChevronDown className="w-4 h-4 group-open:hidden" />
              <ChevronUp className="w-4 h-4 hidden group-open:block" />
            </summary>
            <div className="mt-3 space-y-2 max-h-64 overflow-y-auto">
              {PROMPT_TEMPLATES.map((template) => (
                <button
                  key={template.name}
                  onClick={() => createFromTemplate(template)}
                  className="w-full text-left p-2 rounded border border-gray-200 hover:border-blue-500 hover:bg-blue-50 transition"
                >
                  <div className="text-xs font-medium text-gray-900">{template.name}</div>
                  <div className="text-xs text-gray-500 mt-0.5">{template.description}</div>
                  <div className="text-xs text-gray-400 mt-1">{template.category}</div>
                </button>
              ))}
            </div>
          </details>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {selectedPrompt ? (
          <>
            {/* Header */}
            <div className="border-b border-gray-200 bg-white px-6 py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => toggleFavorite(selectedPrompt.id)}
                    className="text-gray-400 hover:text-yellow-500"
                  >
                    <Star
                      className={`w-5 h-5 ${
                        selectedPrompt.is_favorite ? 'fill-yellow-400 text-yellow-400' : ''
                      }`}
                    />
                  </button>
                  <h2 className="text-lg font-semibold text-gray-900">{selectedPrompt.name}</h2>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => duplicatePrompt(selectedPrompt)}
                    className="px-3 py-1.5 text-sm border border-gray-300 rounded-md hover:bg-gray-50 flex items-center gap-1"
                  >
                    <Copy className="w-4 h-4" />
                    Duplicate
                  </button>
                  <button
                    onClick={() => deletePrompt(selectedPrompt.id)}
                    className="px-3 py-1.5 text-sm border border-red-300 text-red-600 rounded-md hover:bg-red-50 flex items-center gap-1"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </button>
                </div>
              </div>

              {/* Tab Navigation */}
              <div className="flex gap-4 mt-4">
                {[
                  { id: 'edit', label: 'Edit', icon: null },
                  { id: 'test', label: 'Test', icon: Play },
                  { id: 'history', label: 'Test History', icon: Clock },
                  { id: 'analytics', label: 'Analytics', icon: TrendingUp },
                  { id: 'compare', label: 'Compare', icon: GitBranch },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setView(tab.id as any)}
                    className={`px-4 py-2 text-sm font-medium border-b-2 transition flex items-center gap-2 ${
                      view === tab.id
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    {tab.icon && <tab.icon className="w-4 h-4" />}
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Tab Content */}
            <div className="flex-1 overflow-hidden">
              {view === 'edit' && <EditView prompt={selectedPrompt} onUpdate={loadPrompts} />}
              {view === 'test' && (
                <TestView
                  prompt={selectedPrompt}
                  onTestComplete={() => {
                    loadPrompts();
                    promptsRepo.updateStats(selectedPrompt.id);
                  }}
                />
              )}
              {view === 'history' && <HistoryView prompt={selectedPrompt} />}
              {view === 'analytics' && <AnalyticsView prompt={selectedPrompt} />}
              {view === 'compare' && <CompareView prompt={selectedPrompt} />}
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-sm text-gray-500">
            Select a prompt to get started or create a new one
          </div>
        )}
      </main>
    </div>
  );
}

// Edit View Component
function EditView({ prompt, onUpdate }: { prompt: Prompt; onUpdate: () => void }) {
  const [name, setName] = useState(prompt.name);
  const [description, setDescription] = useState(prompt.description || '');
  const [systemPrompt, setSystemPrompt] = useState(prompt.system_prompt || '');
  const [userPromptTemplate, setUserPromptTemplate] = useState(prompt.user_prompt_template);
  const [variables, setVariables] = useState<PromptVariables>(prompt.variables);
  const [model, setModel] = useState(prompt.model);
  const [temperature, setTemperature] = useState(prompt.temperature);
  const [maxTokens, setMaxTokens] = useState(prompt.max_tokens);
  const [tags, setTags] = useState(prompt.tags.join(', '));
  const [saving, setSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  const promptsRepo = useMemo(() => getPromptsRepository(), []);

  useEffect(() => {
    setName(prompt.name);
    setDescription(prompt.description || '');
    setSystemPrompt(prompt.system_prompt || '');
    setUserPromptTemplate(prompt.user_prompt_template);
    setVariables(prompt.variables);
    setModel(prompt.model);
    setTemperature(prompt.temperature);
    setMaxTokens(prompt.max_tokens);
    setTags(prompt.tags.join(', '));
    setHasChanges(false);
  }, [prompt]);

  const saveChanges = async () => {
    try {
      setSaving(true);
      await promptsRepo.update(prompt.id, {
        name,
        description,
        system_prompt: systemPrompt,
        user_prompt_template: userPromptTemplate,
        variables,
        model,
        temperature,
        max_tokens: maxTokens,
        tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
      });
      setHasChanges(false);
      onUpdate();
    } catch (err) {
      alert('Failed to save changes');
    } finally {
      setSaving(false);
    }
  };

  const addVariable = () => {
    const varName = window.prompt(`Enter variable name (use {{variable_name}} in template):`);
    if (!varName) return;

    const cleanName = varName.replace(/[{}]/g, '').trim();
    if (!cleanName) return;

    setVariables({
      ...variables,
      [cleanName]: {
        type: 'string',
        required: false,
        description: '',
      },
    });
    setHasChanges(true);
  };

  const updateVariable = (varName: string, updates: Partial<PromptVariable>) => {
    setVariables({
      ...variables,
      [varName]: { ...variables[varName], ...updates },
    });
    setHasChanges(true);
  };

  const deleteVariable = (varName: string) => {
    const newVars = { ...variables };
    delete newVars[varName];
    setVariables(newVars);
    setHasChanges(true);
  };

  return (
    <div className="flex h-full">
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Basic Info */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setHasChanges(true);
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
            <textarea
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                setHasChanges(true);
              }}
              rows={2}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Tags (comma-separated)</label>
            <input
              type="text"
              value={tags}
              onChange={(e) => {
                setTags(e.target.value);
                setHasChanges(true);
              }}
              placeholder="code, debugging, testing"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* System Prompt */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              System Prompt (Optional)
            </label>
            <textarea
              value={systemPrompt}
              onChange={(e) => {
                setSystemPrompt(e.target.value);
                setHasChanges(true);
              }}
              rows={3}
              placeholder="You are a helpful assistant that..."
              className="w-full px-3 py-2 border border-gray-300 rounded-md font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* User Prompt Template */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              User Prompt Template
              <span className="text-xs text-gray-500 ml-2">Use {'{{'} variable {'}}'} for variables</span>
            </label>
            <textarea
              value={userPromptTemplate}
              onChange={(e) => {
                setUserPromptTemplate(e.target.value);
                setHasChanges(true);
              }}
              rows={10}
              className="w-full px-3 py-2 border border-gray-300 rounded-md font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Variables */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="block text-sm font-medium text-gray-700">Variables</label>
              <button
                onClick={addVariable}
                className="text-xs px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600"
              >
                + Add Variable
              </button>
            </div>

            <div className="space-y-3">
              {Object.entries(variables).map(([varName, varConfig]) => (
                <div key={varName} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <code className="text-sm font-mono bg-gray-100 px-2 py-1 rounded">
                      {'{{'}{varName}{'}}'}
                    </code>
                    <button
                      onClick={() => deleteVariable(varName)}
                      className="text-xs text-red-600 hover:text-red-800"
                    >
                      Remove
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">Type</label>
                      <select
                        value={varConfig.type}
                        onChange={(e) =>
                          updateVariable(varName, { type: e.target.value as any })
                        }
                        className="w-full px-2 py-1 text-sm border border-gray-300 rounded"
                      >
                        <option value="string">String</option>
                        <option value="number">Number</option>
                        <option value="boolean">Boolean</option>
                        <option value="enum">Enum</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs text-gray-600 mb-1">Default Value</label>
                      <input
                        type="text"
                        value={varConfig.default || ''}
                        onChange={(e) => updateVariable(varName, { default: e.target.value })}
                        className="w-full px-2 py-1 text-sm border border-gray-300 rounded"
                      />
                    </div>
                  </div>

                  <div className="mt-2">
                    <label className="block text-xs text-gray-600 mb-1">Description</label>
                    <input
                      type="text"
                      value={varConfig.description || ''}
                      onChange={(e) => updateVariable(varName, { description: e.target.value })}
                      className="w-full px-2 py-1 text-sm border border-gray-300 rounded"
                    />
                  </div>

                  {varConfig.type === 'enum' && (
                    <div className="mt-2">
                      <label className="block text-xs text-gray-600 mb-1">Options (comma-separated)</label>
                      <input
                        type="text"
                        value={varConfig.options?.join(', ') || ''}
                        onChange={(e) =>
                          updateVariable(varName, {
                            options: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                          })
                        }
                        className="w-full px-2 py-1 text-sm border border-gray-300 rounded"
                      />
                    </div>
                  )}

                  <div className="mt-2">
                    <label className="flex items-center text-xs text-gray-600">
                      <input
                        type="checkbox"
                        checked={varConfig.required || false}
                        onChange={(e) => updateVariable(varName, { required: e.target.checked })}
                        className="mr-2"
                      />
                      Required
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Model Settings */}
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Model</label>
              <select
                value={model}
                onChange={(e) => {
                  setModel(e.target.value);
                  setHasChanges(true);
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="openai/gpt-4o">GPT-4o</option>
                <option value="openai/gpt-4o-mini">GPT-4o Mini</option>
                <option value="openai/gpt-4-turbo">GPT-4 Turbo</option>
                <option value="anthropic/claude-3.5-sonnet">Claude 3.5 Sonnet</option>
                <option value="anthropic/claude-3-haiku">Claude 3 Haiku</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Temperature ({temperature})
              </label>
              <input
                type="range"
                min="0"
                max="2"
                step="0.1"
                value={temperature}
                onChange={(e) => {
                  setTemperature(parseFloat(e.target.value));
                  setHasChanges(true);
                }}
                className="w-full"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Max Tokens</label>
              <input
                type="number"
                value={maxTokens}
                onChange={(e) => {
                  setMaxTokens(parseInt(e.target.value));
                  setHasChanges(true);
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Save Button */}
          {hasChanges && (
            <div className="sticky bottom-0 bg-white border-t border-gray-200 pt-4">
              <button
                onClick={saveChanges}
                disabled={saving}
                className="w-full py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 disabled:opacity-50 font-medium"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Test View Component
function TestView({
  prompt,
  onTestComplete,
}: {
  prompt: Prompt;
  onTestComplete: () => void;
}) {
  const [variableValues, setVariableValues] = useState<Record<string, any>>(() => {
    const initial: Record<string, any> = {};
    Object.entries(prompt.variables).forEach(([key, config]) => {
      initial[key] = config.default || '';
    });
    return initial;
  });
  const [output, setOutput] = useState('');
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<PromptTest | null>(null);
  const [rating, setRating] = useState<number | null>(null);
  const [notes, setNotes] = useState('');

  const testsRepo = useMemo(() => getPromptTestsRepository(), []);
  const aiService = useMemo(() => new UnifiedAIService(), []);

  const fillTemplate = () => {
    let filled = prompt.user_prompt_template;
    Object.entries(variableValues).forEach(([key, value]) => {
      filled = filled.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), value);
    });
    return filled;
  };

  const runTest = async () => {
    try {
      setTesting(true);
      setOutput('');
      setTestResult(null);
      setRating(null);
      setNotes('');

      const filledPrompt = fillTemplate();
      const startTime = Date.now();

      const messages: any[] = [];
      if (prompt.system_prompt) {
        messages.push({ role: 'system', content: prompt.system_prompt });
      }
      messages.push({ role: 'user', content: filledPrompt });

      const response = await aiService.chat(messages, {
        model: prompt.model,
        temperature: prompt.temperature,
        maxTokens: prompt.max_tokens,
      });

      const executionTime = Date.now() - startTime;

      setOutput(response.content);

      const test = await testsRepo.create({
        prompt_id: prompt.id,
        variables: variableValues,
        output: response.content,
        model: prompt.model,
        temperature: prompt.temperature,
        tokens_used: response.usage?.total_tokens,
        cost: response.cost?.cost_usd,
        execution_time_ms: executionTime,
      });

      setTestResult(test);
      onTestComplete();
    } catch (err: any) {
      setOutput(`Error: ${err.message}`);
    } finally {
      setTesting(false);
    }
  };

  const saveRating = async () => {
    if (!testResult || rating === null) return;

    try {
      await testsRepo.update(testResult.id, {
        rating,
        notes,
      });
      onTestComplete();
    } catch (err) {
      alert('Failed to save rating');
    }
  };

  return (
    <div className="flex h-full">
      {/* Left: Variables Input */}
      <div className="w-96 border-r border-gray-200 bg-gray-50 p-6 overflow-y-auto">
        <h3 className="text-sm font-semibold text-gray-900 mb-4 uppercase tracking-wide">
          Variables
        </h3>

        <div className="space-y-4">
          {Object.entries(prompt.variables).map(([varName, varConfig]) => (
            <div key={varName}>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                {varName}
                {varConfig.required && <span className="text-red-500 ml-1">*</span>}
              </label>
              {varConfig.description && (
                <p className="text-xs text-gray-500 mb-2">{varConfig.description}</p>
              )}

              {varConfig.type === 'enum' && varConfig.options ? (
                <select
                  value={variableValues[varName] || ''}
                  onChange={(e) =>
                    setVariableValues({ ...variableValues, [varName]: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                >
                  {varConfig.options.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              ) : varConfig.type === 'number' ? (
                <input
                  type="number"
                  value={variableValues[varName] || ''}
                  onChange={(e) =>
                    setVariableValues({ ...variableValues, [varName]: parseFloat(e.target.value) })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                />
              ) : varConfig.type === 'boolean' ? (
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={variableValues[varName] || false}
                    onChange={(e) =>
                      setVariableValues({ ...variableValues, [varName]: e.target.checked })
                    }
                    className="mr-2"
                  />
                  <span className="text-sm">Enabled</span>
                </label>
              ) : (
                <textarea
                  value={variableValues[varName] || ''}
                  onChange={(e) =>
                    setVariableValues({ ...variableValues, [varName]: e.target.value })
                  }
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm font-mono"
                />
              )}
            </div>
          ))}
        </div>

        <div className="mt-6">
          <button
            onClick={runTest}
            disabled={testing}
            className="w-full py-2 bg-green-500 text-white rounded-md hover:bg-green-600 disabled:opacity-50 font-medium flex items-center justify-center gap-2"
          >
            {testing ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Testing...
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                Run Test
              </>
            )}
          </button>
        </div>

        {/* Preview */}
        <div className="mt-6">
          <h4 className="text-xs font-semibold text-gray-700 mb-2 uppercase">Preview</h4>
          <div className="p-3 bg-white border border-gray-200 rounded-md">
            <pre className="text-xs whitespace-pre-wrap font-mono text-gray-700">
              {fillTemplate()}
            </pre>
          </div>
        </div>
      </div>

      {/* Right: Output */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-6">
          {output ? (
            <div className="max-w-4xl mx-auto">
              <h3 className="text-sm font-semibold text-gray-900 mb-4 uppercase tracking-wide">
                Output
              </h3>
              <div className="p-4 bg-white border border-gray-200 rounded-lg">
                <pre className="whitespace-pre-wrap text-sm text-gray-800">{output}</pre>
              </div>

              {testResult && (
                <div className="mt-6 space-y-4">
                  {/* Metrics */}
                  <div className="grid grid-cols-3 gap-4">
                    {testResult.tokens_used && (
                      <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                        <div className="text-xs text-blue-600 font-medium">Tokens Used</div>
                        <div className="text-lg font-semibold text-blue-900 mt-1">
                          {testResult.tokens_used}
                        </div>
                      </div>
                    )}
                    {testResult.cost && (
                      <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                        <div className="text-xs text-green-600 font-medium flex items-center gap-1">
                          <DollarSign className="w-3 h-3" />
                          Cost
                        </div>
                        <div className="text-lg font-semibold text-green-900 mt-1">
                          ${testResult.cost.toFixed(4)}
                        </div>
                      </div>
                    )}
                    {testResult.execution_time_ms && (
                      <div className="p-3 bg-purple-50 border border-purple-200 rounded-lg">
                        <div className="text-xs text-purple-600 font-medium flex items-center gap-1">
                          <Zap className="w-3 h-3" />
                          Execution Time
                        </div>
                        <div className="text-lg font-semibold text-purple-900 mt-1">
                          {(testResult.execution_time_ms / 1000).toFixed(2)}s
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Rating */}
                  <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Rate this output
                    </label>
                    <div className="flex items-center gap-2 mb-3">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          onClick={() => setRating(star)}
                          className="focus:outline-none"
                        >
                          <Star
                            className={`w-6 h-6 ${
                              rating && star <= rating
                                ? 'fill-yellow-400 text-yellow-400'
                                : 'text-gray-300'
                            }`}
                          />
                        </button>
                      ))}
                    </div>

                    <textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Add notes about this test..."
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                    />

                    {rating && (
                      <button
                        onClick={saveRating}
                        className="mt-3 px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 text-sm"
                      >
                        Save Rating
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-center h-full text-sm text-gray-500">
              Fill in the variables and click &quot;Run Test&quot; to see the output
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// History View Component
function HistoryView({ prompt }: { prompt: Prompt }) {
  const [tests, setTests] = useState<PromptTest[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTest, setSelectedTest] = useState<PromptTest | null>(null);

  const testsRepo = useMemo(() => getPromptTestsRepository(), []);

  const loadTests = useCallback(async () => {
    try {
      setLoading(true);
      const data = await testsRepo.getTestsForPrompt(prompt.id);
      setTests(data);
    } catch (err) {
      console.error('Failed to load tests:', err);
    } finally {
      setLoading(false);
    }
  }, [testsRepo, prompt.id]);

  useEffect(() => {
    loadTests();
  }, [loadTests]);
  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-sm text-gray-500">Loading test history...</div>
      </div>
    );
  }

  if (tests.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <Clock className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-sm text-gray-500">No tests yet</p>
          <p className="text-xs text-gray-400 mt-1">Run a test to see results here</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full">
      {/* Test List */}
      <div className="w-80 border-r border-gray-200 bg-gray-50 overflow-y-auto p-4">
        <h3 className="text-sm font-semibold text-gray-900 mb-4 uppercase tracking-wide">
          Test History ({tests.length})
        </h3>

        <div className="space-y-2">
          {tests.map((test) => (
            <div
              key={test.id}
              onClick={() => setSelectedTest(test)}
              className={`p-3 rounded-lg border cursor-pointer transition ${
                selectedTest?.id === test.id
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 bg-white hover:border-gray-300'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="text-xs text-gray-500">
                  {new Date(test.created_at).toLocaleDateString()} at{' '}
                  {new Date(test.created_at).toLocaleTimeString()}
                </div>
                {test.rating && (
                  <div className="flex items-center gap-1 text-xs">
                    <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                    {test.rating}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs text-gray-600">
                {test.tokens_used && <div>Tokens: {test.tokens_used}</div>}
                {test.cost && <div>Cost: ${test.cost.toFixed(4)}</div>}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Test Detail */}
      <div className="flex-1 overflow-y-auto p-6">
        {selectedTest ? (
          <div className="max-w-4xl mx-auto space-y-6">
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-2 uppercase">Variables</h3>
              <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
                <pre className="text-xs font-mono whitespace-pre-wrap">
                  {JSON.stringify(selectedTest.variables, null, 2)}
                </pre>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-2 uppercase">Output</h3>
              <div className="p-4 bg-white border border-gray-200 rounded-lg">
                <pre className="text-sm whitespace-pre-wrap">{selectedTest.output}</pre>
              </div>
            </div>

            {selectedTest.notes && (
              <div>
                <h3 className="text-sm font-semibold text-gray-900 mb-2 uppercase">Notes</h3>
                <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <p className="text-sm text-gray-800">{selectedTest.notes}</p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="text-xs text-blue-600 font-medium">Model</div>
                <div className="text-sm font-semibold text-blue-900 mt-1">
                  {selectedTest.model}
                </div>
                {selectedTest.temperature !== null && selectedTest.temperature !== undefined && (
                  <div className="text-xs text-blue-600 mt-2">
                    Temperature: {selectedTest.temperature}
                  </div>
                )}
              </div>

              <div className="p-4 bg-purple-50 border border-purple-200 rounded-lg">
                <div className="text-xs text-purple-600 font-medium">Created</div>
                <div className="text-sm font-semibold text-purple-900 mt-1">
                  {new Date(selectedTest.created_at).toLocaleString()}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center h-full text-sm text-gray-500">
            Select a test to view details
          </div>
        )}
      </div>
    </div>
  );
}

// Analytics View Component
function AnalyticsView({ prompt }: { prompt: Prompt }) {
  const [stats, setStats] = useState<any>(null);
  const [tests, setTests] = useState<PromptTest[]>([]);
  const [loading, setLoading] = useState(true);

  const testsRepo = useMemo(() => getPromptTestsRepository(), []);

  const loadAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      const [statsData, testsData] = await Promise.all([
        testsRepo.getStatistics(prompt.id),
        testsRepo.getTestsForPrompt(prompt.id),
      ]);
      setStats(statsData);
      setTests(testsData);
    } catch (err) {
      console.error('Failed to load analytics:', err);
    } finally {
      setLoading(false);
    }
  }, [testsRepo, prompt.id]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);
  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-sm text-gray-500">Loading analytics...</div>
      </div>
    );
  }

  if (!stats || stats.total === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <TrendingUp className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-sm text-gray-500">No analytics yet</p>
          <p className="text-xs text-gray-400 mt-1">Run tests to generate analytics</p>
        </div>
      </div>
    );
  }

  const ratingDistribution = [1, 2, 3, 4, 5].map((rating) => ({
    rating,
    count: tests.filter((t) => t.rating === rating).length,
  }));

  return (
    <div className="overflow-y-auto p-6">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Summary Cards */}
        <div>
          <h3 className="text-sm font-semibold text-gray-900 mb-4 uppercase tracking-wide">
            Overview
          </h3>
          <div className="grid grid-cols-4 gap-4">
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="text-xs text-blue-600 font-medium flex items-center gap-1">
                <Play className="w-3 h-3" />
                Total Tests
              </div>
              <div className="text-2xl font-bold text-blue-900 mt-2">{stats.total}</div>
            </div>

            <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <div className="text-xs text-yellow-600 font-medium flex items-center gap-1">
                <Star className="w-3 h-3" />
                Avg Rating
              </div>
              <div className="text-2xl font-bold text-yellow-900 mt-2">
                {stats.avgRating > 0 ? stats.avgRating.toFixed(1) : 'N/A'}
              </div>
            </div>

            <div className="p-4 bg-purple-50 border border-purple-200 rounded-lg">
              <div className="text-xs text-purple-600 font-medium flex items-center gap-1">
                <Zap className="w-3 h-3" />
                Avg Tokens
              </div>
              <div className="text-2xl font-bold text-purple-900 mt-2">
                {stats.avgTokens > 0 ? Math.round(stats.avgTokens) : 'N/A'}
              </div>
            </div>

            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <div className="text-xs text-green-600 font-medium flex items-center gap-1">
                <DollarSign className="w-3 h-3" />
                Avg Cost
              </div>
              <div className="text-2xl font-bold text-green-900 mt-2">
                {stats.avgCost > 0 ? `$${stats.avgCost.toFixed(4)}` : 'N/A'}
              </div>
            </div>
          </div>
        </div>

        {/* Rating Distribution */}
        <div>
          <h3 className="text-sm font-semibold text-gray-900 mb-4 uppercase tracking-wide">
            Rating Distribution
          </h3>
          <div className="space-y-2">
            {ratingDistribution.map(({ rating, count }) => {
              const percentage = stats.total > 0 ? (count / stats.total) * 100 : 0;
              return (
                <div key={rating} className="flex items-center gap-3">
                  <div className="flex items-center gap-1 w-16 text-sm">
                    {rating}
                    <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                  </div>
                  <div className="flex-1 h-6 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-yellow-400 transition-all"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                  <div className="w-16 text-sm text-gray-600 text-right">
                    {count} ({percentage.toFixed(0)}%)
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Tests */}
        <div>
          <h3 className="text-sm font-semibold text-gray-900 mb-4 uppercase tracking-wide">
            Recent Tests
          </h3>
          <div className="space-y-2">
            {tests.slice(0, 10).map((test) => (
              <div key={test.id} className="p-3 bg-white border border-gray-200 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-xs text-gray-500">
                    {new Date(test.created_at).toLocaleDateString()} at{' '}
                    {new Date(test.created_at).toLocaleTimeString()}
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    {test.rating && (
                      <div className="flex items-center gap-1">
                        <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                        {test.rating}
                      </div>
                    )}
                    {test.tokens_used && <div>{test.tokens_used} tokens</div>}
                    {test.cost && <div>${test.cost.toFixed(4)}</div>}
                  </div>
                </div>
                <div className="text-sm text-gray-700 line-clamp-2">{test.output}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// Compare View Component
function CompareView({ prompt }: { prompt: Prompt }) {
  const [versions, setVersions] = useState<Prompt[]>([]);
  const [loading, setLoading] = useState(true);

  const promptsRepo = useMemo(() => getPromptsRepository(), []);

  const loadVersions = useCallback(async () => {
    try {
      setLoading(true);
      const data = await promptsRepo.getVersions(prompt.id);
      setVersions([prompt, ...data]);
    } catch (err) {
      console.error('Failed to load versions:', err);
    } finally {
      setLoading(false);
    }
  }, [promptsRepo, prompt]);

  useEffect(() => {
    loadVersions();
  }, [loadVersions]);
  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-sm text-gray-500">Loading versions...</div>
      </div>
    );
  }

  if (versions.length <= 1) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <GitBranch className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-sm text-gray-500">No versions to compare</p>
          <p className="text-xs text-gray-400 mt-1">
            Versions are created when you make significant changes
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-y-auto p-6">
      <div className="max-w-6xl mx-auto">
        <h3 className="text-sm font-semibold text-gray-900 mb-4 uppercase tracking-wide">
          Version Comparison
        </h3>

        <div className="grid grid-cols-2 gap-6">
          {versions.slice(0, 2).map((version, idx) => (
            <div key={version.id} className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-4">
                <h4 className="font-semibold text-gray-900">
                  Version {version.version} {idx === 0 && '(Current)'}
                </h4>
                <div className="text-xs text-gray-500">
                  {new Date(version.updated_at).toLocaleDateString()}
                </div>
              </div>

              <div className="space-y-4 text-sm">
                <div>
                  <div className="text-xs font-medium text-gray-500 mb-1">Template</div>
                  <pre className="p-3 bg-gray-50 rounded text-xs font-mono whitespace-pre-wrap">
                    {version.user_prompt_template}
                  </pre>
                </div>

                <div>
                  <div className="text-xs font-medium text-gray-500 mb-1">Settings</div>
                  <div className="space-y-1 text-xs">
                    <div>Model: {version.model}</div>
                    <div>Temperature: {version.temperature}</div>
                    <div>Max Tokens: {version.max_tokens}</div>
                  </div>
                </div>

                {version.stats.total_tests !== undefined && version.stats.total_tests > 0 && (
                  <div>
                    <div className="text-xs font-medium text-gray-500 mb-1">Performance</div>
                    <div className="space-y-1 text-xs">
                      <div>Tests: {version.stats.total_tests}</div>
                      {version.stats.avg_rating && (
                        <div className="flex items-center gap-1">
                          <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                          {version.stats.avg_rating.toFixed(1)}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
