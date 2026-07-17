'use client';

import dynamic from 'next/dynamic';

const MarkdownViewerApp = dynamic(() => import('@/components/apps/markdown-viewer/app'), { ssr: false });

export default function MarkdownViewerPage() {
  return <MarkdownViewerApp />;
}