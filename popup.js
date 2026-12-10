// NoSpamCalls — popup logic
const SITE = "https://nospamcalls.vercel.app";

const $ = (id) => document.getElementById(id);

function phoneDigits(text) {
  const digits = (text.match(/\d/g) || []).join("");
  return digits.length >= 7 && digits.length <= 15 ? digits : null;
}

function openNumber(digits) {
  chrome.tabs.create({ url: `${SITE}/number/${encodeURIComponent(digits)}` });
}

$("lookup").addEventListener("click", () => {
  const digits = phoneDigits($("numberInput").value);
  if (!digits) {
    $("numberInput").focus();
    return;
  }
  openNumber(digits);
});

$("report").addEventListener("click", () => {
  const digits = phoneDigits($("numberInput").value);
  if (!digits) {
    $("numberInput").focus();
    return;
  }
  chrome.tabs.create({ url: `${SITE}/report?number=${encodeURIComponent(digits)}` });
});

$("numberInput").addEventListener("keydown", (e) => {
  if (e.key === "Enter") $("lookup").click();
});

$("scanPage").addEventListener("click", () => {
  const results = $("pageResults");
  results.classList.remove("hidden");
  results.textContent = "Scanning…";

  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs && tabs[0];
    if (!tab || !tab.id) {
      results.textContent = "No active tab.";
      return;
    }
    chrome.tabs.sendMessage(tab.id, { type: "SCAN_PAGE" }, (resp) => {
      if (chrome.runtime.lastError || !resp) {
        results.textContent = "Couldn't scan this page (restricted browser page).";
        return;
      }
      if (!resp.count) {
        results.textContent = "No phone numbers found on this page.";
        return;
      }
      results.textContent = "";
      for (const n of resp.numbers) {
        const chip = document.createElement("div");
        chip.className = "number-chip";
        const span = document.createElement("span");
        span.className = "digits";
        span.textContent = n.raw;
        const a = document.createElement("a");
        a.textContent = "Look up ↗";
        a.href = "#";
        a.addEventListener("click", (e) => {
          e.preventDefault();
          openNumber(n.e164);
        });
        chip.append(span, a);
        results.appendChild(chip);
      }
    });
  });
});

$("scanText").addEventListener("click", () => {
  const message = $("textInput").value.trim();
  const out = $("textResult");
  if (!message) {
    $("textInput").focus();
    return;
  }
  out.classList.remove("hidden", "ok", "warn");
  out.textContent = "Checking…";

  chrome.runtime.sendMessage({ type: "TEXT_SCAN", message }, (resp) => {
    if (!resp) {
      out.classList.add("warn");
      out.textContent = "No response from the checker. Try again.";
      return;
    }
    if (!resp.ok) {
      out.classList.add("warn");
      out.textContent =
        (resp.data && resp.data.error) || `Request failed (${resp.status}).`;
      return;
    }
    renderTextResult(out, resp.data && resp.data.result);
  });
});

function renderTextResult(out, result) {
  if (!result) {
    out.classList.add("ok");
    out.textContent = "Done. The checker returned no verdict.";
    return;
  }
  const r = result;
  const isScam = r.risk === "high" || r.verdict === "scam" || r.scam === true || (r.score >= 0.5);
  out.classList.add(isScam ? "warn" : "ok");
  const lines = [];
  if (r.verdict) lines.push(`Verdict: ${r.verdict}`);
  if (r.risk) lines.push(`Risk: ${r.risk}`);
  if (r.reasons && r.reasons.length) lines.push(`Reasons: ${r.reasons.join("; ")}`);
  if (r.summary) lines.push(r.summary);
  if (!lines.length) lines.push(JSON.stringify(r));
  out.textContent = lines.join("\n");
}
