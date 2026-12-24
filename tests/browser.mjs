import { test } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { cp, mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("侧栏与网页脚本协作，恢复时保留页面自身的更新", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "breakui-"));
  t.after(() => rm(dir, { force: true, recursive: true }));
  await cp(".output/chrome-mv3", dir, { recursive: true });
  const manifest = join(dir, "manifest.json");
  const config = JSON.parse(await readFile(manifest, "utf8"));
  assert.equal(config.host_permissions, undefined);
  // The test harness has no toolbar. Grant only the fixture origin in a disposable build.
  config.host_permissions = ["http://127.0.0.1/*"];
  await writeFile(manifest, JSON.stringify(config));
  const context = await chromium.launchPersistentContext("", {
    channel: "chromium",
    headless: true,
    args: ["--disable-extensions-except=" + dir, "--load-extension=" + dir],
  });
  t.after(() => context.close());
  context.setDefaultTimeout(6000);
  const worker =
    context.serviceWorkers()[0] ??
    (await context.waitForEvent("serviceworker"));
  const page = context.pages()[0];
  await page.route("http://127.0.0.1/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: '<div id="box" style="width:80px;white-space:nowrap">Total 42</div><b>Item 7</b><input value="123"><div contenteditable>42</div><img alt="test">',
    }),
  );
  await page.goto("http://127.0.0.1/");
  const panel = await context.newPage();
  // Display the panel document in a tab and target the fixture instead of that tab.
  await panel.addInitScript(() => {
    if (chrome.tabs) {
      const query = chrome.tabs.query.bind(chrome.tabs);
      chrome.tabs.query = () => query({ url: "http://127.0.0.1/*" });
    }
  });
  await panel.setViewportSize({ width: 320, height: 680 });
  await panel.goto(new URL("sidepanel.html", worker.url()).href);
  const click = (name) =>
    panel.getByRole("button", { name, exact: true }).click();
  const box = page.locator("#box");
  await click("选取元素");
  await box.click();
  await panel.getByText("局部", { exact: true }).waitFor();
  await panel.getByRole("slider", { name: "文本长度" }).press("End");
  await page.waitForFunction(
    () => document.querySelector("#box").textContent.length === 40,
  );
  await panel.getByRole("switch", { name: "超大数字" }).click();
  await page.waitForFunction(() =>
    document.querySelector("#box").textContent.includes("999,999"),
  );
  assert.equal(await page.locator("b").textContent(), "Item 7");
  await click("开始检测");
  await panel.locator(".issue").first().click();
  await click("复制给 AI");
  await panel.getByText("已复制提示词").waitFor();
  await click("恢复");
  await page.waitForFunction(
    () => document.querySelector("#box").textContent === "Total 42",
  );
  await panel.getByRole("slider", { name: "字体大小" }).press("End");
  await page.waitForFunction(
    () => getComputedStyle(document.querySelector("#box")).fontSize === "32px",
  );
  assert.equal(await box.textContent(), "Total 42");
  await panel.getByRole("switch", { name: "图片加载失败" }).click();
  await page.waitForFunction(() =>
    document.querySelector("img").src.startsWith("data:"),
  );
  await panel.getByRole("switch", { name: "超大数字" }).click();
  await page.waitForFunction(() =>
    document.querySelector("b").textContent.includes("999"),
  );
  assert.equal(await page.locator("[contenteditable]").textContent(), "42");
  assert.equal(await page.locator("input").inputValue(), "123");
  await page.locator("b").evaluate((el) => {
    el.firstChild.data = "Live 3";
  });
  await click("恢复");
  await page.waitForFunction(
    () => !document.querySelector("img").hasAttribute("src"),
  );
  assert.equal(await page.locator("b").textContent(), "Live 3");
  assert.equal(await box.evaluate((el) => el.style.fontSize), "");
  await click("选取元素");
  await page.keyboard.press("Escape");
  await panel.getByRole("button", { name: "选取元素" }).waitFor();
  for (const mode of ["light", "dark"]) {
    await panel.emulateMedia({ colorScheme: mode, reducedMotion: "reduce" });
    await panel.setViewportSize({
      width: mode === "light" ? 360 : 260,
      height: 660,
    });
    assert.equal(
      await panel.evaluate(
        () =>
          document.querySelector("main").scrollWidth <=
          document.querySelector("main").clientWidth,
      ),
      true,
    );
    if (process.env.PREVIEW)
      await panel.screenshot({
        path: join(process.env.PREVIEW, mode + ".png"),
      });
  }

  await click("记录基准");
  await panel.getByText(/基准已记录/).waitFor();
  await click("阿语镜像");
  await page.waitForFunction(() => document.body.style.direction === "rtl");
  assert.match(await box.textContent(), /الحساب/);
  await click("无图灰阶");
  await page.waitForFunction(() =>
    document.body.style.filter.includes("grayscale"),
  );
  assert.equal(
    await page.locator("img").evaluate((el) => el.style.visibility),
    "hidden",
  );
  assert.equal(
    await page.locator("body").evaluate((el) => el.style.direction),
    "",
  );
  await click("清除模拟");
  await panel.getByRole("combobox", { name: "文案样本" }).click();
  await panel.getByRole("option", { name: "空白内容" }).click();
  await page.waitForFunction(() => !document.querySelector("#box").textContent);
  await click("连续长串");
  await page.waitForFunction(() =>
    document.querySelector("#box").textContent.includes("Unbroken"),
  );
  await click("开始检测");
  await panel.getByRole("switch", { name: "仅看新增" }).click();
  await panel.getByRole("combobox", { name: "问题类型" }).click();
  await panel.getByRole("option", { name: "横向溢出" }).click();
  await panel.locator(".issue").filter({ hasText: "#box" }).waitFor();
  const pending = panel.waitForEvent("download");
  await click("导出报告");
  const report = await readFile(await (await pending).path(), "utf8");
  assert.match(report, /#box/);
  assert.match(report, /仅新增/);
  assert.doesNotMatch(report, /图片缺少 alt/);
  if (process.env.PREVIEW)
    await panel.screenshot({ path: join(process.env.PREVIEW, "report.png") });
  await panel.getByRole("button", { name: "忽略 横向溢出" }).first().click();
  await click("重新检测");
  await panel.locator(".issue").filter({ hasText: "#box" }).waitFor();
  await click("恢复");
  await page.waitForFunction(
    () => document.querySelector("#box").textContent === "Total 42",
  );
  assert.equal(
    await page.locator("img").evaluate((el) => el.style.visibility),
    "",
  );
  assert.equal(
    await page.locator("body").evaluate((el) => el.style.filter),
    "",
  );
});
