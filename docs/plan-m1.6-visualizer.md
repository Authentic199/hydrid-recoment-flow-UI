# Plan — M1.6 Hybrid Recommender Visualizer

**Ngày lập:** 2026-05-20 (Asia/Ho_Chi_Minh)
**Output root:** `D:\FE\hydrid-recoment\`
**Trạng thái:** 📋 Plan mới — làm lại từ đầu (không kế thừa session trước)
**Project nguồn:** `D:\AI\Tư duy trí tuệ nhân tạo\UIT.LT26-AI002.CapStoneProject` (branch `feat/m1.6-hybrid-recommender`)

---

## 1. Mục tiêu

Xây dựng một **trang web tĩnh (static site) tự đứng** tại `D:\FE\hydrid-recoment\`, trực quan hóa task **M1.6 Hybrid Recommender** của dự án UIT LT26-AI002, sao cho:

1. Một người **mới hoàn toàn** với recommender system có thể nhìn vào và **hiểu trong 30 phút** task M1.6 đang làm gì, gồm những phần nào, mỗi phần đóng vai trò gì.
2. **Không phải đọc** đám file markdown gốc (vốn dài và rải rác) — toàn bộ nội dung diễn giải gói gọn trong UI.
3. Hiểu được **toán học cốt lõi** (TF-IDF, cosine similarity, NDCG, SVD, embeddings, hybrid blending) qua **ví dụ số animate** — không chỉ công thức tĩnh.
4. Khi cần đào sâu, có thể **hỏi Claude Code** trực tiếp từ trang web mà không phải mở terminal riêng.

**Đối tượng người dùng:** Sinh viên cùng nhóm capstone, GVHD, người chấm defense, bản thân tác giả khi onboard lại task sau vài tuần.

---

## 2. Yêu cầu của user (đã chốt qua AskUserQuestion)

| Quyết định | Lựa chọn |
|---|---|
| Cấu trúc bên trong `D:\FE\hydrid-recoment\` | **Multi-file static** (HTML/CSS/JS thuần, mở được bằng `file://` hoặc `python -m http.server`) |
| Tích hợp chatbot Claude Code | **Local bridge server (Python FastAPI)** — gọi `claude -p ...` qua subprocess; có fallback **copy-prompt** khi bridge offline |
| Có được sửa markdown gốc của dự án không | **KHÔNG** — chỉ tổng hợp vào HTML/JSON nội bộ; markdown gốc bất khả xâm phạm |
| Phạm vi animation | **Tối đa: animation flow + math viz + interactive playground** |
| Theme | **Toggle dark/light** — nút switch ở topbar, lưu preference vào `localStorage` |
| Bridge port | **Default 7868, override qua env `BRIDGE_PORT`** |
| Sample recipe trong Playground | **Hỗn hợp 50/50** — 4 món VN (phở, bún bò, gỏi cuốn, bánh mì) + 4 món Tây (pizza, pasta, caesar salad, beef stew) |
| Export sơ đồ PDF/PNG | **Không cần** — user tự screenshot OS |

---

## 3. Source materials — files cần đọc trong project gốc

Tất cả nội dung diễn giải trong UI lấy từ các file dưới đây (read-only, KHÔNG sửa):

### 3.1 Backend code (mapping vào node sơ đồ)

```
backend/app/recommender/
├── content_based_tfidf.py            # TF-IDF CB, ContentBasedRecommender
├── sentence_transformer_embedder.py  # MiniLM embedding + pgvector upsert
├── embedding_store.py                # EmbeddingStore Protocol (in-mem + pgvector)
├── svd_collab_filter.py              # Funk SVD wrapper
├── user_embedding_builder.py         # liked_recipes_for_user helper
└── hybrid_ranker.py                  # HybridRanker.rank() — interface với M1.7

backend/app/eval/
├── ndcg_precision_recall.py          # ndcg_at_k, precision_at_k, recall_at_k
└── popularity_baseline.py            # PopularityRecommender (mốc phải vượt)

backend/alembic/versions/
└── 0002_recipe_embeddings.py         # migration vector(384) + HNSW

backend/tests/recommender/
├── fixtures.py                       # synthetic recipes + ratings
├── test_eval_metrics.py              # NDCG worked example
├── test_content_based.py
├── test_svd_cf.py
├── test_hybrid_ranker.py
└── test_cold_start.py
```

