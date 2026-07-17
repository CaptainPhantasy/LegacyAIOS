'use client';

import dynamic from 'next/dynamic';

const PdfViewerApp = dynamic(() => import('@/components/apps/pdf-viewer/app'), { ssr: false });

export default function PdfViewerPage() {
  return <PdfViewerApp />;
}