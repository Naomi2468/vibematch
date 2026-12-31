import { readFileSync } from "node:fs";
import { defineConfig } from "vite";

// Keep the social card at the stable, public URL referenced by crawlers.
export default defineConfig({
  plugins: [{
    name: "vibematch-social-card",
    apply: "build",
    generateBundle() {
      for (const fileName of ["vibematch-brand.jpg", "vibematch-first-light.jpg"]) {
        this.emitFile({ type: "asset", fileName, source: readFileSync(fileName) });
      }
    },
  }],
});
