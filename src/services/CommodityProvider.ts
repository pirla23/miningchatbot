// src/services/CommodityProvider.ts

export interface ProviderHealth {
  status: 'online' | 'offline';
  latencyMs?: number;
  requestCount: number;
  errorCount: number;
  cacheHitRate?: number; // 0‑1 fraction
}

export interface CommodityProvider {
  /** Fetch raw response for a given symbol */
  fetchRaw(symbol: string): Promise<any | null>;

  /** Convert raw data into a typed commodity response */
  buildResponse(entry: CatalogEntry, raw: any): Promise<CommodityResponse>;

  /** Health diagnostics */
  health(): ProviderHealth;
}

// Catalog entry used for validation and metadata
export interface CatalogEntry {
  assetName: string;
  providerSymbol: string;
  expectedCategory: 'PhysicalCommodity' | 'FuturesContract' | 'ETF' | 'MiningCompanyStock' | 'SyntheticInstrument' | 'Unknown';
  providerDocUrl: string;
}

// Full response sent to front‑end
export interface CommodityResponse {
  assetName: string;
  price?: number;
  unit?: string; // e.g., USD, USD/Ton – provider may define
  currency?: string;
  change?: number;
  changePercent?: string;
  source: string;
  providerSymbol: string;
  providerEndpoint: string;
  classification: 'COMMODITY_BENCHMARK' | 'ETF' | 'EQUITY' | 'UNKNOWN';
  verificationStatus: 'VERIFIED' | 'UNVERIFIED' | 'UNSUPPORTED';
  exchange: string; // default UNKNOWN
  instrumentType: 'PhysicalCommodity' | 'FuturesContract' | 'ETF' | 'MiningCompanyStock' | 'SyntheticInstrument' | 'Unknown';
  providerDocUrl: string;
  rawResponse?: any;
}
