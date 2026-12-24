export default defineBackground(() => {
  chrome.action.onClicked.addListener((tab) => {
    void chrome.sidePanel
      .open({ windowId: tab.windowId })
      .then(() =>
        chrome.runtime.sendMessage({ refresh: tab.windowId }).catch(() => {}),
      );
  });
});
