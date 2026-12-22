// Draws the social image and the app icons. Run after changing the logo.
import { readFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const font = readFileSync("src/app/anybody-latin.woff2").toString("base64");
const logo = (size, dot) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 26 26" shape-rendering="crispEdges"><path fill="currentColor" d="M18 0h8v8h-8zM9 9h8v8H9zM0 18h8v8H0zM1 1h6v6H1zM19 19h6v6h-6z"/><path fill="${dot}" d="M3 3h2v2H3zM21 21h2v2h-2z"/></svg>`;
const style = `<style>@font-face{font-family:A;font-weight:100 900;src:url(data:font/woff2;base64,${font})}*{margin:0;box-sizing:border-box}body{font-family:A;display:flex}</style>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(
  `${style}<body style="background:#f2f3f3;color:#16181a;height:630px;padding:80px;flex-direction:column;justify-content:space-between">${logo(234, "#f2f3f3")}<div><p style="font-size:84px;font-weight:600;letter-spacing:-.01em">modulo-cognitive</p><p style="font-size:34px;color:#565b60;margin-top:16px">Short practice for attention, memory and speed</p></div></body>`,
);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: "public/social.png" });
for (const [path, size] of [["src/app/apple-icon.png", 180], ["public/icon-192.png", 192], ["public/icon-512.png", 512]]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `${style}<body style="background:#2230d8;color:#fff;height:${size}px;align-items:center;justify-content:center">${logo(Math.round(size / 45) * 26, "#2230d8")}</body>`,
  );
  await page.screenshot({ path });
}
await browser.close();
