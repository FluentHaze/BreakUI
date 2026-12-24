export type Settings = {
  text: number;
  sample?:
    "original" | "short" | "empty" | "token" | "german" | "arabic" | "emoji";
  rtl?: boolean;
  systemFont?: boolean;
  grayscale?: boolean;
  hideImages?: boolean;
  numbers: boolean;
  images: boolean;
  font: number;
};
export type Request = {
  action:
    | "baseline"
    | "status"
    | "apply"
    | "reset"
    | "pick"
    | "page"
    | "scan"
    | "locate"
    | "ignore";
  settings?: Settings;
  index?: number;
};
export type Issue = {
  kind: "overflow" | "clipped" | "target" | "name" | "alt" | "broken";
  selector: string;
  detail: string;
};
export type Result = {
  baseline?: string[];
  settings: Settings;
  scope: string;
  picking: boolean;
  issues: Issue[];
  scanned: boolean;
};

// executeScript serializes only this function. Keep its state in the extension's isolated world.
export function engine(request: Request): Result {
  type Undo = () => void;
  type Session = {
    result: Result;
    root?: HTMLElement;
    changes: Undo[];
    marks: Undo[];
    focus: Undo[];
    matches: HTMLElement[];
    stopPicking?: Undo;
  };
  const world = globalThis as typeof globalThis & { __breakUI?: Session };
  const defaults = { text: 100, numbers: false, images: false, font: 100 };
  const state: Session = (world.__breakUI ??= {
    result: {
      settings: defaults,
      scope: "",
      picking: false,
      issues: [],
      scanned: false,
    },
    changes: [],
    marks: [],
    focus: [],
    matches: [],
  });
  const { result, changes, marks } = state;

  function undo(stack: Undo[]) {
    while (stack.length) stack.pop()!();
  }

  // Restore only values still owned by the test, leaving subsequent app updates intact.
  function style(el: HTMLElement, key: string, value: string, stack: Undo[]) {
    const before = el.getAttribute("style");
    const old = el.style.getPropertyValue(key);
    const priority = el.style.getPropertyPriority(key);
    el.style.setProperty(key, value, "important");
    const after = el.getAttribute("style");
    const applied = el.style.getPropertyValue(key);
    stack.push(() => {
      if (el.getAttribute("style") === after) {
        if (before === null) el.removeAttribute("style");
        else el.setAttribute("style", before);
        return;
      }
      if (
        el.style.getPropertyValue(key) !== applied ||
        el.style.getPropertyPriority(key) !== "important"
      )
        return;
      el.style.setProperty(key, old, priority);
    });
  }

  function selector(el: HTMLElement) {
    const path: string[] = [];
    let node: HTMLElement | null = el;
    while (node) {
      if (node.id) {
        path.unshift("#" + CSS.escape(node.id));
        break;
      }
      let part = node.localName;
      if (node.classList.length) part += "." + CSS.escape(node.classList[0]!);
      if (node.parentElement && node.parentElement.children.length > 1) {
        part +=
          ":nth-child(" +
          (Array.prototype.indexOf.call(node.parentElement.children, node) +
            1) +
          ")";
      }
      path.unshift(part);
      if (node === document.body) break;
      node = node.parentElement;
    }
    return path.join(" > ");
  }

  function clearScan() {
    undo(state.focus);
    undo(marks);
    state.matches = [];
    result.issues = [];
    result.scanned = false;
  }

  function markMatches() {
    undo(state.focus);
    undo(marks);
    for (const el of new Set(state.matches)) {
      style(el, "outline", "2px solid #ef4444", marks);
      style(el, "outline-offset", "-2px", marks);
    }
  }

  function hasName(el: HTMLElement) {
    if (el.getAttribute("aria-label")?.trim() || el.title.trim()) return true;
    const refs = el.getAttribute("aria-labelledby")?.split(/\s+/);
    if (refs?.some((id) => document.getElementById(id)?.textContent?.trim()))
      return true;
    if (
      el instanceof HTMLInputElement ||
      el instanceof HTMLSelectElement ||
      el instanceof HTMLTextAreaElement ||
      el instanceof HTMLButtonElement
    ) {
      if (
        Array.from(el.labels ?? []).some((label) => label.textContent?.trim())
      )
        return true;
      if (el instanceof HTMLInputElement)
        return (
          ["submit", "reset"].includes(el.type) ||
          (el.type === "button" && !!el.value.trim()) ||
          (el.type === "image" && !!el.alt.trim())
        );
      if (!(el instanceof HTMLButtonElement)) return false;
    }
    return !!(
      el.textContent?.trim() ||
      el.querySelector<HTMLImageElement>("img[alt]")?.alt.trim()
    );
  }

  function scan() {
    clearScan();
    const root = state.root ?? document.documentElement;
    for (const el of [root, ...root.querySelectorAll("*")]) {
      if (
        !(el instanceof HTMLElement) ||
        !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })
      )
        continue;
      const report = (kind: Issue["kind"], detail: string) => {
        state.matches.push(el);
        result.issues.push({ kind, selector: selector(el), detail });
      };
      const css = getComputedStyle(el);
      const wide = el.clientWidth && el.scrollWidth > el.clientWidth + 1;
      const tall = el.clientHeight && el.scrollHeight > el.clientHeight + 1;
      const cutX = wide && ["hidden", "clip"].includes(css.overflowX);
      const cutY = tall && ["hidden", "clip"].includes(css.overflowY);
      if ((cutX || cutY) && el.textContent?.trim()) {
        const excess = cutX
          ? el.scrollWidth - el.clientWidth
          : el.scrollHeight - el.clientHeight;
        report(
          "clipped",
          (cutX ? "横向" : "纵向") +
            "裁切约 " +
            excess +
            "px，请确认是否有意截断",
        );
      } else if (
        wide &&
        (el === document.scrollingElement || css.overflowX === "visible")
      ) {
        report(
          "overflow",
          "容器 " + el.clientWidth + "px，内容 " + el.scrollWidth + "px",
        );
      }

      if (el instanceof HTMLImageElement) {
        if (
          !el.hasAttribute("alt") &&
          !el.closest(
            '[aria-hidden="true"], [role="presentation"], [role="none"]',
          )
        )
          report("alt", "未设置 alt，装饰图可使用空字符串");
        if (
          el.complete &&
          !el.naturalWidth &&
          (el.currentSrc || el.getAttribute("src"))
        )
          report("broken", "图片加载结束但无有效尺寸，请检查资源地址");
      }

      if (
        !el.matches(
          'button, a[href], input, select, textarea, [role="button"], [role="link"], [role="checkbox"], [role="switch"]',
        ) ||
        el.matches(':disabled, [aria-disabled="true"]') ||
        el.closest('[inert], [aria-hidden="true"]')
      )
        continue;
      const { width, height } = el.getBoundingClientRect();
      if (width && height && Math.min(width, height) < 24)
        report(
          "target",
          "点击区域 " +
            Math.round(width) +
            " × " +
            Math.round(height) +
            "px，请复核间距和热区",
        );
      if (!hasName(el))
        report("name", "未找到常见的控件名称，请检查标签或 ARIA 属性");
    }
    markMatches();
    result.scanned = true;
  }

  function breakImage(img: HTMLImageElement) {
    const replace = (el: Element, key: string, value: string) => {
      const before = el.getAttribute(key);
      el.setAttribute(key, value);
      changes.push(() => {
        if (el.getAttribute(key) !== value) return;
        if (before === null) el.removeAttribute(key);
        else el.setAttribute(key, before);
      });
    };
    if (img.parentElement instanceof HTMLPictureElement) {
      img.parentElement
        .querySelectorAll("source[srcset]")
        .forEach((source) => replace(source, "srcset", ""));
    }
    if (img.hasAttribute("srcset")) replace(img, "srcset", "");
    replace(img, "src", "data:image/png;base64,AA==");
  }

  function apply(settings: Settings) {
    clearScan();
    undo(changes);
    result.settings = settings;
    const root = state.root ?? document.body;
    const skip =
      'script,style,noscript,textarea,input,select,option,[contenteditable]:not([contenteditable="false"]),[role="textbox"],[hidden]';
    if (root.closest(skip)) return;
    if (settings.rtl) style(root, "direction", "rtl", changes);
    if (settings.grayscale) style(root, "filter", "grayscale(1)", changes);
    if (settings.hideImages) {
      const images =
        root instanceof HTMLImageElement
          ? [root]
          : root.querySelectorAll("img");
      for (const image of images)
        if (!image.closest(skip)) style(image, "visibility", "hidden", changes);
    }
    const samples = {
      short: "字",
      empty: "",
      token: "AVeryLongUnbrokenReferenceNumberWithoutSpaces",
      german: "Kontoeinstellungen bearbeiten",
      arabic: "إعدادات الحساب",
      emoji: "👩🏽‍💻✨",
    };
    const sample =
      settings.sample && settings.sample !== "original"
        ? samples[settings.sample]
        : undefined;
    if (
      settings.text === 100 &&
      settings.font === 100 &&
      !settings.numbers &&
      !settings.systemFont &&
      sample === undefined &&
      !settings.images
    )
      return;
    const fonts = new Map<HTMLElement, number>();
    const texts: Text[] = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const parent = node.parentElement;
      if (
        !(parent instanceof HTMLElement) ||
        !node.nodeValue?.trim() ||
        parent.closest(skip)
      )
        continue;
      texts.push(node as Text);
      // Sample all computed sizes before applying changes to avoid compounding inherited scales.
      if (settings.font !== 100 && !fonts.has(parent)) {
        fonts.set(parent, parseFloat(getComputedStyle(parent).fontSize));
      }
    }
    for (const [parent, size] of fonts)
      style(parent, "font-size", (size * settings.font) / 100 + "px", changes);
    if (settings.systemFont) {
      const parents = new Set(texts.map((node) => node.parentElement!));
      for (const el of parents)
        style(el, "font-family", "system-ui, sans-serif", changes);
    }
    for (const node of texts) {
      const before = node.data;
      let value =
        sample === undefined
          ? before
          : before.replace(before.trim(), () => sample);
      if (settings.text !== 100) {
        const word = value.trim();
        const length = Math.ceil(
          (Array.from(word).length * settings.text) / 100,
        );
        const extended = Array.from(word.repeat(Math.ceil(settings.text / 100)))
          .slice(0, length)
          .join("");
        value = value.replace(word, () => extended);
      }
      if (settings.numbers)
        value = value.replace(/\d+(?:[,.]\d+)*/g, "999,999,999.99");
      if (value === before) continue;
      node.data = value;
      changes.push(() => {
        if (node.data === value) node.data = before;
      });
    }
    if (settings.images) {
      if (root instanceof HTMLImageElement) breakImage(root);
      root.querySelectorAll("img").forEach((img) => {
        if (!img.closest(skip)) breakImage(img);
      });
    }
  }

  function setScope(root?: HTMLElement) {
    delete result.baseline;
    state.root = root;
    result.scope = root ? selector(root) : "";
    apply(result.settings);
  }

  function pick() {
    const controller = new AbortController();
    const options = { signal: controller.signal, capture: true };
    const highlight: Undo[] = [];
    result.picking = true;
    state.stopPicking = () => {
      controller.abort();
      undo(highlight);
      result.picking = false;
      state.stopPicking = undefined;
    };
    window.addEventListener(
      "pointerover",
      (event) => {
        undo(highlight);
        if (event.target instanceof HTMLElement)
          style(event.target, "outline", "3px solid #6366f1", highlight);
      },
      options,
    );
    window.addEventListener(
      "click",
      (event) => {
        event.preventDefault();
        event.stopImmediatePropagation();
        const target =
          event.target instanceof Element
            ? event.target.closest<HTMLElement>(":not(svg,svg *)")
            : null;
        state.stopPicking?.();
        if (target instanceof HTMLElement) setScope(target);
      },
      options,
    );
    window.addEventListener(
      "keydown",
      (event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        event.stopImmediatePropagation();
        state.stopPicking?.();
      },
      options,
    );
  }

  if (state.root && !state.root.isConnected) {
    state.stopPicking?.();
    clearScan();
    undo(changes);
    state.root = undefined;
    result.scope = "";
    delete result.baseline;
    result.settings = defaults;
  }
  const wasPicking = result.picking;
  if (request.action !== "status") state.stopPicking?.();
  switch (request.action) {
    case "pick":
      if (!wasPicking) pick();
      break;
    case "page":
      setScope();
      break;
    case "apply":
      if (request.settings) apply(request.settings);
      break;
    case "reset":
      clearScan();
      undo(changes);
      delete result.baseline;
      result.settings = defaults;
      result.scope = "";
      state.root = undefined;
      break;
    case "baseline":
      scan();
      result.baseline = result.issues.map((i) => i.kind + ":" + i.selector);
      clearScan();
      break;
    case "scan":
      scan();
      break;
    case "ignore": {
      const index = request.index;
      if (index !== undefined && state.matches[index]) {
        state.matches.splice(index, 1);
        result.issues.splice(index, 1);
        markMatches();
      }
      break;
    }
    case "locate": {
      undo(state.focus);
      const target = state.matches[request.index ?? -1];
      if (target?.isConnected) {
        target.scrollIntoView({
          block: "center",
          inline: "center",
          behavior: "instant",
        });
        style(target, "outline", "3px solid #6366f1", state.focus);
      }
      break;
    }
  }
  return result;
}
