import Link from 'next/link';
import PortImage from '@/components/PortImage';
import { notFound } from 'next/navigation';
import portsData from '@/data/ports-world.json';
import historicalRoleZh from '@/data/ports-historical-role-zh.json';
import portImages from '@/data/ports-images.json';
import { getCountryNameZh } from '@/lib/countries';
import { getContinent, CONTINENT_OPTIONS } from '@/lib/continents';
import { formatPeriodLabel } from '@/lib/port-utils';
import type { Port, PortImageMeta } from '@/types/port';

const ports = portsData as Port[];
const images = portImages as Record<string, PortImageMeta>;

export async function generateStaticParams() {
  return ports.map((port) => ({ id: port.id }));
}

export default async function PortDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const port = ports.find((p) => p.id === id);
  if (!port) notFound();

  const continent = getContinent(port.country);
  const continentLabel = CONTINENT_OPTIONS.find((o) => o.value === continent)?.labelZh ?? continent;
  const countryZh = getCountryNameZh(port.country);
  const showCountryEn = countryZh !== port.country;
  const historicalRoleText = (historicalRoleZh as Record<string, string>)[port.id] ?? port.historical_role ?? '';
  const imageMeta = images[port.id];

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <header className="border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <div className="max-w-3xl mx-auto px-4 py-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            ← Back to map
          </Link>
        </div>
      </header>
      <main className="max-w-3xl mx-auto px-4 py-10">
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm overflow-hidden">
          {imageMeta && (
            <PortImage
              src={imageMeta.imageUrl}
              alt={`${port.name_en} port view`}
              containerClassName="relative w-full h-56 sm:h-72 md:h-80 overflow-hidden bg-zinc-200 dark:bg-zinc-800"
              sizes="(max-width: 768px) 100vw, 800px"
            />
          )}
          <div className="p-6 sm:p-8">
            <span className="text-4xl" aria-hidden>
              📍
            </span>
            <h1 className="mt-3 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
              {port.name_en}
            </h1>
            <p className="mt-1 text-lg text-zinc-600 dark:text-zinc-400">
              {port.name_zh}
            </p>
            <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                  大洲 / Continent
                </dt>
                <dd className="mt-1 text-zinc-900 dark:text-zinc-100">{continentLabel}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                  国家/地区 · Country / District
                </dt>
                <dd className="mt-1 text-zinc-900 dark:text-zinc-100">
                  {countryZh}
                  {showCountryEn && (
                    <span className="text-zinc-500 dark:text-zinc-400 ml-1.5">({port.country})</span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                  Period
                </dt>
                <dd className="mt-1 text-zinc-900 dark:text-zinc-100">{formatPeriodLabel(port.period)}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                  Location
                </dt>
                <dd className="mt-1 text-zinc-900 dark:text-zinc-100 capitalize">{port.location_accuracy}</dd>
              </div>
              {port.rank_modern != null && (
                <div>
                  <dt className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                    Rank (container)
                  </dt>
                  <dd className="mt-1 text-zinc-900 dark:text-zinc-100">#{port.rank_modern}</dd>
                </div>
              )}
              {port.throughput_mteu != null && (
                <div>
                  <dt className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                    Throughput (MTEU)
                  </dt>
                  <dd className="mt-1 text-zinc-900 dark:text-zinc-100">{port.throughput_mteu} M TEU</dd>
                </div>
              )}
              <div>
                <dt className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                  Latitude
                </dt>
                <dd className="mt-1 text-zinc-900 dark:text-zinc-100">
                  {port.latitude.toFixed(4)}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                  Longitude
                </dt>
                <dd className="mt-1 text-zinc-900 dark:text-zinc-100">
                  {port.longitude.toFixed(4)}
                </dd>
              </div>
            </dl>
            {imageMeta && (
              <div className="mt-6 pt-6 border-t border-zinc-200 dark:border-zinc-800">
                <h2 className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                  图片来源 / Image credit
                </h2>
                <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {imageMeta.source && <span>{imageMeta.source}</span>}
                  {imageMeta.author && <span>{imageMeta.source ? ' · ' : ''}作者：{imageMeta.author}</span>}
                  {imageMeta.license && <span>{(imageMeta.source || imageMeta.author) ? ' · ' : ''}{imageMeta.license}</span>}
                  {imageMeta.sourceUrl && (
                    <>
                      {' · '}
                      <Link
                        href={imageMeta.sourceUrl}
                        className="underline underline-offset-2 hover:text-zinc-900 dark:hover:text-zinc-100"
                        target="_blank"
                        rel="noreferrer"
                      >
                        查看原始页面
                      </Link>
                    </>
                  )}
                </p>
              </div>
            )}
            {historicalRoleText && (
              <div className="mt-6 pt-6 border-t border-zinc-200 dark:border-zinc-800">
                <h2 className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                  历史角色简述 / Historical role
                </h2>
                <p className="mt-2 text-zinc-700 dark:text-zinc-300 leading-relaxed">
                  {historicalRoleText}
                </p>
                {(historicalRoleZh as Record<string, string>)[port.id] && port.historical_role && (
                  <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-500">{port.historical_role}</p>
                )}
              </div>
            )}
            {port.trade_network && port.trade_network.length > 0 && (
              <div className="mt-6 pt-6 border-t border-zinc-200 dark:border-zinc-800">
                <h2 className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                  Trade network(s)
                </h2>
                <p className="mt-2 text-zinc-700 dark:text-zinc-300 leading-relaxed">
                  {port.trade_network.join('; ')}
                </p>
              </div>
            )}
            <div className="mt-6 pt-6 border-t border-zinc-200 dark:border-zinc-800">
              <h2 className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                Source
              </h2>
              <p className="mt-2 text-zinc-700 dark:text-zinc-300 leading-relaxed">
                {port.source}
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
