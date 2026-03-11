'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import PortImage from '@/components/PortImage';
import { getCountryNameZh } from '@/lib/countries';
import { formatPeriodLabel } from '@/lib/port-utils';
import type { Port, PortImageMeta } from '@/types/port';
import historicalRoleZh from '@/data/ports-historical-role-zh.json';
import portImages from '@/data/ports-images.json';

type PortDetailPanelProps = {
  port: Port | null;
  onClose: () => void;
  /** 是否从右侧滑出（false 则底部滑出，适合小屏） */
  fromRight?: boolean;
};

const images = portImages as Record<string, PortImageMeta>;

export default function PortDetailPanel({ port, onClose, fromRight = true }: PortDetailPanelProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (port) setVisible(true);
    else setVisible(false);
  }, [port]);

  if (!port) return null;

  const periodLabel = formatPeriodLabel(port.period);
  const imageMeta = images[port.id];

  return (
    <>
      <div
        className="fixed inset-0 z-[2000] bg-black/20 dark:bg-black/40 backdrop-blur-[2px] transition-opacity duration-200"
        aria-hidden
        onClick={onClose}
      />
      <aside
        role="dialog"
        aria-label={`港口详情：${port.name_zh}`}
        className={`fixed z-[2001] bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 shadow-2xl overflow-hidden flex flex-col transition-transform duration-300 ease-out
          ${fromRight ? `top-0 right-0 bottom-0 w-full max-w-md ${visible ? 'translate-x-0' : 'translate-x-full'}` : `left-0 right-0 bottom-0 max-h-[70vh] rounded-t-2xl ${visible ? 'translate-y-0' : 'translate-y-full'}`}`}
      >
        {imageMeta && (
          <PortImage
            src={imageMeta.imageUrl}
            alt={`${port.name_en} port view`}
            containerClassName="relative w-full h-40 overflow-hidden bg-zinc-200 dark:bg-zinc-800"
            sizes="(max-width: 768px) 100vw, 400px"
          />
        )}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          <div>
            <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">{port.name_zh}</h1>
            <p className="text-base text-zinc-600 dark:text-zinc-400">{port.name_en}</p>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">国家/地区 · Country / District</p>
            <p className="mt-0.5 text-sm text-zinc-700 dark:text-zinc-300">
              {getCountryNameZh(port.country)}
              {getCountryNameZh(port.country) !== port.country && (
                <span className="ml-1.5 text-zinc-500 dark:text-zinc-500">({port.country})</span>
              )}
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            <div>
              <dt className="text-zinc-500 dark:text-zinc-400">时代</dt>
              <dd className="mt-0.5 text-zinc-900 dark:text-zinc-100">{periodLabel}</dd>
            </div>
            {port.rank_modern != null && (
              <div>
                <dt className="text-zinc-500 dark:text-zinc-400">集装箱排名</dt>
                <dd className="mt-0.5 text-zinc-900 dark:text-zinc-100">#{port.rank_modern}</dd>
              </div>
            )}
            {port.throughput_mteu != null && (
              <div>
                <dt className="text-zinc-500 dark:text-zinc-400">吞吐量 (MTEU)</dt>
                <dd className="mt-0.5 text-zinc-900 dark:text-zinc-100">{port.throughput_mteu} M TEU</dd>
              </div>
            )}
          </dl>

          {(port.historical_role || (historicalRoleZh as Record<string, string>)[port.id]) && (
            <div>
              <h3 className="text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wide">历史角色简述</h3>
              <p className="mt-1.5 text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
                {(historicalRoleZh as Record<string, string>)[port.id] ?? port.historical_role}
              </p>
              {(historicalRoleZh as Record<string, string>)[port.id] && port.historical_role && (
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-500">{port.historical_role}</p>
              )}
            </div>
          )}

          {imageMeta && (
            <div>
              <h3 className="text-[10px] font-medium text-zinc-500 dark:text-zinc-500 uppercase tracking-wide">
                图片来源 / Image credit
              </h3>
              <p className="mt-1 text-[10px] text-zinc-500 dark:text-zinc-500 leading-snug">
                {imageMeta.source && <span>{imageMeta.source}</span>}
                {imageMeta.author && <span>{imageMeta.source ? ' · ' : ''}作者：{imageMeta.author}</span>}
                {imageMeta.license && <span>{(imageMeta.source || imageMeta.author) ? ' · ' : ''}{imageMeta.license}</span>}
              </p>
            </div>
          )}

          {port.trade_network && port.trade_network.length > 0 && (
            <div>
              <h3 className="text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wide">所属贸易网络</h3>
              <ul className="mt-1.5 flex flex-wrap gap-1.5">
                {port.trade_network.map((n) => (
                  <li
                    key={n}
                    className="inline-flex items-center px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-xs"
                  >
                    {n}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="pt-2">
            <Link
              href={`/port/${port.id}`}
              className="inline-flex items-center gap-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-100 underline underline-offset-2"
            >
              在独立页面查看
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </Link>
          </div>
        </div>
      </aside>
    </>
  );
}
