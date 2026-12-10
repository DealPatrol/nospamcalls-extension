// NoSpamCalls — background service worker
// Handles the context menu ("look up" / "report") and messaging to the popup.

const SITE = "https://nospamcalls.vercel.app";

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: "nospamcalls-lookup",
      title: "Look up “%s” on NoSpamCalls",
      contexts: ["selection"],
    });
    chrome.contextMenus.create({
      id: "nospamcalls-report",
      title: "Report “%s” as spam/scam",
      contexts: ["selection"],
    });
  });
});

// Keep the menu in sync even without a full reinstall.
if (!chrome.runtime.onInstalled.hasListener || true) {
  // (idempotent) re-register is safe; removeAll first is handled above on install.
}

chrome.contextMenus.onClicked.addListener((info, tab) => {
  const selection = (info.selectionText || "").trim();
  if (!selection) return;
  const digits = extractPhoneDigits(selection);
  if (!digits) return;

  if (info.menuItemId === "nospamcalls-lookup") {
    chrome.tabs.create({ url: `${SITE}/number/${encodeURIComponent(digits)}` });
  } else if (info.menuItemId === "nospamcalls-report") {
    chrome.tabs.create({
      url: `${SITE}/report?number=${encodeURIComponent(digits)}`,
    });
  }
});

// A loose phone-number extractor: keeps the first 7–15 digits of the selection.
function extractPhoneDigits(text) {
  const digits = (text.match(/\d/g) || []).join("");
  if (digits.length >= 7 && digits.length <= 15) return digits;
  return null;
}

// Let the popup (or content script) forward a text message to the scam checker.
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg && msg.type === "TEXT_SCAN") {
    const body = { message: msg.message || "" };
    if (msg.sender) body.sender = msg.sender;
    fetch(`${SITE}/api/text-scan`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    })
      .then(async (r) => {
        const data = await r.json().catch(() => ({}));
        sendResponse({ ok: r.ok, status: r.status, data });
      })
      .catch((e) => sendResponse({ ok: false, error: String(e && e.message) }));
    return true; // async response
  }
  return undefined;
});
