import { nodes } from "./criteria.mjs";

// Enumerate the 16 binary assignments. Each CPT stores P(node=1 | parents)
// in lexicographic parent order. Truncated factorization gives the target.
const assignments = Array.from({ length: 16 }, (_, i) =>
  Object.fromEntries(nodes.map((v, j) => [v, (i >> j) & 1])),
);
export function evaluate(factors, tables) {
  let effect = 0;
  const joint = assignments.map((row) => {
    let mass = 1;
    for (const { v, parents, probs } of tables) {
      const index = [...parents].reduce((n, p) => 2 * n + row[p], 0);
      const p = probs[index];
      const term = row[v] ? p : 1 - p;
      mass *= term;
    }
    return mass;
  });
  const treatment = tables.find((t) => t.v === "T");
  const marginal = (vars, row) =>
    joint.reduce(
      (s, m, i) =>
        [...vars].every((x) => row[x] === assignments[i][x]) ? s + m : s,
      0,
    );
  let formula = 0;
  assignments.forEach((row, i) => {
    if (!row.T || !row.Y) return;
    const idx = [...treatment.parents].reduce((n, p) => 2 * n + row[p], 0);
    effect += joint[i] / treatment.probs[idx];
    formula += factors.reduce(
      (p, f) => (p * marginal(f, row)) / marginal(f.slice(1), row),
      1,
    );
  });
  return { effect, formula };
}

export function counterexample(shape, edges) {
  // Try a simple confounding example first, then deterministic positive CPTs.
  let seed = 7321;
  const draw = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return (1 + ((seed >>> 16) % 9)) / 10;
  };
  for (let i = 0; i < 96; i++) {
    const tables = nodes.map((v) => {
      const parents = edges
        .filter((e) => e[1] === v)
        .map((e) => e[0])
        .sort()
        .join("");
      if (!i) {
        const copy = parents.includes("B") && "TY".includes(v);
        return {
          v,
          parents: copy ? "B" : "",
          probs: copy ? [0.2, 0.8] : [0.5],
        };
      }
      return {
        v,
        parents,
        probs: Array.from({ length: 2 ** parents.length }, draw),
      };
    });
    const { effect, formula } = evaluate(shape.factors, tables);
    if (Math.abs(effect - formula) > 0.0001) return { effect, formula, tables };
  }
  return null;
}
