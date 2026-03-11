/**
 * Builds ports-world.json with the new comprehensive schema:
 * name_zh_type, location_accuracy, trade_network, period (normalized)
 */
const fs = require('fs');
const path = require('path');

const RAW = require('../src/data/ports-world.json');

const PERIOD_MAP = {
  Ancient: 'Ancient',
  Medieval: 'Medieval',
  Exploration: 'Age of Exploration',
  Industrial: 'Industrial',
  Modern: 'Modern Container Era',
};

function nameZhType(name_zh) {
  return name_zh && name_zh.includes('音译') ? 'transliteration' : 'official';
}

function locationAccuracy(port) {
  if (port.name_zh && port.name_zh.includes('位置为推测')) return 'estimated';
  if (port.period === 'Modern' || port.rank_modern != null) return 'exact';
  const approximateIds = ['hormuz', 'sofala', 'barus', 'tana', 'malindi', 'kilwa', 'nome-de-dieu'];
  if (approximateIds.includes(port.id)) return 'approximate';
  return 'exact';
}

function tradeNetwork(port) {
  const period = PERIOD_MAP[port.period] || port.period;
  if (period === 'Modern Container Era') return ['Modern Container Shipping'];
  if (period === 'Industrial') return ['Industrial Shipping Networks'];
  const networks = [];
  const id = port.id;
  const role = (port.historical_role || '').toLowerCase();
  if (['tyre', 'sidon', 'byblos', 'carthage', 'gades'].includes(id) || role.includes('phoenician'))
    networks.push('Phoenician Trade Network');
  if (['alexandria', 'ostia', 'puteoli', 'caesarea-maritima', 'berenice', 'myos-hormos', 'leptis-magna', 'ephesus', 'rhodes', 'delos', 'syracuse', 'massalia', 'muziris', 'arikamedu', 'canopus', 'thapsus', 'cyrene'].includes(id) || role.includes('roman') || role.includes('hellenistic'))
    networks.push('Roman Maritime Trade', 'Mediterranean Trade');
  if (['venice', 'genoa', 'genoa-historical', 'constantinople', 'bruges', 'tunis-port'].includes(id) || role.includes('mediterranean'))
    networks.push('Mediterranean Trade');
  if (['aden', 'calicut', 'cambay', 'surat', 'muscat-historical', 'kilwa', 'zanzibar', 'mogadishu', 'palembang', 'cochin', 'hormuz', 'sofala', 'malindi', 'barus', 'jeddah', 'mombasa', 'dar-es-salaam'].includes(id) || role.includes('indian ocean') || role.includes('spice'))
    networks.push('Indian Ocean Trade');
  if (['quanzhou', 'hangzhou-port', 'guangzhou-medieval', 'champa-port', 'guangzhou', 'xiamen'].includes(id) || role.includes('silk road') || role.includes('maritime silk'))
    networks.push('Maritime Silk Road');
  if (['lubeck', 'bergen', 'novgorod', 'bruges', 'danzig'].includes(id) || role.includes('hanseatic'))
    networks.push('Hanseatic League');
  if (['lisbon', 'seville', 'cadiz', 'goa', 'macau', 'nagasaki-historical', 'batavia', 'banten', 'portobelo', 'cartagena-indias', 'veracruz', 'bristol', 'amsterdam-historical', 'acapulco', 'havana', 'panama-viejo', 'santo-domingo-hist', 'nome-de-dieu', 'malacca'].includes(id) || period === 'Age of Exploration')
    networks.push('Age of Exploration Routes', 'Colonial Trade Networks');
  if (['liverpool', 'london-docks', 'glasgow', 'boston-port', 'philadelphia-docks', 'baltimore-docks', 'kobe-port', 'bombay-docks', 'calcutta-docks', 'yokohama-historical', 'hamburg', 'new-york-new-jersey'].includes(id) || period === 'Industrial')
    networks.push('Industrial Shipping Networks');
  if (networks.length === 0) {
    if (period === 'Age of Exploration') networks.push('Age of Exploration Routes', 'Colonial Trade Networks');
    else if (period === 'Medieval') networks.push('Indian Ocean Trade', 'Mediterranean Trade');
    else if (period === 'Ancient') networks.push('Mediterranean Trade', 'Roman Maritime Trade');
  }
  return [...new Set(networks)];
}

function historicalRole(port) {
  if (port.historical_role) return port.historical_role;
  if (port.period === 'Modern' && port.rank_modern != null)
    return `Major global container port; rank #${port.rank_modern} by TEU.`;
  return 'Significant maritime trade port.';
}

const out = RAW.map((p) => ({
  id: p.id,
  name_en: p.name_en,
  name_zh: p.name_zh,
  name_zh_type: nameZhType(p.name_zh),
  country: p.country,
  latitude: p.latitude,
  longitude: p.longitude,
  location_accuracy: locationAccuracy(p),
  period: PERIOD_MAP[p.period] || p.period,
  trade_network: tradeNetwork(p),
  historical_role: historicalRole(p),
  source: p.source,
  rank_modern: p.rank_modern ?? null,
  throughput_mteu: p.throughput_mteu ?? null,
}));

