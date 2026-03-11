'use client';

import { useRef, useEffect, useState } from 'react';
import type { Port, PortPeriod, Route } from '@/types/port';
import 'leaflet/dist/leaflet.css';

// ---------------------------------------------------------------------------
// 免费开源底图：Carto Voyager（无需 API Key，适合叠加数据）
// 备选：Positron light_all、Dark Matter dark_all
// ---------------------------------------------------------------------------
const BASEMAP_URL =
  'https://{s}.basemaps.cartocdn.com/rastertiles/voyager_labels_under/{z}/{x}/{y}.png';
const BASEMAP_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>';

type PortMapProps = {
  ports: Port[];
  routes: Route[];
  selectedPeriod: PortPeriod;
  /** 选中港口时地图定位并高亮 */
  selectedPortId?: string | null;
  /** 点击地图上的港口时回调，用于打开详情面板 */
  onPortClick?: (portId: string) => void;
};

function portMatchesPeriod(port: Port, period: PortPeriod): boolean {
  const p = port.period;
  if (Array.isArray(p)) return p.includes(period);
  return p === period;
}

/** 时期配色：五时代色相拉开差异，便于区分 */
const PERIOD_COLORS: Record<string, string> = {
  Ancient: '#B45309',              // 深琥珀 / 古铜
  Medieval: '#7C3AED',             // 紫罗兰
  'Age of Exploration': '#EA580C', // 橙
  Industrial: '#0D9488',          // 青绿
  'Modern Container Era': '#2563EB', // 亮蓝
};

type Importance = 'global' | 'regional' | 'local';

function getImportance(port: Port): Importance {
  const rank = port.rank_modern;
  const teu = port.throughput_mteu ?? 0;
  if (rank != null && rank <= 15) return 'global';
  if (rank != null && rank <= 50) return 'regional';
  if (teu >= 10) return 'global';
  if (teu >= 1) return 'regional';
  return 'local';
}

function getPortPeriodForColor(port: Port): string {
  const p = port.period;
  return Array.isArray(p) ? p[0]! : p;
}

/** 港口标记半径：全球枢纽 > 区域 > 地方 */
function getPortRadius(imp: Importance): number {
  switch (imp) {
    case 'global': return 6;
    case 'regional': return 4;
    default: return 2.5;
  }
}

/** 按缩放层级过滤港口；若该时期无 global/regional（如古代），则仍显示港口避免空白 */
function filterPortsByZoom(ports: Port[], zoom: number): Port[] {
  const globalOnly = ports.filter((p) => getImportance(p) === 'global');
  const globalAndRegional = ports.filter((p) => getImportance(p) !== 'local');
  if (zoom < 3) return globalOnly.length > 0 ? globalOnly : globalAndRegional.length > 0 ? globalAndRegional : ports;
  if (zoom <= 5) return globalAndRegional.length > 0 ? globalAndRegional : ports;
  return ports;
}

function escapeHtml(text: string): string {
  const el = document.createElement('div');
  el.textContent = text;
  return el.innerHTML;
}

