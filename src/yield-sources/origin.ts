// src/yield-sources/origin.ts
// Origin Protocol ARM stETH vault data
// TVL from contract, APY from DeFiLlama (since Origin doesn't expose ARM APY via public API)

import { unstable_cache } from 'next/cache';

export type Opportunity = {
    protocol: string;
    product: string;
    tvlUsd: number;
    apyPct: number;
    url: string;
  };

  export type YieldsResponse = {
    updatedAt: string; // ISO string
    opportunities: Opportunity[];
  };

  // DeFiLlama pool type
  type LlamaPool = {
    pool: string;
    chain: string;
    project: string;
    symbol: string;
    tvlUsd: number;
    apy?: number;
    apyBase?: number;
    apyReward?: number;
  };

  // ARM vault contract address
  const ARM_VAULT_ADDRESS = "0x85B78AcA6Deae198fBF201c82DAF6Ca21942acc6";

  function log(message: string, data?: unknown): void {
    console.log(`[${new Date().toISOString()}] [Origin] ${message}`, data ?? "");
  }

  function logError(message: string, error?: unknown): void {
    console.error(`[${new Date().toISOString()}] [Origin] ${message}`, error ?? "");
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
      if (!res.ok) throw new Error(`Origin fetch failed ${res.status} for ${url}`);
      return (await res.json()) as T;
    } finally {
      clearTimeout(timer);
    }
  }

  function asPct(x: number | undefined): number {
    if (x == null || !Number.isFinite(x)) return 0;
    // If value is <= 1.5, it's likely a decimal (0.019 = 1.9%), so multiply by 100
    // If value is > 1.5, it's already a percentage (1.83 = 1.83%), return as-is
    return x <= 1.5 ? x * 100 : x;
  }

  // Fetch ETH price from CoinGecko
  async function getEthPrice(): Promise<number> {
    try {
      const response = await fetchJson<{ ethereum: { usd: number } }>(
        "https://api.coingecko.com/api/v3/simple/price?ids=ethereum&vs_currencies=usd"
      );
      return response.ethereum.usd;
    } catch {
      return 3400; // Fallback price
    }
  }

  // Fetch totalAssets from ARM contract
  async function getTotalAssetsFromContract(): Promise<number> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10_000);
    try {
      const response = await fetch("https://eth.llamarpc.com", {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          method: "eth_call",
          params: [
            {
              to: ARM_VAULT_ADDRESS,
              data: "0x01e1d114", // totalAssets() function signature
            },
            "latest",
          ],
          id: 1,
        }),
      });

      const data = await response.json();
      if (data.result) {
        const totalAssetsWei = BigInt(data.result);
        const totalAssetsETH = Number(totalAssetsWei) / 1e18;
        return totalAssetsETH;
      }
      return 0;
    } catch (error) {
      logError("Error fetching totalAssets from contract", error);
      return 0;
    } finally {
      clearTimeout(timer);
    }
  }

  // Cache the slow contract + price calls independently (5-minute TTL)
  const fetchARMContractAndPrice = unstable_cache(
    async (): Promise<{ totalAssetsETH: number; ethPrice: number }> => {
      const [totalAssetsETH, ethPrice] = await Promise.all([
        getTotalAssetsFromContract(),
        getEthPrice(),
      ]);
      return { totalAssetsETH, ethPrice };
    },
    ['origin-arm-tvl'],
    { revalidate: 300, tags: ['yields'] }
  );

  // Extract ARM APY from pre-fetched DeFiLlama pools (no extra fetch needed)
  function getAPYFromPools(pools: LlamaPool[]): number {
    const armPool = pools.find((p) => {
      const project = (p.project ?? "").toLowerCase();
      const chain = (p.chain ?? "").toLowerCase();
      const symbol = (p.symbol ?? "").toLowerCase();
      return (
        project.includes("origin") &&
        project.includes("arm") &&
        chain === "ethereum" &&
        (symbol.includes("weth") || symbol.includes("steth"))
      );
    });

    if (armPool) {
      return (armPool.apy ?? armPool.apyBase ?? 0) + (armPool.apyReward ?? 0);
    }
    return 0;
  }

  // Main function to get Origin ARM data
  // Accepts pre-fetched llamaPools to avoid a duplicate DeFiLlama request
  async function fetchOriginARMData(llamaPools: LlamaPool[]): Promise<Opportunity | null> {
    try {
      const { totalAssetsETH, ethPrice } = await fetchARMContractAndPrice();
      const tvlUsd = totalAssetsETH * ethPrice;
      const apy = getAPYFromPools(llamaPools);

      log("ARM data fetched", {
        totalAssetsETH: totalAssetsETH.toFixed(2),
        ethPrice: ethPrice.toFixed(2),
        tvlUsd: tvlUsd.toFixed(2),
        apyPct: asPct(apy).toFixed(2) + "%",
      });

      if (tvlUsd === 0) {
        return null;
      }

      return {
        protocol: "Origin Protocol",
        product: "ARM WETH-stETH",
        tvlUsd: tvlUsd,
        apyPct: asPct(apy),
        url: "https://app.originprotocol.com/#/arm/1:ARM-WETH-stETH",
      };
    } catch (error) {
      logError("ARM fetch error", error);
      return null;
    }
  }

  // Accepts pre-fetched llamaPools from yields.ts to avoid a duplicate DeFiLlama request.
  // Falls back to an empty pools array if not provided.
  export async function getOriginYields(llamaPools: LlamaPool[] = []): Promise<YieldsResponse> {
    const opportunities: Opportunity[] = [];

    const armData = await fetchOriginARMData(llamaPools);
    if (armData && armData.tvlUsd > 0) {
      opportunities.push(armData);
    }

    return {
      updatedAt: new Date().toISOString(),
      opportunities,
    };
  }
