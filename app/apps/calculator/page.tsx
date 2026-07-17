'use client';

import dynamic from 'next/dynamic';

const CalculatorApp = dynamic(() => import('@/components/apps/calculator/app'), { ssr: false });

export default function CalculatorPage() {
  return <CalculatorApp />;
}
