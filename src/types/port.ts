/** Port historical period classification */
export type PortPeriod =
  | "Ancient"
  | "Medieval"
  | "Age of Exploration"
  | "Industrial"
  | "Modern Container Era";

/** Chinese name type: official translation or transliteration */
export type NameZhType = "official" | "transliteration";

/** Location accuracy for coordinates */
export type LocationAccuracy = "exact" | "approximate" | "estimated";

/** Historical maritime trade network */
export type TradeNetwork =
  | "Mediterranean Trade"
  | "Phoenician Trade Network"
  | "Roman Maritime Trade"
  | "Indian Ocean Trade"
  | "Maritime Silk Road"
  | "Hanseatic League"
  | "Age of Exploration Routes"
  | "Colonial Trade Networks"
  | "Industrial Shipping Networks"
  | "Modern Container Shipping";

export interface Port {
  id: string;
  name_en: string;
  name_zh: string;
  name_zh_type: NameZhType;
  country: string;
  latitude: number;
  longitude: number;
  location_accuracy: LocationAccuracy;
  /** Single period or array if port spans multiple periods */
  period: PortPeriod | PortPeriod[];
  trade_network: TradeNetwork[];
  historical_role: string;
  source: string;
  /** Container port rank by TEU (null if not applicable) */
  rank_modern?: number | null;
  /** Throughput in million TEU (null if not applicable) */
  throughput_mteu?: number | null;
}

/** 港口图片元数据（如 Wikimedia Commons 署名） */
export interface PortImageMeta {
  imageUrl: string;
  source?: string;
  author?: string;
  license?: string;
  sourceUrl?: string;
}

/** Route period (same as port period for filtering) */
export type RoutePeriod = PortPeriod;

export interface Route {
  id: number;
  from_port: string;
  to_port: string;
  period: RoutePeriod;
  type: string;
  /** 可选途经点 [lat, lng][]，沿真实水道（如苏伊士），避免航线横跨大陆 */
  waypoints?: [number, number][];
}
