import { defineConfig } from "@zodiaceco/sdk/cli/config";

// Marks the project root: the CLI and `mandate()` read `.zodiac/` and `.env`
// from the directory holding this file. Mandates need no contracts.
export default defineConfig({});
