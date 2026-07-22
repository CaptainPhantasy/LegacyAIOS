'use client';

import dynamic from 'next/dynamic';

const ClockApp = dynamic(() => import('@/components/apps/clock/app'), { ssr: false });

export default function ClockPage() {
  return <ClockApp />;
}