import type { Port } from '@/types/port';

/** 统一格式化港口时代显示（支持单时代或数组） */
export function formatPeriodLabel(period: Port['period']): string {
  if (Array.isArray(period)) return period.join('、');
  return period;
}