export default function PortMap({ ports, routes, selectedPeriod, selectedPortId, onPortClick }: PortMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const leafletRef = useRef<typeof import('leaflet') | null>(null);
  const overlayRef = useRef<L.LayerGroup | null>(null);
  const [mounted, setMounted] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(2);

  const filteredPorts = ports.filter((p) => portMatchesPeriod(p, selectedPeriod));
  const portsByZoom = filterPortsByZoom(filteredPorts, zoomLevel);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || !containerRef.current) return;

    let cancelled = false;
    const el = containerRef.current;

    void import('leaflet').then((L) => {
      if (cancelled || !el) return;
      const Lm = ((L as Record<string, unknown>).default ?? L) as typeof import('leaflet');
      leafletRef.current = Lm;

      const bounds: L.LatLngBoundsLiteral = [
        [-85, -180],
        [85, 180],
      ];

      const map = Lm.map(el, {
        center: [25, 20],
        zoom: 2,
        minZoom: 2,
        maxZoom: 14,
        maxBounds: bounds,
        maxBoundsViscosity: 1,
        worldCopyJump: false,
      });

      Lm.tileLayer(BASEMAP_URL, {
        attribution: BASEMAP_ATTRIBUTION,
        subdomains: 'abcd',
        maxZoom: 20,
        noWrap: true,
      }).addTo(map);

      setZoomLevel(map.getZoom());
      map.on('zoomend', () => setZoomLevel(map.getZoom()));

      mapRef.current = map;
      requestAnimationFrame(() => mapRef.current?.invalidateSize());
    });

    return () => {
      cancelled = true;
      overlayRef.current?.remove();
      overlayRef.current = null;
      mapRef.current?.remove();
      mapRef.current = null;
      leafletRef.current = null;
    };
  }, [mounted]);

  useEffect(() => {
    const map = mapRef.current;
    const Lm = leafletRef.current;
    if (!mounted || !map || !Lm) return;

    if (overlayRef.current) {
      overlayRef.current.clearLayers();
      overlayRef.current.remove();
    }
    const overlay = Lm.layerGroup().addTo(map);
    overlayRef.current = overlay;

    // 港口层：圆形标记，大小按重要性，颜色按时期（所有年代航线已移除，仅保留港口）
    portsByZoom.forEach((port) => {
      const importance = getImportance(port);
      const radius = getPortRadius(importance);
      const periodColor = PERIOD_COLORS[getPortPeriodForColor(port)] ?? '#4A5568';
      const periodLabel = Array.isArray(port.period) ? port.period.join(', ') : port.period;

      const marker = Lm.circleMarker(Lm.latLng(port.latitude, port.longitude), {
        radius,
        fillColor: periodColor,
        color: '#fff',
        weight: importance === 'global' ? 2 : 1.2,
        opacity: 1,
        fillOpacity: 0.92,
      });

      const tooltipContent = `
        <div class="port-tooltip-inner" style="font-family: 'Crimson Text', Georgia, serif; min-width: 160px;">
          <div class="font-semibold text-stone-800" style="font-size: 13px;">${escapeHtml(port.name_zh)}</div>
          <div class="text-stone-500" style="font-size: 11px;">${escapeHtml(port.name_en)}</div>
          <div class="text-stone-400 mt-0.5" style="font-size: 11px;">${escapeHtml(port.country)} · ${escapeHtml(periodLabel)}</div>
        </div>
      `;

      marker
        .bindTooltip(tooltipContent, {
          direction: 'top',
          offset: [0, -radius - 4],
          opacity: 0.96,
          className: 'port-tooltip-leaflet',
        })
        .addTo(overlay);

      if (onPortClick) {
        marker.on('click', () => onPortClick(port.id));
        const el = marker.getElement?.();
        if (el && 'style' in el) (el as HTMLElement).style.cursor = 'pointer';
      }
    });
  }, [mounted, selectedPeriod, filteredPorts, portsByZoom, ports, zoomLevel, onPortClick]);

  useEffect(() => {
    if (!selectedPortId || !mapRef.current) return;
    const port = ports.find((p) => p.id === selectedPortId);
    if (!port) return;
    mapRef.current.flyTo([port.latitude, port.longitude], 8, { duration: 0.8 });
  }, [selectedPortId, ports]);

  if (!mounted) {
    return (
      <div
        className="w-full h-full min-h-[500px] bg-stone-200 dark:bg-stone-800 animate-pulse rounded-xl"
        aria-hidden
      />
    );
  }

  return (
    <div
      className="relative w-full h-full min-h-[500px] rounded-xl overflow-hidden shadow-xl atlas-map-wrap"
      style={{ minHeight: 500 }}
    >
      <div
        ref={containerRef}
        className="port-map-container w-full h-full min-h-[500px] [&_.port-tooltip-leaflet]:rounded-md [&_.port-tooltip-leaflet]:border [&_.port-tooltip-leaflet]:border-stone-200 [&_.port-tooltip-leaflet]:shadow-lg"
        role="application"
        aria-label="世界港口与航线地图"
        style={{ height: '100%', width: '100%', minHeight: 500 }}
      />
      {/* 图例 */}
      <aside
        className="absolute bottom-4 left-4 right-4 sm:right-auto sm:max-w-xs z-[1000] rounded-xl border border-stone-200/90 dark:border-stone-600/90 bg-white/95 dark:bg-stone-900/95 backdrop-blur-sm px-4 py-3 shadow-lg text-xs atlas-legend"
        style={{ fontFamily: "'Crimson Text', Georgia, serif" }}
        aria-label="图例"
      >
        <h3 className="font-semibold text-stone-800 dark:text-stone-100 mb-2.5 text-sm">
          时期 · 当前：{selectedPeriod}
        </h3>
        <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-stone-600 dark:text-stone-400">
          {(['Ancient', 'Medieval', 'Age of Exploration', 'Industrial', 'Modern Container Era'] as const).map(
            (p) => (
              <div key={p} className="flex items-center gap-2">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 border border-white dark:border-stone-700 shadow-sm"
                  style={{ backgroundColor: PERIOD_COLORS[p] }}
                />
                <span>{p === 'Age of Exploration' ? 'Exploration' : p === 'Modern Container Era' ? 'Modern' : p}</span>
              </div>
            )
          )}
        </div>
        <p className="mt-2 pt-2 border-t border-stone-200 dark:border-stone-600 text-[11px] text-stone-500">
          放大可显示更多港口 · 底图 CARTO
        </p>
      </aside>
      <style jsx global>{`
        .atlas-map-wrap .leaflet-tooltip {
          padding: 8px 10px;
          margin: 0;
          border: none;
        }
      `}</style>
    </div>
  );
}
