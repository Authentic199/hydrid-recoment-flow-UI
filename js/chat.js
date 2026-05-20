// chat.js — chat dock UI: copy-prompt + bridge mode.
// Public: window.Chat.{open, close, askAboutNode, setBridge, send, copyCurrent}

(function () {
  "use strict";

  const PRESETS = {
    explain: "Hãy giải thích chi tiết bằng tiếng Việt, có ví dụ số nếu phù hợp. Hướng tới sinh viên mới học recommender system.",
    bug: "Hãy review đoạn code trên và liệt kê các bug tiềm ẩn, edge case chưa cover, nguy cơ về performance/security/correctness.",
    test: "Hãy đề xuất 3-5 test case quan trọng cho phần này, gồm tên test, input, expected output và lý do test này quan trọng.",
  };

  function buildPrompt(nodeId, presetTag, userExtra) {
    const c = window.M16 && window.M16.content && window.M16.content[nodeId];
    if (!c) return userExtra || "";
    const lm = (c.learningMap || []).map(l => `${l.level} ${l.title}: ${(l.bullets || []).join("; ")}`).join("\n");
    const files = (c.files || []).map(f => `${f.path}${f.lines ? " " + f.lines : ""}`).join(", ");
    const code = c.code ? "```" + c.code.lang + "\n" + c.code.body + "\n```" : "(no snippet)";
    const presetQ = PRESETS[presetTag] || "Hãy giải thích cho tôi.";
    return `Bạn đang xem node ${nodeId} của task M1.6 Hybrid Recommender (UIT LT26-AI002).
Title: ${c.title}
Role: ${c.role}
Files: ${files}
Learning map:
${lm}

Code snippet:
${code}

Câu hỏi: ${presetQ}
${userExtra ? "\nGhi chú thêm từ user:\n" + userExtra : ""}`;
  }

  function append(role, content) {
    const history = document.getElementById("chat-history");
    if (!history) return;
    const div = document.createElement("div");
    div.className = "chat-msg " + role;
    div.textContent = content;
    history.appendChild(div);
    history.scrollTop = history.scrollHeight;
    saveHistory();
  }

  function saveHistory() {
    try {
      const history = document.getElementById("chat-history");
      const items = [...history.children].map(d => ({
        role: d.classList.contains("user") ? "user" : d.classList.contains("assistant") ? "assistant" : "system",
        content: d.textContent,
      }));
      sessionStorage.setItem("m16-chat", JSON.stringify(items));
    } catch {}
  }

  function loadHistory() {
    try {
      const raw = sessionStorage.getItem("m16-chat");
      if (!raw) return;
      const items = JSON.parse(raw);
      const history = document.getElementById("chat-history");
      if (!history) return;
      history.innerHTML = "";
      for (const it of items) {
        const div = document.createElement("div");
        div.className = "chat-msg " + (it.role || "system");
        div.textContent = it.content;
        history.appendChild(div);
      }
      history.scrollTop = history.scrollHeight;
    } catch {}
  }

  function clearHistory() {
    const history = document.getElementById("chat-history");
    if (history) history.innerHTML = "";
    try { sessionStorage.removeItem("m16-chat"); } catch {}
    window.toast && window.toast("Đã xóa lịch sử chat");
  }

  function open() {
    const dock = document.getElementById("chat-dock");
    if (!dock) return;
    dock.classList.remove("hidden", "minimized");
    dock.setAttribute("aria-hidden", "false");
  }

  function close() {
    const dock = document.getElementById("chat-dock");
    if (!dock) return;
    dock.classList.add("hidden");
    dock.setAttribute("aria-hidden", "true");
  }

  function toggleMin() {
    const dock = document.getElementById("chat-dock");
    if (dock) dock.classList.toggle("minimized");
  }

  function askAboutNode(nodeId, presetTag) {
    open();
    const prompt = buildPrompt(nodeId, presetTag, "");
    const input = document.getElementById("chat-input");
    if (input) {
      input.value = prompt;
      input.focus();
    }
    append("system", `Đã build prompt cho node ${nodeId} (${presetTag}). Bấm 📋 Copy để paste vào terminal Claude Code, hoặc 🚀 Send nếu bridge đang chạy.`);
  }

  async function send() {
    const input = document.getElementById("chat-input");
    if (!input || !input.value.trim()) return;
    const text = input.value.trim();
    append("user", text);
    input.value = "";

    if (!window.M16.state.bridgeOnline) {
      append("system", "⚠️ Bridge offline — dùng nút 📋 Copy thay vì Send.");
      return;
    }
    const url = (window.M16.state.bridgeUrl || "http://localhost:7868") + "/ask";
    const placeholder = document.createElement("div");
    placeholder.className = "chat-msg assistant";
    placeholder.textContent = "⏳ Đang gọi claude -p…";
    document.getElementById("chat-history").appendChild(placeholder);

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: text }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      placeholder.textContent = data.response || data.error || "(empty response)";
    } catch (err) {
      placeholder.classList.remove("assistant");
      placeholder.classList.add("system");
      placeholder.textContent = "❌ Lỗi gọi bridge: " + (err.message || err);
      setBridge(false);
    }
    saveHistory();
  }

  function copyCurrent() {
    const input = document.getElementById("chat-input");
    if (!input || !input.value.trim()) {
      window.toast && window.toast("Input trống — chưa có gì để copy");
      return;
    }
    if (navigator.clipboard) {
      navigator.clipboard.writeText(input.value).then(
        () => window.toast && window.toast("Đã copy prompt ✓ — paste vào terminal"),
        () => fallback()
      );
    } else fallback();
    function fallback() {
      input.select();
      try { document.execCommand("copy"); window.toast && window.toast("Đã copy"); } catch {}
    }
  }

  function setBridge(online) {
    window.M16.state.bridgeOnline = !!online;
    const dot = document.getElementById("chat-status");
    const sendBtn = document.getElementById("chat-send");
    const modeLbl = document.getElementById("chat-mode-label");
    if (dot) {
      dot.dataset.state = online ? "online" : "offline";
      dot.title = online ? "Bridge online" : "Bridge offline";
    }
    if (sendBtn) sendBtn.disabled = !online;
    if (modeLbl) modeLbl.textContent = online ? "bridge live" : "copy-prompt";
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("chat-close")?.addEventListener("click", close);
    document.getElementById("chat-min")?.addEventListener("click", toggleMin);
    document.getElementById("chat-clear")?.addEventListener("click", clearHistory);
    document.getElementById("chat-copy")?.addEventListener("click", copyCurrent);
    document.getElementById("chat-send")?.addEventListener("click", send);
    document.getElementById("btn-chat")?.addEventListener("click", open);
    const input = document.getElementById("chat-input");
    if (input) {
      input.addEventListener("keydown", (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
          if (window.M16.state.bridgeOnline) send();
          else copyCurrent();
        }
      });
    }
    loadHistory();
  });

  window.Chat = { open, close, askAboutNode, setBridge, send, copyCurrent };
})();