### 3.2 Documentation

- `plans/reports/exec-260519-1409-m1.6-implementation.md` — báo cáo implementation kèm 2 flow Mermaid (Training + Recommend)
- `docs/analysis/M1.6-analysis.md` — phân tích task: vị trí trong pipeline ML, AC, dependency, risks
- `docs/analysis/M1.6-hybrid-recommender-implementation.md` — playbook Tầng 3 với checkpoint số hóa, debug tree, expected NDCG

### 3.3 Learning maps (nguồn kiến thức)

```
learning-maps/
├── M1.6-hybrid-recommender-learning-map.md      # overview 7 cấp
├── M1.6 Cấp 3 - TF-IDF và Text Representation.md
├── M1.6 Cấp 4 - Sentence Embeddings.md
├── M1.6 Cấp 5 - Collaborative Filtering và SVD.md
└── M1.6 Cấp 6 - Ranking Metrics và Evaluation.md
```

### 3.4 Issues còn tồn đọng

```
Issues/
├── M1.6-ISS-001-missing-train-val-test-split.md   # 🔴 chặn alpha tuning + final eval
├── M1.6-ISS-002-missing-ml-dependencies.md        # 🟡 cần [ml] extra
└── M1.6-ISS-003-pgvector-schema-not-ready.md      # 🟡 fallback in-memory cho M1.6
```

---

## 4. Kiến trúc giải pháp

### 4.1 Cây thư mục đề xuất

```
D:\FE\hydrid-recoment\
├── docs/
│   └── plan-m1.6-visualizer.md          ← FILE NÀY
├── index.html                            # entry point
├── css/
│   └── styles.css                        # dark theme, monospace, palette nutrition
├── js/
│   ├── data.js                           # loader JSON + global state
│   ├── graph.js                          # SVG render + animation token theo edge
│   ├── panel.js                          # side panel: code path, learning map, params
│   ├── math-viz.js                       # 7 demo toán học animate
│   ├── overview.js                       # tab Tổng quan (cards + bảng kỳ vọng NDCG)
│   ├── playground.js                     # tab Playground tương tác
│   ├── chat.js                           # chat dock (copy-prompt + bridge mode)
│   └── app.js                            # bootstrap + bind tabs + bridge probe
├── data/
│   ├── m16-graph.json                    # nodes + edges + tọa độ x/y
│   └── m16-content.json                  # nội dung từng node: file, LM, code, math, explain
├── bridge/
│   ├── server.py                         # FastAPI port 7868, POST /ask → claude -p
│   ├── requirements.txt                  # fastapi, uvicorn, pydantic
│   └── README.md                         # hướng dẫn chạy bridge
└── README.md                             # hướng dẫn mở site + chạy bridge
```

### 4.2 Tách lớp trách nhiệm

| Lớp | File | Trách nhiệm |
|---|---|---|
| Data | `data/*.json` | Toàn bộ nội dung tĩnh (graph + content) — sửa data ở đây, code không thay đổi |
| Loader | `js/data.js` | Fetch JSON, lộ ra `window.M16` (graph, content, state) + `window.toast()` |
| View | `js/graph.js`, `js/panel.js`, `js/math-viz.js`, `js/overview.js`, `js/playground.js` | Render UI từ data + xử lý tương tác |
| Controller | `js/app.js` | Bootstrap, switch tab, bind topbar, probe bridge `/health` |
| Chat | `js/chat.js` | Build prompt context, copy/send, render conversation |
| Bridge | `bridge/server.py` | Cầu nối HTTP → CLI Claude Code (chỉ chạy local) |

