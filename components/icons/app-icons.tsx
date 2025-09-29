import {
  Bot,
  Brain,
  Settings,
  Database,
  FileCode2,
  FolderOpen,
  Palette,
  Wrench,
  Monitor,
  Terminal as TerminalIcon,
  Package,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  Maximize2,
  Minimize2,
  Target,
  RotateCcw,
  Home,
  Keyboard,
  FileSearch,
  HardDrive,
  SlidersHorizontal,
  Puzzle,
  Workflow,
  Globe,
  LucideIcon
} from 'lucide-react';

export interface AppIconProps {
  size?: number;
  className?: string;
}

export type IconComponent = React.FC<AppIconProps>;

// Map app IDs to their lucide-react icons
export const appIcons: Record<string, LucideIcon> = {
  'ai-chat': Bot,
  'agent-studio': Brain,
  'automation': Workflow,
  'database-browser': Database,
  'editor': FileCode2,
  'file-manager': FolderOpen,
  'prompt-studio': Palette,
  'settings': Settings,
  'system-preferences': Monitor,
  'terminal': TerminalIcon,
  'tool-registry': Package,
  'web-browser': Globe,
  'control-center': Home,
};

// Desktop action icons
export const actionIcons: Record<string, LucideIcon> = {
  'snap-left': ChevronLeft,
  'snap-right': ChevronRight,
  'snap-up': ChevronUp,
  'maximize': Maximize2,
  'minimize': Minimize2,
  'center': Target,
  'reset': RotateCcw,
};

// Get icon component for an app
export function getAppIcon(appId: string): LucideIcon {
  return appIcons[appId] || Monitor;
}

// Get icon component for an action
export function getActionIcon(actionId: string): LucideIcon {
  return actionIcons[actionId] || Target;
}

// Render an app icon with consistent styling
export function AppIcon({
  appId,
  size = 20,
  className = ''
}: {
  appId: string;
  size?: number;
  className?: string;
}) {
  const Icon = getAppIcon(appId);
  return <Icon size={size} className={className} />;
}

// Render an action icon with consistent styling
export function ActionIcon({
  actionId,
  size = 20,
  className = ''
}: {
  actionId: string;
  size?: number;
  className?: string;
}) {
  const Icon = getActionIcon(actionId);
  return <Icon size={size} className={className} />;
}