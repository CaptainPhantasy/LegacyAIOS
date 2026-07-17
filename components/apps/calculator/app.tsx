'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import {
  Calculator,
  History,
  Copy,
  Delete,
  Divide,
  X,
  Minus,
  Plus,
  Equal,
  Percent,
  Superscript,
  Pi,
  Sigma,
  Gauge,
  Brain,
  Loader2,
  AlertCircle,
  Wand2,
  Ruler,
} from 'lucide-react';

interface HistoryEntry {
  expression: string;
  result: string;
  timestamp: number;
}

type AITab = 'calc' | 'convert' | 'word';

interface AIState {
  tab: AITab;
  status: 'idle' | 'loading' | 'ready' | 'error';
  title: string;
  message: string;
}

const BUTTONS: Array<{ label: string; value: string; variant?: 'primary' | 'accent' | 'ghost' }> = [
  { label: 'MC', value: 'MC' },
  { label: 'MR', value: 'MR' },
  { label: 'M+', value: 'M+' },
  { label: 'M-', value: 'M-' },
  { label: 'C', value: 'C', variant: 'accent' },
  { label: '±', value: 'negate' },
  { label: '%', value: '%' },
  { label: '÷', value: '/' },
  { label: '7', value: '7' },
  { label: '8', value: '8' },
  { label: '9', value: '9' },
  { label: '×', value: '*' },
  { label: '4', value: '4' },
  { label: '5', value: '5' },
  { label: '6', value: '6' },
  { label: '-', value: '-' },
  { label: '1', value: '1' },
  { label: '2', value: '2' },
  { label: '3', value: '3' },
  { label: '+', value: '+' },
  { label: '0', value: '0', variant: 'primary' },
  { label: '.', value: '.' },
  { label: '=', value: '=', variant: 'accent' },
];

const SCIENTIFIC_BUTTONS: Array<{ label: string; fn: string }> = [
  { label: 'sin', fn: 'sin' },
  { label: 'cos', fn: 'cos' },
  { label: 'tan', fn: 'tan' },
  { label: 'log', fn: 'log10' },
  { label: 'ln', fn: 'log' },
  { label: '√x', fn: 'sqrt' },
  { label: 'x²', fn: 'pow2' },
  { label: 'xʸ', fn: 'pow' },
  { label: '|x|', fn: 'abs' },
  { label: 'π', fn: 'pi' },
  { label: 'e', fn: 'e' },
];

const VALID_INPUT = /[^0-9+\-*/().^%√\s]|sin|cos|tan|log|ln|sqrt|pow|abs|pi|π|e/g;

function safeEvaluate(raw: string): number {
  const sanitized = raw
    .replace(/π/g, 'Math.PI')
    .replace(/pi/g, 'Math.PI')
    .replace(/e/g, 'Math.E')
    .replace(/√/g, 'Math.sqrt')
    .replace(/sin/gi, 'Math.sin')
    .replace(/cos/gi, 'Math.cos')
    .replace(/tan/gi, 'Math.tan')
    .replace(/log10/gi, 'Math.log10')
    .replace(/log/gi, 'Math.log')
    .replace(/abs/gi, 'Math.abs')
    .replace(/\^/g, '**');

  if (/[^0-9+\-*/().**MathPIE\s]/.test(sanitized.replace(/Math\.(sin|cos|tan|sqrt|log10|log|abs|PI|E)/g, ''))) {
    throw new Error('Invalid expression');
  }

  // eslint-disable-next-line no-new-func
  const evaluator = new Function(`return (${sanitized})`);
  const value = evaluator();
  if (Number.isNaN(value) || !Number.isFinite(value)) {
    throw new Error('Computation failed');
  }
  return value;
}

