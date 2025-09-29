import { Workflow, WorkflowStep, WorkflowExecution } from './types';
import { toolRegistry } from '@/lib/tools/registry';

export class WorkflowEngine {
  private workflows: Map<string, Workflow> = new Map();
  private executions: Map<string, WorkflowExecution> = new Map();

  registerWorkflow(workflow: Workflow) {
    this.workflows.set(workflow.id, workflow);
  }

  async executeWorkflow(workflowId: string, initialData: any = {}): Promise<string> {
    const workflow = this.workflows.get(workflowId);
    if (!workflow) {
      throw new Error(`Workflow ${workflowId} not found`);
    }

    const executionId = `exec_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const execution: WorkflowExecution = {
      id: executionId,
      workflowId,
      status: 'running',
      results: { ...initialData },
      startedAt: new Date()
    };

    this.executions.set(executionId, execution);

    try {
      await this.executeSteps(workflow, execution);
      execution.status = 'completed';
      execution.completedAt = new Date();
    } catch (error: any) {
      execution.status = 'failed';
      execution.error = error.message;
      execution.completedAt = new Date();
    }

    return executionId;
  }

  private async executeSteps(workflow: Workflow, execution: WorkflowExecution) {
    const startSteps = workflow.steps.filter(step => !workflow.steps.some(s => s.next?.includes(step.id)));

    for (const step of startSteps) {
      await this.executeStep(workflow, step, execution);
    }
  }

  private async executeStep(workflow: Workflow, step: WorkflowStep, execution: WorkflowExecution) {
    execution.currentStep = step.id;

    switch (step.type) {
      case 'ai_call':
        // Placeholder for AI call step
        execution.results[step.id] = { message: 'AI call executed' };
        break;

      case 'tool_call':
        const result = await toolRegistry.execute(
          step.config.tool,
          step.config.args || {}
        );
        execution.results[step.id] = result;
        break;

      case 'condition':
        const conditionResult = eval(step.condition!); // In production, use a safe evaluator
        execution.results[step.id] = conditionResult;
        break;

      case 'delay':
        await new Promise(resolve => setTimeout(resolve, step.config.ms || 1000));
        execution.results[step.id] = { delayed: true };
        break;
    }

    // Execute next steps
    if (step.next) {
      for (const nextStepId of step.next) {
        const nextStep = workflow.steps.find(s => s.id === nextStepId);
        if (nextStep) {
          await this.executeStep(workflow, nextStep, execution);
        }
      }
    }
  }

  getExecution(executionId: string): WorkflowExecution | undefined {
    return this.executions.get(executionId);
  }

  getWorkflow(workflowId: string): Workflow | undefined {
    return this.workflows.get(workflowId);
  }
}

export const workflowEngine = new WorkflowEngine();
