import test from "node:test";
import assert from "node:assert/strict";
import {
  example,
  pairs,
  shapes,
  valid,
  isDAG,
  separated,
  nodes,
} from "../src/lib/criteria.mjs";
import { counterexample, evaluate } from "../src/lib/model.mjs";

test("colliders, descendants, and cycles", () => {
  const graph = ["BA", "TA", "AY"];
  assert.ok(separated(graph, "B", "T", ""));
  assert.ok(!separated(graph, "B", "T", "Y"));
  assert.ok(!isDAG([...graph, "YB"]));
});
test("worked example and counterexample", () => {
  assert.ok(valid(shapes[3], example));
  assert.ok(!valid(shapes[3], pairs));
  const { effect, formula } = counterexample(shapes[3], pairs);
  assert.ok(Math.abs(formula - 0.68) < 1e-10);
  assert.ok(Math.abs(effect - 0.5) < 1e-10);
});
test("all 543 DAGs: check positive binary models and find witnesses for every failed criterion", () => {
  let count = 0;
  for (let i = 0; i < 3 ** 6; i++) {
    const edges = pairs
      .map((e, j) => ["", e, e[1] + e[0]][Math.floor(i / 3 ** j) % 3])
      .filter(Boolean);
    if (!isDAG(edges)) continue;
    count++;
    const tables = nodes.map((v, n) => {
      const parents = edges
        .filter((e) => e[1] === v)
        .map((e) => e[0])
        .join("");
      const probs = Array.from(
        { length: 2 ** parents.length },
        (_, k) => (((17 * n + 5 * k + 3) % 23) + 1) / 24,
      );
      return { v, parents, probs };
    });
    for (const shape of shapes) {
      const label = shape.factors + " on " + edges;
      if (valid(shape, edges)) {
        const { effect, formula } = evaluate(shape.factors, tables);
        assert.ok(Math.abs(effect - formula) < 1e-10, label);
      } else {
        assert.ok(counterexample(shape, edges), label);
      }
    }
  }
  assert.equal(count, 543);
});
