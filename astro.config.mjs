import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://felixwho.github.io",
  base: "/CausalLean/",
  trailingSlash: "always",
  outDir: "./docs",
  output: "static",
});
