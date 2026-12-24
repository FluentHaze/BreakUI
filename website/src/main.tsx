import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowRight,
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
  Monitor,
  RotateCcw,
  GitBranch,
  PanelsTopLeft,
  PanelTop,
  Focus,
  Globe2,
  ListFilter,
  Check,
  Terminal,
  Waypoints,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import Magnet from "./bits/Magnet";
import SpotlightCard from "./bits/SpotlightCard";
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
type Scene = (typeof scenes)[number];

function useScrollEffects() {
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let observer: IntersectionObserver | undefined;
    const elements = [
      ...document.querySelectorAll<HTMLElement>("[data-reveal]"),
    ];
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      document.documentElement.style.setProperty(
        "--scroll-progress",
        String(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0),
      );
    };
    const setup = () => {
      observer?.disconnect();
      elements.forEach((node) => node.classList.remove("reveal-pending"));
      if (reduced.matches || !("IntersectionObserver" in window)) return;
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries)
            if (entry.isIntersecting) {
              entry.target.classList.remove("reveal-pending");
              observer?.unobserve(entry.target);
            }
        },
        { threshold: 0.06 },
      );
      for (const node of elements) {
        if (node.getBoundingClientRect().top < window.innerHeight) continue;
        node.classList.add("reveal-pending");
        observer.observe(node);
      }
    };
    setup();
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    reduced.addEventListener("change", setup);
    return () => {
      observer?.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      reduced.removeEventListener("change", setup);
      elements.forEach((node) => node.classList.remove("reveal-pending"));
    };
  }, []);
}

