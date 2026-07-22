'use client';
export const dynamic = 'force-dynamic';

import { useEffect, useMemo, useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
const supabase = createClientComponentClient();
import type { Workflow, WorkflowStep } from '@/lib/automation/types';
import { useEventBusAll } from '@/lib/events/use-event-bus';
import type { EventName } from '@/lib/events/types';

interface ToolDefinition {
  name: string;
  description: string;
  dryRun: boolean;
}

interface ExecutionResult {
  id: string;
  status: 'running' | 'completed' | 'failed' | 'paused';
  currentStep?: string;
  results: Record<string, any>;
  error?: string;
  startedAt: string;
  completedAt?: string;
}

const newWorkflow = (): Workflow => ({
  id: crypto.randomUUID(),
  name: 'New Workflow',
  description: '',
  steps: [],
  triggers: [{ type: 'manual', config: {} }],
});

const newStep = (type: WorkflowStep['type']): WorkflowStep => ({
  id: crypto.randomUUID(),
  type,
  config: type === 'delay' ? { ms: 1000 } : {},
  next: [],
});

export default function AutomationStudio() {
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tools, setTools] = useState<ToolDefinition[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [execution, setExecution] = useState<ExecutionResult | null>(null);
  const [eventLog, setEventLog] = useState<Array<{ eventName: EventName; payload: any; timestamp: number }>>([]);

  // Listen to ALL events for automation triggers
  useEventBusAll((eventName, payload) => {
    // Log the event
    setEventLog((prev) => [
      ...prev.slice(-99), // Keep last 100 events
      {
        eventName,
        payload,
        timestamp: Date.now(),
      },
    ]);

    // Check if any workflows should be triggered by this event
    // In a real implementation, this would check workflow triggers and execute them
    console.log(`[Automation] Event received: ${eventName}`, payload);
  });

  useEffect(() => {
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) throw new Error('Not authenticated');

        const [workflowsRes, toolsRes] = await Promise.all([
          fetch('/api/workflows', { cache: 'no-store' }),
          fetch('/api/tools/list', { cache: 'no-store' }),
        ]);
        if (!workflowsRes.ok) throw new Error(await workflowsRes.text());
        if (!toolsRes.ok) throw new Error(await toolsRes.text());

        const workflowsData = await workflowsRes.json();
        setWorkflows(workflowsData.workflows || []);
        if ((workflowsData.workflows || []).length > 0) {
          setSelectedId(workflowsData.workflows[0].id);
        }

        const toolsData = await toolsRes.json();
        setTools(toolsData.tools || []);
      } catch (err: any) {
        setError(err.message ?? 'Failed to load workflows');
      }
    })();
  }, []);

  const selectedWorkflow = useMemo(
    () => workflows.find((workflow) => workflow.id === selectedId) ?? null,
    [workflows, selectedId],
  );

  const persistWorkflows = async (next: Workflow[]) => {
    setSyncing(true);
    setError(null);
    try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) throw new Error('Not authenticated');

      const response = await fetch('/api/workflows', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          // Authorization handled by Supabase client
        },
        body: JSON.stringify({ workflows: next }),
      });
      if (!response.ok) {
        throw new Error(await response.text());
      }
    } catch (err: any) {
      setError(err.message ?? 'Failed to save workflows');
    } finally {
      setSyncing(false);
    }
  };

  const createWorkflowHandler = () => {
    const workflow = newWorkflow();
    const next = [workflow, ...workflows];
    setWorkflows(next);
    setSelectedId(workflow.id);
    persistWorkflows(next);
  };

  const duplicateWorkflow = (workflow: Workflow) => {
    const copy = {
      ...workflow,
      id: crypto.randomUUID(),
      name: `${workflow.name} Copy`,
    };
    const next = [copy, ...workflows];
    setWorkflows(next);
    setSelectedId(copy.id);
    persistWorkflows(next);
  };

  const deleteWorkflow = (workflowId: string) => {
    const next = workflows.filter((workflow) => workflow.id !== workflowId);
    setWorkflows(next);
    if (selectedId === workflowId) {
      setSelectedId(next[0]?.id ?? null);
    }
    persistWorkflows(next);
  };

  const updateWorkflow = (updated: Workflow) => {
    const next = workflows.map((workflow) => (workflow.id === updated.id ? updated : workflow));
    setWorkflows(next);
    persistWorkflows(next);
  };

  const executeWorkflow = async (workflow: Workflow) => {
    setExecution(null);
    setError(null);
    try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) throw new Error('Not authenticated');

      // Ensure most recent definition is persisted/registered
      await persistWorkflows(workflows);



      const response = await fetch('/api/automation/execute', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          // Authorization handled by Supabase client
        },
        body: JSON.stringify({ workflowId: workflow.id, initialData: {} }),
      });
      if (!response.ok) {
        throw new Error(await response.text());
      }
      const data = await response.json();
      const execRes = await fetch(`/api/automation/execute?executionId=${data.executionId}`, { cache: 'no-store' });
      if (!execRes.ok) {
        throw new Error(await execRes.text());
      }
      const exec = await execRes.json();
      setExecution({
        ...exec,
        startedAt: exec.startedAt,
        completedAt: exec.completedAt,
      });
    } catch (err: any) {
      setError(err.message ?? 'Failed to execute workflow');
    }
  };

  return (
    <div className="flex h-full  ">
      <aside className="w-72 border-r border-black/10 bg-black/5 text-slate-800 px-4 py-6 flex flex-col">
        <div className="flex items-center justify-between">
          <h1 className="text-sm font-semibold text-slate-900 uppercase tracking-wide text-slate-500">Automation Canvas</h1>
          <button
            onClick={createWorkflowHandler} className="rounded-md bg-emerald-500 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-400" >
            New
          </button>
        </div>
        <div className="mt-4 space-y-3 flex-1 overflow-y-auto">
          {workflows.map((workflow) => (
            <div
              key={workflow.id}
              className={`rounded-xl border px-3 py-3 text-sm transition ${
                selectedId === workflow.id
                  ? 'border-emerald-400/60 bg-emerald-500/10'
                  : 'border-black/10 bg-white/5 hover:border-black/20'
              }`}
            >
              <button
                onClick={() => setSelectedId(workflow.id)} className="block w-full text-left" >
                <div className="font-semibold ">{workflow.name}</div>
                <p className="mt-1 text-xs text-slate-500 max-h-12 overflow-hidden">{workflow.description || 'No description'}</p>
              </button>
              <div className="mt-2 flex gap-2 text-[11px] text-slate-500">
                <button onClick={() => duplicateWorkflow(workflow)} className="hover:text-slate-800">Duplicate</button>
                <button onClick={() => deleteWorkflow(workflow.id)} className="hover:text-rose-600">Delete</button>
              </div>
            </div>
          ))}
          {workflows.length === 0 && <p className="text-xs text-slate-400">No workflows yet.</p>}
        </div>

        {/* Event Log Section */}
        <div className="mt-6 border-t border-black/10 pt-4">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">Event Log</h2>
          <div className="space-y-1 max-h-40 overflow-y-auto">
            {eventLog.slice(-10).reverse().map((event, index) => (
              <div key={index} className="text-[10px] bg-white/50 rounded px-2 py-1 border border-black/5">
                <div className="font-mono text-emerald-600">{event.eventName}</div>
                <div className="text-slate-500 truncate">{new Date(event.timestamp).toLocaleTimeString()}</div>
              </div>
            ))}
            {eventLog.length === 0 && (
              <p className="text-[10px] text-slate-400">No events captured yet</p>
            )}
          </div>
        </div>

        <div className="mt-4 text-[11px] text-slate-400">{syncing ? 'Saving...' : 'Synced'}</div>
        {error && <p className="mt-3 text-xs text-rose-600">{error}</p>}
      </aside>

      <main className="flex flex-1 overflow-hidden">
        {selectedWorkflow ? (
          <WorkflowEditor
            workflow={selectedWorkflow}
            tools={tools}
            onChange={updateWorkflow}
            onRun={executeWorkflow}
            execution={execution}
          />
        ) : (
          <div className="m-auto text-sm text-slate-500">Select a workflow to edit.</div>
        )}
      </main>
    </div>
  );
}

