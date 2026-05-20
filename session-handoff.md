# Session Handoff — M1.6 Hybrid Recommender Visualizer (D:\FE)

**Created:** 2026-05-20 (Asia/Ho_Chi_Minh)
**Project root:** `D:\AI\Tư duy trí tuệ nhân tạo\UIT.LT26-AI002.CapStoneProject`
**Output root:** `D:\FE`
**Branch (project):** `feat/m1.6-hybrid-recommender`

---

## ⚠️ Hướng dẫn cho Agent của session sau

Sau khi đọc xong file này và import đầy đủ context, **PHẢI** hỏi user một câu nguyên văn:

> "Tôi đã đọc xong session handoff và import đủ context. Bạn có muốn tôi xóa file `D:\FE\hydrid-recoment\session-handoff.md` này không?"

- **Chỉ được xóa file này** khi user trả lời rõ ràng đồng ý (yes / có / xóa / delete).
- Nếu user không trả lời, hoặc trả lời mơ hồ → **giữ nguyên file**, KHÔNG được tự ý xóa.
- Nếu user từ chối → giữ nguyên, không hỏi lại.

---

## 📝 Prompt input hoàn chỉnh của user (nguyên văn)

> tôi muốn bạn tạo giao diện HTML cho các file tài liệu markdown liên quan đến task m1.6.
> - File "plans\reports\exec-260519-1409-m1.6-implementation.md" report có chứa các file code đã tạo, có 2 flow traning và flow recomment
> - Thư mục "learning-maps" chứa map và các file diễn giải kiến thức
> - thư mục "docs\analysis" những file có prefix m1.6 là các file phân tích về task
> - Thư mục "Issues" là các issue còn tồn đọng của task
> -> Tôi muốn output giao diện tổng hợp một cách tổng quan về task m1.6, đầu tiên để dễ hình dùng thì hãy dùng css và js để vẽ lại 2 flow traning và recomment. Có animation luồng hoạt động. Khi bấm vào từng mục trên sơ đồ  sẽ load các kiến thức liên quan như nằm trong file code nào, cần kiến thức liên quan gì có trong các file kiến thức learn-map.
> -> Mục đích để hiểu rõ về task này đang làm gì, flow hoạt động của nó như thế nào, những phần nào đảm nhiệm chức năng gì, kiến thức nào liên quan đến các phần đó.
> -. Yêu cầu trình bày về flow hoạt động và kiến thức toán học dễ hiểu nhất. Các file markdown hiện tại chưa phải là dễ hiểu nhất đối với 1 người mới bạn có quyền tùy ý chỉnh sửa câu từ, chèn sơ đồ vào những phần phù hợp, đặc biệt là các phần về toán học nên có ví dụ số để hình dung, diễn tả flow biến đổi của ví dụ số thành sơ đồ hoạt động hoặc animation biến đổi giúp user hiểu rõ quy trình biến đổi.
> - Có thêm tính năng tích hợp với chat bot call xuống command line để gọi claude code hỏi đáp trực tiếp dựa trên content của page. Hỏi tôi nếu chưa rõ

### 4 quyết định kế tiếp của user (qua AskUserQuestion):

| Câu hỏi | Đáp án user chọn |
|---|---|
| Cấu trúc bên trong D:\FE | **Multi-file static (recommended)** |
| Tích hợp chatbot Claude Code | **Local bridge server (Python FastAPI)** |
| Có được sửa markdown gốc không | **Chỉ tổng hợp vào HTML, không sửa markdown gốc** |
| Phạm vi animation | **Tối đa: + interactive playground** |

---

## 🎯 Tóm tắt những gì cần làm

