// src/yield-sources/kelpgain.ts
// Kelp Gain vault data for hgETH and agETH on Ethereum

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
  
  // Note: Kernel DAO does not currently expose a public API for Gain vault data.
  // These values are hardcoded and should be updated periodically to reflect current market data.
  // Last manually updated: 2025-01-01 — verify figures at https://kerneldao.com/kelp/gain before updating.

  const HARDCODED_VAULTS = [
    {
      product: "hgETH",
      name: "High Gain Vault",
      tvlUsd: 54_000_000,
      apyPct: 6,
      url: "https://kerneldao.com/kelp/gain/growth-vault/",
    },
    {
      product: "agETH",
      name: "Airdrop Gain Vault",
      tvlUsd: 40_600_000,
      apyPct: 8.85,
      url: "https://kerneldao.com/kelp/gain/airdrop-gain/",
    },
  ];
  
  export async function getKelpGainYields(): Promise<YieldsResponse> {
    const opportunities: Opportunity[] = HARDCODED_VAULTS.map((vault) => ({
      protocol: "Kelp Gain",
      product: vault.product,
      tvlUsd: vault.tvlUsd,
      apyPct: vault.apyPct,
      url: vault.url,
    }));
  
    return {
      updatedAt: new Date().toISOString(),
      opportunities,
    };
  }