// overview.js — Tổng quan tab: 9 cards + bảng kỳ vọng NDCG + roadmap.
// Public: window.Overview.mount()

(function () {
  "use strict";

  const CARDS = [
    { icon: "🧮", title: "Content-Based TF-IDF", value: "1 file", desc: "content_based_tfidf.py · sparse 10k×50k", status: "done" },
    { icon: "🧬", title: "Embedding · MiniLM", value: "2 files", desc: "sentence_transformer_embedder.py + embedding_store.py · dim=384", status: "done" },
    { icon: "🔢", title: "Funk SVD", value: "1 file", desc: "svd_collab_filter.py · n_factors=50", status: "done" },
    { icon: "❤️", title: "User vector builder", value: "1 file", desc: "user_embedding_builder.py · threshold ≥ 4★", status: "done" },
    { icon: "🎯", title: "Hybrid Ranker", value: "1 file", desc: "hybrid_ranker.py · contract M1.7 locked", status: "done" },
    { icon: "📏", title: "Eval harness", value: "2 files", desc: "ndcg_precision_recall.py + popularity_baseline.py · pure-math", status: "done" },
    { icon: "🗄", title: "pgvector migration", value: "0002", desc: "alembic recipe_embeddings(384) + HNSW", status: "partial" },
    { icon: "🧪", title: "Tests recommender", value: "5 files", desc: "test_eval_metrics, test_content_based, test_svd_cf, test_hybrid_ranker, test_cold_start", status: "done" },
    { icon: "⚠️", title: "Issues còn tồn", value: "3", desc: "ISS-001 split (high), ISS-002 ml deps, ISS-003 pgvector", status: "blocked" },
  ];

  const NDCG_TABLE = [
    { model: "Random", expected: "0.05–0.10", desc: "Floor — nếu thua thì có bug" },
    { model: "Popularity", expected: "0.13–0.16", desc: "Mốc bắt buộc phải vượt (AC chính)" },
    { model: "CB-TFIDF", expected: "0.14–0.18", desc: "Content-only, dựa từ điển" },
    { model: "CB-Embed", expected: "0.16–0.20", desc: "Content-only, semantic MiniLM" },
    { model: "SVD", expected: "0.16–0.21", desc: "CF-only, cần đủ ratings" },
    { model: "Hybrid α*", expected: "0.18–0.23", desc: "Kỳ vọng đỉnh" },
  ];

  const ROADMAP = [
    { label: "A · Setup môi trường", desc: "Cài venv + pip install -e .[dev,ml]" },
    { label: "B · Resolve ISS-001", desc: "Download Kaggle split HOẶC viết script split chronological" },
    { label: "C · EDA + first spike", desc: "notebooks/m1_6_eda.ipynb + first_spike" },
    { label: "D · Train SVD + encode", desc: "fit() + save() + compute_recipe_embeddings" },
    { label: "E · Alpha tuning", desc: "Grid α trên validation, pick α*" },
    { label: "F · Final eval", desc: "run_eval.py → 6 model trên test → AC pass/fail" },
    { label: "G · Polish + PR", desc: "ruff/mypy/coverage + docs/components/hybrid_recommender.md" },
  ];

  function pipelineHtml() {
    return `<div class="pipeline">
      <span class="pipe-step">M1.4 Allergen filter</span>
      <span class="pipe-arrow">→</span>
      <span class="pipe-step">M1.5 CSP/LP feasibility</span>
      <span class="pipe-arrow">→</span>
      <span class="pipe-step current">M1.6 Hybrid Ranker</span>
      <span class="pipe-arrow">→</span>
      <span class="pipe-step">M1.7 API + UI</span>
      <span class="pipe-arrow">→</span>
      <span class="pipe-step muted">P2.3 LLM RAG explain</span>
    </div>`;
  }

  function ndcgBar(rangeStr) {
    const m = rangeStr.match(/(\d+\.\d+)\s*[–-]\s*(\d+\.\d+)/);
    if (!m) return "";
    const lo = +m[1], hi = +m[2];
    const left = Math.round(lo * 400), width = Math.round((hi - lo) * 400);
    return `<div class="bar-wrap"><div class="bar" style="width:${width}px;margin-left:${left}px"></div></div>`;
  }

  function mount() {
    const root = document.getElementById("overview-root");
    if (!root) return;

    root.innerHTML = `
      <h2>📊 M1.6 Hybrid Recommender — Tổng quan</h2>
      <p class="subtitle">Tầng 3 trong pipeline 5-tầng của hệ thống gợi ý thực đơn cá nhân hóa. Phụ thuộc M1.4 + M1.5; cung cấp ranker cho M1.7.</p>

      <div class="section">
        <h3>Vị trí trong pipeline</h3>
        ${pipelineHtml()}
      </div>

      <div class="cards-grid">
        ${CARDS.map(c => `
          <div class="card status-${c.status}">
            <div class="icon">${c.icon}</div>
            <h4>${c.title}</h4>
            <div class="value">${c.value}</div>
            <div class="desc">${c.desc}</div>
          </div>`).join("")}
      </div>

      <div class="section">
        <h3>📏 Kỳ vọng NDCG@10</h3>
        <table>
          <thead><tr><th>Model</th><th>NDCG@10 expected</th><th style="width:240px">Phổ kỳ vọng</th><th>Ghi chú</th></tr></thead>
          <tbody>
            ${NDCG_TABLE.map(r => `
              <tr class="ndcg-row">
                <td><b>${r.model}</b></td>
                <td><code>${r.expected}</code></td>
                <td>${ndcgBar(r.expected)}</td>
                <td class="muted">${r.desc}</td>
              </tr>`).join("")}
          </tbody>
        </table>
        <p class="muted" style="margin-top:10px">⬆ AC chính M1.6: <b>NDCG@10(Hybrid) > NDCG@10(Popularity)</b>. Nếu fail → personalisation không đáng giá.</p>
      </div>

      <div class="section">
        <h3>🗺 Roadmap A → G</h3>
        <div class="roadmap-list">
          ${ROADMAP.map(s => `
            <div class="roadmap-step">
              <div class="label">${s.label}</div>
              <div class="desc">${s.desc}</div>
            </div>`).join("")}
        </div>
      </div>

      <div class="section">
        <h3>📝 Hard rules (CLAUDE.md)</h3>
        <ul>
          <li><b>Allergen filter HARD 100%</b> — không bao giờ là re-rank signal. CI có gate fail-PR test.</li>
          <li><b>Không claim chẩn đoán y khoa</b> — disclaimer trên mọi UI meal plan.</li>
          <li><b>LLM (P2.3) là RAG-only</b> — không invent số dinh dưỡng.</li>
          <li><b>Asia-Pacific BMI cutoffs:</b> ≥23 overweight, ≥25 obese.</li>
        </ul>
      </div>
    `;
  }

  window.Overview = { mount };
})();