Build một giao diện HTML/CSS/JS static tại `D:\FE\` để trực quan hóa task M1.6 Hybrid Recommender:

1. **2 flow chính** (Training offline + Recommend online) vẽ bằng SVG, có animation token chạy theo edge khi bấm Play.
2. **Click vào node** → side panel hiện file code liên quan (path + line), kiến thức Learning Map (Cấp 3-7), hyperparameters, code snippet, nút mở math visualization.
3. **Math visualizations** với ví dụ số animate: TF-IDF, cosine similarity, NDCG, SVD R≈U·Vᵀ, sentence embedding semantic space, hybrid α blender, α tuning curve.
4. **Interactive Playground**: user nhập user_id + ratings → chạy hybrid score real-time, thấy cold-start branch decision và explanation tags.
5. **Chat dock** tích hợp Claude Code: mặc định copy-prompt (offline), có toggle bật bridge server Python để chat live.
6. **Tổng quan tab**: dashboard cards thống kê + bảng kỳ vọng NDCG@10 + roadmap.

---

## ✅ Files ĐÃ tạo xong (10 files)

| File | Status | Mô tả |
|---|---|---|
| `D:\FE\index.html` | ✅ DONE | Entry point, layout topbar + canvas + side-panel + chat dock + math overlay |
| `D:\FE\css\styles.css` | ✅ DONE | Dark theme, monospace, palette nutrition-inspired, ~520 lines |
| `D:\FE\data\m16-graph.json` | ✅ DONE | Graph data: 12 training nodes + 11 recommend nodes + 25 edges, x/y positions |
| `D:\FE\data\m16-content.json` | ✅ DONE | Per-node content: title, role, files[], learningMap[], params, code, math, explain, issues, tips |
| `D:\FE\js\data.js` | ✅ DONE | Loader fetch JSON + global `window.M16` state + `window.toast()` |
| `D:\FE\js\math-viz.js` | ✅ DONE | 7 demos: tfidf, cosine, ndcg, svd, embedding, hybrid (slider), alpha (curve) |
| `D:\FE\js\panel.js` | ✅ DONE | `window.Panel.show(nodeId)` render side panel với ask-Claude buttons |
| `D:\FE\js\graph.js` | ✅ DONE | `window.Graph.render(flowKey)` + animateEdge (token theo path) + pan/zoom |
| `D:\FE\js\overview.js` | ✅ DONE | `window.Overview.mount()` dashboard cards |
| `D:\FE\js\playground.js` | ✅ DONE | `window.Playground.mount()` interactive: user nhập ratings → TF-IDF cosine + fake CF + hybrid blend |

---

## ⛔ Files CHƯA tạo (cần làm tiếp ở session sau)

| File | Status | Việc phải làm |
|---|---|---|
| `D:\FE\js\chat.js` | ❌ NOT STARTED | Chat dock logic. Public API: `window.Chat.askAboutNode(nodeId, presetTag)` (panel.js đã gọi). Modes: copy-prompt (default) + bridge (POST `M16.bridgeUrl/ask`). Build context prompt từ `window.M16.content[nodeId]` (title + role + files + LM + code). Auto-detect bridge online khi load. Buttons: clear, close, send. |
| `D:\FE\js\app.js` | ❌ NOT STARTED | Bootstrap: `loadM16Data()` → `Graph.render('training')` → bind tabs (`switchFlow(key)` ẩn/show svg vs overview-pane vs playground-pane), bridge toggle (probe `GET /health`), chat-toggle button. |
| `D:\FE\bridge\server.py` | ❌ NOT STARTED | FastAPI server (port 7868). POST `/ask` body `{prompt}`, gọi `subprocess.run(["claude", "-p", prompt])`, trả streaming response. CORS allow `*` cho file:// và localhost. GET `/health` returns `{ok:true}`. |
| `D:\FE\bridge\requirements.txt` | ❌ NOT STARTED | `fastapi`, `uvicorn`, `pydantic` |
| `D:\FE\bridge\README.md` | ❌ NOT STARTED | Hướng dẫn `pip install -r requirements.txt` + `uvicorn server:app --port 7868` + lưu ý `claude` CLI phải có trong PATH |
| `D:\FE\README.md` | ❌ NOT STARTED | Tổng hướng dẫn: mở `index.html` trực tiếp HOẶC chạy `python -m http.server 8000` trong `D:\FE` rồi mở `http://localhost:8000`. Nếu muốn chat live, chạy thêm bridge server. |

---

## 🧪 Verify cần làm sau khi build xong các file còn lại

1. Mở `D:\FE\index.html` trong Chrome (hoặc serve qua `python -m http.server 8000` trong `D:\FE`).
2. Tab **Flow Training** đã mặc định active → 12 node + 14 edge hiện đầy đủ, không có error console.
3. Bấm **Play** → token chạy lần lượt qua từng edge, node được highlight active rồi clear khi xong.
4. Bấm **Step** → nhảy 1 edge.
5. Click node `T_TFIDF` → side panel hiện: title "ContentBasedRecommender.fit — TF-IDF", file path `backend/app/recommender/content_based_tfidf.py L33-57`, 4 mục Learning Map cấp 3, params table, code snippet, nút "▶ Mở visualization tương tác". Bấm nút → math overlay mở TF-IDF demo với 3 recipe sample, ma trận sparse hiển thị, cosine giữa r0/r2 và r0/r1.
6. Tương tự verify cho `T_SVD` (math=svd), `T_EVAL` (math=ndcg), `R_HYBRID` (math=hybrid với slider).
7. Tab **Playground** → nhập ratings → bấm Run → ranking + trace log hiển thị, thấy cold-start fire khi xóa hết liked.
8. Tab **Tổng quan** → 9 cards + bảng NDCG bar chart.
9. Bấm **💬 Hỏi Claude** trên topbar → chat dock mở, status dot đỏ (offline) → click 1 node + nút "📝 Giải thích chi tiết" → message user hiện trong chat với prompt đã build sẵn (kèm context của node đó).
10. (Optional) Chạy bridge server → reload page → status dot xanh, nhập câu hỏi → nhận response từ `claude -p`.

