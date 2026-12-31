import { readFileSync } from "node:fs";
import { defineConfig } from "vite";

// Keep the social card at the stable, public URL referenced by crawlers.
const fileName = "vibematch-first-light.jpg";
export default defineConfig({
  plugins: [{
    name: "vibematch-social-card",
    apply: "build",
    generateBundle() {
      this.emitFile({ type: "asset", fileName, source: readFileSync(fileName) });
    },
  }],
});
