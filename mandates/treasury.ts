import { mandate } from "@zodiaceco/sdk";

export const treasury = mandate({
  workspace: "Default workspace",
  label: "Treasury",
  chain: 1, // Ethereum
  // Transactions worth at least this much (in USD) are screened.
  screeningThreshold: 10_000,
  // The vaults this mandate governs: replace with your vault's address, or
  // its label once `npm run pull` knows it.
  vaults: ["0x0000000000000000000000000000000000000001"],
  sleeves: {
    liquidity: {
      label: "Liquidity",
      classes: {
        stables: { label: "Stablecoins", planPercent: 60 },
      },
    },
    growth: {
      label: "Growth",
      classes: {
        majors: { label: "Majors", planPercent: 40 },
      },
    },
  },
  counterparties: {
    circle: { label: "Circle" },
  },
  assets: [
    {
      address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
      label: "USDC",
      class: "stables",
      counterparty: "circle",
    },
    {
      address: "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2",
      label: "WETH",
      class: "majors",
    },
  ],
});
