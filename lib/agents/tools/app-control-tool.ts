/**
 * AppControl MCP Tool - Controls LegacyAI OS applications
 *
 * Last updated: 2025-09-30
 * Agent: Phase2-MCPToolsAgent
 *
 * Purpose: Provides AI agents with the ability to launch, close, focus, minimize,
 * maximize, and list applications in the LegacyAI OS desktop environment. Integrates
 * with the desktop window management system to provide full app lifecycle control.
 *
 * Integration: Uses useDesktopStore for window management and windowRegistry for
 * app definitions. Supports all standard window operations including snap modes.
 */

import type { MCPTool, JSONSchema } from '@/lib/agents/types';
import { useDesktopStore } from '@/components/desktop/use-desktop-store';
import { windowRegistry, windowDefinitions } from '@/components/desktop/window-registry';

/**
 * Input schema for the app control tool
 */
const inputSchema: JSONSchema = {
  type: 'object',
  properties: {
    action: {
      type: 'string',
      enum: ['launch', 'close', 'list', 'focus', 'minimize', 'maximize', 'restore', 'snap'],
      description: 'The action to perform on the application',
    },
    appId: {
      type: 'string',
      description: 'The unique identifier of the application (required for all actions except "list")',
    },
    snapMode: {
      type: 'string',
      enum: ['left', 'right', 'top', 'bottom', 'maximize', 'center'],
      description: 'The snap mode to use when action is "snap"',
    },
    position: {
      type: 'object',
      properties: {
        x: { type: 'number', description: 'X coordinate for window position' },
        y: { type: 'number', description: 'Y coordinate for window position' },
      },
      description: 'Optional custom position for window when launching',
    },
    size: {
      type: 'object',
      properties: {
        width: { type: 'number', description: 'Width in pixels' },
        height: { type: 'number', description: 'Height in pixels' },
      },
      description: 'Optional custom size for window when launching',
    },
    focus: {
      type: 'boolean',
      description: 'Whether to focus the window after launching (default: true)',
      default: true,
    },
  },
  required: ['action'],
};

/**
 * Handler function for app control operations
 */
async function handleAppControl(input: {
  action: 'launch' | 'close' | 'list' | 'focus' | 'minimize' | 'maximize' | 'restore' | 'snap';
  appId?: string;
  snapMode?: 'left' | 'right' | 'top' | 'bottom' | 'maximize' | 'center';
  position?: { x: number; y: number };
  size?: { width: number; height: number };
  focus?: boolean;
}): Promise<any> {
  const { action, appId, snapMode, position, size, focus = true } = input;

  // Get desktop store state
  const store = useDesktopStore.getState();

  // Handle list action - returns all available apps
  if (action === 'list') {
    const apps = windowDefinitions.map((def) => ({
      id: def.appId,
      title: def.title,
      description: def.description,
      category: def.category,
      keywords: def.keywords,
    }));

    const runningApps = store.windows.map((win) => ({
      windowId: win.id,
      appId: win.appId,
      title: win.title,
      state: win.state,
      position: win.position,
      size: win.size,
      isActive: win.id === store.activeWindowId,
    }));

    return {
      success: true,
      availableApps: apps,
      runningApps: runningApps,
      totalAvailable: apps.length,
      totalRunning: runningApps.length,
    };
  }

  // All other actions require appId
  if (!appId) {
    throw new Error(`appId is required for action: ${action}`);
  }

  // Validate app exists in registry
  const appDefinition = windowRegistry[appId];
  if (!appDefinition) {
    const availableApps = Object.keys(windowRegistry).join(', ');
    throw new Error(
      `Application '${appId}' not found in registry. Available apps: ${availableApps}`
    );
  }

  // Handle launch action
  if (action === 'launch') {
    try {
      const windowId = store.ensureWindow({
        appId,
        position,
        size,
        focus,
      });

      const window = store.windows.find((w) => w.id === windowId);

      return {
        success: true,
        action: 'launch',
        appId,
        windowId,
        title: appDefinition.title,
        state: window?.state || 'normal',
        message: `Successfully launched ${appDefinition.title}`,
      };
    } catch (error: any) {
      throw new Error(`Failed to launch app '${appId}': ${error.message}`);
    }
  }

  // Find the window for this app
  const window = store.windows.find((w) => w.appId === appId);
  if (!window) {
    throw new Error(
      `No running window found for app '${appId}'. Use action "launch" to start the application.`
    );
  }

  // Handle close action
  if (action === 'close') {
    try {
      store.closeWindow(window.id);
      return {
        success: true,
        action: 'close',
        appId,
        windowId: window.id,
        message: `Successfully closed ${appDefinition.title}`,
      };
    } catch (error: any) {
      throw new Error(`Failed to close app '${appId}': ${error.message}`);
    }
  }

  // Handle focus action
  if (action === 'focus') {
    try {
      store.focusWindow(window.id);
      return {
        success: true,
        action: 'focus',
        appId,
        windowId: window.id,
        message: `Successfully focused ${appDefinition.title}`,
      };
    } catch (error: any) {
      throw new Error(`Failed to focus app '${appId}': ${error.message}`);
    }
  }

  // Handle minimize action
  if (action === 'minimize') {
    try {
      store.minimizeWindow(window.id);
      return {
        success: true,
        action: 'minimize',
        appId,
        windowId: window.id,
        message: `Successfully minimized ${appDefinition.title}`,
      };
    } catch (error: any) {
      throw new Error(`Failed to minimize app '${appId}': ${error.message}`);
    }
  }

  // Handle maximize action
  if (action === 'maximize') {
    try {
      store.snapWindow(window.id, 'maximize');
      return {
        success: true,
        action: 'maximize',
        appId,
        windowId: window.id,
        message: `Successfully maximized ${appDefinition.title}`,
      };
    } catch (error: any) {
      throw new Error(`Failed to maximize app '${appId}': ${error.message}`);
    }
  }

  // Handle restore action
  if (action === 'restore') {
    try {
      store.restoreWindow(window.id);
      return {
        success: true,
        action: 'restore',
        appId,
        windowId: window.id,
        message: `Successfully restored ${appDefinition.title}`,
      };
    } catch (error: any) {
      throw new Error(`Failed to restore app '${appId}': ${error.message}`);
    }
  }

  // Handle snap action
  if (action === 'snap') {
    if (!snapMode) {
      throw new Error('snapMode is required for snap action');
    }

    try {
      store.snapWindow(window.id, snapMode);
      return {
        success: true,
        action: 'snap',
        appId,
        windowId: window.id,
        snapMode,
        message: `Successfully snapped ${appDefinition.title} to ${snapMode}`,
      };
    } catch (error: any) {
      throw new Error(`Failed to snap app '${appId}' to ${snapMode}: ${error.message}`);
    }
  }

  throw new Error(`Unknown action: ${action}`);
}

