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
await page.waitForSelector("[data-testid=start-round]");
await page.screenshot({ path: `${out}/home.png` });

await page.click("[data-testid=start-round]");
await page.waitForSelector("[data-testid=card-front]");
await page.screenshot({ path: `${out}/card-front.png` });
await page.click("[data-testid=card-front]");
await page.waitForSelector("[data-testid=card-revealed]");
await new Promise((resolve) => setTimeout(resolve, 800));
await page.screenshot({ path: `${out}/card-revealed.png` });

async function known() {
  const front = await page.$("[data-testid=card-front]");
  if (front) {
    await front.click();
    await page.waitForSelector("[data-testid=grade-known]");
  }
  const button = await page.$("[data-testid=grade-known]");
  if (button) await button.click();
}

await known();
await known();
await page.waitForSelector("[data-testid=mcq]");
await page.screenshot({ path: `${out}/mcq.png` });

let missesLeft = 2;
for (let step = 0; step < 40; step += 1) {
  if (await page.$("[data-testid=end-screen]")) break;
  const front = await page.$("[data-testid=card-front]");
  if (front) {
    await front.click();
    await page.waitForSelector("[data-testid=grade-known]");
  }
  if (await page.$("[data-testid=mcq]")) {
    await page.click(".choice");
    await new Promise((resolve) => setTimeout(resolve, 800));
    continue;
  }
  if (missesLeft > 0 && await page.$("[data-testid=grade-miss]")) {
    missesLeft -= 1;
    await page.click("[data-testid=grade-miss]");
    continue;
  }
  if (await page.$("[data-testid=grade-known]")) {
    await page.click("[data-testid=grade-known]");
    continue;
  }
  await new Promise((resolve) => setTimeout(resolve, 200));
}
await page.waitForSelector("[data-testid=end-screen]");
await page.screenshot({ path: `${out}/end.png` });

await page.click("text/回首頁");
await page.waitForSelector("text/查發音");
await page.click("text/查發音");
await page.waitForSelector("[data-testid=lookup-input]");
await page.type("[data-testid=lookup-input]", "bonjour");
await page.click("[data-testid=lookup-go]");
await page.waitForSelector("[data-testid=lookup-result]");
await new Promise((resolve) => setTimeout(resolve, 900));
await page.screenshot({ path: `${out}/lookup.png` });

await page.click("text/返回");
await page.waitForSelector("text/發音圖鑑");
await page.click("text/發音圖鑑");
for (const id of ["y", "ʁ", "ɑ̃"]) {
  await page.waitForSelector(`[data-sound="${id}"]`);
  await page.click(`[data-sound="${id}"]`);
  await new Promise((resolve) => setTimeout(resolve, 900));
  await page.screenshot({ path: `${out}/pose-${id}.png` });
}

await browser.close();
console.log("shots done");
