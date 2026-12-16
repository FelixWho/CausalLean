import { createHash } from "node:crypto";

export const links = [
  { name: "Pipeline", path: "pipeline/", action: "See how it works" },
  {
    name: "Two studies",
    short: "Studies",
    path: "explore/",
    action: "Explore the two-study example",
  },
  {
    name: "Example results",
    path: "search/",
    short: "Results",
    action: "See example results",
  },
  {
    name: "Verification map",
    path: "verification/",
    short: "Verification",
    action: "See how we check the proofs",
  },
];

// Pages caches each HTML document independently. A change to the shared
// navigation must invalidate every tab destination, including deep links.
const version = createHash("sha256")
  .update(JSON.stringify(links))
  .digest("hex")
  .slice(0, 8);

export function pageUrl(path, params = {}) {
  const query = new URLSearchParams({ ...params, nav: version });
  return import.meta.env.BASE_URL + path + "?" + query;
}
