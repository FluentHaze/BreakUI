import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  ScanLine,
  MousePointer2,
  RotateCcw,
  ImageOff,
  Type,
  CaseSensitive,
  Hash,
  Globe,
  Languages,
  Contrast,
  EyeOff,
  ALargeSmall,
  SlidersHorizontal,
  ListChecks,
  Sun,
  Moon,
  Monitor,
  MousePointerClick,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { connect, run, useSession } from "@/lib/session";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Choice, defaults, presets, samples } from "./options";
import { Findings } from "./findings";
import type { Settings } from "@/lib/engine";
import "./style.css";

function Theme() {
  const modes = ["system", "light", "dark"] as const;
  const [mode, setMode] = useState(0);
  useEffect(() => {
    void chrome.storage.local.get("theme").then(({ theme }) => {
      setMode(
        Math.max(
          0,
          modes.findIndex((value) => value === theme),
        ),
      );
    });
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = modes[mode];
  }, [mode]);
  const Icon = [Monitor, Sun, Moon][mode]!;
  const title = "主题 · " + ["跟随系统", "浅色", "深色"][mode] + "，点击切换";
  return (
    <Button
      variant="ghost"
      size="icon"
      title={title}
      aria-label={title}
      onClick={() => {
        const next = (mode + 1) % 3;
        setMode(next);
        void chrome.storage.local.set({ theme: modes[next] });
      }}
    >
      <Icon />
    </Button>
  );
}

function Controls({
  settings,
  picking,
}: {
  settings: Settings;
  picking: boolean;
}) {
  const [draft, setDraft] = useState<Partial<Pick<Settings, "text" | "font">>>(
    {},
  );
  const values = { ...settings, ...draft };
  function apply(change: Partial<Settings>) {
    void run({ action: "apply", settings: { ...settings, ...change } });
  }
  return (
    <section className="controls">
      <h2>快速场景</h2>
      <div className="presets">
        {Object.entries(presets).map(([name, values]) => (
          <Button
            key={name}
            size="sm"
            variant="outline"
            onClick={() =>
              void run({
                action: "apply",
                settings: { ...defaults, ...values },
              })
            }
          >
            {name}
          </Button>
        ))}
      </div>
      <div className="row">
        <h2>文案样本</h2>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => void run({ action: "apply", settings: defaults })}
        >
          清除模拟
        </Button>
      </div>
      <Choice
        label="文案样本"
        disabled={picking}
        options={samples}
        value={settings.sample ?? "original"}
        change={(sample) => apply({ sample })}
      />

      {(
        [
          ["text", "文本长度", Type, 500, 50],
          ["font", "字体大小", CaseSensitive, 200, 10],
        ] as const
      ).map(([key, label, Icon, max, step]) => (
        <div key={key} className="range">
          <div className="row">
            <Icon />
            <span>{label}</span>
            <output>{values[key]}%</output>
          </div>
          <Slider
            disabled={picking}
            aria-label={label}
            min={100}
            max={max}
            step={step}
            value={[values[key]]}
            onValueChange={([v]) => setDraft({ [key]: v! })}
            onValueCommit={([v]) => {
              apply({ [key]: v! });
              requestAnimationFrame(() => setDraft({}));
            }}
          />
        </div>
      ))}
      {(
        [
          ["numbers", "超大数字", Hash, "999,999,999.99"],
          ["images", "图片加载失败", ImageOff, "会触发网页自身的错误处理"],
          ["hideImages", "隐藏图片", EyeOff, "保留原有布局空间"],
          ["rtl", "从右到左", Languages, "模拟 RTL 排版"],
          ["systemFont", "系统字体", ALargeSmall, "覆盖文字的字体族"],
          ["grayscale", "灰阶预览", Contrast, "查看界面是否仅靠颜色传达信息"],
        ] as const
      ).map(([key, label, Icon, hint]) => (
        <label className="row toggle" key={key}>
          <Icon />
          <span>
            {label}
            <small>{hint}</small>
          </span>
          <Switch
            aria-label={label}
            checked={!!settings[key]}
            onCheckedChange={(value) =>
              apply({
                [key]: value,
                ...(value && key === "images"
                  ? { hideImages: false }
                  : value && key === "hideImages"
                    ? { images: false }
                    : {}),
              })
            }
          />
        </label>
      ))}
    </section>
  );
}

