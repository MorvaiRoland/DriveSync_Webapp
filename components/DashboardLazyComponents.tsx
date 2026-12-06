// components/DashboardLazyComponents.tsx
'use client';

import dynamic from 'next/dynamic';
import React from 'react';

const LoadingWidget = () => <div className="h-32 w-full bg-slate-100 dark:bg-white/5 rounded-2xl animate-pulse" />;
const CompactWeatherLoading = () => <div className="h-9 w-[4.5rem] rounded-full bg-white/[0.04] animate-pulse" />;

export const ChangelogModal = dynamic(() => import('@/components/ChangelogModal'), { ssr: false });
export const AiMechanic = dynamic(() => import('@/components/AiMechanic'), { ssr: false });

// WeatherWidget & FuelWidget – from unified DashboardWidgets
export const WeatherWidget = dynamic(
  () => import('@/components/DashboardWidgets').then(m => ({ default: m.WeatherWidget })),
  { loading: LoadingWidget, ssr: false }
);

export const CompactWeatherWidget = dynamic(
  () => import('@/components/DashboardWidgets').then(m => ({ default: m.WeatherWidget })),
  { loading: CompactWeatherLoading, ssr: false }
);

export const FuelWidget = dynamic(
  () => import('@/components/DashboardWidgets').then(m => ({ default: m.FuelWidget })),
  { loading: LoadingWidget, ssr: false }
);

