#!/usr/bin/env node
/**
 * Generates ports.geojson (~200 ports) and routes.geojson (~500 routes)
 * for the maritime trade visualization spec.
 */

import { writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const outDir = join(root, 'public');

const ERAS = ['Ancient', 'Medieval', 'Exploration', 'Industrial', 'Modern'];
const NETWORKS = ['Mediterranean', 'Indian Ocean', 'Silk Road Maritime', 'Atlantic', 'Pacific'];

// Seed: global hubs (20) — [lon, lat], name, country, era, network
const GLOBAL_HUBS = [
  { coords: [-0.1276, 51.5074], name: 'London', country: 'United Kingdom', era: 'Industrial', network: 'Atlantic' },
  { coords: [-74.006, 40.7128], name: 'New York', country: 'United States', era: 'Modern', network: 'Atlantic' },
  { coords: [103.824, 1.2644], name: 'Singapore', country: 'Singapore', era: 'Modern', network: 'Pacific' },
  { coords: [102.25, 2.19], name: 'Malacca', country: 'Malaysia', era: 'Medieval', network: 'Silk Road Maritime' },
  { coords: [12.339, 45.44], name: 'Venice', country: 'Italy', era: 'Medieval', network: 'Mediterranean' },
  { coords: [29.9187, 31.2001], name: 'Alexandria', country: 'Egypt', era: 'Ancient', network: 'Mediterranean' },
  { coords: [4.9041, 52.3676], name: 'Amsterdam', country: 'Netherlands', era: 'Exploration', network: 'Atlantic' },
  { coords: [-9.1393, 38.7223], name: 'Lisbon', country: 'Portugal', era: 'Exploration', network: 'Atlantic' },
  { coords: [113.2644, 23.1291], name: 'Guangzhou', country: 'China', era: 'Medieval', network: 'Silk Road Maritime' },
  { coords: [75.7873, 11.2588], name: 'Calicut', country: 'India', era: 'Medieval', network: 'Indian Ocean' },
  { coords: [13.405, 52.52], name: 'Hamburg', country: 'Germany', era: 'Industrial', network: 'Atlantic' },
  { coords: [121.4737, 31.2304], name: 'Shanghai', country: 'China', era: 'Modern', network: 'Pacific' },
  { coords: [103.8198, 1.3521], name: 'Singapore (historical)', country: 'Singapore', era: 'Exploration', network: 'Indian Ocean' },
  { coords: [28.9784, 41.0082], name: 'Constantinople', country: 'Turkey', era: 'Medieval', network: 'Mediterranean' },
  { coords: [8.9463, 44.4056], name: 'Genoa', country: 'Italy', era: 'Medieval', network: 'Mediterranean' },
  { coords: [29.9187, 31.2001], name: 'Alexandria (Ptolemaic)', country: 'Egypt', era: 'Ancient', network: 'Mediterranean' },
  { coords: [55.2708, 25.2048], name: 'Dubai', country: 'UAE', era: 'Modern', network: 'Indian Ocean' },
  { coords: [-118.2437, 34.0522], name: 'Los Angeles', country: 'United States', era: 'Modern', network: 'Pacific' },
  { coords: [114.1694, 22.3193], name: 'Hong Kong', country: 'China', era: 'Modern', network: 'Pacific' },
  { coords: [-43.1729, -22.9068], name: 'Rio de Janeiro', country: 'Brazil', era: 'Exploration', network: 'Atlantic' },
];

// Regional seeds: [lon, lat], name, country, era, network (80 total — we'll expand)
const REGIONAL_SEEDS = [
  { coords: [14.2681, 40.8518], name: 'Naples', country: 'Italy', era: 'Medieval', network: 'Mediterranean' },
  { coords: [23.7275, 37.9838], name: 'Athens', country: 'Greece', era: 'Ancient', network: 'Mediterranean' },
  { coords: [35.4955, 33.8938], name: 'Tyre', country: 'Lebanon', era: 'Ancient', network: 'Mediterranean' },
  { coords: [10.1815, 36.8065], name: 'Carthage', country: 'Tunisia', era: 'Ancient', network: 'Mediterranean' },
  { coords: [12.4964, 41.9028], name: 'Ostia', country: 'Italy', era: 'Ancient', network: 'Mediterranean' },
  { coords: [26.1025, 38.4192], name: 'Ephesus', country: 'Turkey', era: 'Ancient', network: 'Mediterranean' },
  { coords: [28.2232, 36.4349], name: 'Rhodes', country: 'Greece', era: 'Ancient', network: 'Mediterranean' },
  { coords: [14.2681, 40.8518], name: 'Puteoli', country: 'Italy', era: 'Ancient', network: 'Mediterranean' },
  { coords: [-5.996, 36.1408], name: 'Cadiz', country: 'Spain', era: 'Ancient', network: 'Atlantic' },
  { coords: [39.4699, 21.5433], name: 'Berenice', country: 'Egypt', era: 'Ancient', network: 'Indian Ocean' },
  { coords: [76.2673, 10.0159], name: 'Muziris', country: 'India', era: 'Ancient', network: 'Indian Ocean' },
  { coords: [118.0894, 24.4798], name: 'Quanzhou', country: 'China', era: 'Medieval', network: 'Silk Road Maritime' },
  { coords: [45.0187, 12.7855], name: 'Aden', country: 'Yemen', era: 'Medieval', network: 'Indian Ocean' },
  { coords: [56.4056, 27.1792], name: 'Hormuz', country: 'Iran', era: 'Medieval', network: 'Indian Ocean' },
  { coords: [39.2842, -6.1659], name: 'Zanzibar', country: 'Tanzania', era: 'Medieval', network: 'Indian Ocean' },
  { coords: [39.5126, -8.9914], name: 'Kilwa', country: 'Tanzania', era: 'Medieval', network: 'Indian Ocean' },
  { coords: [10.6866, 53.8688], name: 'Lubeck', country: 'Germany', era: 'Medieval', network: 'Atlantic' },
  { coords: [5.3221, 60.3913], name: 'Bergen', country: 'Norway', era: 'Medieval', network: 'Atlantic' },
  { coords: [31.2712, 58.5252], name: 'Novgorod', country: 'Russia', era: 'Medieval', network: 'Atlantic' },
  { coords: [3.2242, 51.2093], name: 'Bruges', country: 'Belgium', era: 'Medieval', network: 'Atlantic' },
  { coords: [104.7458, -2.9911], name: 'Palembang', country: 'Indonesia', era: 'Medieval', network: 'Silk Road Maritime' },
  { coords: [72.8777, 15.2993], name: 'Goa', country: 'India', era: 'Exploration', network: 'Indian Ocean' },
  { coords: [-96.1389, 19.1738], name: 'Veracruz', country: 'Mexico', era: 'Exploration', network: 'Atlantic' },
  { coords: [-99.8787, 16.8531], name: 'Acapulco', country: 'Mexico', era: 'Exploration', network: 'Pacific' },
  { coords: [120.9842, 14.5995], name: 'Manila', country: 'Philippines', era: 'Exploration', network: 'Pacific' },
  { coords: [113.5439, 22.1987], name: 'Macau', country: 'China', era: 'Exploration', network: 'Pacific' },
  { coords: [129.8636, 32.7503], name: 'Nagasaki', country: 'Japan', era: 'Exploration', network: 'Pacific' },
  { coords: [106.8456, -6.2088], name: 'Batavia', country: 'Indonesia', era: 'Exploration', network: 'Pacific' },
  { coords: [-82.3661, 23.1136], name: 'Havana', country: 'Cuba', era: 'Exploration', network: 'Atlantic' },
  { coords: [-79.5199, 9.358], name: 'Portobelo', country: 'Panama', era: 'Exploration', network: 'Atlantic' },
  { coords: [-75.5144, 10.3997], name: 'Cartagena', country: 'Colombia', era: 'Exploration', network: 'Atlantic' },
  { coords: [-2.5879, 51.4545], name: 'Bristol', country: 'United Kingdom', era: 'Exploration', network: 'Atlantic' },
  { coords: [-74.006, 40.7128], name: 'New York (colonial)', country: 'United States', era: 'Exploration', network: 'Atlantic' },
  { coords: [-2.9916, 53.4084], name: 'Liverpool', country: 'United Kingdom', era: 'Industrial', network: 'Atlantic' },
  { coords: [4.4777, 51.9225], name: 'Rotterdam', country: 'Netherlands', era: 'Industrial', network: 'Atlantic' },
  { coords: [72.8777, 19.076], name: 'Bombay', country: 'India', era: 'Industrial', network: 'Indian Ocean' },
  { coords: [139.6503, 35.4437], name: 'Yokohama', country: 'Japan', era: 'Industrial', network: 'Pacific' },
  { coords: [-71.6192, -33.0472], name: 'Valparaiso', country: 'Chile', era: 'Industrial', network: 'Pacific' },
  { coords: [-71.0589, 42.3601], name: 'Boston', country: 'United States', era: 'Industrial', network: 'Atlantic' },
  { coords: [30.3086, 59.9343], name: 'Saint Petersburg', country: 'Russia', era: 'Industrial', network: 'Atlantic' },
  { coords: [129.0756, 35.1796], name: 'Busan', country: 'South Korea', era: 'Modern', network: 'Pacific' },
  { coords: [121.544, 29.8683], name: 'Ningbo', country: 'China', era: 'Modern', network: 'Pacific' },
  { coords: [114.0579, 22.5431], name: 'Shenzhen', country: 'China', era: 'Modern', network: 'Pacific' },
  { coords: [55.3644, 25.0657], name: 'Jebel Ali', country: 'UAE', era: 'Modern', network: 'Indian Ocean' },
  { coords: [-8.6291, 41.1579], name: 'Porto', country: 'Portugal', era: 'Medieval', network: 'Atlantic' },
  { coords: [3.0588, 36.7538], name: 'Algiers', country: 'Algeria', era: 'Medieval', network: 'Mediterranean' },
  { coords: [9.1859, 45.4642], name: 'Milan (river port)', country: 'Italy', era: 'Medieval', network: 'Mediterranean' },
  { coords: [18.0686, 59.3293], name: 'Stockholm', country: 'Sweden', era: 'Medieval', network: 'Atlantic' },
  { coords: [4.3517, 50.8503], name: 'Antwerp', country: 'Belgium', era: 'Exploration', network: 'Atlantic' },
  { coords: [2.3522, 48.8566], name: 'Paris (river)', country: 'France', era: 'Industrial', network: 'Atlantic' },
  { coords: [13.4049, 52.52], name: 'Berlin (canal)', country: 'Germany', era: 'Industrial', network: 'Atlantic' },
  { coords: [17.1077, -22.5594], name: 'Walvis Bay', country: 'Namibia', era: 'Industrial', network: 'Atlantic' },
  { coords: [18.4241, -33.9249], name: 'Cape Town', country: 'South Africa', era: 'Exploration', network: 'Atlantic' },
  { coords: [77.5946, 12.9716], name: 'Bengaluru (inland)', country: 'India', era: 'Industrial', network: 'Indian Ocean' },
  { coords: [72.5855, 23.0225], name: 'Ahmedabad', country: 'India', era: 'Medieval', network: 'Indian Ocean' },
  { coords: [88.3639, 22.5726], name: 'Kolkata', country: 'India', era: 'Industrial', network: 'Indian Ocean' },
  { coords: [106.6992, 10.7769], name: 'Ho Chi Minh City', country: 'Vietnam', era: 'Modern', network: 'Pacific' },
  { coords: [100.5018, 13.7563], name: 'Bangkok', country: 'Thailand', era: 'Modern', network: 'Pacific' },
  { coords: [103.8198, 1.3521], name: 'Johor', country: 'Malaysia', era: 'Modern', network: 'Pacific' },
  { coords: [116.4074, 39.9042], name: 'Tianjin', country: 'China', era: 'Modern', network: 'Pacific' },
  { coords: [121.5654, 25.033], name: 'Keelung', country: 'Taiwan', era: 'Industrial', network: 'Pacific' },
  { coords: [130.4017, 33.5904], name: 'Nagasaki (modern)', country: 'Japan', era: 'Industrial', network: 'Pacific' },
  { coords: [127.7690, 37.5665], name: 'Incheon', country: 'South Korea', era: 'Modern', network: 'Pacific' },
  { coords: [139.6917, 35.6895], name: 'Tokyo', country: 'Japan', era: 'Modern', network: 'Pacific' },
  { coords: [-79.3832, 43.6532], name: 'Toronto (lake)', country: 'Canada', era: 'Industrial', network: 'Atlantic' },
  { coords: [-123.1207, 49.2827], name: 'Vancouver', country: 'Canada', era: 'Modern', network: 'Pacific' },
  { coords: [-117.1611, 32.7157], name: 'San Diego', country: 'United States', era: 'Modern', network: 'Pacific' },
  { coords: [-87.6298, 41.8781], name: 'Chicago', country: 'United States', era: 'Industrial', network: 'Atlantic' },
  { coords: [-95.3698, 29.7604], name: 'Houston', country: 'United States', era: 'Modern', network: 'Atlantic' },
  { coords: [-46.6339, -23.5505], name: 'Sao Paulo (Santos)', country: 'Brazil', era: 'Modern', network: 'Atlantic' },
  { coords: [-78.4678, -0.1807], name: 'Guayaquil', country: 'Ecuador', era: 'Exploration', network: 'Pacific' },
  { coords: [-77.0428, -12.0464], name: 'Callao', country: 'Peru', era: 'Exploration', network: 'Pacific' },
  { coords: [-70.6693, -33.4489], name: 'Valparaiso (modern)', country: 'Chile', era: 'Modern', network: 'Pacific' },
  { coords: [151.2093, -33.8688], name: 'Sydney', country: 'Australia', era: 'Industrial', network: 'Pacific' },
  { coords: [174.7633, -36.8485], name: 'Auckland', country: 'New Zealand', era: 'Modern', network: 'Pacific' },
  { coords: [55.5364, -4.6191], name: 'Port Louis', country: 'Mauritius', era: 'Exploration', network: 'Indian Ocean' },
  { coords: [57.5522, -20.1619], name: 'Port Louis (Reunion)', country: 'France', era: 'Industrial', network: 'Indian Ocean' },
  { coords: [115.1889, -8.4095], name: 'Denpasar', country: 'Indonesia', era: 'Modern', network: 'Pacific' },
  { coords: [110.4381, -7.2575], name: 'Surabaya', country: 'Indonesia', era: 'Industrial', network: 'Pacific' },
  { coords: [100.3354, 5.4141], name: 'Penang', country: 'Malaysia', era: 'Industrial', network: 'Silk Road Maritime' },
  { coords: [78.9629, 9.9252], name: 'Chennai', country: 'India', era: 'Industrial', network: 'Indian Ocean' },
  { coords: [67.0011, 24.8607], name: 'Karachi', country: 'Pakistan', era: 'Modern', network: 'Indian Ocean' },
  { coords: [72.8777, 19.076], name: 'Mumbai', country: 'India', era: 'Modern', network: 'Indian Ocean' },
  { coords: [39.5126, -8.9914], name: 'Mombasa', country: 'Kenya', era: 'Medieval', network: 'Indian Ocean' },
  { coords: [55.4915, -4.6167], name: 'Port Louis', country: 'Mauritius', era: 'Industrial', network: 'Indian Ocean' },
];

// Local ports: 100 entries — perturb regional/global coords and add small harbors
function jitter(coord, amount = 0.5) {
  return coord + (Math.random() - 0.5) * amount;
}
function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

const LOCAL_NAMES = [
  'Harbor', 'Port', 'Dock', 'Anchorage', 'Cove', 'Bay', 'Wharf', 'Jetty', 'Quay', 'Marina',
  'Landing', 'Pier', 'Mole', 'Breakwater', 'Estuary', 'River mouth', 'Coastal', 'Seaside',
];
const LOCAL_PREFIX = ['North', 'South', 'East', 'West', 'Upper', 'Lower', 'New', 'Old', 'Little', 'Great'];

function buildPorts() {
  const features = [];
  let id = 0;
  // Global: 20
  GLOBAL_HUBS.forEach((p) => {
    features.push({
      type: 'Feature',
      properties: {
        id: `port-${id++}`,
        name: p.name,
        country: p.country,
        era: p.era,
        importance: 'global',
        network: p.network,
      },
      geometry: { type: 'Point', coordinates: p.coords },
    });
  });
  // Regional: 80 (use seeds, then duplicate with jitter to reach 80)
  const regional = [...REGIONAL_SEEDS];
  while (regional.length < 80) {
    const src = pick(REGIONAL_SEEDS);
    regional.push({
      ...src,
      coords: [jitter(src.coords[0], 2), jitter(src.coords[1], 2)],
      name: `${src.name} (${regional.length})`,
    });
  }
  regional.forEach((p) => {
    features.push({
      type: 'Feature',
      properties: {
        id: `port-${id++}`,
        name: p.name,
        country: p.country,
        era: p.era,
        importance: 'regional',
        network: p.network,
      },
      geometry: { type: 'Point', coordinates: p.coords },
    });
  });
  // Local: 100
  const allRefs = [...GLOBAL_HUBS, ...REGIONAL_SEEDS].map((p) => ({ coords: p.coords, network: p.network, country: p.country }));
  for (let i = 0; i < 100; i++) {
    const ref = pick(allRefs);
    const [lon, lat] = ref.coords;
    const name = `${pick(LOCAL_PREFIX)} ${pick(LOCAL_NAMES)}`;
    features.push({
      type: 'Feature',
      properties: {
        id: `port-${id++}`,
        name,
        country: ref.country || 'Various',
        era: pick(ERAS),
        importance: 'local',
        network: ref.network || pick(NETWORKS),
      },
      geometry: {
        type: 'Point',
        coordinates: [jitter(lon, 3), jitter(lat, 3)],
      },
    });
  }
  return { type: 'FeatureCollection', features };
}

function buildRoutes(portFeatures) {
  const ports = portFeatures.map((f) => ({
    id: f.properties.id,
    coords: f.geometry.coordinates,
    network: f.properties.network,
    era: f.properties.era,
  }));
  const routes = [];
  const used = new Set();
  function key(a, b) {
    return [a, b].sort().join('->');
  }
  // Same network: connect ports (realistic networks)
  for (let i = 0; i < ports.length; i++) {
    for (let j = i + 1; j < ports.length; j++) {
      if (routes.length >= 500) break;
      if (ports[i].network !== ports[j].network) continue;
      const k = key(ports[i].id, ports[j].id);
      if (used.has(k)) continue;
      const [a, b] = [ports[i].coords, ports[j].coords];
      const dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (dist > 180) continue;
      used.add(k);
      routes.push({
        type: 'Feature',
        properties: { network: ports[i].network, era: ports[i].era },
        geometry: { type: 'LineString', coordinates: [a, b] },
      });
    }
  }
  // Fill to 500 with any plausible pairs
  const indices = ports.map((_, i) => i);
  while (routes.length < 500) {
    const i = pick(indices);
    let j = pick(indices);
    if (i === j) continue;
    if (i > j) [i, j] = [j, i];
    const k = key(ports[i].id, ports[j].id);
    if (used.has(k)) continue;
    const [a, b] = [ports[i].coords, ports[j].coords];
    const dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (dist < 5 || dist > 200) continue;
    used.add(k);
    routes.push({
      type: 'Feature',
      properties: { network: ports[i].network, era: ports[i].era },
      geometry: { type: 'LineString', coordinates: [a, b] },
    });
  }
  return { type: 'FeatureCollection', features: routes };
}

const portsFC = buildPorts();
const routesFC = buildRoutes(portsFC.features);

writeFileSync(join(outDir, 'ports.geojson'), JSON.stringify(portsFC, null, 0));
writeFileSync(join(outDir, 'routes.geojson'), JSON.stringify(routesFC, null, 0));
console.log('PORT COUNT:', portsFC.features.length);
console.log('ROUTE COUNT:', routesFC.features.length);
console.log('Wrote public/ports.geojson and public/routes.geojson');
