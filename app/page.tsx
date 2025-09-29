'use client';

import { DesktopRoot } from '@/components/desktop/desktop-root';
import { DesktopFrame } from '@/components/desktop/desktop-frame';

export default function Home() {
  return (
    <DesktopFrame>
      <DesktopRoot />
    </DesktopFrame>
  );
}
