'use client';

import dynamic from 'next/dynamic';

const WeatherApp = dynamic(() => import('@/components/apps/weather/app'), { ssr: false });

export default function WeatherPage() {
  return <WeatherApp />;
}