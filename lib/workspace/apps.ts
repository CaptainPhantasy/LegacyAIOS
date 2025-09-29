import { LucideIcon, Monitor, Terminal, Bot, FolderOpen, Database, FileCode2, SlidersHorizontal, Puzzle, Workflow, Wrench, Settings } from 'lucide-react';

export type AppStatus = 'live' | 'beta' | 'planned' | 'disabled';

export interface WorkspaceApp {
  id: string;
  name: string;
  description: string;
  path: string | null;
  icon: LucideIcon;
  status: AppStatus;
  category: 'Core' | 'Automation' | 'Intelligence' | 'System';
  comingSoon?: boolean;
  unavailableReason?: string;
  badgeText?: string;
}

export const workspaceApps: WorkspaceApp[] = [
  {
    id: 'control-center',
    name: 'Control Center',
    description: 'Overview of credits, sessions, and system health',
    path: '/',
    icon: Monitor,
    status: 'live',
    category: 'System',
    badgeText: 'Home'
  },
  {
    id: 'terminal',
    name: 'Terminal',
    description: 'WebContainer shell with execution history',
    path: '/apps/terminal',
    icon: Terminal,
    status: 'beta',
    category: 'Core',
    badgeText: 'Beta'
  },
  {
    id: 'ai-chat',
    name: 'AI Chat',
    description: 'Flagship chat with tool calling and cost tracking',
    path: '/apps/ai-chat',
    icon: Bot,
    status: 'live',
    category: 'Core'
  },
  {
    id: 'file-manager',
    name: 'File Manager',
    description: 'Semantic search and AI organization for storage',
    path: '/apps/file-manager',
    icon: FolderOpen,
    status: 'beta',
    category: 'Core'
  },
  {
    id: 'database-browser',
    name: 'Database Browser',
    description: 'Natural language to SQL with dry-run safety',
    path: '/apps/database-browser',
    icon: Database,
    status: 'beta',
    category: 'Core'
  },
  {
    id: 'editor',
    name: 'Code Editor',
    description: 'Monaco editor with explain/generate/fix flows',
    path: '/apps/editor',
    icon: FileCode2,
    status: 'beta',
    category: 'Core'
  },
  {
    id: 'prompt-studio',
    name: 'Prompt Studio',
    description: 'Versioned prompt library with registry integration',
    path: '/apps/prompt-studio',
    icon: SlidersHorizontal,
    status: 'beta',
    category: 'Intelligence'
  },
  {
    id: 'agent-studio',
    name: 'Agent Studio',
    description: 'Compose multi-step agents wired to the tool registry',
    path: '/apps/agent-studio',
    icon: Puzzle,
    status: 'beta',
    category: 'Intelligence'
  },
  {
    id: 'automation',
    name: 'Automation',
    description: 'Workflow canvas with dry-run previews and scheduling',
    path: '/apps/automation',
    icon: Workflow,
    status: 'beta',
    category: 'Automation'
  },
  {
    id: 'tool-registry',
    name: 'Tool Registry',
    description: 'Browse, enable, and dry-run tools available to agents',
    path: '/apps/tool-registry',
    icon: Wrench,
    status: 'beta',
    category: 'Automation'
  },
  {
    id: 'settings',
    name: 'Settings',
    description: 'Billing, credits ledger, API keys, and observability',
    path: '/apps/settings',
    icon: Settings,
    status: 'live',
    category: 'System'
  }
];

export function getAppByPath(pathname: string): WorkspaceApp | undefined {
  return workspaceApps.find((app) => app.path === pathname);
}
