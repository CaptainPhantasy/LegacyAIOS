'use client';

import { ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { LucideIcon } from 'lucide-react';

import AgentStudioApp from '@/app/apps/agent-studio/page';
import AutomationStudioApp from '@/app/apps/automation/page';
import DatabaseBrowserApp from '@/app/apps/database-browser/page';
import CodeEditorApp from '@/app/apps/editor/page';
import FileManagerApp from '@/app/apps/file-manager/page';
import PromptStudioApp from '@/app/apps/prompt-studio/page';
// import SettingsWorkspaceApp from '@/app/apps/settings/page';
import SettingsWorkspaceApp from '@/components/apps/settings-mvp/app';
import TerminalApp from '@/app/apps/terminal/page';
import ToolRegistryApp from '@/app/apps/tool-registry/page';
import AiChatApp from '@/app/apps/ai-chat/page';
import WebBrowserApp from '@/app/apps/web-browser/page';
import { appIcons } from '@/components/icons/app-icons';

const SystemPreferencesApp = dynamic(() => import('@/components/apps/system-preferences/app'), {
  ssr: false,
});

export type WindowCategory =
  | 'ai'
  | 'automation'
  | 'data'
  | 'development'
  | 'files'
  | 'internet'
  | 'system'
  | 'workspace';

export interface WindowDefinition {
  id: string;
  appId: string;
  title: string;
  icon: LucideIcon;
  description?: string;
  category?: WindowCategory;
  keywords?: string[];
  initialSize?: { width: number; height: number };
  initialPosition?: { x: number; y: number };
  minSize?: { width: number; height: number };
  render: () => ReactNode;
}

const definitions: WindowDefinition[] = [
  {
    id: 'ai-chat',
    appId: 'ai-chat',
    title: 'AI Chat',
    icon: appIcons['ai-chat'],
    description: 'Chat with the LegacyAI copilot and orchestrate tool calls.',
    category: 'ai',
    keywords: ['chat', 'assistant', 'copilot', 'ai'],
    initialSize: { width: 1100, height: 720 },
    minSize: { width: 640, height: 480 },
    render: () => <AiChatApp />,
  },
  {
    id: 'agent-studio',
    appId: 'agent-studio',
    title: 'Agent Studio',
    icon: appIcons['agent-studio'],
    description: 'Design, duplicate, and tune reusable AI agents.',
    category: 'workspace',
    keywords: ['agents', 'studio', 'builder'],
    initialSize: { width: 1280, height: 720 },
    minSize: { width: 720, height: 520 },
    render: () => <AgentStudioApp />,
  },
  {
    id: 'automation',
    appId: 'automation',
    title: 'Automation',
    icon: appIcons['automation'],
    description: 'Author multi-step workflows and runbook style automations.',
    category: 'automation',
    keywords: ['workflow', 'automation', 'runbook'],
    initialSize: { width: 1400, height: 800 },
    minSize: { width: 840, height: 560 },
    render: () => <AutomationStudioApp />,
  },
  {
    id: 'database-browser',
    appId: 'database-browser',
    title: 'Database Browser',
    icon: appIcons['database-browser'],
    description: 'Inspect Supabase tables, run queries, and visualize results.',
    category: 'data',
    keywords: ['database', 'sql', 'supabase', 'data'],
    initialSize: { width: 1280, height: 760 },
    minSize: { width: 720, height: 520 },
    render: () => <DatabaseBrowserApp />,
  },
  {
    id: 'editor',
    appId: 'editor',
    title: 'Code Editor',
    icon: appIcons['editor'],
    description: 'Lightweight Monaco editor with AI-assisted actions.',
    category: 'development',
    keywords: ['code', 'editor', 'monaco'],
    initialSize: { width: 1280, height: 760 },
    minSize: { width: 800, height: 520 },
    render: () => <CodeEditorApp />,
  },
  {
    id: 'file-manager',
    appId: 'file-manager',
    title: 'File Manager',
    icon: appIcons['file-manager'],
    description: 'Browse project files, preview content, and manage assets.',
    category: 'files',
    keywords: ['files', 'explorer', 'browser'],
    initialSize: { width: 1200, height: 720 },
    minSize: { width: 780, height: 520 },
    render: () => <FileManagerApp />,
  },
  {
    id: 'prompt-studio',
    appId: 'prompt-studio',
    title: 'Prompt Studio',
    icon: appIcons['prompt-studio'],
    description: 'Experiment with structured prompts and response schemas.',
    category: 'ai',
    keywords: ['prompt', 'ai', 'experiments'],
    initialSize: { width: 1280, height: 760 },
    minSize: { width: 760, height: 520 },
    render: () => <PromptStudioApp />,
  },
  {
    id: 'settings',
    appId: 'settings',
    title: 'Workspace Settings',
    icon: appIcons['settings'],
    description: 'Manage billing, credits, and secure configuration.',
    category: 'workspace',
    keywords: ['settings', 'configuration', 'billing'],
    initialSize: { width: 1100, height: 720 },
    minSize: { width: 720, height: 520 },
    render: () => <SettingsWorkspaceApp />,
  },
  {
    id: 'system-preferences',
    appId: 'system-preferences',
    title: 'System Preferences',
    icon: appIcons['system-preferences'],
    description: 'Customize wallpaper, window chrome, and saved layouts.',
    category: 'system',
    keywords: ['preferences', 'theme', 'wallpaper', 'system'],
    initialSize: { width: 900, height: 640 },
    minSize: { width: 680, height: 520 },
    render: () => <SystemPreferencesApp />,
  },
  {
    id: 'terminal',
    appId: 'terminal',
    title: 'Terminal',
    icon: appIcons['terminal'],
    description: 'Execute commands via a browser-based WebContainer terminal.',
    category: 'development',
    keywords: ['terminal', 'shell', 'webcontainer', 'cli'],
    initialSize: { width: 1120, height: 680 },
    minSize: { width: 720, height: 520 },
    render: () => <TerminalApp />,
  },
  {
    id: 'tool-registry',
    appId: 'tool-registry',
    title: 'Tool Registry',
    icon: appIcons['tool-registry'],
    description: 'Register and document internal tools used by automations.',
    category: 'automation',
    keywords: ['tools', 'registry', 'automation'],
    initialSize: { width: 1100, height: 700 },
    minSize: { width: 720, height: 520 },
    render: () => <ToolRegistryApp />,
  },
  {
    id: 'web-browser',
    appId: 'web-browser',
    title: 'Web Browser',
    icon: appIcons['web-browser'],
    description: 'Browse the web with a secure, integrated browser.',
    category: 'internet',
    keywords: ['browser', 'web', 'internet', 'chrome', 'surf'],
    initialSize: { width: 1280, height: 800 },
    minSize: { width: 800, height: 600 },
    render: () => <WebBrowserApp />,
  },
];

export const windowDefinitions = definitions;

export const windowRegistry: Record<string, WindowDefinition> = definitions.reduce(
  (registry, definition) => {
    registry[definition.appId] = definition;
    return registry;
  },
  {} as Record<string, WindowDefinition>,
);
