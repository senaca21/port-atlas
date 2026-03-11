'use client';

import type { PortPeriod } from '@/types/port';

/** 年代区间与滑块 5 档一一对应 */
export const TIMELINE_PERIODS: {
  value: PortPeriod;
  label: string;
  labelZh: string;
  rangeEn: string;
  rangeShort: string;
}[] = [
  { value: 'Ancient', label: 'Ancient', labelZh: '古代', rangeEn: '3000 BCE – 500 CE', rangeShort: '3000 BCE–500' },
  { value: 'Medieval', label: 'Medieval', labelZh: '中世纪', rangeEn: '500 – 1500', rangeShort: '500–1500' },
  { value: 'Age of Exploration', label: 'Age of Exploration', labelZh: '大航海时代', rangeEn: '1500 – 1800', rangeShort: '1500–1800' },
  { value: 'Industrial', label: 'Industrial', labelZh: '工业时代', rangeEn: '1800 – 1945', rangeShort: '1800–1945' },
  { value: 'Modern Container Era', label: 'Modern Container Era', labelZh: '现代集装箱', rangeEn: '1956 – present', rangeShort: '1956–' },
];

export type PortCountByPeriod = Partial<Record<PortPeriod, number>>;

type TimelineProps = {
  value: PortPeriod;
  onChange: (period: PortPeriod) => void;
  /** 各时代港口数量，用于在按钮上展示 */
  portCountByPeriod?: PortCountByPeriod;
};

export default function Timeline({ value, onChange, portCountByPeriod = {} }: TimelineProps) {
  const index = TIMELINE_PERIODS.findIndex((p) => p.value === value);
  const currentIndex = index >= 0 ? index : 0;

  return (
    <div
      className="rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-4 py-3 shadow-lg min-w-[520px] max-w-full"
      role="group"
      aria-label="Historical timeline"
    >
      <div className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-3">Timeline</div>
      {/* 时代按钮与下方年代轴同用 5 列网格，一一对应 */}
      <div className="grid grid-cols-5 gap-1">
        {TIMELINE_PERIODS.map((p) => (
          <button
            key={p.value}
            type="button"
            onClick={() => onChange(p.value)}
            className={`w-full min-w-0 py-1.5 px-1 rounded-md text-xs font-medium transition-all duration-200 leading-tight ${
              value === p.value
                ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 shadow-sm'
                : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-700'
            }`}
            aria-pressed={value === p.value}
            aria-label={`${p.label} ${p.labelZh} (${p.rangeEn})`}
            title={`${p.label} ${p.labelZh} (${p.rangeEn}) · ${portCountByPeriod[p.value] ?? 0} 港口`}
          >
            <span className="block truncate">{p.label}</span>
            <span className="block truncate mt-0.5 text-[10px] opacity-90">{p.labelZh}</span>
            <span className="block mt-0.5 text-[10px] opacity-75 tabular-nums">{portCountByPeriod[p.value] ?? 0} 港</span>
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-col gap-1">
        <input
          type="range"
          min={0}
          max={TIMELINE_PERIODS.length - 1}
          value={currentIndex}
          onChange={(e) => onChange(TIMELINE_PERIODS[Number(e.target.value)].value)}
          className="w-full h-2 rounded-lg appearance-none cursor-pointer bg-zinc-200 dark:bg-zinc-700 accent-zinc-900 dark:accent-zinc-100"
          aria-label="Timeline slider"
        />
        <div className="grid grid-cols-5 gap-1 text-[10px] text-zinc-500 dark:text-zinc-400">
          {TIMELINE_PERIODS.map((p) => (
            <div
              key={p.value}
              className="text-center truncate min-w-0 px-0.5"
              title={`${p.labelZh} ${p.rangeEn}`}
            >
              {p.rangeShort}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
