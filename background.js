chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg && msg.action === "CDP_HUMAN_CLICK") {
    sendResponse({ ok: false });
  }
  return true;
});