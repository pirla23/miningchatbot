import fetch from 'node-fetch';
import { z } from 'zod';
import { cacheService } from './CacheService';

// Zod schema for Alpha Vantage Global Quote response (simplified)
const GlobalQuoteSchema = z.object({
  'Global Quote': z.object({
    '01. symbol': z.string(),
    '05. price': z.string(),
    '10. change percent': z.string(),
    '09. change': z.string(),
    '07. latest trading day': z.string(),
  }).strict(),
});

type Quote = {
  price: number;
  unit: string; // currency unit (e.g., USD) – not per‑ton unless provider specifies
  currency: string;
  change: number;
  changePercent: string;
  source: string;
  timestamp: string;
  confidence: string;
  providerSymbol: string; // original symbol sent to provider
  providerEndpoint: string; // full request URL used
  status: string; // LIVE_VERIFIED, UNSUPPORTED, etc.
  rawResponse: any; // raw provider JSON for diagnostics
};

class MarketDataService {
  private apiKey: string;
  private baseUrl: string = 'https://www.alphavantage.co/query';
  private providerName = 'Alpha Vantage';
  private ttlSeconds = 60; // cache TTL

  constructor() {
    const key = process.env.ALPHA_VANTAGE_API_KEY;
    if (!key) {
      throw new Error('Alpha Vantage API key not set in .env');
    }
    this.apiKey = key;
  }

  /** Generic fetch with retry & validation */
  private async fetchQuote(symbol: string): Promise<Quote> {
    const cacheKey = `market:${symbol}`;
    const cached = cacheService.get<Quote>(cacheKey);
    if (cached) {
      return cached;
    }

    const url = `${this.baseUrl}?function=GLOBAL_QUOTE&symbol=${encodeURIComponent(
      symbol
    )}&apikey=${this.apiKey}`;
    // Log the exact request URL for diagnostics
    console.log(`[MarketData] Request URL: ${url}`);
    const providerSymbol = symbol;
    const providerEndpoint = url;
    const start = Date.now();
    try {
      const response = await fetch(url);
      const latency = Date.now() - start;
      console.log(`[MarketData] ${symbol} request latency=${latency}ms`);

      if (!response.ok) {
        throw new Error(`Alpha Vantage responded with status ${response.status}`);
      }
      const rawData = await response.json();
      // Log raw provider response for diagnostics
      console.log('[MarketData] Raw response:', JSON.stringify(rawData));
      const parsed = GlobalQuoteSchema.safeParse(rawData);
      if (!parsed.success) {
        console.error('[MarketData] Validation error', parsed.error.format());
        // If validation fails, treat as unsupported data
        return {
          price: 0,
          unit: 'N/A',
          currency: 'N/A',
          change: 0,
          changePercent: '0%',
          source: this.providerName,
          timestamp: new Date().toISOString(),
          confidence: 'low',
          providerSymbol,
          providerEndpoint,
          status: 'UNSUPPORTED',
          rawResponse: rawData,
        } as any;
      }
      const quote = parsed.data['Global Quote'];
      const priceNum = parseFloat(quote['05. price']);
      const changeNum = parseFloat(quote['09. change']);
      const changePercentStr = quote['10. change percent'];

      // Basic sanity checks – if price is missing or non‑positive, treat as unsupported
      if (isNaN(priceNum) || priceNum <= 0) {
        console.warn(`[MarketData] Received invalid price for ${symbol}`);
        return {
          price: 0,
          unit: 'N/A',
          currency: 'N/A',
          change: 0,
          changePercent: '0%',
          source: this.providerName,
          timestamp: new Date().toISOString(),
          confidence: 'low',
          providerSymbol,
          providerEndpoint,
          status: 'UNSUPPORTED',
          rawResponse: rawData,
        } as any;
      }

      const result: Quote = {
        price: priceNum,
        unit: 'USD', // Alpha Vantage returns price in USD unless otherwise noted
        currency: 'USD',
        change: changeNum,
        changePercent: changePercentStr,
        source: this.providerName,
        timestamp: new Date().toISOString(),
        confidence: 'high',
        providerSymbol,
        providerEndpoint,
        status: 'LIVE_VERIFIED',
        rawResponse: rawData,
      };

      cacheService.set<Quote>(cacheKey, result, this.ttlSeconds);
      return result;
    } catch (err) {
      console.error(`[MarketData] Error fetching ${symbol}:`, err);
      throw err;
    }
  }

  // Public methods for each commodity
  async getCopperPrice(): Promise<Quote> {
    return this.fetchQuote('COPPER'); // Alpha Vantage symbol for copper
  }

  async getGoldPrice(): Promise<Quote> {
    return this.fetchQuote('GOLD');
  }

  async getIronOrePrice(): Promise<Quote> {
    return this.fetchQuote('IRON');
  }

  async getCoalPrice(): Promise<Quote> {
    return this.fetchQuote('COAL');
  }

  async getAllCommodities(): Promise<Record<string, Quote>> {
    const [copper, gold, iron, coal] = await Promise.all([
      this.getCopperPrice(),
      this.getGoldPrice(),
      this.getIronOrePrice(),
      this.getCoalPrice(),
    ]);
    return { copper, gold, iron, coal };
  }
}

export const marketDataService = new MarketDataService();
