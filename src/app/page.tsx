'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import PortDetailPanel from '@/components/PortDetailPanel';
import PortMap from '@/components/PortMap';
import PortSelect from '@/components/PortSelect';
import Timeline, { TIMELINE_PERIODS } from '@/components/Timeline';
import portsData from '@/data/ports-world.json';
import routesData from '@/data/routes.json';
import type { Port, PortPeriod, Route } from '@/types/port';

function ensureArray<T>(v: unknown): T[] {
  if (Array.isArray(v)) return v as T[];
  if (v && typeof v === 'object' && 'default' in v && Array.isArray((v as { default: unknown }).default)) return (v as { default: T[] }).default;
  return [];
}

function portMatchesPeriod(port: Port, period: PortPeriod): boolean {
  const p = port.period;
  if (Array.isArray(p)) return p.includes(period);
  return p === period;
}

const ports: Port[] = ensureArray<Port>(portsData);
const routes: Route[] = ensureArray<Route>(routesData);

if (typeof window !== 'undefined') {
  console.log('Ports loaded:', ports?.length ?? 0);
  console.log('Routes loaded:', routes?.length ?? 0);
  if ((routes?.length ?? 0) === 0) {
    console.warn('Routes layer may be empty: routes.length === 0. Check routes.json.');
  }
}

export default function Home() {
  const [selectedPeriod, setSelectedPeriod] = useState<PortPeriod>('Modern Container Era');
  const [selectedPortId, setSelectedPortId] = useState<string | null>(null);

  const portsInPeriod = useMemo(
    () => ports.filter((p) => portMatchesPeriod(p, selectedPeriod)),
    [selectedPeriod]
  );

  const portCountByPeriod = useMemo(() => {
    const r: Record<string, number> = {};
    TIMELINE_PERIODS.forEach(({ value }) => {
      r[value] = ports.filter((p) => portMatchesPeriod(p, value)).length;
    });
    return r;
  }, []);

  const portSelectValue =
    selectedPortId && portsInPeriod.some((p) => p.id === selectedPortId) ? selectedPortId : null;
  const setPortSelectValue = (id: string | null) => setSelectedPortId(id);

  const selectedPort = selectedPortId ? ports.find((p) => p.id === selectedPortId) ?? null : null;

  return (
    <main className="h-screen w-screen flex flex-col">
      <header className="shrink-0 px-4 py-3 border-b border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 z-[100] overflow-visible flex items-end gap-3 flex-wrap">
        <Timeline value={selectedPeriod} onChange={setSelectedPeriod} portCountByPeriod={portCountByPeriod} />
        <PortSelect
          ports={portsInPeriod}
          value={portSelectValue}
          onChange={setPortSelectValue}
          placeholder="搜索或选择港口"
        />
        <Link
          href="/maritime"
          className="text-sm text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 whitespace-nowrap ml-auto"
        >
          Mapbox maritime →
        </Link>
      </header>
      <div className="flex-1 min-h-0 relative">
        <PortMap
          ports={ports}
          routes={routes}
          selectedPeriod={selectedPeriod}
          selectedPortId={portSelectValue}
          onPortClick={(id) => setSelectedPortId(id)}
        />
      </div>
      {selectedPort && (
        <PortDetailPanel
          port={selectedPort}
          onClose={() => setSelectedPortId(null)}
          fromRight={true}
        />
      )}
    </main>
  );
}
