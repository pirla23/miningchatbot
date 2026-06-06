// src/services/AlphaVantageProvider.ts

import fetch from 'node-fetch';
import { z } from 'zod';
import { cacheService } from './CacheService';
import { CommodityProvider, ProviderHealth, CatalogEntry, CommodityResponse } from './CommodityProvider';

// Zod schema for Alpha Vantage GLOBAL_QUOTE response (simplified)
const GlobalQuoteSchema = z.object({
  'Global Quote': z.object({
    '01. symbol': z.string(),
    '05. price': z.string(),
    '09. change': z.string(),
    '10. change percent': z.string(),
    '07. latest trading day': z.string(),
  }).strict(),
});

export class AlphaVantageProvider implements CommodityProvider {
  private apiKey: string;
  private baseUrl = 'https://www.alphavantage.co/query';
  private ttlSeconds = 60; // cache TTL for commodity data

  // health counters
  private requestCount = 0;
  private errorCount = 0;
  private cacheHits = 0;
  private cacheMisses = 0;

  constructor() {
    const key = process.env.ALPHA_VANTAGE_API_KEY;
    if (!key) {
      throw new Error('Alpha Vantage API key not set in .env');
    }
    this.apiKey = key;
  }

  async fetchRaw(symbol: string): Promise<any | null> {
    const cacheKey = `alpha:${symbol}`;
    const cached = cacheService.get<any>(cacheKey);
    if (cached) {
      this.cacheHits++;
      console.log(`[AlphaVantageProvider] CACHE HIT for ${symbol}`);
      return cached;
    }
    this.cacheMisses++;
    const url = `${this.baseUrl}?function=GLOBAL_QUOTE&symbol=${encodeURIComponent(symbol)}&apikey=${this.apiKey}`;
    console.log(`[AlphaVantageProvider] Request URL: ${url}`);
    const start = Date.now();
    this.requestCount++;
    try {
      const resp = await fetch(url);
      const latency = Date.now() - start;
      console.log(`[AlphaVantageProvider] Latency ${latency}ms for ${symbol}`);
      if (!resp.ok) {
        this.errorCount++;
        throw new Error(`Alpha Vantage HTTP ${resp.status}`);
      }
      const raw = await resp.json();
      // Store raw for potential future cache of raw payload
      cacheService.set<any>(cacheKey, raw, this.ttlSeconds);
      console.log('[AlphaVantageProvider] Raw response', JSON.stringify(raw));
      return raw;
    } catch (err) {
      this.errorCount++;
      console.error('[AlphaVantageProvider] fetch error', err);
      return null;
    }
  }

  async buildResponse(entry: CatalogEntry, raw: any): Promise<CommodityResponse> {
    const providerSymbol = entry.providerSymbol;
    const providerEndpoint = `${this.baseUrl}?function=GLOBAL_QUOTE&symbol=${encodeURIComponent(providerSymbol)}&apikey=${this.apiKey}`;
    if (!raw) {
      return {
        assetName: entry.assetName,
        source: 'Alpha Vantage',
        providerSymbol,
        providerEndpoint,
        classification: 'UNKNOWN',
        verificationStatus: 'UNSUPPORTED',
        exchange: 'UNKNOWN',
        instrumentType: 'Unknown',
        providerDocUrl: entry.providerDocUrl,
      };
    }
    const parsed = GlobalQuoteSchema.safeParse(raw);
    if (!parsed.success) {
      console.warn('[AlphaVantageProvider] Validation failed', parsed.error.format());
      return {
        assetName: entry.assetName,
        source: 'Alpha Vantage',
        providerSymbol,
        providerEndpoint,
        classification: 'UNKNOWN',
        verificationStatus: 'UNVERIFIED',
        exchange: 'UNKNOWN',
        instrumentType: 'Unknown',
        providerDocUrl: entry.providerDocUrl,
        rawResponse: raw,
      };
    }
    const quote = parsed.data['Global Quote'];
    const priceNum = parseFloat(quote['05. price']);
    const changeNum = parseFloat(quote['09. change']);
    const changePct = quote['10. change percent'];
    const isValidPrice = !isNaN(priceNum) && priceNum > 0;
    const verificationStatus: 'VERIFIED' | 'UNVERIFIED' = isValidPrice ? 'VERIFIED' : 'UNVERIFIED';
    const classification = isValidPrice ? 'COMMODITY_BENCHMARK' : 'UNKNOWN';
    const instrumentType = isValidPrice ? 'PhysicalCommodity' : 'Unknown';
    return {
      assetName: entry.assetName,
      price: isValidPrice ? priceNum : undefined,
      unit: isValidPrice ? 'USD' : undefined,
      currency: isValidPrice ? 'USD' : undefined,
      change: isValidPrice ? changeNum : undefined,
      changePercent: isValidPrice ? changePct : undefined,
      source: 'Alpha Vantage',
      providerSymbol,
      providerEndpoint,
      classification,
      verificationStatus,
      exchange: 'UNKNOWN',
      instrumentType,
      providerDocUrl: entry.providerDocUrl,
      rawResponse: raw,
    };
  }

  health(): ProviderHealth {
    const total = this.cacheHits + this.cacheMisses;
    return {
      status: 'online',
      requestCount: this.requestCount,
      errorCount: this.errorCount,
      cacheHitRate: total ? this.cacheHits / total : undefined,
    };
  }
}
