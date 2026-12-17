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

Once the project lives in a GitHub repository, let a workflow push the mandates instead, so they only change once a pull request has been reviewed and merged. See [Pushing from GitHub Actions](#pushing-from-github-actions).

To check an edit without pushing, run `npm run check`. It type-checks the project and prints what would be pushed (`zodiac mandate push --dry-run`). It needs no API key; with one, Zodiac also checks the mandates without storing anything.

Using pnpm, yarn or Bun? Run the same scripts with `pnpm`, `yarn` or `bun run` in place of `npm run`.

## Project layout

```
.
├── mandates/
│   ├── index.ts        # entrypoint: every named export is pushed
│   └── treasury.ts     # one file per mandate
├── zodiac.config.ts    # marks the project root; names the organization once `zodiac init github` ran
├── .github/workflows/  # written by `zodiac init github`
│   ├── zodiac.yml        # pushes the mandates of the default branch
│   └── zodiac-check.yml  # has Zodiac check the mandates of pull requests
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

### Caps and floors

A **cap** is the most that the assets of some classes may make up, measured against the whole mandate (`measuredAgainst: "vault"`) or against one of its sleeves. A **floor** is the least they must be worth, in USD. Zodiac monitors caps and floors and alerts on them, but does not enforce them.

```ts
export const treasury = mandate({
  // …
  nearCapLimitPercent: 90, // a cap of 30% is near its limit from 27% on
  nearFloorLimitPercent: 110, // a floor of $1M is near its limit up to $1.1M
  vaults: ["Treasury Safe", { vault: "Ops Safe", countsTowardCaps: false }],
  caps: {
    perIssuer: {
      label: "Per stablecoin issuer",
      classes: ["stables"],
      groupBy: "counterparty", // or "asset"; leave it out to cap the classes together
      measuredAgainst: "liquidity",
      maxPercent: 30,
      exemptOwnProducts: true,
    },
    majors: {
      label: "Majors",
      classes: ["majors"],
      measuredAgainst: "vault",
      maxPercent: 50,
      nearLimitPercent: 80, // overrides nearCapLimitPercent
    },
  },
  floors: {
    buffer: {
      label: "Liquidity buffer",
      classes: ["stables"],
      minUsd: 1_000_000,
    },
  },
});
```

- Caps and floors are identified by the keys they are declared under. A cap and a floor cannot share a key.
- They name their `classes` by key, and `measuredAgainst` names a sleeve by key. Leave out `classes` to cover every class.
- `groupBy: "asset"` caps each asset on its own, and `groupBy: "counterparty"` caps everything behind the same counterparty, summed across the mandate's vaults. Assets without a counterparty then count toward no group.
- `exemptOwnProducts: true` leaves the organization's own products (`ownProduct: true`) out of what the cap measures. They still count toward what it is measured against.
- Every cap and floor must say when it is near its limit: either with its own `nearLimitPercent` or through the mandate's `nearCapLimitPercent` / `nearFloorLimitPercent`.
- A vault with `countsTowardCaps: false` still counts toward the mandate's value, but its holdings are left out of caps and floors.

## Pushing mandates

`npm run push` pulls your org data and runs `zodiac mandate push`, which imports `mandates/index.ts` and pushes every named export, each under its **export name as the mandate's ref**. The ref identifies a mandate within its workspace: pushing the same ref again updates that mandate (its label can change), and renaming the export creates a new one. Pushing what the latest version already says creates no version.

Because a renamed export creates a new mandate rather than updating the old one, the CLI asks before creating any mandate and points out an existing mandate with the same label. Without a terminal to ask in, such a push is refused unless it passes `--yes`. A dry run says which mandates it would create.

Each push records its `source` and `commit`: `ZODIAC_SOURCE` / `ZODIAC_COMMIT`, then a GitHub workflow's repository and `GITHUB_SHA`, then the git checkout of this project. Commit before pushing: the CLI warns when the checkout has uncommitted changes, as the version would then not match its commit.

When Zodiac refuses a mandate, the CLI names each issue the way the mandate declares it:

```
Zodiac refused the mandate treasury ("Treasury"). Some vaults of this mandate are governed by another mandate:
  • vaults › "Treasury Safe": 0xcccc… is governed by the mandate "Ops" (ops) already
```

`npm run list` prints the mandates of every workspace; `npx zodiac mandate list --workspace <name>` those of one.

## Pushing from GitHub Actions

A GitHub workflow can push the mandates without an API key. Each run proves which repository and commit it runs for with the OIDC token GitHub issues to it, and Zodiac trades that token for a short-lived token of the organization that trusts the repository as a **trusted publisher**. Mandate versions pushed this way show as verified.

1. With `origin` pointing to the repository on github.com, run:

   ```sh
   npx zodiac init github
   ```

   It writes two workflows:
   - `.github/workflows/zodiac.yml` runs on pushes to the default branch and pushes the mandates (`zodiac mandate push --yes`).
   - `.github/workflows/zodiac-check.yml` runs on pull requests and only has Zodiac check them (`zodiac mandate push --dry-run`).

   It also records your organization's ID as `organizationId` in `zodiac.config.ts`. The workflows push to that organization. `init github` takes the ID from `--organization <id>`, or else from the organization `npm run pull` pulled, or else from the one your API key belongs to. Pass `--force` to replace workflows that already exist.

2. An admin of the organization adds the repository under **Organization settings → Trusted publishers** in Zodiac (`https://app.zodiac.eco/admin/trusted-publishers`). Until then, Zodiac refuses the workflow's token.
3. Commit and push both workflows and `zodiac.config.ts`.

From then on, change mandates through pull requests: the check workflow reports what Zodiac would refuse and which mandates a merge would create, and merging pushes them. Since the push workflow passes `--yes`, it creates new mandates without asking. Look out for renamed exports in review.

In the workflow the CLI uses the OIDC token only when no `ZODIAC_API_KEY` is set. `ZODIAC_ORGANIZATION_ID` overrides the config's `organizationId`. Source and commit come from the token, so `--source` and `--commit` may only repeat them.
