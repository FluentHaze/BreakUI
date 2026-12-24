import { useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowUpRight,
  CheckCircle2,
  CircleAlert,
  FileText,
  Image,
  Layers,
  MousePointer2,
  MoveHorizontal,
  ScanLine,
  ShieldCheck,
  TextCursor,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import "./style.css";

const repo = "https://github.com/FluentHaze/BreakUI";
const archive = "./downloads/breakui-0.2.0-chrome.zip";
const scenes = [
  {
    id: "original",
    name: "原始页面",
    title: "设计系统入门",
    price: "¥ 128.00",
  },
  {
    id: "long",
    name: "长文案",
    title: "从零搭建一套可扩展的多端设计系统与组件库：从设计规范到工程落地",
    price: "¥ 128.00",
  },
  {
    id: "amount",
    name: "大额数字",
    title: "设计系统入门",
    price: "¥ 999,999,999.99",
  },
];

function Order({ scene }: { scene: (typeof scenes)[number] }) {
  const [extra, setExtra] = useState(0);
  const label = useRef<HTMLSpanElement>(null);
  const amount = scene.id === "amount";
  useLayoutEffect(() => {
    const el = label.current!;
    const measure = () =>
      setExtra(Math.max(0, el.scrollWidth - el.clientWidth));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const issue = extra > 0;
  return (
    <div className="example">
      <div className="receipt">
        <div className="receipt-head">
          <strong>订单详情</strong>
          <span># 0042</span>
        </div>
        <div className="item">
          <div className="cover" aria-hidden="true">
            <Layers strokeWidth={1.3} />
          </div>
          <div className="line">
            <span
              className="field"
              data-warning={!amount && issue}
              ref={amount ? undefined : label}
            >
              {scene.title}
            </span>
            <span>电子书 · 1 本</span>
          </div>
        </div>
        <div className="total">
          <span>应付金额</span>
          <span
            className="field price"
            data-warning={amount && issue}
            ref={amount ? label : undefined}
          >
            {scene.price}
          </span>
        </div>
      </div>
      <div className="measurement" data-error={issue} aria-live="polite">
        {issue ? <CircleAlert /> : <CheckCircle2 />}
        <div>
          <strong>
            {issue ? (amount ? "金额被裁切" : "标题被裁切") : "内容完整显示"}
          </strong>
          <code>{amount ? ".order-price" : ".order-title"}</code>
        </div>
        <b>{issue ? "超出 " + extra + " px" : "通过"}</b>
      </div>
    </div>
  );
}

function Demo() {
  return (
    <section aria-label="互动演示" className="demo">
      <div className="demo-head">
        <span>
          <ScanLine />
          互动演示
        </span>
        <span>切换场景查看结果</span>
      </div>
      <Tabs defaultValue="long">
        <TabsList className="w-full" aria-label="模拟场景">
          {scenes.map((scene) => (
            <TabsTrigger key={scene.id} value={scene.id}>
              {scene.name}
            </TabsTrigger>
          ))}
        </TabsList>
        {scenes.map((scene) => (
          <TabsContent value={scene.id} key={scene.id}>
            <Order scene={scene} />
          </TabsContent>
        ))}
      </Tabs>
    </section>
  );
}
function Brand() {
  return (
    <a className="brand" href="#top" aria-label="BreakUI 首页">
      <img src="./icon.png" width="32" height="32" alt="" />
      BreakUI
    </a>
  );
}

const checks = [
  {
    icon: MoveHorizontal,
    name: "布局与文字",
    details: "定位横向溢出和文字裁切，分清哪些内容需要换行，哪些属于有意截断。",
  },
  {
    icon: MousePointer2,
    name: "点击与识别",
    details: "找出短边不足 24 像素的点击目标，复核控件有没有便于识别的名称。",
  },
  {
    icon: Image,
    name: "图片与替代文字",
    details:
      "检查未能加载的图片和缺少 alt 的元素，确认资源异常时页面仍然可读。",
  },
];

function Site() {
  return (
    <>
      <header id="top">
        <div className="wrap">
          <Brand />
          <nav aria-label="主导航">
            <a href="#checks">检测能力</a>
            <a href="#install">安装指南</a>
            <Button asChild variant="outline" size="sm">
              <a href={repo}>
                GitHub
                <ArrowUpRight data-icon="inline-end" />
              </a>
            </Button>
          </nav>
        </div>
      </header>
      <main>
        <div className="wrap hero">
          <section className="intro">
            <div className="eyebrow">
              <span></span>Chrome / Edge 浏览器扩展
            </div>
            <h1>
              上线之前，
              <br />
              <span className="selection">
                测出界面极限<i aria-hidden="true"></i>
              </span>
            </h1>
            <p>
              在网页上模拟长文案、大字号和多语言排版。记录测试前的状态，快速定位新增的界面问题。
            </p>
            <div className="hero-actions">
              <Button asChild size="lg">
                <a href={archive} download>
                  <ArrowDownToLine data-icon="inline-start" />
                  下载 BreakUI
                </a>
              </Button>
              <Button asChild size="lg" variant="ghost">
                <a href="#install">
                  如何安装
                  <ArrowDown data-icon="inline-end" />
                </a>
              </Button>
            </div>
            <small>v0.2.0　/　ZIP 安装包　/　本地运行</small>
          </section>
          <Demo />
        </div>
        <section className="wrap checks" id="checks">
          <div className="section-head">
            <h2>一次扫描，六类检查</h2>
            <p>可以检查整页，也可以只选一个组件。</p>
          </div>
          <div className="features">
            {checks.map(({ icon: Icon, name, details }) => (
              <article key={name}>
                <Icon />
                <h3>{name}</h3>
                <p>{details}</p>
              </article>
            ))}
          </div>
          <div className="workflow">
            <article>
              <TextCursor />
              <h3>用同一页对照测试</h3>
              <p>
                先记录基准，再切换德语长文案、阿语镜像、无图灰阶等预设。勾选「仅看新增」，点击结果即可定位元素。
              </p>
            </article>
            <article>
              <FileText />
              <h3>把复现条件一起带走</h3>
              <p>
                忽略有意的设计，导出筛选后的 Markdown
                报告，或将选择器、问题详情和复核建议复制给 AI。
              </p>
            </article>
          </div>
        </section>
        <section className="install" id="install">
          <div className="wrap install-grid">
            <div>
              <h2>安装 BreakUI</h2>
              <p>适用于 Chromium 123 及以上版本。</p>
              <Button asChild size="lg">
                <a href={archive} download>
                  <ArrowDownToLine data-icon="inline-start" />
                  下载 ZIP 安装包
                </a>
              </Button>
            </div>
            <ol>
              <li>
                <h3>解压到固定目录</h3>
                <p>
                  解压下载的 ZIP 文件。安装完成后，保留包含 manifest.json
                  的文件夹。
                </p>
              </li>
              <li>
                <h3>打开扩展管理页</h3>
                <p>
                  在 Chrome 地址栏输入 <code>chrome://extensions</code>，Edge
                  则输入 <code>edge://extensions</code>。
                </p>
              </li>
              <li>
                <h3>加载扩展，开始测试</h3>
                <p>
                  开启「开发者模式」，选择「加载已解压的扩展程序」并选中刚才的文件夹。打开测试网页，点击工具栏的
                  BreakUI 图标。
                </p>
              </li>
            </ol>
          </div>
        </section>
        <aside className="wrap privacy">
          <ShieldCheck />
          <div>
            <h3>你的页面留在本机</h3>
            <p>
              插件只在授权后检查当前页面，不向外部服务发送页面内容。分享报告前请检查选择器中的敏感标识。图片失败模拟可能触发网站回调，建议在开发环境中使用，结束时点击「恢复」。
            </p>
          </div>
        </aside>
      </main>
      <footer>
        <div className="wrap">
          <Brand />
          <a href={repo + "/issues"}>
            反馈问题 <ArrowUpRight />
          </a>
        </div>
      </footer>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<Site />);
