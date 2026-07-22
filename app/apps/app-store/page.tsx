'use client';

import dynamic from 'next/dynamic';

const AppStoreApp = dynamic(() => import('@/components/apps/app-store/app'), { ssr: false });

export default function AppStorePage() {
  return <AppStoreApp />;
}