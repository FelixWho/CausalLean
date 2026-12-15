// Each edge is a two-letter string, parent first. These are fully observed DAGs.
export const nodes = [..."TBAY"];
export const pairs = ["BT", "BA", "TA", "AY", "TY", "BY"];
export const example = pairs.slice(0, 5);

function ancestors(edges, seeds) {
  const seen = new Set(seeds);
  for (const child of seen) {
    for (const [u, v] of edges) if (v === child) seen.add(u);
  }
  return seen;
}

export function isDAG(edges) {
  return edges.every(([u, v]) => !ancestors(edges, u).has(v));
}

// Moralize the ancestral subgraph, then test connectivity without conditioned nodes.
export function separated(edges, x, y, given) {
  const relevant = ancestors(edges, x + y + given);
  const seen = new Set([x]);
  const families = [...relevant].map((child) => [
    child,
    ...edges.filter((e) => e[1] === child).map((e) => e[0]),
  ]);
  for (const v of seen) {
    for (const family of families) {
      if (family.includes(v)) {
        for (const u of family) if (!given.includes(u)) seen.add(u);
      }
    }
  }
  return !seen.has(y);
}

// Table 1. Each row is a disjunction of clauses. Use the same expression
// tree for rendering and evaluation, including the nested OR in shape 1.
const sep = ([x, y], given = "", cut = "") => ({
  label:
    x +
    " ⟂ " +
    y +
    (given ? " | " + [...given].join(", ") : "") +
    (cut ? (cut === "out" ? "  [cut T →]" : "  [cut → T]") : ""),
  test: (edges) =>
    separated(
      edges.filter((e) =>
        cut === "out" ? e[0] !== "T" : cut === "in" ? e[1] !== "T" : true,
      ),
      x,
      y,
      given,
    ),
});
const ancestor = (v, yes) => ({
  label: "T " + (yes ? "∈" : "∉") + " An(" + v + ")",
  test: (edges) => ancestors(edges, v).has("T") === yes,
});
const group = (op, ...items) => ({
  label: "(" + items.map((i) => i.label).join(op) + ")",
  test: (edges) =>
    items[op === " or " ? "some" : "every"]((i) => i.test(edges)),
});
const back = (given) => sep("TY", given, "out");
const noBack = back("");
const baselineB = ancestor("B", false);
const mediated = group(
  " or ",
  sep("AT", "B"),
  group(" and ", baselineB, sep("AT", "B", "in")),
);
const hasPath = ancestor("Y", true);
const noPath = ancestor("Y", false);

// Factor strings use the first variable as the output and the rest as inputs.
export const shapes = [
  {
    factors: ["AB", "BT", "YABT"],
    text: "Draw B given treatment, then A given B. Average the outcome over both, retaining treatment in the outcome model.",
    clauses: [
      [noBack, sep("AT", "B")],
      [noBack, sep("YA", "BT")],
      [back("AB"), mediated, sep("BT", "", "out")],
      [back("AB"), mediated, sep("YB", "T", "in")],
    ],
  },
  {
    factors: ["AB", "BT", "YAT"],
    text: "The outcome model uses A and T. The other two factors can be estimated separately from measurements of A with B and B with T.",
    clauses: [
      [sep("YA", "T"), noBack],
      [sep("AT", "B"), noBack],
      [back("A"), sep("AT", "", "in"), sep("AB")],
      [back("A"), sep("AT", "", "in"), sep("BT")],
    ],
  },
  {
    factors: ["ABT", "B", "YA"],
    text: "Average the distribution of A over B at fixed treatment. The outcome model needs only A, so the outcome study can omit both B and T.",
    clauses: [
      [noPath, sep("AY")],
      [noPath, sep("AT", "B")],
      [hasPath, sep("YT", "A"), baselineB, sep("AT", "B", "out")],
      [
        hasPath,
        sep("YT", "A"),
        ancestor("B", true),
        sep("AB", "T"),
        sep("AT", "", "out"),
      ],
    ],
  },
  {
    factors: ["ABT", "B", "YAT"],
    text: "Average the distribution of A over B and combine it with the outcome distribution given A and T. No factor requires B and Y together.",
    clauses: [
      [noBack, sep("TB")],
      [noBack, sep("AB", "T")],
      [noBack, sep("AY", "T")],
      [baselineB, back("B"), sep("BY", "AT")],
    ],
  },
  {
    factors: ["AT", "B", "YABT"],
    text: "Weight the outcome by the treatment-specific distribution of A and the marginal distribution of B. The outcome factor uses all four variables.",
    clauses: [
      [noBack, sep("YB", "AT")],
      [baselineB, back("B"), sep("AB", "T")],
      [baselineB, back("B"), sep("YA", "BT")],
    ],
  },
];

export const checks = (shape, edges) =>
  shape.clauses.map((clause) => clause.map((item) => item.test(edges)));
export const passes = (clause) => clause.every(Boolean);
export const valid = (shape, edges) => checks(shape, edges).some(passes);

export function measurements(shape) {
  return shape.factors
    .filter(
      (f) =>
        !shape.factors.some(
          (g) => f !== g && [...f].every((x) => g.includes(x)),
        ),
    )
    .map((f) => [..."TABY"].filter((x) => f.includes(x)).join(", "));
}
