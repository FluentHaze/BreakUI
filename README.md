# BreakUI

[产品官网](https://fluenthaze.github.io/BreakUI/) · [下载 v0.2.0](https://fluenthaze.github.io/BreakUI/downloads/breakui-0.2.0-chrome.zip)

在 Chrome 或 Edge 的侧栏中测试当前网页。组合内容、国际化和显示条件，对比测试前后的布局、交互和图片问题，导出 Markdown 报告。使用 WXT、React、TypeScript、Tailwind CSS、shadcn/ui（Radix）、Lucide 和 Zustand。

## 本地安装

1. 使用 Chromium 123 或更高版本的浏览器。将插件包解压到固定目录，或从源码运行下方构建命令。
2. 在 Chrome 打开 `chrome://extensions`，在 Edge 打开 `edge://extensions`。开启开发者模式，选择“加载已解压的扩展程序”，选中包含 manifest.json 的文件夹。源码构建目录为 `.output/chrome-mv3`。
3. 打开一个 HTTP 或 HTTPS 网页，点击工具栏的 BreakUI 图标。切换标签或跨站导航后，如提示授权，请再次点击图标。

## 从基准到报告

1. 先选择整页，或点击「选取元素」后在网页里点选区域。Esc 可取消。点击「记录基准」，保存当前范围和当前设置下的问题清单。
2. 套用快速场景，再按需调节文案、字号和开关。场景会替换现有条件。「清除模拟」保留当前选区和基准，「恢复」还会移除选区和基准。
3. 点击「开始检测」。诊断页支持按类型筛选和仅看新增。点击选择器定位，红框标出候选项，紫框标出当前目标。忽略只对本次结果有效。更改模拟条件后需重新检测。
4. 点击「导出报告」保存筛选后的 Markdown，或「复制给 AI」将同一份内容放入剪贴板。报告包含测试条件、选择器、问题详情与复核建议。分享前请检查选择器中的敏感标识。
5. 离开前点击「恢复」。关闭侧栏不会自动恢复，重新打开可继续操作。必要时刷新网页。

## 场景与诊断

- 六组预设涵盖长文案与金额、大字阅读、德语扩展、阿语镜像、无图灰阶和连续长串。另可模拟单字、空白、组合 Emoji、图片失败和系统字体。外语使用固定样本文案，不翻译网页。滑块松开后生效，可用方向键微调。
- 诊断检查横向溢出、文字裁切、点击区域短边不足 24 CSS 像素、可能没有名称的控件、缺少 alt 和加载失败的图片。结果是人工复核线索。刻意截断、内联链接和复杂的无障碍命名可能被标出，无法代替完整的可访问性审计。
- 基准保存在当前文档内，按问题类型与元素选择器匹配。相同位置的问题变严重不会计为新增，动态列表重排可能影响判断。切换选区、恢复或刷新网页会清除基准。
- 灰阶通过 CSS 滤镜实现，可能影响固定定位元素。隐藏图片会保留布局空间，与图片加载失败互斥。

## 边界和隐私

仅处理当前页主文档的常规 HTML，不穿透 iframe 或 Shadow DOM。测试针对当前 DOM 快照，动态渲染后可重新应用。跳过常见输入和编辑区域。图片测试会触发网页自身的错误处理，恢复不能撤销网站的回调、请求或数据变更。建议在开发环境测试。插件会尽量保留网站在模拟期间写入的新值。

使用 activeTab 和 scripting 在用户授权后运行测试，sidePanel 展示侧栏，storage 仅在本机保存主题选择。插件不向外部服务发送页面内容，不调用 AI 接口。

## 开发和验证

使用 Node.js 24 和 pnpm。

```sh
pnpm install --frozen-lockfile
pnpm run dev
pnpm run typecheck
pnpm run build
pnpm exec playwright-core install chromium --no-shell
pnpm test
pnpm run zip
```

浏览器测试在临时扩展副本中仅授权本地样例页，以独立标签打开侧栏文档并将当前页查询指向样例。它不覆盖浏览器工具栏的真实点击授权和原生侧栏容器。生产包不包含这些测试权限。

## 官网开发

官网在独立的 `website` 目录中，基于 React、shadcn/ui、Tailwind CSS 和 Vite。使用 `pnpm --dir website install --frozen-lockfile` 安装依赖，`pnpm --dir website dev` 启动开发服务。运行 `pnpm --dir website build`、`pnpm --dir website test` 验证。GitHub Pages 使用 `.github/workflows/pages.yml` 在 main 提交后独立构建、运行浏览器测试，通过后再发布 `website/dist`。更新插件时同步替换 `website/public/downloads` 中的 ZIP、页面版本和下载链接。
