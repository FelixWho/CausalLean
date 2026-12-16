import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("the pipeline illustrates sets and keeps example counts on Example results", () => {
  const read = (page) =>
    readFileSync(
      new URL("../docs/" + page + "/index.html", import.meta.url),
      "utf8",
    );
  const diagram = read("pipeline").match(
    /<figure\b[^>]*id="space"[\s\S]*?<\/figure>/,
  )[0];
  assert.deepEqual(
    [...diagram.matchAll(/data-region="(\w+)"/g)].map((m) => m[1]),
    ["baseline", "both", "candidate"],
  );
  assert.doesNotMatch(diagram, /1,347|ten-node|data-filter/);
  assert.match(read("search"), /1,347/);
});
