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
  // These values are based on current market data and should be updated periodically.
  
  const HARDCODED_VAULTS = [
    {
      product: "hgETH",
      name: "High Gain Vault",
      tvlUsd: 58_000_000, // $58M
      apyPct: 9.6, // 9.6%
      url: "https://kerneldao.com/kelp/gain/growth-vault/",
    },
    {
      product: "agETH",
      name: "Airdrop Gain Vault",
      tvlUsd: 42_600_000, // $42.6M
      apyPct: 7.22, // 7.22%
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