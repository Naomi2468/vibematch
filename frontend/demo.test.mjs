import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { recommendDemo } from "./src/demo.ts";
const catalog = JSON.parse(execFileSync("python3", ["-m", "frontend.src.export_demo"], { cwd: new URL("../", import.meta.url) }));
for (const [query, signal] of [["雨夜，想家","rain"], ["a nostalgic night drive","nostalgic"], ["放松","calm"], ["happy","happy"], ["😶",null]]) {
  test("Six unique picks for " + query, () => {
    const mix = recommendDemo(query,catalog);
    assert.equal(mix.recommendations.length,6);
    assert.equal(new Set(mix.recommendations.map(t=>t.title)).size,6);
    if (signal) assert.ok(mix.signals.includes(signal));
    else assert.deepEqual(mix.signals,[]);
  });
}
test("20 disjoint mixes, including six distinct artists in the first mix for each mood", () => {
  for (const word of Object.keys(catalog.lexicon)) {
    const mix = recommendDemo(word, catalog);
    const all = [...mix.recommendations, ...mix.alternatives];
    assert.equal(new Set(all.map(t=>t.artist+"|"+t.title)).size,120);
    assert.equal(new Set(mix.recommendations.map(t=>t.artist)).size,6,word);
  }
});
