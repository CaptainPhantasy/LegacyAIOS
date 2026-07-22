'use client';

import dynamic from 'next/dynamic';

const VideoPlayerApp = dynamic(() => import('@/components/apps/video-player/app'), { ssr: false });

export default function VideoPlayerPage() {
  return <VideoPlayerApp />;
}