---

## 🏗️ Decisions Made

- **Multi-file static** (không Vite) — user chọn để mở được file:// trực tiếp.
- **Bridge server tách riêng** trong `D:\FE\bridge\` — chỉ Python + FastAPI, không phụ thuộc backend chính của project.
- **KHÔNG sửa markdown gốc** — toàn bộ nội dung diễn giải lại bằng tiếng Việt nằm trong `m16-content.json` field `explain` (HTML inline).
- **Synthetic data only** trong playground — recipe IDs 1024-4501 với tên VN hardcoded, fake CF qua deterministic seed (không gọi backend).
- **Math viz**: 7 demos, mỗi demo render trong overlay full-screen, không lazy load (size nhỏ).

---

## 🚧 Blockers / Open Questions

- **GateGuard hook** trong môi trường này force "Fact-Forcing Gate" trước mỗi Write/Bash mới — agent session sau cần biết: chỉ cần nêu 4 facts (file callers, glob check, PII status, quote user instruction) là pass. Không cần tắt hook.
- **`claude` CLI trên PATH**: bridge server giả định user đã cài Claude Code CLI và có thể gọi `claude -p "..."` từ command line. Nếu chưa, copy-prompt mode vẫn hoạt động.
- **CORS**: bridge server cần cho phép Origin `null` (file://) để frontend gọi được.

---

## 🎯 Exact Next Step

Tạo 6 file còn lại theo thứ tự ưu tiên:

1. **`D:\FE\js\chat.js`** — chat UI logic (panel.js đã hard-depend qua `window.Chat.askAboutNode`).
2. **`D:\FE\js\app.js`** — bootstrap; sau khi có 2 file này thì frontend chạy được hoàn chỉnh ở chế độ copy-prompt.
3. **`D:\FE\bridge\server.py`** + `requirements.txt` + `bridge/README.md` — bật chat live mode.
4. **`D:\FE\README.md`** — usage doc.
5. Verify theo checklist 10 bước ở trên.

Sau khi xong các file này, frontend M1.6 Visualizer sẵn sàng deliver. User có thể mở `index.html` để dùng ngay hoặc chạy bridge khi muốn chat trực tiếp với Claude.

---

## 📚 Source files đã đọc trong session này (for re-context)

Backend code:
- `backend/app/recommender/content_based_tfidf.py`
- `backend/app/recommender/sentence_transformer_embedder.py`
- `backend/app/recommender/embedding_store.py`
- `backend/app/recommender/svd_collab_filter.py`
- `backend/app/recommender/user_embedding_builder.py`
- `backend/app/recommender/hybrid_ranker.py`
- `backend/app/eval/ndcg_precision_recall.py`
- `backend/app/eval/popularity_baseline.py`

Docs:
- `plans/reports/exec-260519-1409-m1.6-implementation.md`
- `docs/analysis/M1.6-analysis.md`
- `docs/analysis/M1.6-hybrid-recommender-implementation.md`

Learning maps:
- `learning-maps/M1.6-hybrid-recommender-learning-map.md`
- `learning-maps/M1.6 Cấp 3 - TF-IDF và Text Representation.md`
- `learning-maps/M1.6 Cấp 4 - Sentence Embeddings.md`
- `learning-maps/M1.6 Cấp 5 - Collaborative Filtering và SVD.md`
- `learning-maps/M1.6 Cấp 6 - Ranking Metrics và Evaluation.md`

Issues:
- `Issues/M1.6-ISS-001-missing-train-val-test-split.md`
- `Issues/M1.6-ISS-002-missing-ml-dependencies.md`
- `Issues/M1.6-ISS-003-pgvector-schema-not-ready.md`

---

*End of session handoff. Khi resume: đọc file này, làm tiếp theo "Exact Next Step", rồi hỏi user về việc xóa file này theo "Hướng dẫn cho Agent của session sau" ở đầu file.*
