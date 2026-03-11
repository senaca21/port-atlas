'use client';

import { useEffect, useRef } from 'react';
import type { Port, PortPeriod, Route } from '@/types/port';

const MAX_SHIPS = 25;
const CURVE_STEPS = 30;

/** Ship emoji by network/period: Mediterranean ⛵, Silk Road 🚤, Exploration 🏴‍☠️, Industrial 🚢, Modern 🛳️ */
function getShipEmoji(route: Route): string {
  const t = route.type.toLowerCase().replace(/\s+/g, '-');
  if (/mediterranean|roman|phoenician/.test(t)) return '⛵';
  if (/maritime-silk-road|indian-ocean|hanseatic/.test(t)) return '🚤';
  if (/exploration|treasure-fleet|manila-galleon|asia-trade|colonial|voc|spanish-main|atlantic/.test(t)) return '🏴‍☠️';
  if (/transatlantic|european|silk-tea|nitrate|baltic/.test(t)) return '🚢';
  if (/container/.test(t)) return '🛳️';
  const p = route.period;
  if (p === 'Ancient' || p === 'Medieval') return '⛵';
  if (p === 'Age of Exploration') return '🏴‍☠️';
  if (p === 'Industrial') return '🚢';
  if (p === 'Modern Container Era') return '🛳️';
  return '🚢';
}

/** Bearing in degrees from start to end. 0 = north, 90 = east. */
function getBearing(
  start: [number, number],
  end: [number, number]
): number {
  const lat1 = start[0] * (Math.PI / 180);
  const lat2 = end[0] * (Math.PI / 180);
  const dLon = (end[1] - start[1]) * (Math.PI / 180);
  const y = Math.sin(dLon) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  let brng = Math.atan2(y, x) * (180 / Math.PI);
  return (brng + 360) % 360;
}

/** Smooth curved route (quadratic Bezier, same as map routes). Returns [lat, lng][]. */
function createCurvedRoute(
  from: { latitude: number; longitude: number },
  to: { latitude: number; longitude: number },
  steps: number
): [number, number][] {
  const midLat = (from.latitude + to.latitude) / 2;
  const midLng = (from.longitude + to.longitude) / 2;
  const dLat = to.latitude - from.latitude;
  const dLng = to.longitude - from.longitude;
  const amp = 0.15;
  const ctrlLat = midLat + amp * -dLng;
  const ctrlLng = midLng + amp * dLat;
  const out: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const mt = 1 - t;
    const lat = mt * mt * from.latitude + 2 * mt * t * ctrlLat + t * t * to.latitude;
    const lng = mt * mt * from.longitude + 2 * mt * t * ctrlLng + t * t * to.longitude;
    out.push([lat, lng]);
  }
  return out;
}

/** Interpolate position along curve. t in [0, 1]. */
function positionOnCurve(points: [number, number][], t: number): [number, number] {
  if (points.length <= 1) return points[0] ?? [0, 0];
  const n = points.length - 1;
  const f = t * n;
  const i = Math.min(Math.floor(f), n - 1);
  const frac = f - i;
  const a = points[i]!;
  const b = points[i + 1]!;
  return [
    a[0] + (b[0] - a[0]) * frac,
    a[1] + (b[1] - a[1]) * frac,
  ];
}

/** Bearing along curve at parameter t (tangent direction). */
function bearingOnCurve(points: [number, number][], t: number): number {
  if (points.length <= 1) return 0;
  const n = points.length - 1;
  const f = t * n;
  const i = Math.min(Math.floor(f), n - 1);
  const next = Math.min(i + 1, points.length - 1);
  return getBearing(points[i]!, points[next]!);
}

const PERIOD_SPEED: Record<PortPeriod, number> = {
  'Ancient': 0.012,
  'Medieval': 0.018,
  'Age of Exploration': 0.024,
  'Industrial': 0.032,
  'Modern Container Era': 0.048,
};

const SHIP_ICON_SIZE = 18; // 16–20 px per spec

/** divIcon HTML: emoji ship with rotatable wrapper. */
function shipIconHtml(emoji: string, bearing: number): string {
  const s = SHIP_ICON_SIZE;
  const anchor = s / 2;
  return `<div class="ship-icon-rotate" style="width:${s}px;height:${s}px;display:flex;align-items:center;justify-content:center;font-size:${s}px;line-height:1;transform:rotate(${bearing}deg);transform-origin:${anchor}px ${anchor}px;filter:drop-shadow(0 0 1px rgba(255,255,255,0.8));" aria-hidden="true">${emoji}</div>`;
}

