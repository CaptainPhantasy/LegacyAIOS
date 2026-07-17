'use client';

import dynamic from 'next/dynamic';

const ProcessManagerApp = dynamic(() => import('@/components/apps/process-manager/app'), { ssr: false });

export default function ProcessManagerPage() {
  return <ProcessManagerApp />;
}