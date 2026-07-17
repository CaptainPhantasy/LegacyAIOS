'use client';

import dynamic from 'next/dynamic';

const ImageViewerApp = dynamic(() => import('@/components/apps/image-viewer/app'), { ssr: false });

export default function ImageViewerPage() {
  return <ImageViewerApp />;
}