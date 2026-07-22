'use client';

import dynamic from 'next/dynamic';

const ScreenshotApp = dynamic(() => import('@/components/apps/screenshot/app'), { ssr: false });

export default function ScreenshotPage() {
  return <ScreenshotApp />;
}