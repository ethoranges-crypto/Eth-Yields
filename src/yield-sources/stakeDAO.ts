// src/yield-sources/stakeDAO.ts
// StakeDAO Curve strategies v2 (Ethereum mainnet)

import { unstable_cache } from 'next/cache';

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

  type StakeDAOStrategy = {
    name: string;
    // strategy.tvl = StakeDAO-deposited portion only; gauge.totalSupplyUsd = full gauge TVL
    tvl?: number;
    gauge?: {
      totalSupplyUsd?: string | number;
    };
    apr?: {
      current?: {
        total?: number;
      };
    };
    // tradingApy + sum(rewards[*].apr at max CRV boost) = total max APY shown on StakeDAO UI
    tradingApy?: number;
    rewards?: Array<{
      apr?: number;
      token?: { symbol?: string };
    }>;
    minApr?: number;
    maxApr?: number;
    address?: string;
  };

  // StakeDAO API endpoint - fetching from GitHub
  const STAKEDAO_API = "https://raw.githubusercontent.com/stake-dao/api/refs/heads/main/api/strategies/v2/curve/1.json";

  // Target StakeDAO Curve pools with their vault addresses
  const TARGET_POOLS = new Map([
    ["ETH+/WETH", "1-0x7d3dB01a4AC4aa27534d2951e58d59992686EA5C"],
    ["msETH/WETH", "1-0x7053FA875C478045124CE3Ef740a189b6037DF91"],
    ["alETH/WETH", "1-0xa5Ff611a09c4759D304276B770D8B9e1916032e7"],
    ["msETH/OETH", "1-0xCAa77dA5F349034b0d80Ba7E28A0e77B2C5d701b"],
    ["alETH/frxETH", "1-0xb97AA2c3fed9e2cd1805a6A97546884d362dff33"],
    ["dgnETH/ETH+", "1-0x3F5882a0cd3F2f2436f0e46D13f6ab7286f8ad0e"]
  ]);

  function log(message: string, data?: unknown): void {
    console.log(`[${new Date().toISOString()}] [StakeDAO] ${message}`, data ?? "");
  }

  function logError(message: string, error?: unknown): void {
    console.error(`[${new Date().toISOString()}] [StakeDAO] ${message}`, error ?? "");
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
      if (!res.ok) throw new Error(`StakeDAO fetch failed ${res.status} for ${url}`);
      return (await res.json()) as T;
    } finally {
      clearTimeout(timer);
    }
  }

  function strategyTvlUsd(strategy: StakeDAOStrategy): number {
    // gauge.totalSupplyUsd is the full gauge TVL (all depositors) — matches what StakeDAO shows.
    // strategy.tvl is only the StakeDAO-deposited portion and understates the true TVL.
    const gaugeUsd = strategy.gauge?.totalSupplyUsd;
    const parsed = typeof gaugeUsd === "string" ? parseFloat(gaugeUsd) : gaugeUsd;
    if (typeof parsed === "number" && Number.isFinite(parsed) && parsed > 0) return parsed;
    // Fall back to strategy.tvl if gauge data is missing
    const tvl = strategy.tvl;
    return typeof tvl === "number" && Number.isFinite(tvl) ? tvl : 0;
  }

  function strategyAprPct(strategy: StakeDAOStrategy): number {
    // Sum all active reward APRs (at max CRV boost) plus trading fees — this is the maximum
    // total APY shown on the StakeDAO UI. apr.current.total reflects only the current
    // (often sub-optimal) boost level and understates the displayed APY.
    const tradingApy = strategy.tradingApy ?? 0;
    const rewardsApr = (strategy.rewards ?? []).reduce((sum, r) => {
      const apr = r.apr;
      return sum + (typeof apr === "number" && Number.isFinite(apr) ? apr : 0);
    }, 0);
    const total = rewardsApr + tradingApy;
    if (total > 0) return total;
    // Fall back to current.total → minApr if rewards array is absent
    const fallback = strategy.apr?.current?.total ?? strategy.minApr;
    return typeof fallback === "number" && Number.isFinite(fallback) ? fallback : 0;
  }

  function isValidStakeDAOStrategy(strategy: StakeDAOStrategy): boolean {
    if (!strategy.name) return false;
    if (!TARGET_POOLS.has(strategy.name.trim())) return false;
    if (strategyTvlUsd(strategy) <= 0) return false;
    return true;
  }

  const fetchStakeDAOInternal = unstable_cache(
    async (): Promise<YieldsResponse> => {
      const strategies = await fetchJson<StakeDAOStrategy[]>(STAKEDAO_API);

      log(`Fetched ${strategies.length} total strategies`);

      // Single-pass: filter invalid strategies and deduplicate by highest TVL simultaneously
      const strategyMap = new Map<string, StakeDAOStrategy>();
      for (const strategy of strategies) {
        if (!isValidStakeDAOStrategy(strategy)) continue;
        const name = strategy.name.trim();
        const existing = strategyMap.get(name);
        if (!existing || strategyTvlUsd(strategy) > strategyTvlUsd(existing)) {
          strategyMap.set(name, strategy);
        }
      }

      log(`${strategyMap.size} strategies after filter and dedup`);

      const opportunities: Opportunity[] = Array.from(strategyMap.values())
        .map((strategy) => {
          const product = strategy.name;
          const vaultId = TARGET_POOLS.get(product);
          const url = vaultId
            ? `https://www.stakedao.org/strategy?protocol=curve&vault=${vaultId}`
            : "https://www.stakedao.org";

          return {
            protocol: "StakeDAO",
            product,
            tvlUsd: strategyTvlUsd(strategy),
            apyPct: strategyAprPct(strategy),
            url,
          };
        })
        .sort((a, b) => b.tvlUsd - a.tvlUsd);

      log(`${opportunities.length} opportunities found`);

      return {
        updatedAt: new Date().toISOString(),
        opportunities,
      };
    },
    ['stakedao-yields-data'],
    { revalidate: 300, tags: ['yields'] }
  );

  export async function getStakeDAOYields(): Promise<YieldsResponse> {
    try {
      return await fetchStakeDAOInternal();
    } catch (error) {
      logError("fetch error", error);
      return {
        updatedAt: new Date().toISOString(),
        opportunities: [],
      };
    }
  }