### 4.3 Tách biệt frontend vs bridge

- **Frontend chạy được không cần bridge** — mở `index.html` trực tiếp là đủ; chat dock fallback sang chế độ "copy prompt vào clipboard rồi paste vào terminal Claude Code".
- **Bridge tùy chọn** — khi user muốn chat live, chạy `uvicorn server:app --port 7868`. Frontend probe `GET /health` lúc load để bật/tắt nút "Send".

---

## 5. Tính năng chi tiết

### 5.1 Tab "Flow Training" + "Flow Recommend" (sơ đồ chính)

- **Layout:** Canvas SVG full-width, nodes là rectangles có icon + label, edges là path có arrow.
- **Phân nhóm theo subgraph** giống Mermaid trong report (Inputs / CB / Embedding / CF / Eval cho Training; Boot / Hot path cho Recommend).
- **Tương tác:**
  - Click node → mở **side panel** (xem 5.3).
  - Hover node → highlight node + edges liên quan.
  - Pan + zoom (mouse drag + wheel).
- **Animation:**
  - Nút **▶ Play** → token (chấm tròn glow) chạy lần lượt qua từng edge theo topological order; node đang active được highlight; khi xong reset.
  - Nút **⏭ Step** → nhảy 1 edge.
  - Nút **⟲ Reset** → xóa highlight, quay về trạng thái tĩnh.
  - Tốc độ animation chỉnh được qua slider (0.5×–2×).

### 5.2 Tab "Tổng quan" (dashboard)

- **9 cards thống kê:**
  - 6 module recommender + 2 module eval + 3 issues (số file code, LoC ước tính, trạng thái)
  - AC chính: "NDCG@10 Hybrid > Popularity" với progress bar (chưa eval = grey)
  - Pipeline 3 tầng: M1.4 → M1.5 → **M1.6** → M1.7
- **Bảng kỳ vọng NDCG** (lấy từ `M1.6-hybrid-recommender-implementation.md` §4.7):
  - 6 model: Random / Popularity / CB-TFIDF / CB-Embed / SVD / Hybrid
  - Mỗi model có range kỳ vọng + bar chart
- **Roadmap** liệt kê 7 bước A→G từ implementation report (setup → split → EDA → train → tune α → eval → polish).

### 5.3 Side panel (mở khi click node)

Mỗi node có content gồm 7 mục:

| Mục | Nội dung |
|---|---|
| **Title + role** | "Cái này làm gì trong 1 câu" |
| **Files** | Đường dẫn code thực tế trong project (vd. `backend/app/recommender/content_based_tfidf.py L33-57`) — có nút "📋 Copy path" |
| **Learning Map** | Cấp LM liên quan + bullet 3–5 gạch đầu dòng tóm tắt khái niệm (vd. Cấp 3.3 sklearn TfidfVectorizer) |
| **Hyperparameters** | Bảng key=value với giải thích ngắn (vd. `n_factors=50` → số chiều latent) |
| **Code snippet** | 5–15 dòng code đại diện, đã syntax highlight (Prism.js inline hoặc tự code) |
| **Explain** | Diễn giải tiếng Việt **dễ hiểu hơn markdown gốc** — có thể chèn analogy |
| **Open viz** | Nút "▶ Mở visualization tương tác" → mở overlay math (xem 5.4); chỉ xuất hiện ở node có math tương ứng |

### 5.4 Math visualizations (7 demo trong `math-viz.js`)

Mỗi demo render trong overlay full-screen, có ví dụ số cụ thể animate:

| ID | Demo | Ý tưởng visualization |
|---|---|---|
| `tfidf` | TF-IDF | 3 recipe sample → tokenize → ma trận sparse 3×N → highlight TF-IDF cao ở từ "quế", thấp ở "và" |
| `cosine` | Cosine similarity | 2 vector 2D vẽ trên trục → angle → cos(θ) → so sánh "phở bò" vs "bún bò" vs "pizza" |
| `ndcg` | NDCG@3 worked example | Input `[5,2,4]` → animate từng bước DCG / log₂(i+1) → IDCG → NDCG = 0.969 (so với tính tay trong Cấp 6.2) |
| `svd` | SVD matrix factorization | Ma trận R 4×4 với ô `?` → split thành U(4×k) × Vᵀ(k×4) → predict 1 ô missing bằng dot product |
| `embedding` | Semantic space | Plot 2D (PCA xuống 2 chiều mô phỏng) các recipe điểm — "phở bò" gần "bún bò", xa "pizza" |
| `hybrid` | α blender | Slider α từ 0→1 → score = α·CF + (1-α)·CB cập nhật real-time cho 5 recipe sample, ranking re-sort animate |
| `alpha` | α tuning curve | Đường cong NDCG@10 vs α theo bảng kỳ vọng §4.6, mark đỉnh α* ≈ 0.4–0.6 |

### 5.5 Tab "Playground" (interactive)

User nhập user_id giả + ratings cho 5–10 recipe sample → bấm **Run**:

1. Hệ thống tính TF-IDF cosine → CB score
2. Fake CF score qua deterministic seed (không gọi backend thật, vì M1.6 chưa train được data thật — ISS-001)
3. Hybrid blend với α user chọn
4. Trace log từng bước: cold-start branch decision (n_ratings < 20?), explanation tags, top-K
5. Sample recipe IDs (1024–4501) với tên VN hardcoded để dễ visualize

**Mục đích:** Người dùng "chạm" vào ranker — thấy được khi xóa hết liked thì cold-start fire, thấy α=0 vs α=1 ranking khác nhau như thế nào.

### 5.6 Chat dock (gọi Claude Code)

- **UI:** Dock cố định bên phải, có thể minimize. Topbar có nút **💬 Hỏi Claude**.
- **Status dot:**
  - 🔴 Đỏ = bridge offline → chỉ copy-prompt mode
  - 🟢 Xanh = bridge online → có thể Send live
- **Build context prompt tự động:** Khi click 1 nút "📝 Giải thích chi tiết" / "🐛 Tìm bug có thể có" / "🧪 Đề xuất test case" trong side panel, prompt tự include:
  ```
  Bạn đang xem node {nodeId} của task M1.6 Hybrid Recommender.
  Title: {title}
  Role: {role}
  Files: {files}
  Learning map: {learningMap}
  Code snippet:
  ```{language}
  {code}
  ```
  Câu hỏi: {presetTag question}
  ```
- **Modes:**
  - Copy-prompt (default): nút "📋 Copy" copy prompt đầy đủ vào clipboard, user paste vào terminal Claude Code thủ công.
  - Bridge mode: nút "🚀 Send" POST `http://localhost:7868/ask` body `{prompt}` → render response streaming.
- **Lifecycle:** Chat history giữ trong session (sessionStorage), clear bằng nút **🗑 Clear**.

### 5.7 Bridge server (`bridge/server.py`)

```python
# Pseudocode (KHÔNG phải code thật trong plan này)
# POST /ask
#   body: {prompt: str}
#   action: subprocess.run(["claude", "-p", prompt], capture_output=True, timeout=120)
#   response: stream stdout, hoặc trả full text JSON
# GET /health → {ok: True, claude_cli_version: ...}
# CORS: allow_origins=["*"], allow_credentials=False (cho phép Origin=null khi mở file://)
```

**Yêu cầu môi trường:**
- Python ≥3.11
- `claude` CLI có trên PATH (nếu không, bridge trả 503; frontend tự fallback copy-prompt)
- Port 7868 free (configurable qua env `BRIDGE_PORT`)

---

## 6. Phases triển khai

> Mỗi phase có **deliverable cụ thể** và **kiểm chứng được** trước khi chuyển phase tiếp theo.

### Phase 1 — Đặt nền & data layer (~2–3 giờ)

