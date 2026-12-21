'use client';

import { createContext, useContext } from 'react';

export interface WindowContextValue {
  windowId: string;
  appId: string;
  /** True while this window is the desktop's active (focused) window. */
  isActive: boolean;
}

/**
 * Provided by WindowFrame so an app can tell whether its own window is the
 * active one. Global key handlers must check this: without it a background
 * window keeps reacting to keys typed into whichever window is in front.
 */
export const WindowContext = createContext<WindowContextValue | null>(null);

export function useWindowContext(): WindowContextValue | null {
  return useContext(WindowContext);
}
