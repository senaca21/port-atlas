'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';

const MaritimeMapboxMap = dynamic(() => import('@/components/MaritimeMapboxMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full min-h-[500px] bg-zinc-200 dark:bg-zinc-800 animate-pulse rounded-xl flex items-center justify-center">
      <span className="text-zinc-500">Loading maritime map…</span>
    </div>
  ),
});

export default function MaritimePage() {
  return (
    <main className="h-screen w-screen flex flex-col">
      <header className="shrink-0 px-4 py-3 border-b border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 z-10 flex items-center justify-between">
        <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
          Global Maritime Trade
        </h1>
        <Link
          href="/"
          className="text-sm text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
        >
          ← Leaflet map
        </Link>
      </header>
      <div className="flex-1 min-h-0 p-2 flex flex-col" style={{ minHeight: '60vh' }}>
        <MaritimeMapboxMap />
      </div>
    </main>
  );
}