**Mục tiêu:** Có data đầy đủ để mọi tính năng sau dựng từ đó. Không code logic, chỉ trích xuất nội dung.

**Việc làm:**
- [ ] Tạo `index.html` skeleton (topbar + 3 tab + canvas + side-panel slot + chat dock slot + math overlay slot)
- [ ] Tạo `css/styles.css` với dark theme, monospace, palette
- [ ] Soạn `data/m16-graph.json`:
  - Training flow: 12 nodes (Inputs ×4, CB ×2, Embedding ×4, CF ×2) + ~14 edges
  - Recommend flow: 11 nodes (Boot ×4, Hot path ×7) + ~11 edges
  - Mỗi node: `{id, label, group, x, y, flow: "training"|"recommend"}`
- [ ] Soạn `data/m16-content.json`: với mỗi node có 7 mục §5.3 — trích từ code path thật + learning map cấp tương ứng + bảng mapping trong report

**Verify:**
- File JSON parse được, không trùng id, mỗi node có đủ 7 trường (cho phép null cho `math` và `tips`)
- Mở index.html không lỗi 404, console clean

### Phase 2 — Render flow + animation (~3–4 giờ)

**Mục tiêu:** 2 flow vẽ ra được + token animation chạy đúng thứ tự.

**Việc làm:**
- [ ] `js/data.js`: fetch 2 file JSON, expose `window.M16.{graph, content, state}`
- [ ] `js/graph.js::Graph.render(flowKey)`: render SVG nodes + edges + arrows từ `M16.graph[flowKey]`; bind click → `Panel.show(nodeId)`; pan/zoom
- [ ] `js/graph.js::Graph.animate(flowKey, speed)`: token đi theo path; highlight active node; loop qua edge theo thứ tự đã sort topological
- [ ] Topbar: nút Play / Step / Reset + slider speed; switch tab Training ↔ Recommend ↔ Tổng quan ↔ Playground

**Verify:**
- Tab Training hiện 12 node + 14 edge; Reset OK
- Bấm Play → token chạy hết flow trong ~10s ở speed 1×
- Click node bất kỳ → console.log nodeId đúng (chưa cần panel)

### Phase 3 — Side panel + chat skeleton (~3 giờ)

**Mục tiêu:** Click node → panel hiện đầy đủ 7 mục; chat dock mở/đóng được, copy-prompt mode.

**Việc làm:**
- [ ] `js/panel.js::Panel.show(nodeId)`: render từ `M16.content[nodeId]`; nút "Copy path", "▶ Mở viz" (disabled nếu không có math), 3 nút "Hỏi Claude" với preset tag
- [ ] `js/chat.js::Chat`:
  - `mount()` build dock UI
  - `askAboutNode(nodeId, presetTag)` build prompt từ content + presetTag, đẩy vào input
  - Mode copy-prompt: nút "📋 Copy" → `navigator.clipboard.writeText`; toast "Đã copy"
  - Mode bridge (chưa kích hoạt ở phase này): nút "🚀 Send" disabled
  - Nút Clear, nút Close, history scroll

**Verify:**
- Click node `T_TFIDF` → panel hiện title TF-IDF, file path đúng `content_based_tfidf.py L33-57`, code snippet 5+ dòng
- Bấm "Hỏi Claude → 📝 Giải thích" → chat dock mở, prompt full context xuất hiện trong input
- Bấm Copy → clipboard có prompt; paste ra notepad verify

### Phase 4 — Math viz overlay (~4–5 giờ)

**Mục tiêu:** 7 demo math chạy độc lập, có ví dụ số animate.

**Việc làm:**
- [ ] `js/math-viz.js::MathViz.open(mathId)`: overlay full-screen, close bằng ESC hoặc nút ×
- [ ] 7 demo `tfidf, cosine, ndcg, svd, embedding, hybrid, alpha` (xem §5.4)
- [ ] Slider/play controls cho từng demo phù hợp (vd hybrid có slider α, ndcg có Step button qua từng mục cộng)
- [ ] Wire panel "▶ Mở viz" → `MathViz.open(content.math)` cho các node có math

