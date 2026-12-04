# Agent notes

Zodiac mandates: TypeScript describing how an org's vaults are meant to be invested. `README.md` has the full API.

- Only mandates exported from `mandates/index.ts` are pushed, each under its export name as ref. Renaming an export creates a new mandate; keep export names stable.
- A new mandate goes in its own file under `mandates/` and gets an export in `mandates/index.ts`.
- Assets name their `class` and `counterparty` by the keys those are declared under. A class key is unique across the whole mandate, not only its sleeve.
- A mandate cannot change its `chain`, and a vault is governed by one mandate at most.
- Never edit `.zodiac/`: it's generated. Run `npm run pull` to refresh it.
- Check an edit with `npm run check` (`tsc --noEmit` and `zodiac mandate push --dry-run`); neither needs an API key.
- Don't run `npm run push` unless asked: it sends the mandates to the org's Zodiac workspaces.
- `@zodiaceco/sdk` is linked from `../zodiac-os-sdk` while mandates are unreleased. After changing the SDK, run `bun run build` there.
