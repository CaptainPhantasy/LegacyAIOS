'use client';

import dynamic from 'next/dynamic';

const SystemMonitorApp = dynamic(() => import('@/components/apps/system-monitor/app'), { ssr: false });

export default function SystemMonitorPage() {
  return <SystemMonitorApp />;
}