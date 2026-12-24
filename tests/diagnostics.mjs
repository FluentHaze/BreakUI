import { test } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { engine } from "../lib/engine.ts";

test("六类诊断排除隐藏项和滚动区，忽略按条目生效，重扫可恢复", async (t) => {
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "chromium",
  });
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.setContent(`
    <style>
      .narrow { width: 32px; white-space: nowrap }
      button { width: 36px; height: 36px }
      #tiny { width: 16px; height: 16px; padding: 0 }
      img { width: 40px; height: 40px }
    </style>
    <div id="wide" class="narrow">Long content</div>
    <div id="cut" class="narrow" style="overflow:hidden">Clipped content</div>
    <div id="vertical" style="height:20px;overflow:clip">One<br>Two<br>Three</div>
    <div class="narrow" style="overflow:auto">Scrollable content</div>
    <button id="tiny" style="outline:1px solid green"></button>
    <button aria-label="Close"></button>
    <button aria-labelledby="wide"></button>
    <button disabled></button>
    <button hidden></button>
    <div style="opacity:0"><button></button></div>
    <button style="visibility:hidden"></button>
    <label for="field">Name</label><input id="field" style="height:32px">
    <img alt="" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12'/%3E">
    <img id="bad" src="data:image/png;base64,AA==">
  `);
  const run = (action, index) => page.evaluate(engine, { action, index });
  const snapshot = () => page.evaluate(() => document.body.innerHTML);
  const outline = (id) => page.locator(id).evaluate((el) => el.style.outline);
  const before = await snapshot();
  const { issues } = await run("scan");
  assert.deepEqual(
    issues.map((i) => [i.kind, i.selector]),
    [
      ["overflow", "#wide"],
      ["clipped", "#cut"],
      ["clipped", "#vertical"],
      ["target", "#tiny"],
      ["name", "#tiny"],
      ["alt", "#bad"],
      ["broken", "#bad"],
    ],
  );
  assert.ok(issues.every((i) => i.detail.length));
  const remaining = await run("ignore", 3);
  assert.equal(remaining.issues[3].kind, "name");
  assert.match(await outline("#tiny"), /2px/);
  await run("locate", 3);
  assert.match(await outline("#tiny"), /3px/);
  await run("ignore", 3);
  assert.equal(await outline("#tiny"), "1px solid green");
  await run("locate", 3);
  assert.match(await outline("#bad"), /3px/);
  await run("locate", 0);
  assert.match(await outline("#bad"), /2px/);
  assert.deepEqual((await run("scan")).issues, issues);
  await run("reset");
  assert.equal(await snapshot(), before);
  await run("pick");
  await page.click("#tiny");
  assert.deepEqual((await run("scan")).issues, issues.slice(3, 5));
});