function App() {
  const { tab, host, result: r, busy, error } = useSession();
  const [view, setView] = useState("simulate");
  useEffect(connect, []);
  useEffect(() => setView("simulate"), [tab]);
  useEffect(() => {
    if (!r?.picking || busy) return;
    const timer = setInterval(() => void run(), 350);
    return () => clearInterval(timer);
  }, [r?.picking, busy]);
  return (
    <>
      <header className="row">
        <div className="logo">
          <ScanLine />
        </div>
        <h1>BreakUI</h1>
        <Theme />
      </header>
      {r ? (
        <main key={tab}>
          <div className="row host">
            <Globe />
            <span>{host}</span>
            <Badge variant="secondary">{r.scope ? "局部" : "整页"}</Badge>
          </div>
          <div className="row scope">
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => void run({ action: "pick" })}
            >
              <MousePointer2 />
              {r.picking ? "取消选取" : "选取元素"}
            </Button>
            {r.scope && (
              <Button
                variant="ghost"
                disabled={busy}
                onClick={() => void run({ action: "page" })}
              >
                切回整页
              </Button>
            )}
          </div>
          {r.picking ? (
            <p role="status">在网页中点击目标元素，按 Esc 取消。</p>
          ) : (
            r.scope && <code>{r.scope}</code>
          )}
          <Tabs value={view} onValueChange={setView}>
            <TabsList className="w-full">
              <TabsTrigger value="simulate">
                <SlidersHorizontal />
                模拟
              </TabsTrigger>
              <TabsTrigger value="report">
                <ListChecks />
                诊断{r.scanned ? " · " + r.issues.length : ""}
              </TabsTrigger>
            </TabsList>
            <TabsContent value="simulate">
              <div className="row baseline">
                <span role="status">
                  {r.baseline
                    ? "基准已记录 · " + r.baseline.length + " 项"
                    : "对比模拟前后的问题"}
                </span>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={busy || r.picking}
                  onClick={() => void run({ action: "baseline" })}
                >
                  {r.baseline ? "更新基准" : "记录基准"}
                </Button>
              </div>
              <fieldset disabled={r.picking} aria-busy={busy}>
                <Controls settings={r.settings} picking={r.picking} />
              </fieldset>
            </TabsContent>
            <TabsContent value="report">
              {r.scanned ? (
                <Findings result={r} />
              ) : (
                <section className="guide">
                  <h2>检查当前范围</h2>
                  <p>点击下方「开始检测」，定位需要人工复核的界面问题。</p>
                  <h2>页面布局</h2>
                  <p>横向溢出、文字裁切</p>
                  <h2>交互与可访问性</h2>
                  <p>点击区域偏小、控件可能缺少名称</p>
                  <h2>图片资源</h2>
                  <p>缺少替代文字、图片加载失败</p>
                </section>
              )}
            </TabsContent>
          </Tabs>
        </main>
      ) : (
        <main className="empty">
          <MousePointerClick />
          <h2>{error ? "连接测试页面" : "正在连接…"}</h2>
          <p role="status">{error}</p>
          {error && (
            <Button variant="outline" onClick={() => void run()}>
              重新连接
            </Button>
          )}
        </main>
      )}
      {r && (
        <footer>
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => {
              setView("simulate");
              void run({ action: "reset" });
            }}
          >
            <RotateCcw />
            恢复
          </Button>
          <Button
            disabled={busy || r.picking}
            onClick={async () => {
              await run({ action: "scan" });
              setView("report");
              requestAnimationFrame(() =>
                document.querySelector("main")?.scrollTo(0, 0),
              );
            }}
          >
            <ScanLine />
            {r.scanned ? "重新检测" : "开始检测"}
          </Button>
        </footer>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
