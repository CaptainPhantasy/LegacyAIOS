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
  FileText,
  Calculator as CalculatorIcon,
  CheckSquare,
  Music2,
  Clock as ClockIcon,
  FolderTree,
  Image as ImageIcon,
  Users,
  Calendar as CalendarIcon,
  FileType,
  StickyNote,
  Mail,
  Activity,
  MessageSquare,
  Cloud,
  Store,
  MapPin,
  Camera,
  Video,
  Mic,
  HelpCircle,
  ListTree,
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
  'app-store': Store,
  'automation': Workflow,
  'calculator': CalculatorIcon,
  'calendar': CalendarIcon,
  'chat': MessageSquare,
  'clock': ClockIcon,
  'contacts': Users,
  'database-browser': Database,
  'editor': FileCode2,
  'email': Mail,
  'file-explorer': FolderTree,
  'file-manager': FolderOpen,
  'help': HelpCircle,
  'image-viewer': ImageIcon,
  'maps': MapPin,
  'markdown-viewer': FileType,
  'music-player': Music2,
  'notepad': FileText,
  'notes': StickyNote,
  'pdf-viewer': FileType,
  'process-manager': ListTree,
  'prompt-studio': Palette,
  'screenshot': Camera,
  'settings': Settings,
  'system-monitor': Activity,
  'system-preferences': Monitor,
  'tasks': CheckSquare,
  'terminal': TerminalIcon,
  'tool-registry': Package,
  'video-player': Video,
  'voice-recorder': Mic,
  'web-browser': Globe,
  'weather': Cloud,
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