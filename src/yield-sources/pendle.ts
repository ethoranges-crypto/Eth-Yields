// src/yield-sources/pendle.ts
// Pendle PT market data (Ethereum mainnet) - OPTIMIZED VERSION

export type Opportunity = {
  protocol: string;
  product: string;
  tvlUsd: number;
  apyPct: number;
  url: string;
};

export type YieldsResponse = {
  updatedAt: string;
  opportunities: Opportunity[];
};

type PendleMarket = {
  chainId: number;
  address: string;
  expiry?: string | null;
  simpleSymbol?: string;
  simpleName?: string;
  liquidity?: { usd?: number };
  impliedApy?: number;
  sy?: { proSymbol?: string; simpleSymbol?: string };
  pt?: { symbol?: string };
};

const PENDLE_CORE_BASE = "https://api-v2.pendle.finance/core";

// CACHE: Store results for 5 minutes to avoid repeated API calls
let pendleCache: { data: YieldsResponse; timestamp: number } | null = null;
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes in milliseconds

function log(message: string, data?: unknown): void {
  console.log(`[${new Date().toISOString()}] [Pendle] ${message}`, data ?? "");
}

async function fetchJson<T>(url: string, opts?: RequestInit, timeoutMs = 10_000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      ...opts,
      headers: { accept: "application/json", ...(opts?.headers ?? {}) },
    });
    if (!res.ok) throw new Error(`Pendle fetch failed ${res.status} for ${url}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

function asPct(x: number | undefined): number {
  if (x == null || !Number.isFinite(x)) return 0;
  return x <= 1.5 ? x * 100 : x;
}

function expiryDate(iso?: string | null): string | undefined {
  if (!iso) return undefined;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return undefined;
  return d.toISOString().slice(0, 10);
}

function isExpired(expiry?: string | null): boolean {
  if (!expiry) return false;
  const expiryDate = new Date(expiry);
  const now = new Date();
  return expiryDate < now;
}

// OPTIMIZED: Fetch in parallel and filter early
async function fetchAllMainnetMarkets(): Promise<PendleMarket[]> {
  const limit = 100;
  const maxPages = 3; // Reduced from 5 to 4 since page 5 is empty
  
  log(`Fetching first ${maxPages} pages of Pendle markets in parallel`);
  
  // Fetch multiple pages at once (MUCH FASTER!)
  const pagePromises = Array.from({ length: maxPages }, (_, i) => {
    const skip = i * limit;
    // Simple URL without order_by - API doesn't support it
    const url = `${PENDLE_CORE_BASE}/v1/1/markets?limit=${limit}&skip=${skip}`;
    return fetchJson<any>(url).catch(err => {
      // Silently handle errors - just return empty results
      return { results: [] };
    });
  });
  
  const results = await Promise.all(pagePromises);
  
  // Get all markets first
  const allRawMarkets = results.flatMap(data => data.results ?? []);
  log(`Fetched ${allRawMarkets.length} total markets`);
  
  // Filter for ETH markets with meaningful TVL
  const allMarkets = allRawMarkets.filter(m => {
    // Must be on Ethereum mainnet
    if (m.chainId !== 1) return false;
    
    // Must contain "ETH" in the symbol
    const label = (m.simpleSymbol ?? m.sy?.proSymbol ?? m.sy?.simpleSymbol ?? "").toLowerCase();
    if (!label.includes("eth")) return false;
    
    // Must not be expired
    if (isExpired(m.expiry)) return false;
    
    // Must have at least $10k TVL (filters out tiny/dead markets)
    const tvl = m.liquidity?.usd ?? 0;
    return tvl > 10_000;
  });
  
  log(`${allMarkets.length} active ETH markets with TVL > $10k`);
  
  // Sort by TVL descending since API doesn't do it for us
  allMarkets.sort((a, b) => {
    const tvlA = a.liquidity?.usd ?? 0;
    const tvlB = b.liquidity?.usd ?? 0;
    return tvlB - tvlA;
  });
  
  return allMarkets;
}

function marketUnderlyingLabel(m: PendleMarket): string | undefined {
  return m.simpleSymbol ?? m.sy?.proSymbol ?? m.sy?.simpleSymbol;
}

function marketTvlUsd(m: PendleMarket): number {
  const tvl = m.liquidity?.usd;
  return typeof tvl === "number" && Number.isFinite(tvl) ? tvl : 0;
}

export async function getPendleYields(chainId: number = 1): Promise<YieldsResponse> {
  // CHECK CACHE FIRST - if we called this recently, return cached data
  if (pendleCache && Date.now() - pendleCache.timestamp < CACHE_TTL) {
    log("Returning cached data (no API call needed)");
    return pendleCache.data;
  }

  log("Fetching fresh data");

  // Fetch markets (now much faster with parallel fetch + filtering)
  const markets = await fetchAllMainnetMarkets();

  const opportunities: Opportunity[] = markets
    .map((m) => {
      const label = marketUnderlyingLabel(m) ?? "Unknown";
      const exp = expiryDate(m.expiry);
      const product = `Pendle PT ${label}${exp ? ` (exp ${exp})` : ""}`;

      const url = `https://app.pendle.finance/trade/markets/${m.address}?chain=ethereum&view=pt`;

      return {
        protocol: "Pendle",
        product,
        tvlUsd: marketTvlUsd(m),
        apyPct: asPct(m.impliedApy),
        url,
      };
    })
    .sort((a, b) => b.tvlUsd - a.tvlUsd);

  const result = {
    updatedAt: new Date().toISOString(),
    opportunities,
  };

  // Store in cache for next time
  pendleCache = { data: result, timestamp: Date.now() };
  
  log(`Returning ${opportunities.length} opportunities`);

  return result;
}