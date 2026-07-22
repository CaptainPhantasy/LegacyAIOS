'use client';

import dynamic from 'next/dynamic';

const HelpApp = dynamic(() => import('@/components/apps/help/app'), { ssr: false });

export default function HelpPage() {
  return <HelpApp />;
}