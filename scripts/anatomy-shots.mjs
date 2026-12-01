import puppeteer from "puppeteer-core";
import { mkdir } from "node:fs/promises";

const out = "/opt/cursor/artifacts";
await mkdir(out, { recursive: true });
const browser = await puppeteer.launch({
  executablePath: "/usr/bin/google-chrome-stable",
  headless: true,
  args: ["--no-sandbox", "--disable-gpu"],
});
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
page.on("pageerror", (error) => console.error("PAGE", error.message));

await page.goto("http://127.0.0.1:4173/", { waitUntil: "networkidle0" });
await page.waitForSelector("text/發音圖鑑");
await page.click("text/發音圖鑑");
await page.waitForSelector("[data-testid=mouth-diagram]");

for (const id of ["rest", "y", "ʁ", "ɑ̃", "a"]) {
  await page.click(`[data-sound="${id}"]`);
  await new Promise((resolve) => setTimeout(resolve, 900));
  const fig = await page.$("[data-testid=mouth-diagram]");
  await fig.screenshot({ path: `${out}/pose-${id}.png` });
}

await page.click("text/返回");
await page.waitForSelector("[data-testid=start-round]");
await page.click("[data-testid=start-round]");
await page.waitForSelector("[data-testid=card-front]");
await page.click("[data-testid=card-front]");
await page.waitForSelector("[data-testid=card-revealed]");
await new Promise((resolve) => setTimeout(resolve, 400));
await page.screenshot({ path: `${out}/card-revealed.png` });

async function frames(name) {
  const shots = [];
  const slider = await page.$("[data-testid=word-scrub]");
  const max = Number(await page.$eval("[data-testid=word-scrub]", (el) => el.max));
  for (const fraction of [0, 0.25, 0.5, 0.75, 1]) {
    const value = String(Math.min(max, max * fraction));
    await page.$eval("[data-testid=word-scrub]", (el, next) => {
      el.value = next;
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
    }, value);
    await new Promise((resolve) => setTimeout(resolve, 120));
    const file = `${out}/frame-${name}-${fraction}.png`;
    await (await page.$("[data-testid=mouth-diagram]")).screenshot({ path: file });
    shots.push(file);
  }
  return shots;
}

const oh = await frames("ohlala");
await page.click("text/離開");
await page.waitForSelector("text/查發音");
await page.click("text/查發音");
await page.waitForSelector("[data-testid=lookup-input]");
await page.type("[data-testid=lookup-input]", "bonjour");
await page.click("[data-testid=lookup-go]");
await page.waitForSelector("[data-testid=word-scrub]");
await new Promise((resolve) => setTimeout(resolve, 300));
const bonjour = await frames("bonjour");
console.log(JSON.stringify({ oh, bonjour }, null, 2));
await browser.close();
