// Compressed JavaScript that each page requests, prefetches included.
// Usage: node scripts/measure-js.mjs [base URL]
import { readdirSync } from "node:fs";
import { brotliCompressSync, gzipSync } from "node:zlib";
import { chromium } from "@playwright/test";

const base = process.argv[2] ?? "http://localhost:3000";
const paths = ["/", ...readdirSync("src/activities", { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => `/activities/${d.name}`), "/progress", "/science", "/settings"];

const browser = await chromium.launch();
let home = new Set();
for (const path of paths) {
  const page = await browser.newPage({ serviceWorkers: "block" });
  const files = new Map();
  page.on("response", async (response) => {
    if (!response.ok()) throw new Error(`${response.status()} ${response.url()}`);
    if (response.request().resourceType() === "script") files.set(response.url(), response.body());
  });
  await page.goto(base + path, { waitUntil: "networkidle" });
  let br = 0, gz = 0, added = 0;
  for (const [url, body] of files) {
    const bytes = await body;
    const size = brotliCompressSync(bytes).length;
    br += size;
    gz += gzipSync(bytes).length;
    if (!home.has(url)) added += size;
  }
  if (path === "/") home = new Set(files.keys());
  const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
  console.log(path.padEnd(32), "brotli", kb(br), " gzip", kb(gz), path === "/" ? "" : ` beyond home ${kb(added)}`);
  await page.close();
}
await browser.close();
