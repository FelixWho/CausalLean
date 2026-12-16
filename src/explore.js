import {
  example,
  pairs,
  shapes,
  checks,
  passes,
  valid,
  isDAG,
  measurements,
} from "./lib/criteria.mjs";
import { counterexample } from "./lib/model.mjs";

const $ = (id) => document.getElementById(id);
const all = (selector) => document.querySelectorAll(selector);
const params = new URLSearchParams(location.search);
const index = Number(params.get("shape")) - 1;
let selected = shapes[index] ? index : 3;
let edges = params.has("dag")
  ? params.get("dag").split(",").filter(Boolean)
  : example;
const reverse = (e) => e[1] + e[0];
const otherEdges = (pair) =>
  edges.filter((e) => e !== pair && e !== reverse(pair));
if (
  edges.some(
    (e) =>
      e.length !== 2 || (!pairs.includes(e) && !pairs.includes(reverse(e))),
  ) ||
  new Set(edges).size !== edges.length ||
  !isDAG(edges)
)
  edges = example;

function draw() {
  $("graph").setAttribute(
    "aria-label",
    edges.map((e) => e[0] + " to " + e[1]).join(", ") || "No edges",
  );
  for (const path of all("[data-edge]")) {
    const e = path.dataset.edge;
    path.style.display =
      edges.includes(e) || edges.includes(reverse(e)) ? "" : "none";
    path.removeAttribute("marker-start");
    path.removeAttribute("marker-end");
    path.setAttribute(
      edges.includes(e) ? "marker-end" : "marker-start",
      e === "BY" ? "url(#extra)" : "url(#tip)",
    );
  }
  for (const select of all("[data-pair]")) {
    const pair = select.dataset.pair;
    select.value = edges.find((e) => e === pair || e === reverse(pair)) || "";
    for (const option of select.options) {
      option.disabled =
        !!option.value && !isDAG([...otherEdges(pair), option.value]);
    }
  }
  const existing = edges.find((e) => e === "BY" || e === "YB");
  const add = isDAG([...edges, "BY"]) ? "BY" : "YB";
  const edge = existing || add;
  $("toggle").textContent =
    (existing ? "− Remove " : "＋ Add ") + edge[0] + " → " + edge[1];
  $("toggle").onclick = () => {
    edges = existing ? otherEdges(existing) : [...edges, add];
    update();
  };
}

function showChecks(shape, results) {
  $("clauses").replaceChildren();
  results.forEach((row, i) => {
    const line = document.createElement("div");
    const name = document.createElement("strong");
    name.textContent = "Row " + (i + 1) + (passes(row) ? " · Pass" : " · Fail");
    line.append(name);
    row.forEach((ok, j) => {
      const condition = document.createElement("span");
      condition.className = ok ? "teal" : "clay";
      condition.textContent = (ok ? "✓ " : "× ") + shape.clauses[i][j].label;
      line.append(condition);
    });
    $("clauses").append(line);
  });
}

function showModel(model) {
  $("observed").textContent = model.formula.toFixed(5);
  $("effect").textContent = model.effect.toFixed(5);
  $("tables").replaceChildren();
  for (const { v, parents, probs } of model.tables) {
    const line = document.createElement("p");
    line.textContent =
      "P(" +
      v +
      " = 1" +
      (parents ? " | " + [...parents].join(", ") : "") +
      ") = " +
      probs.join(", ");
    $("tables").append(line);
  }
}

const initialTitle = $("question").innerHTML;
function update() {
  draw();
  const shape = shapes[selected];
  const results = checks(shape, edges);
  const clause = results.findIndex(passes);
  const ok = clause >= 0;
  const initial = selected === 3 && example.every((e) => edges.includes(e));
  const model = ok ? null : counterexample(shape, edges);
  $("shape").value = selected;
  $("kicker").textContent =
    "Explore  /  Identification formula 0" + (selected + 1);
  $("question").innerHTML = initial
    ? initialTitle
    : "Can we use this ID formula to calculate the effect of <em>T</em> on <em>Y</em>?";
  $("status").className = "status " + (ok ? "pass" : "fail");
  $("status").textContent = ok
    ? "✓ Valid here · Row " + (clause + 1)
    : "× Fails here";
  $("answer").textContent = ok
    ? initial
      ? "Yes. The studies share A and T."
      : "This ID formula works on this graph."
    : "This ID formula can fail.";
  $("reason").textContent = initial
    ? ok
      ? "We use the first study to work out how A varies with T and B. Once we know A and T, B tells us nothing more about Y. So the second study can measure Y without measuring B."
      : "The extra arrow lets B affect Y directly. Even when we know A and T, omitting B can change the answer. Here’s an example with two possible values for each variable."
    : ok
      ? shape.text
      : "Every row below has at least one failed check. " +
        (model
          ? "In this example, the ID formula gives a different answer from the true intervention probability."
          : "Try another ID formula below.");
  all("[data-shape]").forEach(
    (el) => (el.hidden = Number(el.dataset.shape) !== selected),
  );
  $("data").hidden = !ok;
  $("witness").hidden = !model;
  if (model) showModel(model);
  if (ok) {
    $("study1").textContent = initial
      ? "Study 1 · Estimate A"
      : "First two factors";
    $("study2").textContent = initial
      ? "Study 2 · Estimate Y"
      : "Outcome factor";
    $("vars1").textContent = measurements({
      factors: shape.factors.slice(0, 2),
    }).join(" / ");
    $("vars2").textContent = measurements({
      factors: shape.factors.slice(2),
    })[0];
    $("context").textContent = initial
      ? "Both studies sample the same population with adequate overlap. Adjusting directly for B would require observing B and Y together."
      : "Each group shows variables measured together. The samples must represent the same population with adequate overlap.";
  }
  showChecks(shape, results);
  all("[data-choice]").forEach((button, i) => {
    button.setAttribute("aria-pressed", String(i === selected));
    const good = valid(shapes[i], edges);
    const result = button.querySelector(".result");
    result.textContent = good ? "✓ Valid" : "× Fails";
    result.className = "result " + (good ? "teal" : "clay");
  });
  const url = new URL(location.href);
  if (selected === 3 && edges === example) {
    url.searchParams.delete("shape");
    url.searchParams.delete("dag");
  } else {
    url.searchParams.set("shape", String(selected + 1));
    url.searchParams.set("dag", edges.join(","));
  }
  history.replaceState(null, "", url);
}

$("edit").onclick = () => {
  $("editor").hidden = !$("editor").hidden;
  $("edit").setAttribute("aria-expanded", String(!$("editor").hidden));
};
$("reset").onclick = () => {
  edges = example;
  update();
};
$("shape").onchange = (event) => {
  selected = Number(event.target.value);
  update();
};
all("[data-pair]").forEach((select) => {
  select.onchange = () => {
    edges = otherEdges(select.dataset.pair);
    if (select.value) edges.push(select.value);
    update();
  };
});
all("[data-choice]").forEach((button, i) => {
  button.onclick = () => {
    selected = i;
    update();
    $("shape").focus({ preventScroll: true });
    window.scrollTo(0, 0);
  };
});
update();
