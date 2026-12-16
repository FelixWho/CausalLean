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
    : "Does this ID formula identify the distribution of <em>Y</em> under intervention on <em>T</em>?";
  $("status").className = "status " + (ok ? "pass" : "fail");
  $("status").textContent = ok
    ? "✓ Valid · Row " + (clause + 1)
    : "× Invalid on this DAG";
  $("answer").textContent = ok
    ? initial
      ? "Yes. B blocks the back-door path."
      : "Valid under the selected SCM assumptions."
    : model
      ? "A compatible SCM gives a counterexample."
      : "The graphical conditions fail.";
  $("reason").textContent = initial
    ? ok
      ? "Adjusting for B blocks T ← B → A → Y. The graph also implies that Y is independent of B given A and T. We can therefore average P(y | a, t) over P(a | b, t) and then over P(b)."
      : "The arrow B → Y removes the guarantee that Y is independent of B given A and T. In the binary SCM below, ID formula 04 gives the wrong probability. Adjustment for B remains valid if B and Y are measured together."
    : ok
      ? shape.text
      : "Every row below has at least one failed check. " +
        (model
          ? "For this binary SCM, the value of the ID formula differs from the intervention probability."
          : "Try another ID formula below.");
  all("[data-shape]").forEach(
    (el) => (el.hidden = Number(el.dataset.shape) !== selected),
  );
  $("data").hidden = !ok;
  $("witness").hidden = !model;
  if (model) showModel(model);
  if (ok) {
    $("study1").textContent = initial
      ? "Study 1 · P(a | b, t) and P(b)"
      : "First two factors";
    $("study2").textContent = initial
      ? "Study 2 · P(y | a, t)"
      : "Outcome factor";
    $("vars1").textContent = measurements({
      factors: shape.factors.slice(0, 2),
    }).join(" / ");
    $("vars2").textContent = measurements({
      factors: shape.factors.slice(2),
    })[0];
    $("context").textContent = initial
      ? "We assume both studies are representative samples from the same population, with positive probability for every joint assignment."
      : "Each group lists variables measured jointly. We assume representative samples from the same population and a strictly positive joint distribution.";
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
