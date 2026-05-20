// math-viz.js — 7 math demos with worked numeric examples.
// Public: window.MathViz.open(id) where id ∈ tfidf|cosine|ndcg|svd|embedding|hybrid|alpha

(function () {
  "use strict";

  const TITLES = {
    tfidf: "TF-IDF — Tần suất nghịch tài liệu",
    cosine: "Cosine similarity — Đo độ giống của 2 vector",
    ndcg: "NDCG@K — Ranking metric có trọng số vị trí",
    svd: "Funk SVD — Matrix factorization cho CF",
    embedding: "Sentence embedding — Không gian ngữ nghĩa",
    hybrid: "Hybrid α blender — Trộn CF + CB",
    alpha: "α tuning curve — Tìm α tối ưu",
  };

  const RENDERERS = {};

  function open(id) {
    const overlay = document.getElementById("math-overlay");
    const titleEl = document.getElementById("math-title");
    const bodyEl = document.getElementById("math-body");
    if (!overlay || !bodyEl) return;
    titleEl.textContent = TITLES[id] || "Math";
    bodyEl.innerHTML = "";
    const renderer = RENDERERS[id];
    if (renderer) renderer(bodyEl);
    else bodyEl.innerHTML = `<p class="muted">Chưa có visualization cho id <code>${id}</code>.</p>`;
    overlay.classList.remove("hidden");
    overlay.setAttribute("aria-hidden", "false");
  }

  function close() {
    const overlay = document.getElementById("math-overlay");
    if (overlay) overlay.classList.add("hidden");
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("math-close")?.addEventListener("click", close);
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
    document.getElementById("math-overlay")?.addEventListener("click", (e) => {
      if (e.target.id === "math-overlay") close();
    });
  });

  // ============= TF-IDF demo =============
  const TFIDF_DOCS = [
    { id: "r0", name: "Phở bò Hà Nội", text: "phở bò quế hồi nước dùng hành" },
    { id: "r1", name: "Bún bò Huế", text: "bún bò sả ớt mắm ruốc" },
    { id: "r2", name: "Phở gà Nam Định", text: "phở gà gừng hành nước dùng" },
  ];

  function tokenize(s) { return s.toLowerCase().split(/\s+/).filter(Boolean); }

  function tfidfMatrix(docs) {
    const tokens = docs.map(d => tokenize(d.text));
    const vocab = [...new Set(tokens.flat())].sort();
    const N = docs.length;
    const df = Object.fromEntries(vocab.map(t => [t, 0]));
    for (const ts of tokens) {
      const uniq = new Set(ts);
      for (const t of uniq) df[t]++;
    }
    const idf = Object.fromEntries(vocab.map(t => [t, Math.log((1 + N) / (1 + df[t])) + 1]));
    const matrix = tokens.map(ts => {
      const tf = Object.fromEntries(vocab.map(t => [t, 0]));
      for (const t of ts) tf[t]++;
      const len = ts.length || 1;
      const row = vocab.map(t => (tf[t] / len) * idf[t]);
      const norm = Math.hypot(...row) || 1;
      return row.map(x => x / norm);
    });
    return { vocab, matrix, idf, df };
  }

  function cosineRow(a, b) {
    let s = 0;
    for (let i = 0; i < a.length; i++) s += a[i] * b[i];
    return s;
  }

  RENDERERS.tfidf = function (root) {
    const { vocab, matrix, idf, df } = tfidfMatrix(TFIDF_DOCS);
    const sims = [
      ["r0 vs r1 (phở bò vs bún bò)", cosineRow(matrix[0], matrix[1])],
      ["r0 vs r2 (phở bò vs phở gà)", cosineRow(matrix[0], matrix[2])],
      ["r1 vs r2 (bún bò vs phở gà)", cosineRow(matrix[1], matrix[2])],
    ];
    let html = `<h4>1. Vocabulary (${vocab.length} từ)</h4>
      <p>Mỗi từ unique trong corpus → 1 cột trong ma trận.</p>
      <p class="formula">Vocab = [${vocab.map(v => `"${v}"`).join(", ")}]</p>
      <h4>2. TF-IDF formula</h4>
      <div class="formula">tf(t,d) = count(t,d) / |d|<br>idf(t) = log((1+N) / (1+df(t))) + 1<br>tfidf(t,d) = tf × idf  (rồi L2 normalize)</div>`;

    html += `<h4>3. IDF mỗi từ (df = số doc chứa từ)</h4><table><thead><tr><th>Từ</th><th>df</th><th>IDF</th></tr></thead><tbody>`;
    for (const t of vocab) html += `<tr><td>${t}</td><td>${df[t]}</td><td>${idf[t].toFixed(3)}</td></tr>`;
    html += `</tbody></table>
      <p class="muted">⬆ Từ "phở" có df=2 → IDF thấp. Từ "quế" có df=1 → IDF cao = từ riêng biệt cho doc này.</p>`;

    html += `<h4>4. Ma trận TF-IDF (đã L2-normalize)</h4>
      <table><thead><tr><th>Doc</th>${vocab.map(v => `<th>${v}</th>`).join("")}</tr></thead><tbody>`;
    matrix.forEach((row, i) => {
      html += `<tr><td><b>${TFIDF_DOCS[i].id}</b><br/><small>${TFIDF_DOCS[i].name}</small></td>`;
      html += row.map(x => {
        const s = x.toFixed(2);
        const cls = x > 0.4 ? "highlight" : "";
        return `<td class="${cls}">${s}</td>`;
      }).join("");
      html += `</tr>`;
    });
    html += `</tbody></table>`;

    html += `<h4>5. Cosine similarity các cặp doc</h4>`;
    for (const [name, val] of sims) {
      const w = Math.round(val * 200);
      html += `<div class="step"><b>${name}</b> = ${val.toFixed(3)}
        <span class="bar" style="width:${w}px;margin-left:8px"></span></div>`;
    }
    html += `<div class="result">2 món phở chia chung từ "phở", "nước dùng", "hành" → cosine cao hơn dù không cùng "bò".</div>`;
    root.innerHTML = html;
  };

  // ============= Cosine demo =============
  RENDERERS.cosine = function (root) {
    let theta = 35;
    root.innerHTML = `
      <h4>Idea</h4>
      <div class="formula">cos(θ) = (A · B) / (‖A‖‖B‖)<br>
      Nếu ‖A‖=‖B‖=1 (L2 normalize) → cos(θ) = A · B</div>
      <p>cos(0°)=1 (giống hệt), cos(90°)=0 (vuông góc), cos(180°)=−1 (ngược nhau).</p>
      <h4>Trực quan 2D</h4>
      <div class="controls">θ: <input type="range" id="theta-range" min="0" max="180" step="1" value="35"> <span id="thetaLbl"></span> · <span id="cosLbl"></span></div>
      <svg viewBox="0 0 400 360" style="width:100%;max-width:520px;background:var(--code-bg);border-radius:8px">
        <defs>
          <marker id="cos-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="8" markerHeight="8" orient="auto">
            <path d="M0,0 L10,5 L0,10" fill="currentColor"/>
          </marker>
        </defs>
        <line x1="40" y1="180" x2="360" y2="180" stroke="#444"/>
        <line x1="200" y1="40" x2="200" y2="320" stroke="#444"/>
        <path id="arc" stroke="#ffd166" fill="none" stroke-width="2"/>
        <path id="vecA" stroke="#7bd389" stroke-width="3" fill="none" marker-end="url(#cos-arrow)"/>
        <path id="vecB" stroke="#6db5ff" stroke-width="3" fill="none" marker-end="url(#cos-arrow)"/>
        <text x="335" y="195" fill="#7bd389" font-size="12">A (phở bò)</text>
        <text x="240" y="60" fill="#6db5ff" font-size="12">B (món khác)</text>
      </svg>
      <div class="result"><b>θ nhỏ</b> → 2 món rất giống → cos ≈ 1 → ranker đẩy lên top. <b>θ ≈ 90°</b> → không liên quan → cos ≈ 0.</div>
    `;
    const svg = root.querySelector("svg");
    const range = root.querySelector("#theta-range");
    function update() {
      const rad = theta * Math.PI / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      const cx = 200, cy = 180, R = 130;
      svg.querySelector("#vecA").setAttribute("d", `M ${cx},${cy} L ${cx + R},${cy}`);
      svg.querySelector("#vecB").setAttribute("d", `M ${cx},${cy} L ${cx + cos * R},${cy - sin * R}`);
      svg.querySelector("#arc").setAttribute("d",
        `M ${cx + 30},${cy} A 30 30 0 0 0 ${cx + Math.cos(rad) * 30},${cy - Math.sin(rad) * 30}`);
      root.querySelector("#thetaLbl").textContent = `θ=${theta}°`;
      root.querySelector("#cosLbl").textContent = `cos(θ) = ${cos.toFixed(3)}`;
    }
    range.addEventListener("input", () => { theta = +range.value; update(); });
    update();
  };

  // ============= NDCG demo =============
  RENDERERS.ndcg = function (root) {
    const rels = [5, 2, 4];
    const ideal = [...rels].sort((a, b) => b - a);
    function dcg(arr) { return arr.reduce((s, r, i) => s + r / Math.log2(i + 2), 0); }
    const dcgVal = dcg(rels);
    const idcgVal = dcg(ideal);
    const ndcg = dcgVal / idcgVal;

    let html = `
      <h4>Setup ví dụ</h4>
      <p>Model trả ranking với relevance: <span class="highlight">[5, 2, 4]</span> (vị trí 1, 2, 3).</p>
      <h4>Bước 1 — DCG</h4>
      <div class="formula">DCG = Σᵢ relᵢ / log₂(i+1)</div>
      <table><thead><tr><th>i</th><th>rel</th><th>log₂(i+1)</th><th>rel / log₂(i+1)</th></tr></thead><tbody>`;
    rels.forEach((r, i) => {
      const lg = Math.log2(i + 2);
      html += `<tr><td>${i + 1}</td><td>${r}</td><td>${lg.toFixed(3)}</td><td><b>${(r / lg).toFixed(3)}</b></td></tr>`;
    });
    html += `</tbody></table>
      <div class="step">DCG = ${rels.map((r, i) => (r / Math.log2(i + 2)).toFixed(3)).join(" + ")} = <span class="highlight">${dcgVal.toFixed(3)}</span></div>

      <h4>Bước 2 — IDCG (ranking lý tưởng)</h4>
      <p>Sort relevances giảm dần: <span class="highlight">[${ideal.join(", ")}]</span>.</p>
      <table><thead><tr><th>i</th><th>rel</th><th>log₂(i+1)</th><th>rel / log₂(i+1)</th></tr></thead><tbody>`;
    ideal.forEach((r, i) => {
      const lg = Math.log2(i + 2);
      html += `<tr><td>${i + 1}</td><td>${r}</td><td>${lg.toFixed(3)}</td><td><b>${(r / lg).toFixed(3)}</b></td></tr>`;
    });
    html += `</tbody></table>
      <div class="step">IDCG = <span class="highlight">${idcgVal.toFixed(3)}</span></div>

      <h4>Bước 3 — Normalize</h4>
      <div class="formula">NDCG = DCG / IDCG = ${dcgVal.toFixed(3)} / ${idcgVal.toFixed(3)} = <span class="highlight">${ndcg.toFixed(3)}</span></div>
      <div class="result">NDCG ≈ <b>${ndcg.toFixed(3)}</b> ≈ 0.969 (khớp learning-map Cấp 6.2). NDCG ∈ [0, 1]; 1 = perfect ranking.</div>
    `;
    root.innerHTML = html;
  };

  // ============= SVD demo =============
  RENDERERS.svd = function (root) {
    const R = [
      [5, 4, "?", 1],
      [4, "?", 1, 1],
      [1, 1, 5, 4],
      ["?", 1, 4, 5],
    ];
    const U = [[0.95, 0.31], [0.81, -0.59], [-0.17, 0.99], [-0.30, 0.95]];
    const V = [[0.94, 0.34], [0.85, -0.52], [-0.10, 0.99], [-0.32, 0.95]];
    function predRating(u, i) {
      const raw = U[u][0] * V[i][0] + U[u][1] * V[i][1];
      return 1 + 4 * Math.max(0, Math.min(1, (raw + 1) / 2));
    }
    const userNames = ["u₁ (Việt)", "u₂ (Việt)", "u₃ (Tây)", "u₄ (Tây)"];
    const itemNames = ["i₁ phở", "i₂ bún", "i₃ pizza", "i₄ pasta"];

    let html = `<h4>Setup — ma trận rating R 4×4 với 2 ô '?'</h4>
      <table><thead><tr><th></th><th>i₁ phở</th><th>i₂ bún</th><th>i₃ pizza</th><th>i₄ pasta</th></tr></thead><tbody>`;
    R.forEach((row, ui) => {
      html += `<tr><td><b>${userNames[ui]}</b></td>`;
      row.forEach(v => {
        const cls = v === "?" ? "highlight" : "";
        html += `<td class="${cls}">${v}</td>`;
      });
      html += `</tr>`;
    });
    html += `</tbody></table>

      <h4>Funk SVD học 2 ma trận U (4×2) và V (4×2)</h4>
      <div class="formula">R̂ ≈ U · Vᵀ<br>R̂ᵤᵢ = pᵤ · qᵢ  (dot product 2 vector latent)</div>

      <h4>Kết quả học (mô phỏng, k=2 dimension)</h4>
      <p><b>U =</b></p><table><thead><tr><th>user</th><th>p₁</th><th>p₂</th></tr></thead><tbody>`;
    U.forEach((u, i) => html += `<tr><td>${userNames[i]}</td><td>${u[0].toFixed(2)}</td><td>${u[1].toFixed(2)}</td></tr>`);
    html += `</tbody></table>
      <p><b>V =</b></p><table><thead><tr><th>item</th><th>q₁</th><th>q₂</th></tr></thead><tbody>`;
    V.forEach((v, i) => html += `<tr><td>${itemNames[i]}</td><td>${v[0].toFixed(2)}</td><td>${v[1].toFixed(2)}</td></tr>`);
    html += `</tbody></table>

      <h4>Predict 2 ô missing</h4>
      <div class="step">R̂(u₁, i₃) = ${U[0][0].toFixed(2)}×${V[2][0].toFixed(2)} + ${U[0][1].toFixed(2)}×${V[2][1].toFixed(2)} = ${(U[0][0]*V[2][0]+U[0][1]*V[2][1]).toFixed(3)} → rating ≈ <span class="highlight">${predRating(0,2).toFixed(2)}</span> ⭐</div>
      <div class="step">R̂(u₂, i₂) = ${U[1][0].toFixed(2)}×${V[1][0].toFixed(2)} + ${U[1][1].toFixed(2)}×${V[1][1].toFixed(2)} = ${(U[1][0]*V[1][0]+U[1][1]*V[1][1]).toFixed(3)} → rating ≈ <span class="highlight">${predRating(1,1).toFixed(2)}</span> ⭐</div>
      <div class="result">Model "đoán" u₁ thích pizza thấp và u₂ thích bún cao, khớp pattern. <b>50 chiều thật trong sklearn-surprise sẽ phong phú hơn nhiều</b>.</div>
    `;
    root.innerHTML = html;
  };

  // ============= Embedding demo =============
  RENDERERS.embedding = function (root) {
    const recipes = [
      { id: "phở bò", x: 0.85, y: 0.30, color: "#7bd389" },
      { id: "phở gà", x: 0.80, y: 0.40, color: "#7bd389" },
      { id: "bún bò", x: 0.78, y: 0.20, color: "#7bd389" },
      { id: "gỏi cuốn", x: 0.65, y: 0.55, color: "#7bd389" },
      { id: "pizza", x: 0.20, y: 0.75, color: "#ff7a59" },
      { id: "pasta", x: 0.25, y: 0.80, color: "#ff7a59" },
      { id: "caesar salad", x: 0.30, y: 0.60, color: "#ff7a59" },
      { id: "beef stew", x: 0.40, y: 0.45, color: "#ff7a59" },
    ];
    const W = 600, H = 380, PAD = 30;
    function px(p) { return PAD + p * (W - 2 * PAD); }
    function py(p) { return H - PAD - p * (H - 2 * PAD); }

    let html = `<h4>Idea</h4>
      <p>MiniLM encode mỗi câu recipe thành vector 384-D. Cùng nghĩa → vector gần nhau (cosine cao).</p>
      <p>Để trực quan hóa, ta giảm 384 → 2 chiều (PCA hoặc t-SNE):</p>
      <svg viewBox="0 0 ${W} ${H}" style="width:100%;background:var(--code-bg);border-radius:8px">`;
    for (const r of recipes) {
      html += `<circle cx="${px(r.x)}" cy="${py(r.y)}" r="9" fill="${r.color}" opacity="0.85"/>
               <text x="${px(r.x) + 14}" y="${py(r.y) + 4}" fill="#e7edf3" font-size="12">${r.id}</text>`;
    }
    html += `</svg>
      <h4>Quan sát</h4>
      <ul>
        <li>4 món Việt (xanh) cụm về <b>góc phải</b> — đặc biệt 3 món nước phở/bún sát nhau</li>
        <li>4 món Tây (đỏ) cụm về <b>góc trái-trên</b></li>
        <li>"caesar salad" và "gỏi cuốn" gần khoảng giữa — đều là salad / cuốn</li>
      </ul>
      <div class="result">Cosine giữa 2 món cùng cụm > 0.8. Cosine giữa 2 cụm khác nhau ≈ 0.3. Ranker dùng số này như tín hiệu CB ngữ nghĩa.</div>
    `;
    root.innerHTML = html;
  };

  // ============= Hybrid blender =============
  RENDERERS.hybrid = function (root) {
    const recipes = [
      { id: 1024, name: "Phở bò Hà Nội", cb: 0.82, cf: 4.2 },
      { id: 1532, name: "Bún chả", cb: 0.71, cf: 4.6 },
      { id: 2210, name: "Pizza margherita", cb: 0.42, cf: 4.8 },
      { id: 3045, name: "Gỏi cuốn tôm", cb: 0.78, cf: 3.9 },
      { id: 4501, name: "Beef stew", cb: 0.38, cf: 4.5 },
    ];
    let alpha = 0.5;
    function compute() {
      return recipes.map(r => ({ ...r, score: alpha * (r.cf / 5) + (1 - alpha) * r.cb }))
        .sort((a, b) => b.score - a.score);
    }
    function render() {
      const ranked = compute();
      const list = root.querySelector("#hb-list");
      list.innerHTML = ranked.map((r, i) => `
        <div class="step" style="display:flex;gap:10px;align-items:center">
          <span class="highlight" style="width:28px;text-align:center">#${i + 1}</span>
          <strong style="flex:1">${r.name}</strong>
          <span class="muted">cb=${r.cb.toFixed(2)}</span>
          <span class="muted">cf=${(r.cf / 5).toFixed(2)}</span>
          <span class="highlight">score=${r.score.toFixed(3)}</span>
          <span class="bar" style="width:${Math.round(r.score * 160)}px"></span>
        </div>`).join("");
      root.querySelector("#hb-alpha-lbl").textContent = `α = ${alpha.toFixed(2)}`;
      root.querySelector("#hb-formula").innerHTML =
        `score = <span class="highlight">${alpha.toFixed(2)}</span> · (cf/5) + <span class="highlight">${(1 - alpha).toFixed(2)}</span> · cb`;
    }
    root.innerHTML = `
      <h4>Công thức blending</h4>
      <div class="formula" id="hb-formula"></div>
      <div class="controls">
        <label>α <input type="range" id="hb-alpha" min="0" max="1" step="0.05" value="0.5" style="width:280px"></label>
        <span id="hb-alpha-lbl"></span>
      </div>
      <h4>Top ranking với α hiện tại</h4>
      <div id="hb-list"></div>
      <div class="result">Trượt α từ 0 (chỉ CB) đến 1 (chỉ CF). Pizza nhảy lên khi α cao (cf=4.8/5) nhưng tụt xuống khi α thấp (cb=0.42).</div>
    `;
    root.querySelector("#hb-alpha").addEventListener("input", (e) => {
      alpha = +e.target.value; render();
    });
    render();
  };

  // ============= Alpha tuning =============
  RENDERERS.alpha = function (root) {
    const points = [
      { a: 0.0, ndcg: 0.142 },
      { a: 0.2, ndcg: 0.168 },
      { a: 0.4, ndcg: 0.193 },
      { a: 0.5, ndcg: 0.198 },
      { a: 0.6, ndcg: 0.196 },
      { a: 0.8, ndcg: 0.181 },
      { a: 1.0, ndcg: 0.155 },
    ];
    const W = 600, H = 320, PAD = 50;
    const xMin = 0, xMax = 1, yMin = 0.13, yMax = 0.21;
    function px(a) { return PAD + (a - xMin) / (xMax - xMin) * (W - 2 * PAD); }
    function py(v) { return H - PAD - (v - yMin) / (yMax - yMin) * (H - 2 * PAD); }
    let pathD = points.map((p, i) => `${i === 0 ? "M" : "L"} ${px(p.a)},${py(p.ndcg)}`).join(" ");
    let html = `<h4>Câu hỏi</h4>
      <p>Với hyperparameter α (trọng số CF), giá trị nào tối đa NDCG@10 trên validation set?</p>
      <h4>Đường cong NDCG@10 vs α</h4>
      <svg viewBox="0 0 ${W} ${H}" style="width:100%;background:var(--code-bg);border-radius:8px">
        <line x1="${PAD}" y1="${H - PAD}" x2="${W - PAD}" y2="${H - PAD}" stroke="#444"/>
        <line x1="${PAD}" y1="${PAD}" x2="${PAD}" y2="${H - PAD}" stroke="#444"/>
        <text x="${W / 2}" y="${H - 12}" text-anchor="middle" fill="#99a3ae" font-size="12">α (trọng số CF)</text>
        <text x="14" y="${H / 2}" fill="#99a3ae" font-size="12" transform="rotate(-90 14 ${H / 2})">NDCG@10</text>
        <path d="${pathD}" stroke="#ffd166" stroke-width="2.5" fill="none"/>`;
    for (const p of points) {
      const isPeak = p.a === 0.5;
      html += `<circle cx="${px(p.a)}" cy="${py(p.ndcg)}" r="${isPeak ? 7 : 4}" fill="${isPeak ? "#7bd389" : "#ff7a59"}"/>`;
      html += `<text x="${px(p.a)}" y="${py(p.ndcg) - 12}" text-anchor="middle" fill="#e7edf3" font-size="11">${p.ndcg.toFixed(3)}</text>`;
      html += `<text x="${px(p.a)}" y="${H - PAD + 16}" text-anchor="middle" fill="#99a3ae" font-size="11">${p.a}</text>`;
    }
    html += `</svg>
      <div class="result">Đỉnh ở <b>α* = 0.5</b>, NDCG@10 ≈ <span class="highlight">0.198</span>.
      <ul>
        <li>α=0 (CB only): NDCG=0.142 — nội dung không đủ</li>
        <li>α=1 (CF only): NDCG=0.155 — không tận dụng tín hiệu nội dung</li>
        <li>α=0.5 (hybrid): NDCG=0.198 — <b>tối ưu</b></li>
      </ul></div>
    `;
    root.innerHTML = html;
  };

  window.MathViz = { open, close };
})();
