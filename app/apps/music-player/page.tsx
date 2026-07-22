'use client';

import dynamic from 'next/dynamic';

const MusicPlayerApp = dynamic(() => import('@/components/apps/music-player/app'), { ssr: false });

export default function MusicPlayerPage() {
  return <MusicPlayerApp />;
}