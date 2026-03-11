declare module 'leaflet.markercluster' {
  import type { LayerGroup } from 'leaflet';
  const MarkerClusterGroup: new (options?: object) => LayerGroup;
  export default MarkerClusterGroup;
}
