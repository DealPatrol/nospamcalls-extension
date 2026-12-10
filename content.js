// NoSpamCalls — content script
// Scans the visible page for phone numbers and returns them to the popup on request.
(function () {
  if (window.__nospamcalls_loaded) return;
  window.__nospamcalls_loaded = true;

  // Broad US/international-ish phone patterns found in visible text.
  const PHONE_RE = /(\+?\d[\d\s().\-]{6,}\d)/g;

  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (!msg || msg.type !== "SCAN_PAGE") return undefined;

    const seen = new Set();
    const numbers = [];
    const text = document.body ? document.body.innerText || "" : "";
    const matches = text.match(PHONE_RE) || [];
    for (const m of matches) {
      const digits = (m.match(/\d/g) || []).join("");
      if (digits.length < 7 || digits.length > 15) continue;
      if (seen.has(digits)) continue;
      seen.add(digits);
      numbers.push({ raw: m.trim(), e164: digits });
      if (numbers.length >= 25) break;
    }

    sendResponse({ count: numbers.length, numbers });
    return undefined;
  });
})();
