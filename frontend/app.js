(function () {
  const root = document.documentElement;
  const themeToggle = document.querySelector(".theme-toggle");
  const mobileToggle = document.querySelector(".nav__toggle");
  const nav = document.querySelector(".nav");
  const form = document.querySelector("#shorten-form");
  const input = document.querySelector("#url-input");
  const fieldError = document.querySelector("#field-error");
  const submitButton = form.querySelector('button[type="submit"]');
  const result = document.querySelector("#result");
  const resultUrl = document.querySelector("#result-url");
  const copyButton = document.querySelector("#copy-button");
  const previewUrl = document.querySelector("#preview-url");
  const historyList = document.querySelector("#history");
  const emptyState = document.querySelector("#empty-state");
  const clearHistory = document.querySelector("#clear-history");
  const STORAGE_KEY = "encurta-history";

  function savedTheme() {
    try {
      return localStorage.getItem("encurta-theme");
    } catch (_) {
      return null;
    }
  }

  function setTheme(theme) {
    root.dataset.theme = theme;
    const isDark = theme === "dark";
    themeToggle.setAttribute("aria-pressed", String(isDark));
    themeToggle.setAttribute("aria-label", isDark ? "Ativar modo claro" : "Ativar modo escuro");
    document.querySelector('meta[name="theme-color"]').setAttribute("content", isDark ? "#0f100d" : "#f6f7f2");
    try {
      localStorage.setItem("encurta-theme", theme);
    } catch (_) {}
  }

  setTheme(savedTheme() || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));

  themeToggle.addEventListener("click", function () {
    setTheme(root.dataset.theme === "dark" ? "light" : "dark");
  });

  mobileToggle.addEventListener("click", function () {
    const isOpen = nav.classList.toggle("is-open");
    mobileToggle.setAttribute("aria-expanded", String(isOpen));
    mobileToggle.setAttribute("aria-label", isOpen ? "Fechar menu" : "Abrir menu");
  });

  document.querySelectorAll(".nav__link").forEach(function (link) {
    link.addEventListener("click", function () {
      nav.classList.remove("is-open");
      mobileToggle.setAttribute("aria-expanded", "false");
      mobileToggle.setAttribute("aria-label", "Abrir menu");
    });
  });

  function getHistory() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    } catch (_) {
      return [];
    }
  }

  function saveHistory(items) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (_) {}
  }

  function renderHistory() {
    const items = getHistory();
    historyList.querySelectorAll(".history-item").forEach(function (item) {
      item.remove();
    });
    emptyState.hidden = items.length > 0;
    clearHistory.hidden = items.length === 0;

    items.forEach(function (item) {
      const row = document.createElement("article");
      row.className = "history-item";

      const main = document.createElement("div");
      main.className = "history-item__main";
      const short = document.createElement("strong");
      short.textContent = item.shortUrl;
      const original = document.createElement("span");
      original.textContent = item.originalUrl;
      main.append(short, original);

      const actions = document.createElement("div");
      actions.className = "history-item__actions";
      const copy = document.createElement("button");
      copy.type = "button";
      copy.setAttribute("aria-label", "Copiar " + item.shortUrl);
      copy.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"></rect><path d="M15 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3"></path></svg>';
      copy.addEventListener("click", function () {
        copyText(item.shortUrl, copy);
      });

      const open = document.createElement("a");
      open.href = item.originalUrl;
      open.target = "_blank";
      open.rel = "noopener";
      open.setAttribute("aria-label", "Abrir link original");
      open.className = "history-open";
      open.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5"></path></svg>';
      open.style.cssText = "width:44px;height:44px;display:grid;place-items:center;border:1px solid var(--hairline);border-radius:50%;background:var(--bg);";

      actions.append(copy, open);
      row.append(main, actions);
      historyList.append(row);
    });
  }

  async function copyText(text, button) {
    try {
      await navigator.clipboard.writeText(text);
    } catch (_) {
      const temporary = document.createElement("textarea");
      temporary.value = text;
      temporary.style.position = "fixed";
      temporary.style.opacity = "0";
      document.body.appendChild(temporary);
      temporary.select();
      document.execCommand("copy");
      temporary.remove();
    }
    if (button) {
      button.classList.add("is-copied");
      const span = button.querySelector("span");
      if (span) span.textContent = "Copiado";
      window.setTimeout(function () {
        button.classList.remove("is-copied");
        if (span) span.textContent = "Copiar";
      }, 1600);
    }
  }

  copyButton.addEventListener("click", function () {
    copyText(resultUrl.textContent, copyButton);
  });

  clearHistory.addEventListener("click", function () {
    saveHistory([]);
    renderHistory();
  });

  const previewCopy = document.querySelector(".short-preview button");
  if (previewCopy) {
    previewCopy.addEventListener("click", function () {
      copyText(previewUrl.textContent.startsWith("http")
        ? previewUrl.textContent
        : window.location.origin + "/" + previewUrl.textContent, previewCopy);
    });
  }

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    fieldError.textContent = "";

    const originalUrl = input.value.trim();
    let parsedUrl;
    try {
      parsedUrl = new URL(originalUrl);
    } catch (_) {
      fieldError.textContent = "Escreva um endereço completo com https://.";
      input.focus();
      return;
    }
    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
      fieldError.textContent = "Use um endereço http:// ou https://.";
      input.focus();
      return;
    }

    submitButton.disabled = true;
    submitButton.querySelector("span").textContent = "Encurtando...";

    try {
      const response = await fetch("/api/shorten", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ originalUrl: parsedUrl.href })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Não foi possível encurtar o link.");

      const shortUrl = data.shortUrl.startsWith("http")
        ? data.shortUrl
        : window.location.origin + "/" + data.shortUrl;

      result.hidden = false;
      resultUrl.href = shortUrl;
      resultUrl.textContent = shortUrl;
      previewUrl.textContent = shortUrl.replace(window.location.origin + "/", "");

      const items = getHistory();
      const next = [{
        originalUrl: parsedUrl.href,
        shortUrl: shortUrl,
        createdAt: Date.now()
      }, ...items.filter(function (item) {
        return item.originalUrl !== parsedUrl.href;
      })].slice(0, 8);
      saveHistory(next);
      renderHistory();
    } catch (error) {
      fieldError.textContent = error.message || "Não foi possível encurtar o link.";
    } finally {
      submitButton.disabled = false;
      submitButton.querySelector("span").textContent = "Encurtar link";
    }
  });

  renderHistory();
})();
