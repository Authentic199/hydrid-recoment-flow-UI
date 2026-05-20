// playground.js — Interactive ranker playground.
// Public: window.Playground.mount()

(function () {
  "use strict";

  const SAMPLES = [
    { id: 1024, name: "Phở bò Hà Nội", tags: "phở · bò · nước dùng · gừng · quế · hồi · bún", group: "VN" },
    { id: 1532, name: "Bún bò Huế", tags: "bún · bò · sả · ớt · mắm ruốc · cay", group: "VN" },
    { id: 1989, name: "Gỏi cuốn tôm thịt", tags: "gỏi cuốn · tôm · thịt · rau sống · bánh tráng", group: "VN" },
    { id: 2210, name: "Bánh mì thịt nướng", tags: "bánh mì · thịt nướng · pate · rau", group: "VN" },
    { id: 3045, name: "Pizza margherita", tags: "pizza · phô mai · cà chua · húng quế · bột mì", group: "TAY" },
    { id: 3401, name: "Spaghetti carbonara", tags: "pasta · trứng · phô mai · thịt xông khói · tiêu", group: "TAY" },
    { id: 3912, name: "Caesar salad", tags: "salad · gà · phô mai · bánh mì · trứng", group: "TAY" },
    { id: 4501, name: "Beef stew", tags: "thịt bò · khoai tây · cà rốt · hầm · rượu vang", group: "TAY" },
  ];

  function fakeCfScore(userId, recipeId) {
    let h = userId * 31 + recipeId * 17;
    h = (h * 9301 + 49297) % 233280;
    return 1 + (h / 233280) * 4;
  }

  function tagSet(s) { return new Set(s.toLowerCase().split(/\s*·\s*|\s+/).filter(Boolean)); }

  function cbScoreVsLiked(recipe, likedRecipes) {
    if (!likedRecipes.length) return 0;
    const recipeTags = tagSet(recipe.tags);
    let total = 0;
    for (const liked of likedRecipes) {
      const likedTags = tagSet(liked.tags);
      const inter = [...recipeTags].filter(t => likedTags.has(t)).length;
      const union = new Set([...recipeTags, ...likedTags]).size || 1;
      total += inter / union;
    }
    return total / likedRecipes.length;
  }

  let ratings = {};
  let alpha = 0.5;
  let userId = 7;
  const COLD_THRESHOLD = 4;

  function clearRatings() {
    ratings = {};
    refreshUI();
    appendTrace("Đã xóa toàn bộ ratings. Bấm Run để demo cold-start branch.", "warn");
  }

  function rateRecipe(recipeId, value) {
    if (ratings[recipeId] === value) delete ratings[recipeId];
    else ratings[recipeId] = value;
    refreshUI();
  }

  function refreshUI() {
    for (const s of SAMPLES) {
      const stars = document.querySelectorAll(`[data-recipe='${s.id}'] .pg-star`);
      stars.forEach((star, i) => {
        const v = i + 1;
        star.classList.toggle("active", (ratings[s.id] || 0) >= v);
      });
    }
  }

  function appendTrace(msg, kind = "info") {
    const el = document.querySelector(".pg-trace");
    if (!el) return;
    const div = document.createElement("div");
    div.className = kind;
    div.textContent = msg;
    el.appendChild(div);
    el.scrollTop = el.scrollHeight;
  }

  function clearTrace() {
    const el = document.querySelector(".pg-trace");
    if (el) el.innerHTML = "";
  }

  function run() {
    clearTrace();
    const liked = SAMPLES.filter(s => (ratings[s.id] || 0) >= 4);
    const ratedCount = Object.keys(ratings).length;
    appendTrace(`▶ Run hybrid ranker | user_id=${userId} | α=${alpha.toFixed(2)} | n_ratings=${ratedCount} | n_liked=${liked.length}`, "info");
    appendTrace(`Cold-start threshold (demo) = ${COLD_THRESHOLD} ratings (real code = 20)`, "info");

    const isCold = ratedCount < COLD_THRESHOLD || liked.length === 0;
    if (isCold) {
      appendTrace(`✗ Branch: COLD (n_ratings ${ratedCount} < ${COLD_THRESHOLD} hoặc không có liked)`, "warn");
      if (liked.length === 0) {
        appendTrace(`reason_tags = ['no_history'] · score = 0.0 (M1.7 sẽ fallback popularity)`, "warn");
        renderResults([]);
        return;
      }
      appendTrace(`reason_tags = ['cb_only', 'insufficient_ratings'] · CB-only ranking`, "warn");
      const scored = SAMPLES
        .filter(s => !(ratings[s.id]))
        .map(s => ({ ...s, cb: cbScoreVsLiked(s, liked), cf: null, score: cbScoreVsLiked(s, liked) }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 5);
      appendTrace(`✓ Top-5 CB-only:`, "ok");
      renderResults(scored, "cold");
      return;
    }

    appendTrace(`✓ Branch: HYBRID (đủ ratings + có liked)`, "ok");
    appendTrace(`Score = α·(cf/5) + (1-α)·cb = ${alpha.toFixed(2)}·cf_norm + ${(1 - alpha).toFixed(2)}·cb`, "info");

    const scored = SAMPLES
      .filter(s => !(ratings[s.id]))
      .map(s => {
        const cb = cbScoreVsLiked(s, liked);
        const cf = fakeCfScore(userId, s.id);
        const cfNorm = cf / 5;
        const score = alpha * cfNorm + (1 - alpha) * cb;
        return { ...s, cb, cf, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);

    appendTrace(`✓ Top-5 hybrid (đã loại món đã rate):`, "ok");
    renderResults(scored, "hybrid");

    const tags = [];
    if (alpha < 0.3) tags.push("content_dominant");
    else if (alpha > 0.7) tags.push("collaborative_dominant");
    else tags.push("balanced");
    if (scored[0]) {
      if (scored[0].cb >= 0.5) tags.push("similar_to_liked");
      if (scored[0].cf !== null && scored[0].cf / 5 >= 0.8) tags.push("predicted_high_rating");
    }
    appendTrace(`reason_tags top1 = [${tags.map(t => `'${t}'`).join(", ")}]`, "info");
  }

  function renderResults(rows, mode = "hybrid") {
    const el = document.querySelector(".pg-results");
    if (!el) return;
    if (!rows.length) {
      el.innerHTML = `<div class="muted" style="padding:14px">(Cold start - không có liked → ranker trả [] với reason_tags=['no_history'])</div>`;
      return;
    }
    el.innerHTML = rows.map((r, i) => `
      <div class="pg-result-row">
        <div class="rank">#${i + 1}</div>
        <div>
          <div class="name">${r.name}</div>
          <div class="muted" style="font-size:11px">${r.tags}</div>
        </div>
        <div class="metric">cb = ${r.cb.toFixed(3)}</div>
        <div class="metric">${r.cf !== null && r.cf !== undefined ? `cf = ${r.cf.toFixed(2)}/5` : `cf = —`}</div>
        <div class="metric"><b style="color:var(--accent-3)">${r.score.toFixed(3)}</b></div>
      </div>`).join("");
  }

  function mount() {
    const root = document.getElementById("playground-root");
    if (!root) return;

    root.innerHTML = `
      <h2>🎮 Playground — Trải nghiệm Hybrid Ranker</h2>
      <div class="banner">⚠️ <b>Synthetic data only.</b> CB cosine = Jaccard-on-tags (đơn giản hóa); CF score là deterministic-seed mô phỏng (KHÔNG gọi backend M1.6 thật, vì M1.6 chưa được train trên data thật — xem ISS-001).</div>

      <div class="pg-grid">
        <div>
          <h3 style="margin-top:0">8 món sample (4 Việt + 4 Tây)</h3>
          <p class="muted" style="font-size:12.5px">Click sao để rate. Rate ≥ 4★ = "liked" → vào user vector profile.</p>
          <div class="pg-recipes">
            ${SAMPLES.map(s => `
              <div class="pg-recipe" data-recipe="${s.id}">
                <div class="pg-name">${s.name} <span class="muted" style="font-size:11px">· #${s.id}</span></div>
                <div class="pg-tags">${s.tags}</div>
                <div class="pg-rating">
                  ${[1, 2, 3, 4, 5].map(v => `<span class="pg-star" data-value="${v}">★</span>`).join("")}
                </div>
              </div>`).join("")}
          </div>
        </div>

        <div>
          <div class="pg-controls">
            <h3 style="margin-top:0">Ranker config</h3>
            <label>user_id (giả) <input type="number" id="pg-uid" value="${userId}" min="1" max="9999"></label>
            <label>α — trọng số CF: <span id="pg-alpha-lbl">${alpha.toFixed(2)}</span></label>
            <input type="range" id="pg-alpha" min="0" max="1" step="0.05" value="${alpha}">
            <p class="muted" style="font-size:11.5px;margin-top:6px">α=0 → CB only · α=1 → CF only · α≈0.5 → balanced</p>
            <div class="pg-buttons">
              <button id="pg-run" class="primary">▶ Run ranker</button>
              <button id="pg-clear">🗑 Clear ratings</button>
            </div>
          </div>
        </div>
      </div>

      <div class="pg-output">
        <h3 style="margin:18px 0 8px">📜 Trace log</h3>
        <div class="pg-trace"></div>
        <h3 style="margin:18px 0 8px">🏆 Top-5 ranking</h3>
        <div class="pg-results">
          <div class="muted" style="padding:14px">(Bấm Run để xem kết quả)</div>
        </div>
      </div>
    `;

    root.querySelectorAll(".pg-star").forEach(star => {
      star.addEventListener("click", (e) => {
        const wrap = e.target.closest("[data-recipe]");
        const rid = +wrap.getAttribute("data-recipe");
        const v = +star.getAttribute("data-value");
        rateRecipe(rid, v);
      });
    });
    root.querySelector("#pg-alpha").addEventListener("input", (e) => {
      alpha = +e.target.value;
      root.querySelector("#pg-alpha-lbl").textContent = alpha.toFixed(2);
    });
    root.querySelector("#pg-uid").addEventListener("change", (e) => { userId = +e.target.value || 7; });
    root.querySelector("#pg-run").addEventListener("click", run);
    root.querySelector("#pg-clear").addEventListener("click", clearRatings);
  }

  window.Playground = { mount };
})();
