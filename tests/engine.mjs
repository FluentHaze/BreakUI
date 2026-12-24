import { test } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { engine } from "../lib/engine.ts";

test("范围切换、重复应用、编辑区保护和动态移除", async (t) => {
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "chromium",
  });
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.setContent(
    '<section id="card"><span style="font-size: 15px">单价 27</span></section><p>总计 33</p><textarea>1234</textarea><div contenteditable>编辑 27</div>',
  );
  const snapshot = () => page.evaluate(() => document.body.innerHTML);
  const before = await snapshot();
  const run = (action, settings) => page.evaluate(engine, { action, settings });
  const settings = { text: 200, font: 150, numbers: false, images: false };
  await run("pick");
  await page.click("#card");
  assert.equal((await run("status")).scope, "#card");
  await run("apply", settings);
  await run("apply", settings);
  assert.equal(await page.locator("span").textContent(), "单价 27单价 27");
  assert.equal(
    await page.locator("span").evaluate((el) => getComputedStyle(el).fontSize),
    "22.5px",
  );
  assert.equal(await page.locator("p").textContent(), "总计 33");
  await run("page");
  assert.equal(await page.locator("p").textContent(), "总计 33总计 33");
  assert.equal(await page.locator("textarea").inputValue(), "1234");
  assert.equal(
    await page.locator("[contenteditable]").textContent(),
    "编辑 27",
  );
  await run("reset");
  assert.equal(await snapshot(), before);
  await run("pick");
  await page.click("#card");
  await run("apply", settings);
  await page.locator("#card").evaluate((el) => el.remove());
  const result = await run("status");
  assert.equal(result.scope, "");
  assert.equal(result.settings.text, 100);
  assert.equal(await page.locator("p").textContent(), "总计 33");
});
