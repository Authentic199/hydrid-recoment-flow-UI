// data.js — JSON loader + global state + toast helper.
// Exposes: window.M16, window.loadM16Data(), window.toast(msg, ms), window.escapeHtml(s)

(function () {
  "use strict";

  window.M16 = {
    graph: null,
    content: null,
    state: {
      currentFlow: "training",
      currentTab: "training",
      currentNodeId: null,
      animSpeed: 1.0,
      bridgeOnline: false,
      bridgeUrl: "http://localhost:7868",
    },
  };

  window.loadM16Data = async function loadM16Data() {
    const [graph, content] = await Promise.all([
      fetch("data/m16-graph.json", { cache: "no-cache" }).then(r => {
        if (!r.ok) throw new Error("Cannot load m16-graph.json");
        return r.json();
      }),
      fetch("data/m16-content.json", { cache: "no-cache" }).then(r => {
        if (!r.ok) throw new Error("Cannot load m16-content.json");
        return r.json();
      }),
    ]);
    window.M16.graph = graph;
    window.M16.content = content;
    return window.M16;
  };

  let toastTimer = null;
  window.toast = function toast(msg, ms = 2200) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.remove("hidden");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("hidden"), ms);
  };

  window.escapeHtml = function escapeHtml(s) {
    if (s == null) return "";
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  };
})();