// Add extra historical ports to reach ~200
const extra = [
  { id: 'canton-system', name_en: 'Guangzhou (Canton System)', name_zh: '广州港（一口通商）', country: 'China', latitude: 23.1291, longitude: 113.2644, location_accuracy: 'exact', period: 'Age of Exploration', trade_network: ['Maritime Silk Road', 'Colonial Trade Networks'], historical_role: 'Single port for Western trade under Qing Canton System; tea and silk exports.', source: 'Canton System; 18th–19th c.' },
  { id: 'surat-historical', name_en: 'Surat (Mughal period)', name_zh: '苏拉特港（音译）', country: 'India', latitude: 21.1702, longitude: 72.8311, location_accuracy: 'exact', period: 'Age of Exploration', trade_network: ['Indian Ocean Trade', 'Colonial Trade Networks'], historical_role: 'Mughal India gateway; English and Dutch factories; textiles.', source: 'Mughal and European trade' },
  { id: 'cape-town-historical', name_en: 'Cape Town (VOC)', name_zh: '开普敦港', country: 'South Africa', latitude: -33.9249, longitude: 18.4241, location_accuracy: 'exact', period: 'Age of Exploration', trade_network: ['Age of Exploration Routes', 'Colonial Trade Networks'], historical_role: 'Dutch VOC refreshment station; gateway to Indian Ocean.', source: 'VOC; 17th c.' },
  { id: 'cork', name_en: 'Port of Cork', name_zh: '科克港', country: 'Ireland', latitude: 51.8985, longitude: -8.4756, location_accuracy: 'exact', period: 'Industrial', trade_network: ['Industrial Shipping Networks'], historical_role: 'Irish emigration and butter exports; transatlantic trade.', source: 'British imperial trade' },
  { id: 'halifax', name_en: 'Port of Halifax', name_zh: '哈利法克斯港', country: 'Canada', latitude: 44.6488, longitude: -63.5752, location_accuracy: 'exact', period: 'Industrial', trade_network: ['Industrial Shipping Networks'], historical_role: 'North Atlantic gateway; wartime convoy port.', source: 'Canadian maritime history' },
];

// Avoid duplicate id
const existingIds = new Set(out.map((p) => p.id));
extra.forEach((e) => {
  if (existingIds.has(e.id)) return;
  existingIds.add(e.id);
  out.push({
    id: e.id,
    name_en: e.name_en,
    name_zh: e.name_zh,
    name_zh_type: nameZhType(e.name_zh),
    country: e.country,
    latitude: e.latitude,
    longitude: e.longitude,
    location_accuracy: e.location_accuracy,
    period: e.period,
    trade_network: e.trade_network,
    historical_role: e.historical_role,
    source: e.source,
    rank_modern: null,
    throughput_mteu: null,
  });
});

// Add more to reach 200
const more = [
  { id: 'nantes', name_en: 'Port of Nantes', name_zh: '南特港', country: 'France', latitude: 47.2184, longitude: -1.5536, location_accuracy: 'exact', period: 'Age of Exploration', trade_network: ['Colonial Trade Networks'], historical_role: 'French slave trade and colonial commerce; 18th c.', source: 'French Atlantic trade' },
  { id: 'bordeaux', name_en: 'Port of Bordeaux', name_zh: '波尔多港', country: 'France', latitude: 44.8378, longitude: -0.5792, location_accuracy: 'exact', period: 'Industrial', trade_network: ['Industrial Shipping Networks'], historical_role: 'Wine and colonial trade; Atlantic gateway.', source: 'French maritime trade' },
  { id: 'danzig-medieval', name_en: 'Danzig (Hanseatic)', name_zh: '但泽港', country: 'Poland', latitude: 54.352, longitude: 18.6466, location_accuracy: 'exact', period: 'Medieval', trade_network: ['Hanseatic League'], historical_role: 'Hanseatic grain and timber; Baltic trade.', source: 'Hanseatic League' },
  { id: 'fuzhou-treaty', name_en: 'Fuzhou (Treaty port)', name_zh: '福州港', country: 'China', latitude: 26.0745, longitude: 119.2965, location_accuracy: 'exact', period: 'Industrial', trade_network: ['Colonial Trade Networks', 'Industrial Shipping Networks'], historical_role: 'Treaty port; tea trade and naval yard.', source: 'Treaty of Nanjing; 19th c.' },
  { id: 'ningbo-treaty', name_en: 'Ningbo (Treaty port)', name_zh: '宁波港', country: 'China', latitude: 29.8683, longitude: 121.544, location_accuracy: 'exact', period: 'Industrial', trade_network: ['Colonial Trade Networks', 'Industrial Shipping Networks'], historical_role: 'Treaty port; East China trade.', source: 'Treaty of Nanjing; 19th c.' },
];

more.forEach((e) => {
  if (existingIds.has(e.id)) return;
  existingIds.add(e.id);
  out.push({
    id: e.id,
    name_en: e.name_en,
    name_zh: e.name_zh,
    name_zh_type: 'official',
    country: e.country,
    latitude: e.latitude,
    longitude: e.longitude,
    location_accuracy: e.location_accuracy,
    period: e.period,
    trade_network: e.trade_network,
    historical_role: e.historical_role,
    source: e.source,
    rank_modern: null,
    throughput_mteu: null,
  });
});

fs.writeFileSync(
  path.join(__dirname, '../src/data/ports-world.json'),
  JSON.stringify(out, null, 2),
  'utf8'
);
console.log('Wrote', out.length, 'ports to src/data/ports-world.json');