function Order({ scene, width }: { scene: Scene; width: number }) {
  const [extra, setExtra] = useState(0);
  const [actualWidth, setActualWidth] = useState(width);
  const receipt = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const amount = scene.id === "amount";
  useLayoutEffect(() => {
    const el = label.current;
    const box = receipt.current;
    if (!el || !box) return;
    const measure = () => {
      setExtra(Math.max(0, el.scrollWidth - el.clientWidth));
      setActualWidth(Math.round(box.getBoundingClientRect().width));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    observer.observe(box);
    return () => observer.disconnect();
  }, [scene.id]);
  const issue = extra > 0;
  return (
    <div className="example">
      <div className="receipt-stage">
        <div className="receipt" ref={receipt} style={{ width }}>
          <div className="receipt-head">
            <strong>订单详情</strong>
            <span>#0042</span>
          </div>
          <div className="item">
            <div className="cover" aria-hidden="true">
              <Layers strokeWidth={1.4} />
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
          <div className="ruler" aria-hidden="true">
            <span />
            {actualWidth}px 实际宽度
            <span />
          </div>
        </div>
      </div>
      <div className="measurement" data-error={issue} aria-live="polite">
        <div className="result-symbol">
          {issue ? <CircleAlert /> : <CheckCircle2 />}
        </div>
        <div className="result-info">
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
  const [sceneId, setSceneId] = useState("long");
  const [width, setWidth] = useState(380);
  return (
    <section id="demo" aria-label="互动演示" className="demo" data-reveal>
      <div className="window-head">
        <div className="window-title">
          <span className="window-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span>
            BreakUI <span className="muted">/ Stress lab</span>
          </span>
        </div>
        <span className="demo-live">
          <i /> 实时测量
        </span>
      </div>
      <div className="demo-shell">
        <aside className="demo-sidebar" aria-hidden="true">
          <span className="side-icon selected">
            <ScanLine />
          </span>
          <span className="side-icon">
            <PanelsTopLeft />
          </span>
          <span className="side-icon">
            <ListFilter />
          </span>
          <span className="side-icon">
            <FileText />
          </span>
        </aside>
        <div className="demo-workspace">
          <div className="demo-head">
            <div>
              <span className="section-kicker">PLAYGROUND / 01</span>
              <h2>看看界面在哪断裂。</h2>
            </div>
            <button
              className="icon-button"
              onClick={() => {
                setSceneId("long");
                setWidth(380);
              }}
              aria-label="重置演示"
              title="重置演示"
            >
              <RotateCcw />
            </button>
          </div>
          <Tabs value={sceneId} onValueChange={setSceneId}>
            <TabsList className="w-full" aria-label="模拟场景">
              {scenes.map((scene) => (
                <TabsTrigger key={scene.id} value={scene.id}>
                  {scene.name}
                </TabsTrigger>
              ))}
            </TabsList>
            {scenes.map((scene) => (
              <TabsContent value={scene.id} key={scene.id}>
                <Order scene={scene} width={width} />
              </TabsContent>
            ))}
          </Tabs>
          <div className="viewport-control">
            <label htmlFor="preview-width">
              <Monitor /> 容器宽度上限
            </label>
            <output htmlFor="preview-width">{width}px</output>
            <input
              id="preview-width"
              type="range"
              min={180}
              max={420}
              step={10}
              value={width}
              style={
                {
                  "--range-progress": `${(width - 180) / 2.4}%`,
                } as React.CSSProperties
              }
              onChange={(e) => setWidth(Number(e.target.value))}
            />
          </div>
          <p className="demo-note">
            <span>●</span> 通过浏览器实际测量溢出宽度，只操作此订单示例。
          </p>
        </div>
      </div>
      <div className="window-footer">
        <span>
          <ShieldCheck /> 本站演示 · 无需安装
        </span>
        <span>RESIZE / COMPARE / FIX</span>
      </div>
    </section>
  );
}

function Brand() {
  return (
    <a className="brand" href="#top" aria-label="BreakUI 首页">
      <img src="./icon.png" width="34" height="34" alt="" />
      <span>
        BreakUI<span className="brand-dot">.</span>
      </span>
    </a>
  );
}

const checks = [
  {
    icon: MoveHorizontal,
    name: "布局与文字",
    tag: "LAYOUT",
    details: "定位横向溢出与文字裁切，分清哪些内容需要换行，哪些属于有意截断。",
  },
  {
    icon: MousePointer2,
    name: "点击与识别",
    tag: "A11Y",
    details: "找出短边不足 24 像素的点击目标，复核控件是否具有便于识别的名称。",
  },
  {
    icon: Image,
    name: "图片与替代文字",
    tag: "ASSETS",
    details:
      "检查未能加载的图片和缺少 alt 的元素，确认资源异常时页面仍然可读。",
  },
];
const presets = [
  { icon: TextCursor, label: "长文案", desc: "验证可伸缩的文本" },
  { icon: Focus, label: "大字号", desc: "关注内容边界" },
  { icon: Globe2, label: "多语言", desc: "复核德语与阿语" },
  { icon: Image, label: "资源异常", desc: "无图 / 灰阶测试" },
];

function Site() {
  useScrollEffects();
  return (
    <>
      <a className="skip-link" href="#main">
        跳到主要内容
      </a>
      <header id="top">
        <div className="wrap header-inner">
          <Brand />
          <nav aria-label="主导航">
            <a href="#demo">互动演示</a>
            <a href="#checks">检测能力</a>
            <a href="#install">安装指南</a>
            <Button asChild variant="outline" size="sm">
              <a href={repo}>
                <GitBranch /> GitHub <ArrowUpRight data-icon="inline-end" />
              </a>
            </Button>
          </nav>
        </div>
        <div className="scroll-indicator" aria-hidden="true" />
      </header>
      <main id="main">
        <div className="hero-stage">
          <div className="wrap hero">
            <section className="intro">
              <div className="eyebrow">
                <span /> Chrome / Edge 浏览器扩展{" "}
                <span className="version-pill">V0.2.0</span>
              </div>
              <h1>
                上线前，
                <br />
                把界面
                <span className="accent-text">
                  推到极限<span className="accent-period">.</span>
                </span>
              </h1>
              <p className="hero-description">
                真实用户不会只输入理想的内容。用 BreakUI
                模拟长文案、大字号、多语言与资源异常，记录基准，定位新增问题。
              </p>
              <div className="hero-actions">
                <Magnet
                  innerClassName="magnet-inner"
                  padding={28}
                  maxOffset={5}
                  magnetStrength={4}
                >
                  <Button asChild size="lg" className="primary-action">
                    <a href={archive} download>
                      <ArrowDownToLine data-icon="inline-start" /> 下载 BreakUI{" "}
                      <ArrowRight data-icon="inline-end" />
                    </a>
                  </Button>
                </Magnet>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="secondary-action"
                >
                  <a href="#install">
                    如何安装 <ArrowDown data-icon="inline-end" />
                  </a>
                </Button>
              </div>
              <div className="hero-meta">
                <span>
                  <CheckCircle2 /> 本地运行
                </span>
                <span>
                  <CheckCircle2 /> 无需账号
                </span>
                <span>
                  <CheckCircle2 /> ZIP 安装包
                </span>
              </div>
            </section>
            <Demo />
          </div>
          <div className="wrap quick-strip" data-reveal>
            <div>
              <ScanLine />
              <strong>06</strong>
              <span>类界面检查</span>
            </div>
            <div>
              <Waypoints />
              <strong>01</strong>
              <span>同页基准对比</span>
            </div>
            <div>
              <ShieldCheck />
              <strong>LOCAL</strong>
              <span>页面内容不上传</span>
            </div>
          </div>
        </div>
        <section className="wrap checks" id="checks">
          <div className="section-head" data-reveal>
            <div>
              <span className="section-kicker">01 / INSPECTION</span>
              <h2>不止发现溢出。</h2>
            </div>
            <p>
              一次扫描，六类检查。支持整页检查或仅检查选中的组件，聚焦真正需要处理的新增问题。
            </p>
          </div>
          <div className="features">
            {checks.map(({ icon: Icon, name, tag, details }, index) => (
              <article
                key={name}
                data-reveal
                style={{ "--delay": `${index * 75}ms` } as React.CSSProperties}
              >
                <SpotlightCard
                  className="feature-card"
                  theme="light"
                  spotlightColor="#7770ed"
                  intensity={0.4}
                  borderGlow={0.5}
                  proximity={0}
                  flare={false}
                >
                  <div className="feature-top">
                    <span className="feature-icon">
                      <Icon />
                    </span>
                    <span className="card-index">
                      {tag} / 0{index + 1}
                    </span>
                  </div>
                  <h3>{name}</h3>
                  <p>{details}</p>
                  <span className="feature-bottom">
                    <span /> 现场测量
                  </span>
                </SpotlightCard>
              </article>
            ))}
          </div>
          <div className="section-head workflow-head" data-reveal>
            <div>
              <span className="section-kicker">02 / WORKFLOW</span>
              <h2>从发现到复现。</h2>
            </div>
            <p>
              不需要不断手动修改页面。保留测试前后的状态，再把能复现的问题交给开发者。
            </p>
          </div>
          <div className="workflow">
            <article className="workflow-card" data-reveal>
              <div className="workflow-label">
                <span className="feature-icon">
                  <TextCursor />
                </span>
                <span>01 · 基准 / 场景</span>
              </div>
              <h3>用同一页对照测试</h3>
              <p>
                记录基准，切换德语长文案、阿语镜像、无图灰阶等预设。勾选「仅看新增」，点击结果即可定位元素。
              </p>
              <div className="preset-grid" aria-label="插件预设场景">
                {presets.map(({ icon: Icon, label, desc }) => (
                  <div key={label} className="preset">
                    <Icon />
                    <span>
                      <strong>{label}</strong>
                      <small>{desc}</small>
                    </span>
                  </div>
                ))}
              </div>
            </article>
            <article className="workflow-card report-card" data-reveal>
              <div className="workflow-label">
                <span className="feature-icon">
                  <FileText />
                </span>
                <span>02 · 诊断 / 报告</span>
              </div>
              <h3>把复现条件一起带走</h3>
              <p>
                忽略有意的设计，导出筛选后的 Markdown
                报告，或将选择器、问题详情与复核建议复制给 AI。
              </p>
              <div className="report-sample" aria-label="Markdown 报告展示示意">
                <div className="report-head">
                  <span>
                    <Terminal /> report.md
                  </span>
                  <span>示意</span>
                </div>
                <pre>
                  <span>## 新增问题</span>
                  {"\n"}- 类型：文字裁切{"\n"}- 元素：<code>.order-title</code>
                  {"\n"}- 复核：换行或调整容器宽度
                </pre>
                <div className="report-footer">
                  <Check /> 可复现的问题描述
                </div>
              </div>
            </article>
          </div>
        </section>
        <section className="install" id="install">
          <div className="wrap install-grid" data-reveal>
            <div className="install-intro">
              <span className="section-kicker">03 / GET STARTED</span>
              <h2>
                准备好了？
                <br />
                开始压力测试。
              </h2>
              <p>
                适用于 Chromium 123 及以上版本。下载 ZIP
                安装包，通过开发者模式加载扩展。
              </p>
              <Magnet
                innerClassName="magnet-inner"
                padding={22}
                maxOffset={5}
                magnetStrength={4}
              >
                <Button asChild size="lg" className="primary-action">
                  <a href={archive} download>
                    <ArrowDownToLine data-icon="inline-start" /> 下载 ZIP 安装包{" "}
                    <ArrowRight data-icon="inline-end" />
                  </a>
                </Button>
              </Magnet>
              <small>v0.2.0 · 安装包不依赖网络服务</small>
            </div>
            <ol>
              <li>
                <span className="step-icon">
                  <ArrowDownToLine />
                </span>
                <div>
                  <h3>解压到固定目录</h3>
                  <p>
                    解压下载的 ZIP 文件。安装完成后，保留包含 manifest.json
                    的文件夹。
                  </p>
                </div>
              </li>
              <li>
                <span className="step-icon">
                  <PanelTop />
                </span>
                <div>
                  <h3>打开扩展管理页</h3>
                  <p>
                    Chrome 地址栏输入 <code>chrome://extensions</code>，Edge
                    输入 <code>edge://extensions</code>。
                  </p>
                </div>
              </li>
              <li>
                <span className="step-icon">
                  <ScanLine />
                </span>
                <div>
                  <h3>加载扩展，开始测试</h3>
                  <p>
                    开启「开发者模式」，选择「加载已解压的扩展程序」，选中刚才的文件夹。打开测试网页，点击工具栏的
                    BreakUI 图标。
                  </p>
                </div>
              </li>
            </ol>
          </div>
        </section>
        <aside className="wrap privacy" data-reveal>
          <div className="feature-icon">
            <ShieldCheck />
          </div>
          <div>
            <h3>你的页面留在本机。</h3>
            <p>
              插件只在授权后检查当前页面，不向外部服务发送页面内容。分享报告前请检查选择器中的敏感标识。图片失败模拟可能触发网站回调，建议在开发环境中使用，结束时点击「恢复」。
            </p>
          </div>
        </aside>
      </main>
      <footer>
        <div className="wrap footer-inner">
          <Brand />
          <small>
            由 FluentHaze 开发 ·{" "}
            <a href="./react-bits-license.txt">React Bits 许可</a>
          </small>
          <a href={repo + "/issues"}>
            反馈问题 <ArrowUpRight />
          </a>
        </div>
      </footer>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<Site />);
