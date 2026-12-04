# Zodiac mandates

How your organisation's vaults are meant to be invested, as code.

## What's a mandate?

A **mandate** says how the vaults of a workspace are meant to be invested: the **sleeves** it is split into, the **classes** of assets each sleeve holds and the share each class is planned to take, and the **assets** (tokens) that belong to each class. Zodiac uses it to screen transactions and to show how the vaults' holdings compare with the plan.

You write mandates in TypeScript, version them in git and review changes in pull requests. Every version Zodiac stores records the repository and commit it was pushed from.

## Getting started

This project starts with one example on Ethereum: a mandate for a single vault, with a liquidity and a growth sleeve.

1. `npm install`.
2. `npm run init`. This opens a browser to authorize this directory and mint a Zodiac API key, which it writes to `.env`. Pick an **organization** key: pushing mandates needs one.
   > `.env` is in `.gitignore`. Don't commit your API key.
3. `npm run pull`. This fetches your org's workspaces and vaults and generates types for them, so `workspace` and `vaults` autocomplete.
4. Edit `mandates/treasury.ts` to describe your mandate. Start with the placeholder vault address.
5. `npm run push`. This sends the mandates to Zodiac and opens the ones that changed for review.

To check an edit without pushing, run `npm run check`. It type-checks the project and prints what would be pushed (`zodiac mandate push --dry-run`). It needs no API key; with one, Zodiac also checks the mandates without storing anything.

Using pnpm, yarn or Bun? Run the same scripts with `pnpm`, `yarn` or `bun run` in place of `npm run`.

## Project layout

```
.
├── mandates/
│   ├── index.ts        # entrypoint: every named export is pushed
│   └── treasury.ts     # one file per mandate
├── zodiac.config.ts    # marks the project root
├── .zodiac/            # generated codegen (git-ignored)
└── .env                # ZODIAC_API_KEY for this directory (git-ignored)
```

## Defining a mandate

```ts
import { mandate } from "@zodiaceco/sdk";

export const treasury = mandate({
  workspace: "Default workspace",
  label: "Treasury",
  chain: 1,
  screeningThreshold: 10_000, // USD value from which a transaction is screened
  vaults: ["Treasury Safe"], // vault labels from `npm run pull`, or addresses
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
```

- Sleeves, classes and counterparties are identified by the keys they are declared under. Keys must be JavaScript identifiers.
- Assets name their `class` and `counterparty` by those keys, checked as you type. A class key is unique across the whole mandate, not only within its sleeve.
- An asset can be marked `ownProduct: true` when it is a product of your organization.
- `vaults` takes vault labels (completed from `npm run pull`) or addresses. A vault is governed by one mandate at most.
- A mandate's `chain` cannot change once it has been pushed.

## Pushing mandates

`npm run push` pulls your org data and runs `zodiac mandate push`, which imports `mandates/index.ts` and pushes every named export, each under its **export name as the mandate's ref**. The ref identifies a mandate within its workspace: pushing the same ref again updates that mandate (its label can change), and renaming the export creates a new one. Pushing what the latest version already says creates no version.

Each push records its `source` and `commit`: `ZODIAC_SOURCE` / `ZODIAC_COMMIT`, then a GitHub workflow's repository and `GITHUB_SHA`, then the git checkout of this project. Commit before pushing: the CLI warns when the checkout has uncommitted changes, as the version would then not match its commit.

When Zodiac refuses a mandate, the CLI names each issue the way the mandate declares it:

```
Zodiac refused the mandate treasury ("Treasury"). Some vaults of this mandate are governed by another mandate:
  • vaults › "Treasury Safe": 0xcccc… is governed by the mandate "Ops" (ops) already
```

`npm run list` prints the mandates of every workspace; `npx zodiac mandate list --workspace <name>` those of one.
