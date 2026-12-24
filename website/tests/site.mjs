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

test("视口测量、动效、资源许可和 /BreakUI/ 发布路径", async (t) => {
  const server = await preview({
    base: "/BreakUI/",
    preview: { host: "127.0.0.1", port: 4880, open: false },
  });
  t.after(() => server.httpServer.close());
  const browser = await chromium.launch({ channel: "chromium" });
  t.after(() => browser.close());
  const url = server.resolvedUrls.local[0];
  assert.match(url, /\/BreakUI\/$/);
  for (const width of [320, 390, 768, 1024, 1440]) {
    const page = await browser.newPage({
      viewport: { width, height: 850 },
      reducedMotion: "reduce",
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(url);
    const issue = page.locator('[role="tabpanel"]:visible .measurement');
    const box = page.locator('[role="tabpanel"]:visible .receipt');
    const stage = page.locator('[role="tabpanel"]:visible .receipt-stage');
    await issue.waitFor();
    const checkBounds = async () => {
      const rect = await box.boundingBox();
      const parent = await stage.boundingBox();
      assert.ok(
        rect.x >= parent.x &&
          rect.x + rect.width <= parent.x + parent.width + 0.5,
        "receipt stays inside demo",
      );
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      assert.equal(await page.locator(".reveal-pending").count(), 0);
    };
    await checkBounds();
    {
      const old = Number((await issue.innerText()).match(/超出 (\d+) px/)[1]);
      const slider = page.getByRole("slider", { name: "容器宽度上限" });
      await slider.focus();
      await slider.press("Home");
      await page.waitForFunction((previous) => {
        const value = document
          .querySelector('[role="tabpanel"]:not([hidden]) .measurement')
          ?.textContent?.match(/超出 (\d+) px/)?.[1];
        return Number(value) > previous;
      }, old);
      assert.equal(await slider.inputValue(), "180");
      const newValue = Number(
        (await issue.innerText()).match(/超出 (\d+) px/)[1],
      );
      assert.ok(newValue > old, "narrowing preview increases overflow");
      assert.equal(Math.round((await box.boundingBox()).width), 180);
      await checkBounds();
      await page.getByRole("button", { name: "重置演示" }).click();
      assert.equal(await slider.inputValue(), "380");
      assert.match(await issue.innerText(), /标题被裁切/);
    }
    await page.getByRole("tab", { name: "大额数字" }).click();
    await page.getByText("金额被裁切").waitFor();
    await checkBounds();
    const response = await page.request.get(
      new URL("react-bits-license.txt", url).href,
    );
    assert.ok(response.ok());
    assert.match(await response.text(), /Copyright \(c\) 2026 David Haz/);
    assert.deepEqual(errors, []);
    await page.close();
  }

  const motion = await browser.newPage({
    viewport: { width: 1440, height: 850 },
    reducedMotion: "no-preference",
  });
  const errors = [];
  motion.on("pageerror", (e) => errors.push(e.message));
  await motion.goto(url);
  await motion.getByRole("link", { name: "下载 BreakUI" }).hover();
  await motion.waitForFunction(() =>
    document.querySelector(".hero-actions [data-magnet-active]"),
  );
  const card = motion.locator(".feature-card").first();
  await card.scrollIntoViewIfNeeded();
  await motion.waitForFunction(
    () =>
      !document
        .querySelector(".features article")
        ?.classList.contains("reveal-pending"),
  );
  await card.hover();
  await motion.waitForFunction(
    () =>
      Number(
        getComputedStyle(
          document.querySelector(".feature-card .spotlight-card__light"),
        ).opacity,
      ) > 0.005,
  );
  assert.ok(
    await motion.evaluate(
      () =>
        Number(
          getComputedStyle(document.documentElement).getPropertyValue(
            "--scroll-progress",
          ),
        ) > 0,
    ),
  );
  await motion.emulateMedia({ reducedMotion: "reduce" });
  await motion.waitForFunction(
    () => !document.querySelector(".reveal-pending"),
  );
  assert.deepEqual(errors, []);
});
