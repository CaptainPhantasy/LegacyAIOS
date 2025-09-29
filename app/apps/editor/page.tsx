'use client';
export const dynamic = 'force-dynamic';

import { useRef, useState } from 'react';
import Editor, { OnMount } from '@monaco-editor/react';
import type { editor } from 'monaco-editor';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';

interface AiPanelState {
  title: string;
  status: 'idle' | 'loading' | 'ready' | 'error';
  message: string;
  code?: string;
}

const DEFAULT_CODE = `// Welcome to LegacyAI Code Editor
// Try selecting some code and using AI actions

function helloWorld() {
  console.log('Hello, LegacyAI OS!');
}

helloWorld();`;

export default function CodeEditorApp() {
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
  const [code, setCode] = useState(DEFAULT_CODE);
  const [language, setLanguage] = useState('javascript');
  const [aiPanel, setAiPanel] = useState<AiPanelState>({
    title: 'AI Assistant',
    status: 'idle',
    message: 'Select code and choose an AI action to see insights.',
  });
  const supabase = createClientComponentClient();

  const onEditorMount: OnMount = (instance) => {
    editorRef.current = instance;
  };

  const getSelectedCode = () => {
    const selection = editorRef.current?.getSelection();
    if (selection && !selection.isEmpty()) {
      const model = editorRef.current?.getModel();
      if (model) {
        return model.getValueInRange(selection);
      }
    }
    return code;
  };

  const runAiAction = async (action: 'explain' | 'tests' | 'fix') => {
    const snippet = getSelectedCode();
    if (!snippet.trim()) return;

    setAiPanel({
      title: action === 'explain' ? 'Explanation' : action === 'tests' ? 'Generated Tests' : 'Proposed Fix',
      status: 'loading',
      message: 'Thinking...',
      code: undefined,
    });

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('You must be signed in to use AI actions.');
      }

      const messages = buildMessages(action, snippet, language);

      const response = await fetch('/api/ai/respond', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          model: 'anthropic/claude-3.5-sonnet',
          messages,
          max_tokens: 1200,
          temperature: action === 'tests' ? 0.2 : 0.4,
          stream: false,
          dry_run: true,
          response_format: action === 'fix'
            ? {
                type: 'json_object',
              }
            : undefined,
        }),
      });

      if (!response.ok) {
        throw new Error(await response.text());
      }

      const data = await response.json();
      const content = data?.completion?.choices?.[0]?.message?.content ?? '';

      if (action === 'fix') {
        let parsed;
        try {
          parsed = JSON.parse(content);
        } catch (error) {
          throw new Error('Failed to parse fix response.');
        }

        setAiPanel({
          title: 'Proposed Fix',
          status: 'ready',
          message: parsed.summary ?? 'Review the updated code before applying.',
          code: parsed.updated_code ?? snippet,
        });
      } else {
        setAiPanel({
          title: action === 'explain' ? 'Explanation' : 'Generated Tests',
          status: 'ready',
          message: content,
        });
      }
    } catch (error: any) {
      setAiPanel({
        title: 'AI Assistant',
        status: 'error',
        message: error.message ?? 'AI action failed.',
      });
    }
  };

  const applyFix = () => {
    if (aiPanel.code) {
      setCode(aiPanel.code);
      setAiPanel((prev) => ({
        ...prev,
        status: 'ready',
        message: 'Fix applied to editor successfully.',
      }));
    }
  };

  return (
    <div className="flex h-full  ">
      <div className="flex flex-1 flex-col">
        <div className="border-b border-black/10 bg-black/5 text-slate-800 px-6 py-4 flex flex-wrap items-center gap-3">
          <select
            value={language}
            onChange={(event) => setLanguage(event.target.value)} className="rounded-md border border-black/10 bg-black/10 px-3 py-2 text-sm  focus:border-emerald-400 focus:outline-none" >
            <option value="javascript">JavaScript</option>
            <option value="typescript">TypeScript</option>
            <option value="python">Python</option>
            <option value="java">Java</option>
            <option value="cpp">C++</option>
          </select>

          <div className="flex flex-wrap gap-2 text-sm">
            <button
              onClick={() => runAiAction('explain')} className="rounded-md border border-black/10 bg-white/5 px-4 py-2  hover:border-emerald-400/50 hover:bg-emerald-500/10" >
              Explain Code
            </button>
            <button
              onClick={() => runAiAction('tests')} className="rounded-md border border-black/10 bg-white/5 px-4 py-2  hover:border-emerald-400/50 hover:bg-emerald-500/10" >
              Generate Tests
            </button>
            <button
              onClick={() => runAiAction('fix')} className="rounded-md border border-emerald-400/50 bg-emerald-500/10 px-4 py-2 text-emerald-600 hover:bg-emerald-500/20" >
              Fix Errors
            </button>
          </div>
        </div>

        <div className="flex flex-1 overflow-hidden">
          <div className="flex-1">
            <Editor
              onMount={onEditorMount}
              height="100%" language={language}
              value={code}
              onChange={(value) => setCode(value || '')}
              theme="vs-dark" options={{
                minimap: { enabled: true },
                fontSize: 14,
                lineNumbers: 'on',
                roundedSelection: false,
                scrollBeyondLastLine: false,
                automaticLayout: true,
              }}
            />
          </div>
          <aside className="hidden w-96 flex-col border-l border-black/10 bg-black/5 px-6 py-6 text-sm text-slate-700 lg:flex">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">{aiPanel.title}</h2>
            <div className="mt-3 flex-1 overflow-y-auto rounded-xl border border-black/10 bg-black/5 text-slate-800 p-4">
              {aiPanel.status === 'loading' ? (
                <p className="text-xs text-slate-500">{aiPanel.message}</p>
              ) : aiPanel.status === 'error' ? (
                <p className="text-xs text-rose-600">{aiPanel.message}</p>
              ) : (
                <div className="space-y-3 text-sm text-slate-700">
                  <p className="whitespace-pre-wrap text-sm text-slate-700">{aiPanel.message}</p>
                  {aiPanel.code && (
                    <div>
                      <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Proposed Code</h3>
                      <pre className="mt-2 max-h-72 overflow-auto rounded-lg border border-black/10 bg-black/10 p-3 text-xs text-emerald-600">
{aiPanel.code}
                      </pre>
                      <button
                        onClick={applyFix} className="mt-3 w-full rounded-md bg-emerald-500 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-400" >
                        Apply Fix
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

function buildMessages(action: 'explain' | 'tests' | 'fix', snippet: string, language: string) {
  if (action === 'explain') {
    return [
      { role: 'system', content: 'You are a senior engineer explaining code to a teammate. Respond with markdown.' },
      { role: 'user', content: `Explain the following ${language} code snippet in concise bullet points and call out risky patterns.\n\n\n${snippet}` },
    ];
  }

  if (action === 'tests') {
    return [
      { role: 'system', content: 'You write unit tests. Respond with Jest or Pytest code only in a markdown ``` block.' },
      { role: 'user', content: `Generate focused unit tests for this ${language} snippet:\n\n${snippet}` },
    ];
  }

  return [
    {
      role: 'system',
      content:
        'You fix code and return JSON with keys "summary" and "updated_code". summary is a short sentence. updated_code must be the patched snippet with improvements applied.',
    },
    {
      role: 'user',
      content: `Review and improve this ${language} snippet. Fix obvious issues, improve resilience, and keep style consistent. Return JSON.\n\n${snippet}`,
    },
  ];
}
