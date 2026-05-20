// app.js — Bootstrap + tab routing + topbar bindings + bridge probe.

(function () {
  "use strict";

  function switchTab(tab) {
    window.M16.state.currentTab = tab;
    document.querySelectorAll(".tab").forEach(t => {
      t.classList.toggle("active", t.dataset.tab === tab);
    });
    const flowPane = document.getElementById("flow-pane");
    const overviewPane = document.getElementById("overview-pane");
    const playgroundPane = document.getElementById("playground-pane");
    const animControls = document.querySelector(".anim-controls");

    flowPane?.classList.toggle("active", tab === "training" || tab === "recommend");
    overviewPane?.classList.toggle("active", tab === "overview");
    playgroundPane?.classList.toggle("active", tab === "playground");
    if (animControls) animControls.classList.toggle("hidden", !(tab === "training" || tab === "recommend"));

    if (tab === "training" || tab === "recommend") {
      window.Graph.render(tab);
      window.Graph.reset();
    } else if (tab === "overview") {
      window.Overview.mount();
    } else if (tab === "playground") {
      window.Playground.mount();
    }
  }

  function bindTopbar() {
    document.querySelectorAll(".tab").forEach(t => {
      t.addEventListener("click", () => switchTab(t.dataset.tab));
    });
    document.getElementById("btn-play")?.addEventListener("click", () => window.Graph.animate());
    document.getElementById("btn-step")?.addEventListener("click", () => window.Graph.step());
    document.getElementById("btn-reset")?.addEventListener("click", () => window.Graph.reset());

    const speedSlider = document.getElementById("anim-speed");
    const speedLbl = document.getElementById("speed-label");
    if (speedSlider) {
      speedSlider.addEventListener("input", (e) => {
        const v = +e.target.value;
        window.M16.state.animSpeed = v;
        window.Graph.setSpeed(v);
        if (speedLbl) speedLbl.textContent = v.toFixed(2).replace(/\.?0+$/, "") + "×";
      });
    }
    document.getElementById("btn-theme")?.addEventListener("click", toggleTheme);
  }

  function toggleTheme() {
    const cur = document.body.dataset.theme || "dark";
    const next = cur === "dark" ? "light" : "dark";
    document.body.dataset.theme = next;
    try { localStorage.setItem("m16-theme", next); } catch {}
    window.toast && window.toast(`Theme: ${next}`);
  }

  function loadTheme() {
    try {
      const saved = localStorage.getItem("m16-theme");
      if (saved === "dark" || saved === "light") document.body.dataset.theme = saved;
    } catch {}
  }

  async function probeBridge() {
    const url = window.M16.state.bridgeUrl + "/health";
    try {
      const res = await fetch(url, { method: "GET", cache: "no-cache" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data && data.ok) {
        window.Chat.setBridge(true);
        return true;
      }
    } catch {
      // bridge offline — silent
    }
    window.Chat.setBridge(false);
    return false;
  }

  async function bootstrap() {
    loadTheme();
    bindTopbar();
    window.Chat.setBridge(false);
    try {
      await window.loadM16Data();
    } catch (err) {
      const c = document.getElementById("canvas");
      if (c) {
        c.innerHTML = `<text x="20" y="40" fill="#ef6f6c" font-size="16">❌ Lỗi load data: ${err.message || err}</text>
        <text x="20" y="70" fill="#99a3ae" font-size="13">Hãy serve qua: python -m http.server 8000 trong D:\\FE\\hydrid-recoment\\</text>`;
      }
      console.error(err);
      return;
    }
    switchTab("training");
    probeBridge();
    setInterval(probeBridge, 30000);
  }

  document.addEventListener("DOMContentLoaded", bootstrap);
})();
