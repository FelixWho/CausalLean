import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const pages = ["explore/", "pipeline/", "search/", "verification/"];
const base = "/CausalLean/";

test("every published page keeps the same tab order and navigation version", () => {
  let version;
  for (const page of ["", ...pages]) {
    const html = readFileSync(
      new URL("../docs/" + page + "index.html", import.meta.url),
      "utf8",
    );
    const links = [...html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)].map(
      ([, href]) => href.replaceAll("&#38;", "&"),
    );
    for (const href of links.filter((link) => link.startsWith(base))) {
      const key = new URL(href, "https://example.org").searchParams.get("nav");
      assert.ok(key, href);
      version ??= key;
      assert.equal(key, version, href);
    }
    if (!page) {
      assert.ok(links.includes(base + pages[0] + "?nav=" + version));
      continue;
    }
    const next = pages[(pages.indexOf(page) + 1) % pages.length];
    assert.ok(
      html.includes(
        'rel="next" href="' + base + next + "?nav=" + version + '"',
      ),
    );
    const nav = html.match(/<nav\b[^>]*>(.*?)<\/nav>/s)[1];
    const tabs = [...nav.matchAll(/<a href="([^"]+)"([^>]*)>/g)];
    assert.deepEqual(
      tabs.map(([, url]) => url),
      pages.map((path) => base + path + "?nav=" + version),
    );
    assert.deepEqual(
      tabs.map(([, , attrs]) => attrs.includes('aria-current="page"')),
      pages.map((path) => path === page),
    );
  }
});
