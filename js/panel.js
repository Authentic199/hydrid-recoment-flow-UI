// panel.js — side panel render. Public: window.Panel.show(nodeId), hide()
(function () {
  "use strict";

  function copyText(s) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(s).then(
        () => window.toast && window.toast("Đã copy ✓"),
        () => fallback()
      );
    } else fallback();
    function fallback() {
      const ta = document.createElement("textarea");
      ta.value = s;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); window.toast && window.toast("Đã copy ✓"); } catch {}
      ta.remove();
    }
  }

  function card(type, label, innerHtml) {
    return `<section class="sp-card sp-card-${type}">
      <div class="sp-card-label">— ${window.escapeHtml(label)}</div>
      ${innerHtml}
    </section>`;
  }

  function renderHeader(nodeId, content) {
    const title = content.title || nodeId;
    return `<section class="sp-card sp-card-header">
      <div class="sp-header-text">
        <div class="sp-eyebrow" id="sp-eyebrow">NODE · ${window.escapeHtml(nodeId)}</div>
        <h2 class="sp-title" id="sp-title">${window.escapeHtml(title)}</h2>
      </div>
      <button id="sp-close" class="sp-close-btn" title="Đóng (Esc)">✕</button>
    </section>`;
  }

  function renderRole(role) {
    if (!role) return "";
    return card("role", "ROLE",
      `<div class="sp-card-body sp-role-text">${window.escapeHtml(role)}</div>`);
  }

  function renderFiles(files) {
    if (!files || !files.length) return "";
    const rows = files.map(f => `
      <div class="file-row">
        <code>${window.escapeHtml(f.path)}${f.lines ? " · " + window.escapeHtml(f.lines) : ""}</code>
        <button data-copy="${window.escapeHtml(f.path)}">📋 copy</button>
      </div>`).join("");
    return card("files", "FILES", `<div class="sp-card-body">${rows}</div>`);
  }

  function renderLM(lm) {
    if (!lm || !lm.length) return "";
    const rows = lm.map(row => `
      <div class="lm-row">
        <span class="badge">${window.escapeHtml(row.level)}</span>
        <div>
          <strong>${window.escapeHtml(row.title)}</strong>
          <ul>${(row.bullets || []).map(b => `<li>${window.escapeHtml(b)}</li>`).join("")}</ul>
        </div>
      </div>`).join("");
    return card("lm", "LEARNING MAP", `<div class="sp-card-body">${rows}</div>`);
  }

  function renderParams(params) {
    if (!params || !params.length) return "";
    const rows = params.map(p => `
      <div class="param-row">
        <code class="kw">${window.escapeHtml(p.key)}</code>
        <code class="op">=</code>
        <code class="val">${window.escapeHtml(p.value)}</code>
        ${p.note ? `<span class="note">${window.escapeHtml(p.note)}</span>` : ""}
      </div>`).join("");
    return card("params", "PARAMS", `<div class="sp-card-body sp-params-body">${rows}</div>`);
  }

  function renderCode(code) {
    if (!code || !code.body) return "";
    return card("code", "CODE",
      `<pre class="sp-code-block"><code>${window.escapeHtml(code.body)}</code></pre>`);
  }

  function renderExplain(explain) {
    if (!explain) return "";
    return card("explain", "EXPLAIN",
      `<div class="sp-card-body explain">${explain}</div>`);
  }

  function renderTips(tips) {
    if (!tips || !tips.length) return "";
    const rows = tips.map(t => `<div class="tip">${window.escapeHtml(t)}</div>`).join("");
    return card("tips", "TIPS", `<div class="sp-card-body">${rows}</div>`);
  }

  function renderIssues(issues) {
    if (!issues || !issues.length) return "";
    const rows = issues.map(i => `
      <div class="issue-row">
        <span class="tag danger">${window.escapeHtml(i.severity || "info")}</span>
        <strong>${window.escapeHtml(i.id)}</strong> — ${window.escapeHtml(i.title)}
      </div>`).join("");
    return card("issues", "ISSUES", `<div class="sp-card-body">${rows}</div>`);
  }

  function renderPrimaryAction(content) {
    if (!content.math) return "";
    return `<button class="sp-primary-action" data-math="${window.escapeHtml(content.math)}">▶ open viz · ${window.escapeHtml(content.math)}</button>`;
  }

  function renderAskActions() {
    return card("actions", "ACTIONS",
      `<div class="sp-card-body sp-actions">
        <button data-ask="explain">📝 giải thích chi tiết</button>
        <button data-ask="bug">🐛 tìm bug có thể có</button>
        <button data-ask="test">🧪 đề xuất test case</button>
      </div>`);
  }

  function bindBodyEvents(bodyEl, nodeId) {
    bodyEl.querySelectorAll("[data-copy]").forEach(btn => {
      btn.addEventListener("click", () => copyText(btn.getAttribute("data-copy")));
    });
    bodyEl.querySelectorAll("[data-math]").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-math");
        if (window.MathViz && window.MathViz.open) window.MathViz.open(id);
      });
    });
    bodyEl.querySelectorAll("[data-ask]").forEach(btn => {
      btn.addEventListener("click", () => {
        const tag = btn.getAttribute("data-ask");
        if (window.Chat && window.Chat.askAboutNode) window.Chat.askAboutNode(nodeId, tag);
      });
    });
    const closeBtn = bodyEl.querySelector("#sp-close");
    if (closeBtn) closeBtn.addEventListener("click", hide);
  }

  function show(nodeId) {
    const content = (window.M16 && window.M16.content && window.M16.content[nodeId]) || null;
    const panel = document.getElementById("side-panel");
    const bodyEl = document.getElementById("sp-body");
    if (!panel || !bodyEl) return;

    if (!content) {
      bodyEl.innerHTML =
        renderHeader(nodeId, { title: "(chưa có content)" }) +
        `<section class="sp-card sp-card-empty">
          <div class="sp-card-body">
            <p class="muted">Node id <code>${window.escapeHtml(nodeId)}</code> không có entry trong <code>data/m16-content.json</code>.</p>
          </div>
        </section>`;
    } else {
      bodyEl.innerHTML =
        renderHeader(nodeId, content) +
        renderRole(content.role) +
        renderFiles(content.files) +
        renderPrimaryAction(content) +
        renderAskActions() +
        renderExplain(content.explain) +
        renderLM(content.learningMap) +
        renderParams(content.params) +
        renderCode(content.code) +
        renderTips(content.tips) +
        renderIssues(content.issues);
    }

    bindBodyEvents(bodyEl, nodeId);

    panel.classList.remove("hidden");
    panel.setAttribute("aria-hidden", "false");
    document.getElementById("stage")?.classList.add("panel-open");
    bodyEl.scrollTop = 0;
    window.M16.state.currentNodeId = nodeId;
  }

  function hide() {
    const panel = document.getElementById("side-panel");
    if (!panel) return;
    panel.classList.add("hidden");
    panel.setAttribute("aria-hidden", "true");
    document.getElementById("stage")?.classList.remove("panel-open");
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") hide();
    });
  });

  window.Panel = { show, hide };
})();
