'use client';

import { useRef, useEffect, useState, useCallback } from 'react';
import 'mapbox-gl/dist/mapbox-gl.css';

const MAX_SHIP_COUNT = 150;
const SHIP_SPEED = 0.00015;
const ROUTE_COLORS: Record<string, string> = {
  Mediterranean: '#F4A261',
  'Indian Ocean': '#2A9D8F',
  Atlantic: '#457B9D',
  Pacific: '#1D3557',
  'Silk Road Maritime': '#E76F51',
};
const SHIP_EMOJI_BY_ERA: Record<string, string> = {
  Ancient: '⛵',
  Medieval: '⛵',
  Exploration: '🏴‍☠️',
  Industrial: '🚢',
  Modern: '🛳️',
};

function curveLineString(coords: [number, number][], steps = 20): [number, number][] {
  if (coords.length < 2) return coords;
  const [start, end] = [coords[0], coords[coords.length - 1]];
  const midLon = (start[0] + end[0]) / 2;
  const midLat = (start[1] + end[1]) / 2;
  const dLon = end[0] - start[0];
  const dLat = end[1] - start[1];
  const amp = 0.12;
  const ctrlLon = midLon + amp * dLat;
  const ctrlLat = midLat - amp * dLon;
  const out: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const mt = 1 - t;
    const lon = mt * mt * start[0] + 2 * mt * t * ctrlLon + t * t * end[0];
    const lat = mt * mt * start[1] + 2 * mt * t * ctrlLat + t * t * end[1];
    out.push([lon, lat]);
  }
  return out;
}

function interpolateAlong(coords: [number, number][], t: number): [number, number] {
  if (coords.length < 2) return coords[0] ?? [0, 0];
  const total = coords.length - 1;
  const i = Math.min(Math.floor(t * total), coords.length - 2);
  const local = (t * total) - i;
  const a = coords[i];
  const b = coords[i + 1];
  return [a[0] + (b[0] - a[0]) * local, a[1] + (b[1] - a[1]) * local];
}

