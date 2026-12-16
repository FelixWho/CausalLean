import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { examined, separated, stages } from "../src/lib/searchExample.mjs";

test("the pipeline displays one dot per class and accounts for every search outcome", () => {
  const html = readFileSync(
    new URL("../docs/pipeline/index.html", import.meta.url),
    "utf8",
  );
  const dots = [...html.matchAll(/<circle\b[^>]*data-group="(\d+)"/g)];
  const total = stages.at(-1)[0];
  assert.equal(dots.length, total);
  assert.deepEqual(
    [0, 1, 2].map(
      (i) => dots.filter(([, group]) => Number(group) === i).length,
    ),
    [separated, examined - separated, total - examined],
  );
});
