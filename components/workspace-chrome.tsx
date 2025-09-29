'use client';

import { WorkspaceProvider } from './workspace-provider';

export function WorkspaceChrome({ children }: { children: React.ReactNode }) {
  return (
    <WorkspaceProvider>
      <div className="relative min-h-screen">{children}</div>
    </WorkspaceProvider>
  );
}
