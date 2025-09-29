'use client';

import { WindowFrame } from './window-frame';
import { useDesktopStore } from './use-desktop-store';
import { windowRegistry } from './window-registry';
import { AnimatePresence, motion } from 'framer-motion';

export function WindowManager() {
  const windows = useDesktopStore((state) => state.windows);

  return (
    <div className="relative z-20 h-full w-full" data-desktop-workarea>
      <AnimatePresence>
        {windows.map((window) => {
          if (window.state === 'minimized') {
            return null;
          }

          const definition = windowRegistry[window.appId];
          if (!definition) return null;

          return (
            <motion.div
              key={window.id}
              layout
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 16 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="absolute inset-0 pointer-events-auto"
            >
              <WindowFrame window={window}>{definition.render()}</WindowFrame>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