function WorkflowEditor({
  workflow,
  tools,
  onChange,
  onRun,
  execution,
}: {
  workflow: Workflow;
  tools: ToolDefinition[];
  onChange: (workflow: Workflow) => void;
  onRun: (workflow: Workflow) => void;
  execution: ExecutionResult | null;
}) {
  const [draft, setDraft] = useState(workflow);

  useEffect(() => {
    setDraft(workflow);
  }, [workflow]);

  const updateDraft = (updater: (workflow: Workflow) => Workflow) => {
    const updated = updater(draft);
    setDraft(updated);
    onChange(updated);
  };

  const addStep = (type: WorkflowStep['type']) => {
    updateDraft((wf) => ({
      ...wf,
      steps: [...wf.steps, newStep(type)],
    }));
  };

  const updateStep = (stepId: string, updater: (step: WorkflowStep) => WorkflowStep) => {
    updateDraft((wf) => ({
      ...wf,
      steps: wf.steps.map((step) => (step.id === stepId ? updater(step) : step)),
    }));
  };

  const removeStep = (stepId: string) => {
    updateDraft((wf) => ({
      ...wf,
      steps: wf.steps
        .filter((step) => step.id !== stepId)
        .map((step) => ({
          ...step,
          next: step.next?.filter((id) => id !== stepId),
        })),
    }));
  };

  const stepOptions = draft.steps.map((step) => ({ id: step.id, label: `${step.type} (${step.id.slice(0, 4)})` }));

  const dryRunSummary = useMemo(() => (
    draft.steps.map((step, index) => {
      switch (step.type) {
        case 'tool_call':
          return `Step ${index + 1}: Tool ${step.config.tool || 'unknown'} with args ${JSON.stringify(step.config.args || {})}`;
        case 'ai_call':
          return `Step ${index + 1}: AI call using prompt snippet "${(step.config.prompt || '').slice(0, 40)}..."`;
        case 'condition':
          return `Step ${index + 1}: Condition ${step.condition || '(missing expression)'}`;
        case 'delay':
          return `Step ${index + 1}: Delay ${step.config.ms}ms`;
        default:
          return `Step ${index + 1}: Unknown`;
      }
    })
  ), [draft.steps]);

  return (
    <div className="flex flex-1 overflow-hidden">
      <div className="flex-1 overflow-y-auto border-r border-black/10 bg-black/5 text-slate-800 px-6 py-6 space-y-6">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="text-xs uppercase tracking-wide text-slate-500">Workflow Name</label>
            <input
              value={draft.name}
              onChange={(event) => updateDraft((wf) => ({ ...wf, name: event.target.value }))} className="mt-2 w-full rounded-md border border-black/10 bg-black/10 px-3 py-2 text-sm  focus:border-emerald-400 focus:outline-none" />
          </div>
          <div>
            <label className="text-xs uppercase tracking-wide text-slate-500">Schedule (cron)</label>
            <input
              value={draft.triggers?.find((trigger) => trigger.type === 'schedule')?.config?.cron || ''}
              onChange={(event) => {
                const cron = event.target.value;
                updateDraft((wf) => ({
                  ...wf,
                  triggers: cron
                    ? [{ type: 'schedule', config: { cron } }]
                    : [{ type: 'manual', config: {} }],
                }));
              }}
              placeholder="0 * * * *" className="mt-2 w-full rounded-md border border-black/10 bg-black/10 px-3 py-2 text-sm  focus:border-emerald-400 focus:outline-none" />
          </div>
        </div>

        <div>
          <label className="text-xs uppercase tracking-wide text-slate-500">Description</label>
          <textarea
            value={draft.description}
            onChange={(event) => updateDraft((wf) => ({ ...wf, description: event.target.value }))}
            rows={3} className="mt-2 w-full rounded-md border border-black/10 bg-black/10 px-3 py-2 text-sm  focus:border-emerald-400 focus:outline-none" placeholder="Describe the automation goal" />
        </div>

        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wide text-slate-500">Steps</h2>
            <div className="flex gap-2 text-xs">
              <button onClick={() => addStep('tool_call')} className="rounded-md border border-black/10 bg-white/5 px-3 py-1">Tool</button>
              <button onClick={() => addStep('ai_call')} className="rounded-md border border-black/10 bg-white/5 px-3 py-1">AI</button>
              <button onClick={() => addStep('condition')} className="rounded-md border border-black/10 bg-white/5 px-3 py-1">Condition</button>
              <button onClick={() => addStep('delay')} className="rounded-md border border-black/10 bg-white/5 px-3 py-1">Delay</button>
            </div>
          </div>

          <div className="space-y-4">
            {draft.steps.length === 0 && <p className="text-sm text-slate-400">Add steps to define the workflow.</p>}
            {draft.steps.map((step, index) => (
              <div key={step.id} className="rounded-xl border border-black/10 bg-black/5 text-slate-800 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-900 ">
                    Step {index + 1}: {step.type}
                  </span>
                  <button
                    onClick={() => removeStep(step.id)} className="text-xs text-rose-600 hover:text-rose-600" >
                    Remove
                  </button>
                </div>

                {step.type === 'tool_call' && (
                  <div className="mt-3 space-y-2 text-xs text-slate-700">
                    <label className="text-slate-500">Tool</label>
                    <select
                      value={step.config.tool || ''}
                      onChange={(event) => updateStep(step.id, (current) => ({
                        ...current,
                        config: { ...current.config, tool: event.target.value },
                      }))} className="w-full rounded-md border border-black/10 bg-black/10 px-3 py-2 text-sm  focus:border-emerald-400 focus:outline-none" >
                      <option value="">Select tool</option>
                      {tools.map((tool) => (
                        <option key={tool.name} value={tool.name}>
                          {tool.name}
                        </option>
                      ))}
                    </select>
                    <label className="text-slate-500">Arguments (JSON)</label>
                    <textarea
                      value={JSON.stringify(step.config.args || {}, null, 2)} className="w-full rounded-md border border-black/10 bg-black/10 px-3 py-2 font-mono text-xs  focus:border-emerald-400 focus:outline-none" onChange={(event) => {
                        try {
                          const parsed = JSON.parse(event.target.value || '{}');
                          updateStep(step.id, (current) => ({
                            ...current,
                            config: { ...current.config, args: parsed },
                          }));
                        } catch {
                          /* ignore parse errors while typing */
                        }
                      }}
                    />
                  </div>
                )}

                {step.type === 'ai_call' && (
                  <div className="mt-3 space-y-2 text-xs text-slate-700">
                    <label className="text-slate-500">Prompt</label>
                    <textarea
                      value={step.config.prompt || ''}
                      onChange={(event) => updateStep(step.id, (current) => ({
                        ...current,
                        config: { ...current.config, prompt: event.target.value },
                      }))}
                      rows={4} className="w-full rounded-md border border-black/10 bg-black/10 px-3 py-2 font-mono text-xs  focus:border-emerald-400 focus:outline-none" />
                    <label className="text-slate-500">Max Tokens</label>
                    <input
                      type="number" value={step.config.maxTokens ?? 800}
                      onChange={(event) => updateStep(step.id, (current) => ({
                        ...current,
                        config: { ...current.config, maxTokens: Number(event.target.value) },
                      }))} className="w-full rounded-md border border-black/10 bg-black/10 px-3 py-2 text-sm  focus:border-emerald-400 focus:outline-none" />
                  </div>
                )}

                {step.type === 'condition' && (
                  <div className="mt-3 space-y-2 text-xs text-slate-700">
                    <label className="text-slate-500">Expression</label>
                    <input
                      value={step.condition || ''}
                      onChange={(event) => updateStep(step.id, (current) => ({
                        ...current,
                        condition: event.target.value,
                      }))}
                      placeholder="results.previousStep.success === true" className="w-full rounded-md border border-black/10 bg-black/10 px-3 py-2 text-sm  focus:border-emerald-400 focus:outline-none" />
                  </div>
                )}

                {step.type === 'delay' && (
                  <div className="mt-3 space-y-2 text-xs text-slate-700">
                    <label className="text-slate-500">Milliseconds</label>
                    <input
                      type="number" value={step.config.ms ?? 1000}
                      onChange={(event) => updateStep(step.id, (current) => ({
                        ...current,
                        config: { ...current.config, ms: Number(event.target.value) },
                      }))} className="w-full rounded-md border border-black/10 bg-black/10 px-3 py-2 text-sm  focus:border-emerald-400 focus:outline-none" />
                  </div>
                )}

                <div className="mt-3">
                  <label className="text-xs uppercase tracking-wide text-slate-500">Next Steps</label>
                  <select
                    multiple
                    value={step.next || []}
                    onChange={(event) => {
                      const options = Array.from(event.target.selectedOptions).map((option) => option.value);
                      updateStep(step.id, (current) => ({ ...current, next: options }));
                    }} className="mt-1 h-20 w-full rounded-md border border-black/10 bg-black/10 px-3 py-2 text-sm  focus:border-emerald-400 focus:outline-none" >
                    {stepOptions
                      .filter((option) => option.id !== step.id)
                      .map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.label}
                        </option>
                      ))}
                  </select>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <aside className="hidden w-96 flex-col border-l border-black/10 bg-black/5 px-5 py-6 text-sm text-slate-700 xl:flex">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Dry-Run Preview</h3>
        <ul className="mt-3 space-y-2 text-xs text-slate-600">
          {dryRunSummary.length === 0 ? (
            <li className="text-slate-400">Add steps to preview orchestration.</li>
          ) : (
            dryRunSummary.map((line, index) => (
              <li key={`dryrun-${index}`} className="rounded-md border border-black/10 bg-black/5 text-slate-800 px-3 py-2">
                {line}
              </li>
            ))
          )}
        </ul>

        <button
          onClick={() => onRun(draft)} className="mt-4 rounded-md bg-emerald-500 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-400" >
          Execute Now
        </button>

        <h3 className="mt-6 text-xs font-semibold uppercase tracking-wide text-slate-500">Last Execution</h3>
        <div className="mt-3 space-y-2 text-xs text-slate-600">
          {execution ? (
            <>
              <p>Status: <span className="text-slate-800">{execution.status}</span></p>
              {execution.error && <p className="text-rose-600">Error: {execution.error}</p>}
              <details className="rounded-md border border-black/10 bg-black/5 text-slate-800 p-3">
                <summary className="cursor-pointer text-slate-700">Results</summary>
                <pre className="mt-2 max-h-64 overflow-auto rounded-md border border-black/10 bg-black/10 p-2 text-[11px] text-slate-700">
{JSON.stringify(execution.results, null, 2)}
                </pre>
              </details>
            </>
          ) : (
            <p className="text-slate-400">No executions yet.</p>
          )}
        </div>
      </aside>
    </div>
  );
}
