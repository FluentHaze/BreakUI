import { defineConfig } from "wxt";
import tailwindcss from "@tailwindcss/vite";
export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  vite: () => ({ plugins: [tailwindcss()] }),
  manifest: {
    name: "BreakUI",
    description:
      "模拟内容与国际化场景，对比布局、可访问性和图片问题，导出诊断报告。",
    permissions: ["activeTab", "scripting", "sidePanel", "storage"],
    action: { default_title: "打开 BreakUI" },
    minimum_chrome_version: "123",
  },
});
