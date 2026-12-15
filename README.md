# CausalLean

An interactive introduction to causal identification and verifier-guided formula search.

## Development

Use Node.js 22.12+ and npm. Run `npm ci`, then `npm run dev` and open the
printed URL under `/CausalLean/`. Run `npm test` for the graph and model tests.

## GitHub Pages

Build with `npm run build` and commit the generated `docs/` directory alongside
the source changes. GitHub Pages should serve `main` from `/docs`. The build
replaces that directory, so keep persistent assets in `public/`. If adding a
custom domain, keep the CNAME there and adjust the site and base in
`astro.config.mjs`.

## Research scope

The criteria in `src/lib/criteria.mjs` and the preliminary counts on the
search page follow Table 1 and Section 3 of *Verifier-Guided Search of
Identifying Formulas*. The browser checks four-variable fully observed DAGs.
It evaluates the conditions by d-separation and ancestry. It does not run Lean
or reproduce the research pipeline. Human review and prior publication are
independent of the proof status reported in the summary.

The numerical examples in `src/lib/model.mjs` enumerate all binary assignments
under positive conditional probability tables. They illustrate failures of the
formulas. Passing these numerical checks cannot certify a theorem. The cover
illustration branches by single-edge edits and is independent of experimental
search logs.
