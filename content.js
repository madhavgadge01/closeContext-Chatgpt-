(() => {
  const DEFAULTS = {
    contextCloseEnabled: true,
    arrowMode: "default"
  };

  let settings = { ...DEFAULTS };
  let framePending = false;

  function cleanText(str) {
    return (str || "").replace(/\s+/g, " ").trim().toLowerCase();
  }

  function isVisible(el) {
    if (!(el instanceof HTMLElement)) return false;
    const style = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    return (
      style.display !== "none" &&
      style.visibility !== "hidden" &&
      Number(style.opacity) !== 0 &&
      rect.width > 0 &&
      rect.height > 0
    );
  }

  function hasContextNotice(el) {
    const text = cleanText(el.innerText || el.textContent);
    return (
      text.includes("context window full") &&
      (text.includes("start a new chat") || text.includes("automatic summary"))
    );
  }

  function findContextPopup() {
    const matches = Array.from(document.querySelectorAll("body *")).filter(
      (el) => isVisible(el) && hasContextNotice(el)
    );

    if (!matches.length) return null;

    matches.sort((a, b) => {
      const ar = a.getBoundingClientRect();
      const br = b.getBoundingClientRect();
      return ar.width * ar.height - br.width * br.height;
    });

    const target = matches[0];
    let current = target;
    let fallback = target;

    for (let i = 0; i < 8 && current && current !== document.body; i++) {
      if (isVisible(current)) {
        fallback = current;
        const role = cleanText(current.getAttribute("role"));
        const cls = cleanText(typeof current.className === "string" ? current.className : "");
        const testId = cleanText(current.getAttribute("data-testid"));
        const style = getComputedStyle(current);
        const rect = current.getBoundingClientRect();

        const isDialog =
          role === "dialog" ||
          current.getAttribute("aria-modal") === "true" ||
          /modal|dialog|popover|overlay/.test(`${cls} ${testId}`) ||
          (style.position === "fixed" && rect.width > 220 && rect.height > 100);

        if (isDialog) return current;
      }
      current = current.parentElement;
    }

    return fallback;
  }

  function clearCloseButtons() {
    document.querySelectorAll(".cc-close-btn").forEach((btn) => btn.remove());
  }

  function injectCloseButton() {
    if (!settings.contextCloseEnabled) {
      clearCloseButtons();
      return;
    }

    const popup = findContextPopup();
    if (!popup || popup.querySelector(".cc-close-btn")) return;

    if (getComputedStyle(popup).position === "static") {
      popup.classList.add("cc-positioned");
    }

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cc-close-btn";
    btn.setAttribute("aria-label", "Dismiss context window notice");
    btn.title = "Dismiss";
    btn.textContent = "×";

    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      popup.classList.add("cc-dismissed");
    });

    popup.appendChild(btn);
  }

  function isScrollArrow(btn) {
    const meta = cleanText(
      [
        btn.getAttribute("aria-label"),
        btn.title,
        btn.getAttribute("data-testid"),
        btn.innerText,
        btn.textContent
      ].join(" ")
    );

    return (
      meta.includes("scroll to bottom") ||
      meta.includes("jump to latest") ||
      meta.includes("scroll to latest") ||
      meta.includes("scroll-to-bottom") ||
      meta.includes("go to bottom")
    );
  }

  function updateScrollArrows() {
    document.querySelectorAll("button").forEach((btn) => {
      if (!isScrollArrow(btn)) return;

      btn.classList.remove("cc-arrow-right", "cc-arrow-hidden");

      if (settings.arrowMode === "right") {
        btn.classList.add("cc-arrow-right");
      } else if (settings.arrowMode === "hidden") {
        btn.classList.add("cc-arrow-hidden");
      }
    });
  }

  function render() {
    framePending = false;
    injectCloseButton();
    updateScrollArrows();
  }

  function queueRender() {
    if (framePending) return;
    framePending = true;
    requestAnimationFrame(render);
  }

  chrome.storage.sync.get(DEFAULTS, (stored) => {
    settings = { ...DEFAULTS, ...stored };
    queueRender();
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "sync") return;
    for (const key of Object.keys(DEFAULTS)) {
      if (changes[key]) settings[key] = changes[key].newValue;
    }
    queueRender();
  });

  new MutationObserver(queueRender).observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["aria-label", "title", "data-testid", "class"]
  });
})();