/**
 * AppControl MCP Tool Definition
 *
 * Enables AI agents to control LegacyAI OS applications through natural language.
 * Supports launching apps, managing windows, and querying running applications.
 *
 * Examples:
 * - "Launch the terminal app"
 * - "Close the file manager"
 * - "Show me all running applications"
 * - "Minimize the editor"
 * - "Snap the browser to the left side"
 */
export const appControlTool: MCPTool = {
  name: 'app_control',
  description: `Launch, close, focus, minimize, maximize, restore, snap, or list LegacyAI OS applications.

  Use this tool to:
  - Launch applications by appId
  - Close running applications
  - Focus/bring windows to front
  - Minimize windows to dock
  - Maximize windows to full screen
  - Restore minimized windows
  - Snap windows to screen edges (left, right, top, bottom, center)
  - List all available and running applications

  Available apps include: ai-chat, terminal, editor, file-manager, notes, tasks, calendar,
  contacts, email, web-browser, calculator, weather, maps, and many more.`,

  inputSchema,

  handler: handleAppControl,

  permissions: {
    requiresApproval: false, // App control is generally safe
    timeout: 5000, // 5 second timeout
    requiredScopes: ['desktop:control'],
  },

  version: '1.0.0',
  category: 'app-control',

  examples: [
    {
      description: 'Launch the terminal application',
      input: {
        action: 'launch',
        appId: 'terminal',
      },
      output: {
        success: true,
        action: 'launch',
        appId: 'terminal',
        windowId: 'some-uuid',
        title: 'Terminal',
        state: 'normal',
        message: 'Successfully launched Terminal',
      },
    },
    {
      description: 'List all available and running applications',
      input: {
        action: 'list',
      },
      output: {
        success: true,
        availableApps: [
          { id: 'ai-chat', title: 'AI Chat', category: 'ai' },
          { id: 'terminal', title: 'Terminal', category: 'development' },
        ],
        runningApps: [
          { windowId: 'uuid-1', appId: 'terminal', state: 'normal', isActive: true },
        ],
        totalAvailable: 50,
        totalRunning: 1,
      },
    },
    {
      description: 'Snap the editor window to the left side of the screen',
      input: {
        action: 'snap',
        appId: 'editor',
        snapMode: 'left',
      },
      output: {
        success: true,
        action: 'snap',
        appId: 'editor',
        windowId: 'some-uuid',
        snapMode: 'left',
        message: 'Successfully snapped Code Editor to left',
      },
    },
    {
      description: 'Close the file manager application',
      input: {
        action: 'close',
        appId: 'file-manager',
      },
      output: {
        success: true,
        action: 'close',
        appId: 'file-manager',
        windowId: 'some-uuid',
        message: 'Successfully closed File Manager',
      },
    },
    {
      description: 'Minimize the browser window',
      input: {
        action: 'minimize',
        appId: 'web-browser',
      },
      output: {
        success: true,
        action: 'minimize',
        appId: 'web-browser',
        windowId: 'some-uuid',
        message: 'Successfully minimized Web Browser',
      },
    },
  ],
};
