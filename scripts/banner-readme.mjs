// Captura o banner do README a partir de .github/readme/fonte/banner.html.
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

const navegador = await chromium.launch({ channel: "chrome" });
const p = await navegador.newPage({ viewport: { width: 1280, height: 420 }, deviceScaleFactor: 2 });
await p.goto(pathToFileURL(resolve(".github/readme/fonte/banner.html")).href);
await p.waitForLoadState("networkidle");
await p.evaluate(() => document.fonts.ready);
await sharp(await p.screenshot()).webp({ quality: 85 }).toFile(".github/readme/banner.webp");
await navegador.close();
console.log("ok banner");
