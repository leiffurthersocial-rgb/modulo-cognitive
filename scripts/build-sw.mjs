// Writes public/sw.js after a build, with every page and file the site needs offline.
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";

const list = (dir) =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => `${f.parentPath}/${f.name}`);

const assets = list(".next/static")
  .filter((f) => /\.(js|css|woff2)$/.test(f) && !f.endsWith("Manifest.js"))
  .map((f) => f.replace(".next/static", "/_next/static"));
const files = list("public")
  .filter((f) => !/(sw\.js|social\.png)$/.test(f))
  .map((f) => f.replace("public", ""));
const { routes } = JSON.parse(readFileSync(".next/prerender-manifest.json", "utf8"));
const pages = Object.keys(routes).filter((r) => !r.startsWith("/_") && r !== "/design" && !/\.(txt|xml|png)$/.test(r));

const version = `modulo-${createHash("sha256").update(readFileSync(".next/BUILD_ID")).digest("hex").slice(0, 12)}`;
writeFileSync(
  "public/sw.js",
  readFileSync("scripts/sw-template.js", "utf8")
    .replace("__VERSION__", version)
    .replace("__FILES__", JSON.stringify([...pages, ...files, ...assets].sort(), null, 1)),
);
console.log(`Offline: ${pages.length} pages and ${files.length + assets.length} files in public/sw.js`);
