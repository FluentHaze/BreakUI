# BreakUI 官网

[打开官网](https://fluenthaze.github.io/BreakUI/)

独立的 React + TypeScript + shadcn/ui + Tailwind CSS 站点，使用 Vite 构建。互动示例通过当前浏览器实际测量标题或金额超出容器的宽度，只操作本站提供的订单示例。

使用 Node.js 24 和 pnpm，在本目录运行以下命令。

```sh
pnpm install --frozen-lockfile
pnpm run dev
pnpm run build
pnpm exec playwright-core install chromium --no-shell
pnpm test
```

静态发布目录为 `dist`，所有资源采用相对路径。更新扩展版本时，同步替换 `public/downloads` 中的 ZIP、`src/main.tsx` 里的下载地址与版本号，并更新 `tests/site.mjs` 的校验路径。构建后再运行浏览器测试。
