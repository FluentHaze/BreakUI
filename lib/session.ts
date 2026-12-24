import { create } from "zustand";
import { engine, type Request, type Result } from "./engine";

type Session = {
  tab?: number;
  host?: string;
  result?: Result;
  error?: string;
  busy: boolean;
};
export const useSession = create<Session>(() => ({ busy: true }));
let revision = 0;
export async function run(request: Request = { action: "status" }) {
  const token = ++revision;
  const { tab } = useSession.getState();
  const refresh = request.action === "status";
  if (!refresh) {
    const { result } = useSession.getState();
    const settings =
      request.action === "reset"
        ? { text: 100, font: 100, numbers: false, images: false }
        : request.settings;
    useSession.setState({
      busy: true,
      result:
        result && settings
          ? { ...result, settings, issues: [], scanned: false }
          : result,
    });
  }
  try {
    const [active] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });
    if (token !== revision) return;
    if (!active?.id || !active.url || !/^https?:/.test(active.url))
      throw Error();
    if (!refresh && active.id !== tab) {
      void run();
      return;
    }
    const [response] = await chrome.scripting.executeScript({
      target: { tabId: active.id },
      func: engine,
      args: [request],
    });
    if (!response?.result) throw Error();
    if (token === revision)
      useSession.setState({
        tab: active.id,
        host: new URL(active.url).host,
        result: response.result,
        busy: false,
        error: undefined,
      });
  } catch {
    if (token === revision)
      useSession.setState({
        busy: false,
        tab: undefined,
        result: undefined,
        host: undefined,
        error:
          "请打开普通网页，再点击浏览器工具栏中的 BreakUI 图标授权。浏览器内部页面和商店页面不支持测试。",
      });
  }
}

export function connect() {
  const refresh = () => void run();
  const update = (id: number, info: { status?: string }) => {
    if (id === useSession.getState().tab && info.status === "complete")
      refresh();
  };
  chrome.tabs.onActivated.addListener(refresh);
  chrome.tabs.onUpdated.addListener(update);
  chrome.runtime.onMessage.addListener(refresh);
  refresh();
  return () => {
    chrome.tabs.onActivated.removeListener(refresh);
    chrome.tabs.onUpdated.removeListener(update);
    chrome.runtime.onMessage.removeListener(refresh);
  };
}