export default function MaritimeMapboxMap() {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const shipsRef = useRef<{ routeCoords: [number, number][]; t: number; era: string }[]>([]);
  const animRef = useRef<number>(0);
  const [mounted, setMounted] = useState(false);
  const [debug, setDebug] = useState<{ ports: number; routes: number; error?: string } | null>(null);

  const zoom = useRef(2);
  const setZoom = useCallback((z: number) => {
    zoom.current = z;
  }, []);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || !containerRef.current) return;
    const token = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
    if (!token) {
      console.error('PORT OR ROUTE DATA FAILED TO LOAD: NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN is not set.');
      setDebug({ ports: 0, routes: 0, error: 'Mapbox token missing' });
      return;
    }

    let cancelled = false;
    const portsUrl = '/ports.geojson';
    const routesUrl = '/routes.geojson';

    Promise.all([
      fetch(portsUrl).then((r) => (r.ok ? r.json() : { type: 'FeatureCollection', features: [] })),
      fetch(routesUrl).then((r) => (r.ok ? r.json() : { type: 'FeatureCollection', features: [] })),
    ])
      .then(([portsGeoJSON, routesGeoJSON]) => {
        if (cancelled) return;

        const portCount = portsGeoJSON?.features?.length ?? 0;
        const routeCount = routesGeoJSON?.features?.length ?? 0;

        console.log('PORT COUNT:', portCount);
        console.log('ROUTE COUNT:', routeCount);

        if (portCount < 150 || routeCount < 300) {
          console.error('PORT OR ROUTE DATA FAILED TO LOAD');
          setDebug({ ports: portCount, routes: routeCount, error: 'Data below threshold' });
        } else {
          setDebug({ ports: portCount, routes: routeCount });
        }

        const curvedRoutes = {
          ...routesGeoJSON,
          features: routesGeoJSON.features.map((f: GeoJSON.Feature<GeoJSON.LineString>) => ({
            ...f,
            geometry: {
              type: 'LineString' as const,
              coordinates: curveLineString(f.geometry.coordinates as [number, number][]),
            },
          })),
        };

        void import('mapbox-gl').then((mapboxgl) => {
          if (cancelled || !containerRef.current) return;
          const mb = mapboxgl.default;
          mb.accessToken = token;

          const map = new mb.Map({
            container: containerRef.current,
            style: 'mapbox://styles/mapbox/light-v11',
            center: [30, 20],
            zoom: 2,
          });

          mapRef.current = map;

          map.on('load', () => {
            if (!mapRef.current) return;
            const m = mapRef.current;

            m.addSource('ports', { type: 'geojson', data: portsGeoJSON });
            m.addSource('routes', { type: 'geojson', data: curvedRoutes });
            m.addSource('ships', {
              type: 'geojson',
              data: { type: 'FeatureCollection', features: [] },
            });

            m.addLayer({
              id: 'routes',
              type: 'line',
              source: 'routes',
              paint: {
                'line-color': [
                  'match',
                  ['get', 'network'],
                  'Mediterranean', ROUTE_COLORS.Mediterranean,
                  'Indian Ocean', ROUTE_COLORS['Indian Ocean'],
                  'Atlantic', ROUTE_COLORS.Atlantic,
                  'Pacific', ROUTE_COLORS.Pacific,
                  'Silk Road Maritime', ROUTE_COLORS['Silk Road Maritime'],
                  '#6b5b4f',
                ],
                'line-width': 2,
                'line-opacity': [
                  'interpolate',
                  ['linear'],
                  ['zoom'],
                  1, 0.3,
                  3, 0.5,
                  5, 0.6,
                ],
              },
              layout: { 'line-join': 'round', 'line-cap': 'round' },
            });

            m.addLayer({
              id: 'ships',
              type: 'symbol',
              source: 'ships',
              layout: {
                'text-field': ['get', 'emoji'],
                'text-size': 18,
                'text-allow-overlap': true,
                'text-ignore-placement': true,
              },
            });

            m.addLayer({
              id: 'ports-glow',
              type: 'circle',
              source: 'ports',
              filter: ['==', ['get', 'importance'], 'global'],
              paint: {
                'circle-radius': 12,
                'circle-color': '#fff',
                'circle-blur': 0.6,
                'circle-opacity': 0.25,
              },
            });

            m.addLayer({
              id: 'ports-symbols',
              type: 'symbol',
              source: 'ports',
              layout: {
                'text-field': [
                  'match',
                  ['get', 'importance'],
                  'global', '⭐',
                  'regional', '⚓',
                  '●',
                ],
                'text-size': [
                  'match',
                  ['get', 'importance'],
                  'global', 18,
                  'regional', 14,
                  8,
                ],
                'text-allow-overlap': false,
                'text-ignore-placement': false,
              },
            });

            function updatePortFilter(map: mapboxgl.Map, z: number) {
              const portFilter: mapboxgl.FilterSpecification | undefined =
                z < 3
                  ? ['==', ['get', 'importance'], 'global']
                  : z <= 5
                    ? ['in', ['get', 'importance'], ['literal', ['global', 'regional']]]
                    : undefined;
              if (map.getLayer('ports-symbols')) {
                if (portFilter) map.setFilter('ports-symbols', portFilter);
                else map.setFilter('ports-symbols', ['has', 'id']);
              }
            }
            setZoom(m.getZoom());
            updatePortFilter(m, m.getZoom());
            m.on('zoom', () => {
              setZoom(m.getZoom());
              updatePortFilter(m, m.getZoom());
            });

            const routeFeatures = curvedRoutes.features as Array<{
              geometry: { coordinates: [number, number][] };
              properties: { era?: string };
            }>;
            const shipCount = Math.min(MAX_SHIP_COUNT, routeFeatures.length);
            shipsRef.current = routeFeatures.slice(0, shipCount).map((f) => ({
              routeCoords: f.geometry.coordinates,
              t: Math.random(),
              era: f.properties?.era ?? 'Modern',
            }));

            const runShipAnimation = () => {
              const mapInstance = mapRef.current;
              const ships = shipsRef.current;
              if (!mapInstance || !ships.length) return;
              const source = mapInstance.getSource('ships') as mapboxgl.GeoJSONSource;
              if (!source) return;
              ships.forEach((s) => {
                s.t += SHIP_SPEED;
                if (s.t > 1) s.t = 0;
              });
              source.setData({
                type: 'FeatureCollection',
                features: ships.map((s) => ({
                  type: 'Feature',
                  properties: { emoji: SHIP_EMOJI_BY_ERA[s.era] ?? '🛳️' },
                  geometry: {
                    type: 'Point',
                    coordinates: interpolateAlong(s.routeCoords, s.t),
                  },
                })),
              });
              animRef.current = requestAnimationFrame(runShipAnimation);
            };
            animRef.current = requestAnimationFrame(runShipAnimation);
          });
        });
    })
      .catch((err) => {
        console.error('PORT OR ROUTE DATA FAILED TO LOAD', err);
        setDebug({ ports: 0, routes: 0, error: String(err) });
        if (!cancelled && containerRef.current && token) {
          void import('mapbox-gl').then((mapboxgl) => {
            if (!containerRef.current) return;
            const mb = mapboxgl.default;
            mb.accessToken = token;
            const emptyGeo = { type: 'FeatureCollection' as const, features: [] };
            const map = new mb.Map({
              container: containerRef.current,
              style: 'mapbox://styles/mapbox/light-v11',
              center: [30, 20],
              zoom: 2,
            });
            mapRef.current = map;
          });
        }
      });

    return () => {
      cancelled = true;
      if (animRef.current) cancelAnimationFrame(animRef.current);
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [mounted, setZoom]);

  if (!mounted) {
    return (
      <div className="w-full h-full min-h-[400px] bg-zinc-200 dark:bg-zinc-800 animate-pulse rounded-xl" />
    );
  }

  const tokenMissing = debug?.error === 'Mapbox token missing';

  return (
    <div className="relative w-full h-full min-h-[60vh]">
      {tokenMissing && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-zinc-100 dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-700">
          <div className="max-w-md p-6 text-center">
            <p className="text-lg font-medium text-zinc-800 dark:text-zinc-200 mb-2">
              需要 Mapbox Token 才能显示地图
            </p>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-4">
              在项目根目录创建 <code className="bg-zinc-200 dark:bg-zinc-700 px-1 rounded">.env.local</code>，添加：
            </p>
            <pre className="text-left text-xs bg-zinc-200 dark:bg-zinc-800 p-3 rounded overflow-x-auto">
              NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN=你的token
            </pre>
            <a
              href="https://account.mapbox.com/access-tokens/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block mt-4 text-sm text-blue-600 dark:text-blue-400 hover:underline"
            >
              获取免费 Token →
            </a>
          </div>
        </div>
      )}
      <div
        ref={containerRef}
        className="w-full h-full min-h-[500px] rounded-xl overflow-hidden shadow-lg"
        style={{ minHeight: tokenMissing ? 0 : undefined }}
        role="application"
        aria-label="Maritime trade map with ports, routes, and ships"
      />
      {debug && (
        <div className="absolute bottom-2 left-2 px-2 py-1 rounded bg-black/70 text-white text-xs font-mono z-[5]">
          PORT COUNT: {debug.ports} (expected &gt;150) · ROUTE COUNT: {debug.routes} (expected &gt;300)
          {debug.error && ` · ${debug.error}`}
        </div>
      )}
    </div>
  );
}
