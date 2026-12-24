import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright-core";
import { preview } from "vite";

test("主页、键盘切换、测量、安装导航和下载", async (t) => {
  const server = await preview({
    preview: { host: "127.0.0.1", port: 4879, open: false },
  });
  t.after(() => server.httpServer.close());
  const browser = await chromium.launch({ channel: "chromium" });
  t.after(() => browser.close());
  for (const [width, colorScheme] of [
    [1440, "light"],
    [390, "dark"],
    [320, "light"],
    [860, "dark"],
    [820, "light"],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height: 930 },
      colorScheme,
      reducedMotion: "reduce",
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(server.resolvedUrls.local[0]);
    const tab = (name) => page.getByRole("tab", { name });
    const issue = page.locator('[role="tabpanel"]:visible .measurement');
    await issue.waitFor();
    if (process.env.PREVIEW)
      await page.screenshot({
        path: process.env.PREVIEW + "/breaksite-" + width + ".png",
        fullPage: true,
      });
    assert.match(await issue.innerText(), /标题被裁切/);
    await tab("长文案").press("ArrowLeft");
    await page.getByText("内容完整显示").waitFor();
    await tab("大额数字").click();
    await page.getByText("金额被裁切").waitFor();
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    );
    await page.getByRole("link", { name: "如何安装" }).click();
    assert.match(page.url(), /#install$/);
    const pending = page.waitForEvent("download");
    await page.getByRole("link", { name: "下载 ZIP 安装包" }).click();
    const file = await pending;
    assert.deepEqual(
      await readFile(await file.path()),
      await readFile("public/downloads/breakui-0.2.0-chrome.zip"),
    );
    assert.deepEqual(errors, []);
    await page.close();
  }
});