type ShipLayerProps = {
  map: L.Map | null;
  routes: Route[];
  ports: Port[];
  period: PortPeriod;
};

export default function ShipLayer({ map, routes, ports, period }: ShipLayerProps) {
  const shipsRef = useRef<
    {
      marker: L.Marker;
      route: Route;
      curvePoints: [number, number][];
      t: number;
      speed: number;
    }[]
  >([]);
  const rafRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);

  useEffect(() => {
    if (!map || routes.length === 0) return;

    const portById = new Map(ports.map((p) => [p.id, p]));
    const validRoutes = routes.filter((r) => {
      const from = portById.get(r.from_port);
      const to = portById.get(r.to_port);
      return from && to;
    });

    if (validRoutes.length === 0) return;

    let cancelled = false;
    void import('leaflet').then((L) => {
      if (cancelled) return;
      const Lm = ((L as Record<string, unknown>).default ?? L) as typeof import('leaflet');

      const speed = PERIOD_SPEED[period];
      const shipSlots = Math.min(
        MAX_SHIPS,
        validRoutes.length * Math.ceil(MAX_SHIPS / validRoutes.length)
      );
      const ships: {
        marker: L.Marker;
        route: Route;
        curvePoints: [number, number][];
        t: number;
        speed: number;
      }[] = [];

      const iconSize: [number, number] = [SHIP_ICON_SIZE, SHIP_ICON_SIZE];

      for (let i = 0; i < shipSlots; i++) {
        const route = validRoutes[i % validRoutes.length]!;
        const from = portById.get(route.from_port)!;
        const to = portById.get(route.to_port)!;
        const t0 = Math.random();
        const curvePoints = createCurvedRoute(
          { latitude: from.latitude, longitude: from.longitude },
          { latitude: to.latitude, longitude: to.longitude },
          CURVE_STEPS
        );
        const [lat, lng] = positionOnCurve(curvePoints, t0);
        const bearing = bearingOnCurve(curvePoints, t0);
        const emoji = getShipEmoji(route);

        const icon = Lm.divIcon({
          className: 'ship-marker-icon',
          html: shipIconHtml(emoji, bearing),
          iconSize,
          iconAnchor: [iconSize[0] / 2, iconSize[1] / 2],
        });

        const marker = Lm.marker(Lm.latLng(lat, lng), { icon }).addTo(map);
        ships.push({ marker, route, curvePoints, t: t0, speed });
      }

      shipsRef.current = ships;
      if (typeof window !== 'undefined') {
        console.log('Ships active:', ships.length);
      }

      const animate = (now: number) => {
        if (cancelled || !map) return;
        let dt = (now - lastTimeRef.current) / 1000;
        lastTimeRef.current = now;
        dt = Math.min(dt, 0.1);

        shipsRef.current.forEach((ship) => {
          ship.t += ship.speed * dt;
          if (ship.t >= 1) ship.t -= 1;
          if (ship.t < 0) ship.t += 1;

          const [lat, lng] = positionOnCurve(ship.curvePoints, ship.t);
          ship.marker.setLatLng(Lm.latLng(lat, lng));

          const bearing = bearingOnCurve(ship.curvePoints, ship.t);
          const el = ship.marker.getElement();
          const rot = el?.querySelector<HTMLElement>('.ship-icon-rotate');
          if (rot) {
            const anchor = SHIP_ICON_SIZE / 2;
            rot.style.transform = `rotate(${bearing}deg)`;
            rot.style.transformOrigin = `${anchor}px ${anchor}px`;
          }
        });

        rafRef.current = requestAnimationFrame(animate);
      };

      lastTimeRef.current = performance.now();
      rafRef.current = requestAnimationFrame(animate);

      return () => {
        cancelled = true;
        cancelAnimationFrame(rafRef.current);
        shipsRef.current.forEach((s) => s.marker.remove());
        shipsRef.current = [];
      };
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafRef.current);
      shipsRef.current.forEach((s) => s.marker.remove());
      shipsRef.current = [];
    };
  }, [map, routes, ports, period]);

  return null;
}
