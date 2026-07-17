'use client';

import { ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { LucideIcon } from 'lucide-react';

import AgentStudioApp from '@/app/apps/agent-studio/page';
import AppStoreApp from '@/app/apps/app-store/page';
import AutomationStudioApp from '@/app/apps/automation/page';
import CalculatorApp from '@/app/apps/calculator/page';
import CalendarApp from '@/app/apps/calendar/page';
import ChatApp from '@/app/apps/chat/page';
import ClockApp from '@/app/apps/clock/page';
import ContactsApp from '@/app/apps/contacts/page';
import DatabaseBrowserApp from '@/app/apps/database-browser/page';
import CodeEditorApp from '@/app/apps/editor/page';
import EmailApp from '@/app/apps/email/page';
import FileExplorerApp from '@/app/apps/file-explorer/page';
import FileManagerApp from '@/app/apps/file-manager/page';
import HelpApp from '@/app/apps/help/page';
import ImageViewerApp from '@/app/apps/image-viewer/page';
import MarkdownViewerApp from '@/app/apps/markdown-viewer/page';
import MusicPlayerApp from '@/app/apps/music-player/page';
import NotepadApp from '@/app/apps/notepad/page';
import NotesApp from '@/app/apps/notes/page';
import ProcessManagerApp from '@/app/apps/process-manager/page';
import PromptStudioApp from '@/app/apps/prompt-studio/page';
import ScreenshotApp from '@/app/apps/screenshot/page';
// import SettingsWorkspaceApp from '@/app/apps/settings/page';
import SettingsWorkspaceApp from '@/components/apps/settings-mvp/app';
import SystemMonitorApp from '@/app/apps/system-monitor/page';
import TasksApp from '@/app/apps/tasks/page';
import ToolRegistryApp from '@/app/apps/tool-registry/page';
import AiChatApp from '@/app/apps/ai-chat/page';
import VideoPlayerApp from '@/app/apps/video-player/page';
import VoiceRecorderApp from '@/app/apps/voice-recorder/page';
import WebBrowserApp from '@/app/apps/web-browser/page';
import WeatherApp from '@/app/apps/weather/page';
import { appIcons } from '@/components/icons/app-icons';

// Dynamic imports for apps with problematic dependencies (browser-only packages)
const SystemPreferencesApp = dynamic(() => import('@/components/apps/system-preferences/app'), {
  ssr: false,
});

const MapsApp = dynamic(() => import('@/app/apps/maps/page'), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center">Loading Maps...</div>,
});

const TerminalApp = dynamic(() => import('@/app/apps/terminal/page'), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center">Loading Terminal...</div>,
});

const PdfViewerApp = dynamic(() => import('@/app/apps/pdf-viewer/page'), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center">Loading PDF Viewer...</div>,
});