**Verify:**
- Mở `tfidf` → 3 recipe + ma trận sparse hiện đúng giá trị, "quế" highlight cao
- Mở `ndcg` → step-by-step ra đúng 0.969 (khớp tính tay trong Cấp 6.2)
- Mở `hybrid` → trượt α từ 0→1, top-3 ranking thay đổi animate, tổng score luôn ∈ [0,1]

### Phase 5 — Tổng quan + Playground (~3 giờ)

**Mục tiêu:** 2 tab phụ hoàn chỉnh.

**Việc làm:**
- [ ] `js/overview.js::Overview.mount()`: render 9 cards + bảng NDCG bar chart + roadmap A→G
- [ ] `js/playground.js::Playground.mount()`:
  - 8 recipe sample VN với tên hardcoded
  - User chọn rating 1–5 cho từng recipe (hoặc skip)
  - Slider α
  - Nút Run → tính score → render top-K + trace log
  - Nút "Xóa hết liked" để demo cold-start branch

**Verify:**
- Tổng quan hiện đủ cards, bảng có 6 hàng, bar chart proportional
- Playground rate 3 món → Run → log "n_ratings=3 < 20 → cold-start, mode=cold"
- Playground rate ≥5 món → Run → log "hybrid mode, α=0.5", top-K có cb_score và cf_score

### Phase 6 — Bridge server + chat live mode (~2 giờ)

**Mục tiêu:** Khi bridge chạy, chat live qua claude CLI.

**Việc làm:**
- [ ] `bridge/server.py`: FastAPI app, GET /health, POST /ask, CORS allow `*`
- [ ] `bridge/requirements.txt`: pin version
- [ ] `bridge/README.md`: hướng dẫn `pip install -r requirements.txt` + `uvicorn server:app --port 7868 --reload`; lưu ý `claude` CLI phải có trong PATH
- [ ] `js/app.js`: probe `GET http://localhost:7868/health` lúc load; nếu OK → status dot xanh, enable nút Send; nếu fail → giữ copy-prompt mode
- [ ] `js/chat.js`: implement Send qua `fetch POST /ask`, render response (stream nếu có, hoặc full text)

**Verify:**
- Bridge OFF: status dot đỏ, nút Send disabled, copy-prompt vẫn hoạt động
- Bridge ON: status dot xanh, gõ "Giải thích NDCG cho tôi" → Send → nhận response (text từ `claude -p`)
- Tắt bridge giữa chừng: lần Send tiếp theo fail gracefully + toast error

### Phase 7 — Polish + README + verify cuối (~2 giờ)

