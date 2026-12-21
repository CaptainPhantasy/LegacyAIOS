'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Rnd } from 'react-rnd';
import { DesktopWindow, useDesktopStore } from './use-desktop-store';
import { useDesktopPreferences } from './use-desktop-preferences';
import { windowRegistry } from './window-registry';
import { windowThemeClasses } from './theme-presets';
import { WindowContext } from './window-context';

interface WindowFrameProps {
  window: DesktopWindow;
  children: React.ReactNode;
}

export function WindowFrame({ window, children }: WindowFrameProps) {
  const focusWindow = useDesktopStore((state) => state.focusWindow);
  const activeWindowId = useDesktopStore((state) => state.activeWindowId);
  const updateWindow = useDesktopStore((state) => state.updateWindow);
  const closeWindow = useDesktopStore((state) => state.closeWindow);
  const minimizeWindow = useDesktopStore((state) => state.minimizeWindow);
  const snapWindow = useDesktopStore((state) => state.snapWindow);
  const themeKey = useDesktopPreferences((state) => state.theme);

  const theme = windowThemeClasses[themeKey] ?? windowThemeClasses.warm;

  const definition = windowRegistry[window.appId];
  const minSize = definition?.minSize ?? { width: 300, height: 200 };

  const handleFocus = () => {
    focusWindow(window.id);
  };

  if (window.state === 'minimized') {
    return null;
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: 16 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
    >
      <Rnd
        size={{ width: window.size.width, height: window.size.height }}
        position={{ x: window.position.x, y: window.position.y }}
        bounds="window"
        minWidth={minSize.width}
        minHeight={minSize.height}
        dragHandleClassName="desktop-window-title"
        style={{ zIndex: window.zIndex, pointerEvents: 'auto', position: 'fixed' }}
        enableResizing={true}
        disableDragging={false}
        onDragStart={() => {
          focusWindow(window.id);
        }}
        onDragStop={(_, data) => {
          updateWindow(window.id, { position: { x: data.x, y: data.y } });
        }}
        onResizeStart={() => focusWindow(window.id)}
        onResizeStop={(_, __, ref, ___, position) => {
          updateWindow(window.id, {
            size: { width: parseFloat(ref.style.width), height: parseFloat(ref.style.height) },
            position,
          });
        }}
      >
        <div className={`flex h-full w-full flex-col ${theme.wrapper}`}>
          <div className={`desktop-window-title ${theme.titleBar}`} onMouseDown={handleFocus} style={{ cursor: 'move' }}>
            <div className="flex items-center gap-2" onMouseDown={(e) => e.stopPropagation()}>
              <button
                type="button"
                aria-label="Close window"
                className={`${theme.controlBase} ${theme.controlClose}`}
                onClick={(e) => {
                  e.stopPropagation();
                  closeWindow(window.id);
                }}
                style={{ minWidth: '14px', minHeight: '14px' }}
              />
              <button
                type="button"
                aria-label="Minimize window"
                className={`${theme.controlBase} ${theme.controlMinimize}`}
                onClick={(e) => {
                  e.stopPropagation();
                  minimizeWindow(window.id);
                }}
                style={{ minWidth: '14px', minHeight: '14px' }}
              />
              <button
                type="button"
                aria-label="Maximize window"
                className={`${theme.controlBase} ${theme.controlMaximize}`}
                onClick={(e) => {
                  e.stopPropagation();
                  snapWindow(window.id, 'maximize');
                }}
                style={{ minWidth: '14px', minHeight: '14px' }}
              />
            </div>
            <div className="mx-auto flex items-center gap-2">
              {definition?.icon && React.createElement(definition.icon, { size: 16, className: "text-slate-600" })}
              <span className={theme.title}>{window.title}</span>
            </div>
          </div>
          <div className={`${theme.body} overflow-hidden`}>
            <WindowContext.Provider value={{ windowId: window.id, appId: window.appId, isActive: window.id === activeWindowId }}>
              {children}
            </WindowContext.Provider>
          </div>
        </div>
      </Rnd>
    </motion.div>
  );
}