export type WindowCategory =
  | 'ai'
  | 'automation'
  | 'data'
  | 'development'
  | 'files'
  | 'internet'
  | 'system'
  | 'utilities'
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
    minSize: { width: 320, height: 240 },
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
    minSize: { width: 300, height: 200 },
    render: () => <AgentStudioApp />,
  },
  {
    id: 'app-store',
    appId: 'app-store',
    title: 'App Store',
    icon: appIcons['app-store'],
    description: 'Discover, install, and manage applications.',
    category: 'system',
    keywords: ['store', 'apps', 'marketplace', 'install', 'discover'],
    initialSize: { width: 900, height: 700 },
    minSize: { width: 300, height: 200 },
    render: () => <AppStoreApp />,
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
    minSize: { width: 300, height: 200 },
    render: () => <AutomationStudioApp />,
  },
  {
    id: 'calculator',
    appId: 'calculator',
    title: 'Calculator',
    icon: appIcons['calculator'],
    description: 'Scientific calculator with AI-powered natural language math.',
    category: 'utilities',
    keywords: ['calculator', 'math', 'scientific', 'compute', 'ai'],
    initialSize: { width: 1100, height: 720 },
    minSize: { width: 300, height: 200 },
    render: () => <CalculatorApp />,
  },
  {
    id: 'calendar',
    appId: 'calendar',
    title: 'Calendar',
    icon: appIcons['calendar'],
    description: 'Schedule events with AI-powered natural language creation and reminders.',
    category: 'utilities',
    keywords: ['calendar', 'events', 'schedule', 'appointments', 'reminders', 'ai'],
    initialSize: { width: 900, height: 700 },
    minSize: { width: 300, height: 200 },
    render: () => <CalendarApp />,
  },
  {
    id: 'chat',
    appId: 'chat',
    title: 'Chat',
    icon: appIcons['chat'],
    description: 'Real-time messaging within LegacyAI OS with channels and presence.',
    category: 'internet',
    keywords: ['chat', 'messaging', 'realtime', 'channels', 'communication'],
    initialSize: { width: 500, height: 700 },
    minSize: { width: 300, height: 200 },
    render: () => <ChatApp />,
  },
  {
    id: 'clock',
    appId: 'clock',
    title: 'Clock',
    icon: appIcons['clock'],
    description: 'World clock, timer, stopwatch, and alarm with notifications.',
    category: 'utilities',
    keywords: ['clock', 'timer', 'stopwatch', 'alarm', 'time', 'pomodoro'],
    initialSize: { width: 400, height: 350 },
    minSize: { width: 300, height: 200 },
    render: () => <ClockApp />,
  },
  {
    id: 'contacts',
    appId: 'contacts',
    title: 'Contacts',
    icon: appIcons['contacts'],
    description: 'Manage contact information with AI-powered enhancements.',
    category: 'workspace',
    keywords: ['contacts', 'people', 'vcard', 'address book', 'ai'],
    initialSize: { width: 700, height: 600 },
    minSize: { width: 300, height: 200 },
    render: () => <ContactsApp />,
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
    minSize: { width: 300, height: 200 },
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
    minSize: { width: 300, height: 200 },
    render: () => <CodeEditorApp />,
  },
  {
    id: 'email',
    appId: 'email',
    title: 'Email',
    icon: appIcons['email'],
    description: 'Email client with inbox, compose, and AI-powered smart replies.',
    category: 'internet',
    keywords: ['email', 'mail', 'inbox', 'compose', 'ai', 'replies'],
    initialSize: { width: 900, height: 700 },
    minSize: { width: 300, height: 200 },
    render: () => <EmailApp />,
  },
  {
    id: 'file-explorer',
    appId: 'file-explorer',
    title: 'File Explorer',
    icon: appIcons['file-explorer'],
    description: 'Browse WebContainer filesystem with tree view and file operations.',
    category: 'files',
    keywords: ['filesystem', 'explorer', 'tree', 'webcontainer', 'files'],
    initialSize: { width: 800, height: 600 },
    minSize: { width: 300, height: 200 },
    render: () => <FileExplorerApp />,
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
    minSize: { width: 320, height: 200 },
    render: () => <FileManagerApp />,
  },
  {
    id: 'help',
    appId: 'help',
    title: 'Help',
    icon: appIcons['help'],
    description: 'System documentation, keyboard shortcuts, FAQ, and AI-powered help queries.',
    category: 'system',
    keywords: ['help', 'documentation', 'guide', 'tutorial', 'shortcuts', 'faq', 'support'],
    initialSize: { width: 800, height: 700 },
    minSize: { width: 300, height: 200 },
    render: () => <HelpApp />,
  },
  {
    id: 'image-viewer',
    appId: 'image-viewer',
    title: 'Image Viewer',
    icon: appIcons['image-viewer'],
    description: 'View and analyze images with AI-powered object detection.',
    category: 'utilities',
    keywords: ['image', 'viewer', 'photo', 'picture', 'ai', 'vision'],
    initialSize: { width: 800, height: 700 },
    minSize: { width: 300, height: 200 },
    render: () => <ImageViewerApp />,
  },
  {
    id: 'maps',
    appId: 'maps',
    title: 'Maps',
    icon: appIcons['maps'],
    description: 'Interactive maps with OpenStreetMap, location search, and favorite places.',
    category: 'utilities',
    keywords: ['maps', 'location', 'directions', 'navigation', 'places', 'openstreetmap'],
    initialSize: { width: 800, height: 700 },
    minSize: { width: 300, height: 200 },
    render: () => <MapsApp />,
  },
  {
    id: 'markdown-viewer',
    appId: 'markdown-viewer',
    title: 'Markdown Viewer',
    icon: appIcons['markdown-viewer'],
    description: 'Preview markdown files with live rendering and syntax highlighting.',
    category: 'utilities',
    keywords: ['markdown', 'viewer', 'preview', 'gfm', 'md', 'text'],
    initialSize: { width: 900, height: 700 },
    minSize: { width: 300, height: 200 },
    render: () => <MarkdownViewerApp />,
  },
  {
    id: 'music-player',
    appId: 'music-player',
    title: 'Music Player',
    icon: appIcons['music-player'],
    description: 'HTML5 audio player with playlist support and custom controls.',
    category: 'utilities',
    keywords: ['music', 'audio', 'player', 'playlist', 'mp3'],
    initialSize: { width: 400, height: 500 },
    minSize: { width: 300, height: 200 },
    render: () => <MusicPlayerApp />,
  },
  {
    id: 'notepad',
    appId: 'notepad',
    title: 'Notepad',
    icon: appIcons['notepad'],
    description: 'Lightweight plain text editor with AI-powered enhancements.',
    category: 'workspace',
    keywords: ['notepad', 'text', 'editor', 'notes', 'ai'],
    initialSize: { width: 600, height: 400 },
    minSize: { width: 300, height: 200 },
    render: () => <NotepadApp />,
  },
  {
    id: 'notes',
    appId: 'notes',
    title: 'Notes',
    icon: appIcons['notes'],
    description: 'Rich text note-taking with tagging, folders, and AI enhancements.',
    category: 'workspace',
    keywords: ['notes', 'rich text', 'editor', 'markdown', 'tags', 'folders', 'ai'],
    initialSize: { width: 800, height: 600 },
    minSize: { width: 300, height: 200 },
    render: () => <NotesApp />,
  },
  {
    id: 'pdf-viewer',
    appId: 'pdf-viewer',
    title: 'PDF Viewer',
    icon: appIcons['pdf-viewer'],
    description: 'Read and navigate PDF documents with zoom, search, and print support.',
    category: 'utilities',
    keywords: ['pdf', 'viewer', 'reader', 'document', 'adobe'],
    initialSize: { width: 800, height: 900 },
    minSize: { width: 300, height: 200 },
    render: () => <PdfViewerApp />,
  },
  {
    id: 'process-manager',
    appId: 'process-manager',
    title: 'Process Manager',
    icon: appIcons['process-manager'],
    description: 'View and manage running applications and processes.',
    category: 'system',
    keywords: ['process', 'task', 'manager', 'applications', 'performance', 'monitor'],
    initialSize: { width: 600, height: 500 },
    minSize: { width: 300, height: 200 },
    render: () => <ProcessManagerApp />,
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
    minSize: { width: 320, height: 200 },
    render: () => <PromptStudioApp />,
  },
  {
    id: 'screenshot',
    appId: 'screenshot',
    title: 'Screenshot Tool',
    icon: appIcons['screenshot'],
    description: 'Capture screenshots with annotation tools and save or copy to clipboard.',
    category: 'utilities',
    keywords: ['screenshot', 'capture', 'annotate', 'image', 'snip'],
    initialSize: { width: 1200, height: 700 },
    minSize: { width: 300, height: 200 },
    render: () => <ScreenshotApp />,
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
    minSize: { width: 300, height: 200 },
    render: () => <SettingsWorkspaceApp />,
  },
  {
    id: 'system-monitor',
    appId: 'system-monitor',
    title: 'System Monitor',
    icon: appIcons['system-monitor'],
    description: 'Monitor CPU, memory, network, and storage usage in real-time.',
    category: 'system',
    keywords: ['monitor', 'performance', 'cpu', 'memory', 'network', 'storage', 'activity'],
    initialSize: { width: 700, height: 500 },
    minSize: { width: 300, height: 200 },
    render: () => <SystemMonitorApp />,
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
    minSize: { width: 300, height: 200 },
    render: () => <SystemPreferencesApp />,
  },
  {
    id: 'tasks',
    appId: 'tasks',
    title: 'Tasks',
    icon: appIcons['tasks'],
    description: 'Manage tasks with AI-powered natural language creation and smart due dates.',
    category: 'workspace',
    keywords: ['tasks', 'todo', 'productivity', 'checklist', 'ai'],
    initialSize: { width: 600, height: 700 },
    minSize: { width: 300, height: 200 },
    render: () => <TasksApp />,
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
    minSize: { width: 300, height: 200 },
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
    minSize: { width: 300, height: 200 },
    render: () => <ToolRegistryApp />,
  },
  {
    id: 'video-player',
    appId: 'video-player',
    title: 'Video Player',
    icon: appIcons['video-player'],
    description: 'HTML5 video player with custom controls and subtitle support.',
    category: 'utilities',
    keywords: ['video', 'player', 'mp4', 'webm', 'media', 'fullscreen', 'subtitles'],
    initialSize: { width: 800, height: 600 },
    minSize: { width: 300, height: 200 },
    render: () => <VideoPlayerApp />,
  },
  {
    id: 'voice-recorder',
    appId: 'voice-recorder',
    title: 'Voice Recorder',
    icon: appIcons['voice-recorder'],
    description: 'Record audio with waveform visualization, playback, and AI transcription.',
    category: 'utilities',
    keywords: ['voice', 'audio', 'recorder', 'microphone', 'transcription', 'ai', 'speech-to-text'],
    initialSize: { width: 800, height: 600 },
    minSize: { width: 300, height: 200 },
    render: () => <VoiceRecorderApp />,
  },
  {
    id: 'weather',
    appId: 'weather',
    title: 'Weather',
    icon: appIcons['weather'],
    description: 'Current weather conditions and 5-day forecast with location search.',
    category: 'utilities',
    keywords: ['weather', 'forecast', 'temperature', 'climate', 'conditions'],
    initialSize: { width: 500, height: 600 },
    minSize: { width: 300, height: 200 },
    render: () => <WeatherApp />,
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
    minSize: { width: 300, height: 200 },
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