export default function CalculatorApp() {
  const [expression, setExpression] = useState('');
  const [result, setResult] = useState('0');
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [memory, setMemory] = useState<number | null>(null);
  const [aiInput, setAiInput] = useState('');
  const [aiState, setAiState] = useState<AIState>({
    tab: 'calc',
    status: 'idle',
    title: 'Natural Language Math',
    message: 'Describe what you want to compute, convert, or solve.',
  });
  const [scientificMode, setScientificMode] = useState(true);
  const supabase = createClientComponentClient();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setResult((prev) => {
      try {
        if (!expression.trim()) return prev;
        const value = safeEvaluate(expression);
        return value.toString();
      } catch {
        return prev;
      }
    });
  }, [expression]);

  const handleEvaluate = useCallback(() => {
    try {
      const value = safeEvaluate(expression);
      const formatted = Number.isInteger(value) ? value.toString() : value.toFixed(8).replace(/0+$/, '').replace(/\.$/, '');
      setResult(formatted);
      setHistory((prev) => [{ expression, result: formatted, timestamp: Date.now() }, ...prev.slice(0, 24)]);
      setExpression(formatted);
    } catch (error: any) {
      setResult('Error');
    }
  }, [expression]);

  const appendValue = useCallback((value: string) => {
    if (value === '=') {
      handleEvaluate();
      return;
    }
    if (value === 'C') {
      setExpression('');
      setResult('0');
      return;
    }
    if (value === 'negate') {
      setExpression((prev) => {
        if (!prev.trim()) return prev;
        if (prev.startsWith('-(') && prev.endsWith(')')) return prev.slice(2, -1);
        if (prev.startsWith('-')) return prev.slice(1);
        return prev.startsWith('(') && prev.endsWith(')') ? `-(${prev})` : `-(${prev})`;
      });
      return;
    }
    setExpression((prev) => `${prev}${value}`);
  }, [handleEvaluate]);

  const handleKey = useCallback(
    (event: KeyboardEvent) => {
      if ((event.target as HTMLElement)?.tagName === 'INPUT') return;
      if (/^[0-9.+\-*/()%]$/.test(event.key)) {
        event.preventDefault();
        appendValue(event.key);
      } else if (event.key === 'Enter') {
        event.preventDefault();
        handleEvaluate();
      } else if (event.key === 'Backspace') {
        event.preventDefault();
        setExpression((prev) => prev.slice(0, -1));
      }
    },
    [appendValue, handleEvaluate]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [handleKey]);

  const handleMemory = (action: string) => {
    const numericResult = Number(result);
    if (Number.isNaN(numericResult)) return;
    if (action === 'MC') setMemory(null);
    if (action === 'MR' && memory != null) setExpression((prev) => `${prev}${memory}`);
    if (action === 'M+') setMemory((prev) => (prev ?? 0) + numericResult);
    if (action === 'M-') setMemory((prev) => (prev ?? 0) - numericResult);
  };

  const runScientific = (fn: string) => {
    try {
      if (!expression.trim() && !['pi', 'e'].includes(fn)) return;
      if (fn === 'pi') {
        setExpression((prev) => `${prev}${Math.PI}`);
        return;
      }
      if (fn === 'e') {
        setExpression((prev) => `${prev}${Math.E}`);
        return;
      }
      const value = safeEvaluate(expression || result);
      let computed = value;
      if (fn === 'sin') computed = Math.sin(value);
      if (fn === 'cos') computed = Math.cos(value);
      if (fn === 'tan') computed = Math.tan(value);
      if (fn === 'log10') computed = Math.log10(value);
      if (fn === 'log') computed = Math.log(value);
      if (fn === 'sqrt') computed = Math.sqrt(value);
      if (fn === 'pow2') computed = value ** 2;
      if (fn === 'pow') {
        const exponent = prompt('Raise to the power of:');
        if (!exponent) return;
        computed = value ** Number(exponent);
      }
      if (fn === 'abs') computed = Math.abs(value);
      setExpression(computed.toString());
      setResult(computed.toString());
      setHistory((prev) => [{ expression: `${fn}(${expression || result})`, result: computed.toString(), timestamp: Date.now() }, ...prev]);
    } catch {
      setResult('Error');
    }
  };

  const handleAICalculate = async (tab: AITab) => {
    const promptMap: Record<AITab, { title: string; instruction: string }> = {
      calc: {
        title: 'Step-by-step Calculation',
        instruction:
          'Solve the problem with clear steps and provide the final answer. Include any relevant formulas.',
      },
      convert: {
        title: 'Unit Conversion',
        instruction: 'Perform the requested unit conversions. Show intermediate steps when helpful.',
      },
      word: {
        title: 'Word Problem Solver',
        instruction:
          'Interpret the scenario, identify knowns/unknowns, and provide a concise solution with reasoning.',
      },
    };
    const { title, instruction } = promptMap[tab];

    if (!aiInput.trim()) {
      setAiState({ tab, status: 'error', title, message: 'Enter a description to analyze.' });
      return;
    }

    setAiState({ tab, status: 'loading', title, message: 'Thinking...' });

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Sign in required for AI features.');

      const response = await fetch('/api/ai/respond', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          model: 'openai/gpt-4o-mini',
          messages: [
            { role: 'system', content: 'You are an expert math assistant embedded in a calculator app.' },
            { role: 'user', content: `${instruction}\n\n${aiInput}` },
          ],
          max_tokens: 900,
          temperature: 0.3,
          stream: false,
          dry_run: true,
        }),
      });

      if (!response.ok) throw new Error(await response.text());
      const payload = await response.json();
      const message = payload.completion?.choices?.[0]?.message?.content;
      if (!message) throw new Error('AI did not return a response.');
      setAiState({ tab, status: 'ready', title, message });
    } catch (error: any) {
      setAiState({ tab, status: 'error', title, message: error.message || 'AI request failed.' });
    }
  };

  const copyResult = async () => {
    try {
      await navigator.clipboard.writeText(result);
    } catch (error) {
      console.error('Clipboard failed:', error);
    }
  };

  const formattedHistory = useMemo(
    () =>
      history
        .slice(0, 15)
        .map((entry) => ({
          ...entry,
          date: new Date(entry.timestamp).toLocaleTimeString(),
        })),
    [history],
  );

  return (
    <div ref={containerRef} className="flex h-full flex-col bg-slate-950 text-slate-100">
      <header className="flex items-center gap-3 border-b border-white/10 bg-slate-900/80 px-6 py-4">
        <Calculator className="h-5 w-5 text-emerald-300" />
        <div>
          <h1 className="text-lg font-semibold text-white">Calculator</h1>
          <p className="text-xs text-slate-400">Scientific calculator with AI-powered math assistance.</p>
        </div>
        <div className="ml-auto flex items-center gap-3 text-xs text-slate-400">
          {memory != null && <span>M: {memory}</span>}
          <button
            type="button"
            onClick={() => setScientificMode((prev) => !prev)}
            className="rounded-md border border-white/10 bg-white/5 px-3 py-1 text-xs uppercase tracking-wide text-slate-300 hover:border-white/20"
          >
            {scientificMode ? 'Scientific' : 'Standard'} Mode
          </button>
          <button
            type="button"
            onClick={copyResult}
            className="inline-flex items-center gap-2 rounded-md border border-emerald-400/40 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-300 hover:bg-emerald-500/20"
          >
            <Copy className="h-3.5 w-3.5" />
            Copy
          </button>
        </div>
      </header>

      <div className="grid flex-1 grid-cols-1 overflow-hidden lg:grid-cols-[3fr_2fr]">
        <div className="flex h-full flex-col border-r border-white/10">
          <div className="flex flex-col gap-1 bg-slate-900/60 px-6 py-4">
            <div className="text-xs uppercase tracking-wide text-slate-500">Expression</div>
            <div className="truncate text-2xl font-light text-emerald-200">{expression || '0'}</div>
            <div className="text-xs uppercase tracking-wide text-slate-500">Result</div>
            <div className="text-4xl font-semibold text-white">{result}</div>
          </div>

          {scientificMode && (
            <div className="grid grid-cols-3 gap-2 border-b border-white/10 px-6 py-4 text-sm">
              {SCIENTIFIC_BUTTONS.map((item) => (
                <button
                  key={item.fn}
                  type="button"
                  onClick={() => runScientific(item.fn)}
                  className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-slate-200 transition hover:border-white/20 hover:bg-white/10"
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}

          <div className="grid flex-1 grid-cols-4 gap-3 px-6 py-6 text-lg">
            {BUTTONS.map((button) => (
              <button
                key={button.label}
                type="button"
                onClick={() => (['MC', 'MR', 'M+', 'M-'].includes(button.value) ? handleMemory(button.value) : appendValue(button.value))}
                className={`rounded-2xl border px-4 py-3 text-center font-medium transition ${
                  button.variant === 'accent'
                    ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
                    : button.variant === 'primary'
                      ? 'col-span-2 border-white/10 bg-white/5 text-white hover:border-white/20 hover:bg-white/10'
                      : 'border-white/10 bg-white/5 text-slate-100 hover:border-white/20 hover:bg-white/10'
                }`}
              >
                {button.label}
              </button>
            ))}
          </div>
        </div>

        <aside className="flex h-full flex-col bg-slate-900/60">
          <div className="border-b border-white/5 px-6 py-4">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">History</h2>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto px-6 py-4 text-sm">
            {formattedHistory.length === 0 ? (
              <p className="text-xs text-slate-500">No calculations yet.</p>
            ) : (
              formattedHistory.map((entry) => (
                <div key={entry.timestamp} className="rounded-xl border border-white/5 bg-white/5 p-3">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>{entry.expression}</span>
                    <span>{entry.date}</span>
                  </div>
                  <div className="mt-2 text-lg font-semibold text-emerald-200">{entry.result}</div>
                </div>
              ))
            )}
          </div>

          <div className="border-t border-white/10 bg-slate-950/80">
            <div className="flex items-center gap-2 px-6 py-3 text-xs text-slate-400">
              <Wand2 className="h-4 w-4 text-emerald-300" />
              <span>AI Enhancements</span>
            </div>
            <div className="px-6 pb-5">
              <textarea
                value={aiInput}
                onChange={(event) => setAiInput(event.target.value)}
                placeholder="e.g. what is 15% of 250 or convert 5 miles to km"
                className="mb-3 h-20 w-full resize-none rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-400/50 focus:outline-none"
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleAICalculate('calc')}
                  className="inline-flex items-center gap-2 rounded-md border border-emerald-400/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200 hover:bg-emerald-500/20"
                >
                  <Gauge className="h-3.5 w-3.5" /> Steps
                </button>
                <button
                  type="button"
                  onClick={() => handleAICalculate('convert')}
                  className="inline-flex items-center gap-2 rounded-md border border-indigo-400/40 bg-indigo-500/10 px-3 py-2 text-xs text-indigo-200 hover:bg-indigo-500/20"
                >
                  <Ruler className="h-3.5 w-3.5" /> Convert
                </button>
                <button
                  type="button"
                  onClick={() => handleAICalculate('word')}
                  className="inline-flex items-center gap-2 rounded-md border border-amber-400/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200 hover:bg-amber-500/20"
                >
                  <Brain className="h-3.5 w-3.5" /> Word Problem
                </button>
              </div>
              <div className="mt-3 rounded-xl border border-white/10 bg-white/5 p-3 text-sm text-slate-200">
                <div className="mb-2 flex items-center gap-2">
                  {aiState.status === 'loading' ? (
                    <Loader2 className="h-4 w-4 animate-spin text-emerald-200" />
                  ) : aiState.status === 'error' ? (
                    <AlertCircle className="h-4 w-4 text-rose-300" />
                  ) : (
                    <Wand2 className="h-4 w-4 text-emerald-200" />
                  )}
                  <h3 className="text-sm font-semibold text-slate-100">{aiState.title}</h3>
                </div>
                <div className="whitespace-pre-wrap text-xs leading-relaxed text-slate-300">
                  {aiState.message}
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