**Việc làm:**
- [ ] `README.md` (root): hướng dẫn 2 cách chạy (file:// vs `python -m http.server 8000`); cách bật bridge
- [ ] Smoke test toàn bộ verify checklist (xem §7)
- [ ] Cross-browser quick check: Chrome + Edge (Firefox optional)
- [ ] A11y nhẹ: keyboard navigate tab, ARIA label cho nút, contrast ratio đạt WCAG AA
- [ ] Cleanup console.log thừa, xóa file scratch nếu có

---

## 7. Verify checklist (acceptance — chạy sau Phase 7)

> Site chỉ được tính "delivered" khi 12 mục dưới đây đều ✅.

1. [ ] Mở `D:\FE\hydrid-recoment\index.html` trong Chrome — không lỗi console
2. [ ] Tab **Flow Training** mặc định active, render 12 node + 14 edge đầy đủ
3. [ ] Bấm **Play** → token chạy lần lượt qua mọi edge, node được highlight active rồi clear khi xong
4. [ ] Bấm **Step** → nhảy 1 edge mỗi lần
5. [ ] Click node `T_TFIDF` → side panel hiện: title, file path `backend/app/recommender/content_based_tfidf.py L33-57`, 4 mục Learning Map cấp 3, params table, code snippet, nút "▶ Mở visualization"
6. [ ] Bấm "▶ Mở viz" trên `T_TFIDF` → overlay TF-IDF với 3 recipe sample, ma trận sparse hiển thị, cosine giữa pair được tính ra số
7. [ ] Verify tương tự cho `T_SVD` (math=svd), `T_EVAL` (math=ndcg), `R_HYBRID` (math=hybrid với slider)
8. [ ] Switch tab **Playground** → nhập ratings → Run → ranking + trace log; xóa hết liked → cold-start fire
9. [ ] Switch tab **Tổng quan** → 9 cards + bảng NDCG bar chart + roadmap A→G
10. [ ] Bấm **💬 Hỏi Claude** trên topbar → chat dock mở, status dot đỏ (offline) → click 1 node + nút "📝 Giải thích chi tiết" → message với prompt đã build sẵn xuất hiện trong chat
11. [ ] Chạy bridge server (`uvicorn server:app --port 7868`) → reload page → status dot xanh → gõ "Giải thích NDCG" → Send → nhận response từ `claude -p`
12. [ ] Tắt bridge → Send → fail gracefully + toast lỗi rõ ràng

---

## 8. Risks & open questions

| Mã | Vấn đề | Mitigation |
|---|---|---|
| FE-R1 | `claude` CLI không có trên PATH của user | Bridge trả 503; frontend hiển thị banner "Bridge cần Claude CLI" + link doc; copy-prompt mode vẫn dùng được |
| FE-R2 | CORS lỗi khi mở `file://` gọi bridge | Bridge `allow_origins=["*"]` + `allow_credentials=False`; document trong bridge/README rằng phải mở qua `python -m http.server` nếu vẫn lỗi |
| FE-R3 | JSON content phình to (>1MB), load chậm | Tách `m16-content.json` thành lazy chunks theo flow nếu vượt 500KB; hoặc inline gzipped string |
| FE-R4 | Math viz lag trên máy yếu | Tránh framework heavy (no React/Vue); dùng requestAnimationFrame, debounce slider, viewBox SVG cố định |
| FE-R5 | Playground cho ranking sai làm user hiểu nhầm | Banner rõ "Playground chạy synthetic data, không phải kết quả thật từ backend M1.6" |

**Open questions cần user xác nhận trước khi vào Phase 1:** ✅ ĐÃ CHỐT (xem §2)

1. ~~Theme~~ → **Toggle dark/light** (lưu localStorage)
2. ~~Bridge port~~ → **Default 7868, override qua env `BRIDGE_PORT`**
3. ~~Sample recipe~~ → **Hỗn hợp 50/50 VN + Tây**
4. ~~Export PDF/PNG~~ → **Không cần**

---

## 9. Definition of Done

- ✅ Toàn bộ 12 mục verify checklist pass
- ✅ Cây thư mục `D:\FE\hydrid-recoment\` đầy đủ như §4.1
- ✅ README root có hướng dẫn chạy 2 chế độ (no-bridge / with-bridge)
- ✅ Markdown gốc của project KHÔNG bị sửa (chỉ đọc)
- ✅ Site mở được qua `file://` (không bắt buộc HTTP server cho chế độ no-bridge)
- ✅ Không có dependency npm; không có build step — pure HTML/CSS/JS

---

## 10. Estimate

| Phase | Effort |
|---|---|
| 1. Data layer | 2–3h |
| 2. Flow + animation | 3–4h |
| 3. Side panel + chat skeleton | 3h |
| 4. Math viz | 4–5h |
| 5. Tổng quan + Playground | 3h |
| 6. Bridge + chat live | 2h |
| 7. Polish + verify | 2h |
| **Tổng** | **19–22h** (~3 ngày làm việc) |

---

*Plan này thay thế hoàn toàn session-handoff trước đó. Khi bắt đầu code, follow theo thứ tự Phase 1 → 7; mỗi phase có verify riêng, không skip.*
