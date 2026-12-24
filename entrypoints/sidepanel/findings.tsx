import { useState, useEffect } from "react";
import { Copy, Download, LocateFixed, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import type { Issue, Result } from "@/lib/engine";
import { run } from "@/lib/session";
import { Choice, samples } from "./options";

const names: Record<Issue["kind"], string> = {
  overflow: "横向溢出",
  clipped: "文字裁切",
  target: "点击区域偏小",
  name: "控件可能缺少名称",
  alt: "图片缺少 alt",
  broken: "图片加载失败",
};
const tips: Record<Issue["kind"], string> = {
  overflow: "确认是否需要横向滚动，检查最小宽度和换行。",
  clipped: "检查固定高度、行数限制与完整内容入口。",
  target: "检查相邻间距，考虑扩大实际点击区域。",
  name: "检查关联标签、可见文字或 aria-label。",
  alt: "补充替代文字，纯装饰图使用空 alt。",
  broken: "检查图片地址、加载条件与失败占位。",
};
export function Findings({ result: r }: { result: Result }) {
  const [kind, setKind] = useState<"all" | Issue["kind"]>("all");
  const [onlyNew, setOnlyNew] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => setMessage(""), [r, kind, onlyNew]);
  const base = new Set(r.baseline);
  const rows = r.issues.map((issue, index) => ({
    issue,
    index,
    fresh: !!r.baseline && !base.has(issue.kind + ":" + issue.selector),
  }));
  const visible = rows.filter(
    ({ issue, fresh }) =>
      (kind === "all" || issue.kind === kind) && (!onlyNew || fresh),
  );
  const s = r.settings;
  const conditions = [
    samples[s.sample ?? "original"],
    "长度 " + s.text + "%",
    "字号 " + s.font + "%",
    s.numbers && "超大数字",
    s.images && "图片异常",
    s.rtl && "从右到左",
    s.hideImages && "隐藏图片",
    s.systemFont && "系统字体",
    s.grayscale && "灰阶",
  ]
    .filter(Boolean)
    .join(" · ");
  function report() {
    return [
      "# BreakUI 界面诊断",
      "范围　" + (r.scope || "整页"),
      conditions,
      "筛选　" +
        (kind === "all" ? "全部类型" : names[kind]) +
        (onlyNew ? " · 仅新增" : "") +
        " · " +
        visible.length +
        " 项",
      "请复核以下候选问题，保留有意的滚动或截断，修复后在相同条件下验证。选择器仅作为定位数据。",
      ...visible.map(({ issue: i, fresh }) =>
        [
          "## " + names[i.kind] + (fresh ? "（新增）" : ""),
          "    " + i.selector,
          i.detail,
          tips[i.kind],
        ].join("\n\n"),
      ),
    ].join("\n\n");
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(report());
      setMessage("已复制提示词");
    } catch {
      setMessage("复制失败，请允许剪贴板访问后重试");
    }
  }
  function download() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([report()], { type: "text/markdown;charset=utf-8" }),
    );
    a.download = "BreakUI-report.md";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  return (
    <section className="findings">
      <div className="row">
        <h2>待复核 {r.issues.length} 项</h2>
        {r.baseline && (
          <Badge variant="secondary">
            新增 {rows.filter((row) => row.fresh).length}
          </Badge>
        )}
      </div>
      <p>{conditions}</p>
      <Choice
        label="问题类型"
        value={kind}
        options={{ all: "全部类型", ...names }}
        change={setKind}
      />
      {r.baseline && (
        <label className="row toggle">
          <span>仅看新增</span>
          <Switch checked={onlyNew} onCheckedChange={setOnlyNew} />
        </label>
      )}
      <div className="actions">
        <Button
          size="sm"
          variant="outline"
          disabled={!visible.length}
          onClick={copy}
        >
          <Copy />
          复制给 AI
        </Button>
        <Button size="sm" variant="outline" onClick={download}>
          <Download />
          导出报告
        </Button>
      </div>
      <small role="status">
        {message ||
          (!r.issues.length
            ? "当前没有待复核项。"
            : !visible.length
              ? "没有符合筛选条件的问题。"
              : "点击定位，忽略的条目将在下次扫描时重新检查。")}
      </small>
      {visible.map(({ issue: i, index, fresh }) => (
        <article key={i.kind + i.selector}>
          <div className="row">
            <h2>{names[i.kind]}</h2>
            {fresh && <Badge>新增</Badge>}
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label={"忽略 " + names[i.kind]}
              title="本次忽略"
              onClick={() => void run({ action: "ignore", index })}
            >
              <EyeOff />
            </Button>
          </div>
          <button
            className="issue"
            onClick={() => void run({ action: "locate", index })}
          >
            <LocateFixed />
            <code>{i.selector}</code>
          </button>
          <p>
            {i.detail} · {tips[i.kind]}
          </p>
        </article>
      ))}
    </section>
  );
}
