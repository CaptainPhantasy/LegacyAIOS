export interface WorkflowStep {
  id: string;
  type: 'ai_call' | 'tool_call' | 'condition' | 'delay';
  config: any;
  next?: string[];
  condition?: string; // JavaScript expression for condition steps
}

export interface Workflow {
  id: string;
  name: string;
  description?: string;
  steps: WorkflowStep[];
  triggers?: WorkflowTrigger[];
}

export interface WorkflowTrigger {
  type: 'schedule' | 'event' | 'manual';
  config: any; // cron for schedule, event type for event
}

export interface WorkflowExecution {
  id: string;
  workflowId: string;
  status: 'running' | 'completed' | 'failed' | 'paused';
  currentStep?: string;
  results: Record<string, any>;
  startedAt: Date;
  completedAt?: Date;
  error?: string;
}
