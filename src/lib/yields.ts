// src/lib/yields.ts
import { unstable_cache } from 'next/cache';
import { getPendleYields } from "@/yield-sources/pendle";
import { getStakeDAOYields } from "@/yield-sources/stakeDAO";
import { getOriginYields } from "@/yield-sources/origin";
import { getKelpGainYields } from "@/yield-sources/kelpgain";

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

type LlamaPool = {
  pool: string;
  chain: string;
  project: string;
  symbol: string;
  tvlUsd: number;
  apy?: number;
};

function logError(source: string, message: string, error?: unknown): void {
  console.error(`[${new Date().toISOString()}] [${source}] ${message}`, error ?? "");
}

async function fetchJson<T>(url: string, opts?: RequestInit, timeoutMs = 10_000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal, ...opts });
    if (!res.ok) throw new Error(`Fetch failed ${res.status} for ${url}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

function pickBestPool(
  pools: LlamaPool[],
  opts: { project: string; chain?: string; symbolIncludes: string[] }
): LlamaPool | null {
  const chain = (opts.chain ?? "Ethereum").toLowerCase();

  const candidates = pools.filter((p) =>
    (p.project ?? "").toLowerCase() === opts.project.toLowerCase() &&
    (p.chain ?? "").toLowerCase() === chain &&
    opts.symbolIncludes.every((s) => (p.symbol ?? "").toLowerCase().includes(s.toLowerCase())) &&
    typeof p.tvlUsd === "number" && Number.isFinite(p.tvlUsd) && p.tvlUsd > 0 &&
    typeof p.apy === "number" && Number.isFinite(p.apy)
  );

  if (candidates.length === 0) return null;

  candidates.sort((a, b) => (b.tvlUsd ?? 0) - (a.tvlUsd ?? 0));
  return candidates[0];
}

// Core function without caching
async function fetchYieldsInternal(): Promise<YieldsResponse> {
  const updatedAt = new Date().toISOString();
  const opportunities: Opportunity[] = [];

  try {
    // Fetch DeFiLlama alongside other independent sources in parallel.
    // The result is then forwarded to getOriginYields so it doesn't make a second identical request.
    const [llamaResult, pendleResult, stakeDaoResult, kelpGainResult] = await Promise.allSettled([
      fetchJson<{ data: LlamaPool[] }>("https://yields.llama.fi/pools", { cache: "no-store" }),
      getPendleYields(),
      getStakeDAOYields(),
      getKelpGainYields(),
    ]);

    const llamaPools = llamaResult.status === "fulfilled" ? (llamaResult.value.data ?? []) : [];
    const [originResult] = await Promise.allSettled([getOriginYields(llamaPools)]);

    if (llamaResult.status === "fulfilled") {
      const lido = pickBestPool(llamaPools, {
        project: "lido",
        chain: "Ethereum",
        symbolIncludes: ["steth"],
      });

      const rocketPool = pickBestPool(llamaPools, {
        project: "rocket-pool",
        chain: "Ethereum",
        symbolIncludes: ["reth"],
      });

      if (lido) {
        opportunities.push({
          protocol: "Lido",
          product: "stETH",
          tvlUsd: lido.tvlUsd,
          apyPct: lido.apy ?? 0,
          url: "https://lido.fi",
        });
      }

      if (rocketPool) {
        opportunities.push({
          protocol: "Rocket Pool",
          product: "rETH",
          tvlUsd: rocketPool.tvlUsd,
          apyPct: rocketPool.apy ?? 0,
          url: "https://rocketpool.net",
        });
      }

      const binanceEth = pickBestPool(llamaPools, {
        project: "binance-staked-eth",
        chain: "Ethereum",
        symbolIncludes: ["wbeth"],
      });

      const aaveEth = pickBestPool(llamaPools, {
        project: "aave-v3",
        chain: "Ethereum",
        symbolIncludes: ["weth"],
      });

      const compoundEth = pickBestPool(llamaPools, {
        project: "compound-v3",
        chain: "Ethereum",
        symbolIncludes: ["eth"],
      }) || pickBestPool(llamaPools, {
        project: "compound-finance",
        chain: "Ethereum",
        symbolIncludes: ["eth"],
      });

      const fraxEth = pickBestPool(llamaPools, {
        project: "frax-ether",
        chain: "Ethereum",
        symbolIncludes: ["sfrxeth"],
      }) || pickBestPool(llamaPools, {
        project: "frax",
        chain: "Ethereum",
        symbolIncludes: ["sfrxeth"],
      });

      const stakeWise = pickBestPool(llamaPools, {
        project: "stakewise",
        chain: "Ethereum",
        symbolIncludes: ["oseth"],
      }) || pickBestPool(llamaPools, {
        project: "stakewise",
        chain: "Ethereum",
        symbolIncludes: ["seth"],
      });

      const meth = pickBestPool(llamaPools, {
        project: "mantle-staked-eth",
        chain: "Ethereum",
        symbolIncludes: ["meth"],
      }) || pickBestPool(llamaPools, {
        project: "mantle-lsd",
        chain: "Ethereum",
        symbolIncludes: ["meth"],
      });

      if (binanceEth) {
        opportunities.push({
          protocol: "Binance",
          product: "wBETH",
          tvlUsd: binanceEth.tvlUsd,
          apyPct: binanceEth.apy ?? 0,
          url: "https://www.binance.com/en/eth2",
        });
      }

      if (aaveEth) {
        opportunities.push({
          protocol: "Aave v3",
          product: "WETH Lending",
          tvlUsd: aaveEth.tvlUsd,
          apyPct: aaveEth.apy ?? 0,
          url: "https://app.aave.com",
        });
      }

      if (fraxEth) {
        opportunities.push({
          protocol: "Frax",
          product: "sfrxETH",
          tvlUsd: fraxEth.tvlUsd,
          apyPct: fraxEth.apy ?? 0,
          url: "https://app.frax.finance/frxeth/mint",
        });
      }

      if (meth) {
        opportunities.push({
          protocol: "Mantle",
          product: "mETH",
          tvlUsd: meth.tvlUsd,
          apyPct: meth.apy ?? 0,
          url: "https://meth.mantle.xyz",
        });
      }

      const gearboxEth = pickBestPool(llamaPools, {
        project: "gearbox",
        chain: "Ethereum",
        symbolIncludes: ["weth"],
      });

      if (gearboxEth) {
        opportunities.push({
          protocol: "Gearbox",
          product: "WETH Passive Lending",
          tvlUsd: gearboxEth.tvlUsd,
          apyPct: gearboxEth.apy ?? 0,
          url: "https://app.gearbox.fi",
        });
      }
    } else {
      logError("DeFiLlama", "fetch failed", llamaResult.reason);
    }

    if (pendleResult.status === "fulfilled") {
      opportunities.push(...pendleResult.value.opportunities);
    } else {
      logError("Pendle", "fetch failed", pendleResult.reason);
    }

    if (stakeDaoResult.status === "fulfilled") {
      opportunities.push(...stakeDaoResult.value.opportunities);
    } else {
      logError("StakeDAO", "fetch failed", stakeDaoResult.reason);
    }

    if (originResult.status === "fulfilled") {
      opportunities.push(...originResult.value.opportunities);
    } else {
      logError("Origin", "fetch failed", originResult.reason);
    }

    if (kelpGainResult.status === "fulfilled") {
      opportunities.push(...kelpGainResult.value.opportunities);
    } else {
      logError("KelpGain", "fetch failed", kelpGainResult.reason);
    }

  } catch (error) {
    logError("yields", "unexpected error in fetchYieldsInternal", error);
  }

  if (opportunities.length === 0) {
    opportunities.push(
      { protocol: "Lido", product: "stETH", tvlUsd: 0, apyPct: 0, url: "https://lido.fi" },
      { protocol: "Rocket Pool", product: "rETH", tvlUsd: 0, apyPct: 0, url: "https://rocketpool.net" },
    );
  }

  return { updatedAt, opportunities };
}

// Cached version - revalidate every 5 minutes
export const getYields = unstable_cache(
  fetchYieldsInternal,
  ['eth-yields-data'], // cache key
  {
    revalidate: 300, // 5 minutes
    tags: ['yields']
  }
);