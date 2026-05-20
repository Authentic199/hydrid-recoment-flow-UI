# M1.6 Hybrid Recommender — Visualizer

Trang web tĩnh trực quan hóa task **M1.6 Hybrid Recommender** của dự án **UIT LT26-AI002 Capstone**.

Mục tiêu: một người mới với recommender system có thể nhìn vào và hiểu **trong 30 phút** task M1.6 đang làm gì, kiến trúc gồm những phần nào, toán học cốt lõi qua **ví dụ số animate**.

## Tính năng

- ✅ **2 flow chính** (Training offline + Recommend online) vẽ bằng SVG, có animation token chạy theo edge khi bấm ▶ Play
- ✅ **Click vào node** → side panel hiện file code, Learning Map, hyperparameters, code snippet, diễn giải tiếng Việt
- ✅ **7 math visualizations**: TF-IDF, Cosine, NDCG@K, SVD, sentence embedding, hybrid α blender, α tuning curve — đều có ví dụ số
- ✅ **Interactive Playground**: rate 8 món sample → ranker chạy real-time, thấy cold-start branch decision và explanation tags
- ✅ **Tab Tổng quan**: 9 cards thống kê + bảng kỳ vọng NDCG + roadmap A→G
- ✅ **Chat dock** tích hợp Claude Code: copy-prompt mode (offline) + bridge server live mode
- ✅ **Toggle dark/light theme**, lưu localStorage
- ✅ Pure HTML/CSS/JS — không build step, không npm

## Cách chạy

### Cách 1 — Mở trực tiếp

Double-click `index.html` hoặc kéo vào browser. Hoạt động đầy đủ, **trừ chế độ chat live** (do CORS chặn `file://` ở một số trình duyệt).

### Cách 2 — Serve qua HTTP (recommended)

```bash
cd D:\FE\hydrid-recoment
python -m http.server 8000
# rồi mở http://localhost:8000
```

### (Tùy chọn) Bật chat live với Claude Code

Mở 1 terminal khác:

```bash
cd D:\FE\hydrid-recoment\bridge
pip install -r requirements.txt
python server.py
```

Frontend probe `/health` mỗi 30s — status dot chuyển 🔴 → 🟢. Xem chi tiết `bridge/README.md`.

## Cây thư mục

```
D:\FE\hydrid-recoment\
├── docs/
│   └── plan-m1.6-visualizer.md
├── index.html
├── README.md
├── css/styles.css
├── js/
│   ├── data.js          # JSON loader + global state
│   ├── graph.js         # SVG render + token animation + pan/zoom
│   ├── panel.js         # Side panel render
│   ├── math-viz.js      # 7 math demos
│   ├── overview.js      # Tab Tổng quan
│   ├── playground.js    # Tab Playground tương tác
│   ├── chat.js          # Chat dock
│   └── app.js           # Bootstrap + tab routing + bridge probe
├── data/
│   ├── m16-graph.json   # Graph topology (23 nodes, 25 edges)
│   └── m16-content.json # Per-node content
└── bridge/
    ├── server.py        # FastAPI bridge (port 7868)
    ├── requirements.txt
    └── README.md
```

## Tương tác

| Hành động | Kết quả |
|---|---|
| Click tab **Flow Training** / **Flow Recommend** | Đổi sơ đồ |
| Bấm **▶ Play** | Token chạy lần lượt qua từng edge theo thứ tự topological |
| Bấm **⏭ Step** | Nhảy 1 edge |
| Bấm **⟲ Reset** | Xóa highlight, về trạng thái tĩnh |
| Trượt **Speed** | Tốc độ animation 0.5×–2× |
| Click 1 **node** | Side panel mở phải, hiển thị 7 mục: Files / Actions / Diễn giải / Learning Map / Params / Code / Tips |
| Trong panel, bấm **▶ Mở visualization** | Math overlay với ví dụ số animate |
| Bấm **📝 Giải thích chi tiết** | Build prompt context và mở chat dock |
| Drag canvas | Pan |
| Wheel | Zoom |
| `ESC` | Đóng panel/overlay |

## Verify checklist

1. ✅ Mở `index.html` — không lỗi console
2. ✅ Tab **Flow Training** mặc định active
3. ✅ Bấm **Play** → token chạy lần lượt qua mọi edge
4. ✅ Bấm **Step** → nhảy 1 edge
5. ✅ Click `T_TFIDF` → panel hiện file `content_based_tfidf.py L33-57`, Learning Map cấp 3, params, code
6. ✅ Bấm **▶ Mở viz** trên `T_TFIDF` → overlay TF-IDF với 3 recipe sample
7. ✅ Verify cho `T_SVD`, `T_EVAL` (ndcg), `R_HYBRID` (hybrid với slider)
8. ✅ Tab **Playground** → rate vài món → Run → top-K + trace; xóa hết → cold-start
9. ✅ Tab **Tổng quan** → cards + bảng NDCG + roadmap
10. ✅ Bấm **💬 Hỏi Claude** → chat dock + click node + "📝 Giải thích" → prompt tự build
11. (Optional) Bridge ON → reload → dot xanh → Send → response từ `claude -p`
12. (Optional) Tắt bridge → Send fail gracefully

## Source dữ liệu

Toàn bộ nội dung trong UI lấy **read-only** từ:

- `backend/app/recommender/*.py`, `backend/app/eval/*.py`
- `plans/reports/exec-260519-1409-m1.6-implementation.md`
- `learning-maps/M1.6 Cấp 3-6 *.md`
- `Issues/M1.6-ISS-00*.md`

**KHÔNG sửa** markdown gốc của project — toàn bộ diễn giải lại bằng tiếng Việt nằm trong `data/m16-content.json` field `explain`.

## Stack

- **Pure HTML5/CSS3/Vanilla JS** — no framework, no bundler
- **SVG** cho sơ đồ + animation
- **FastAPI + uvicorn** cho bridge server (Python ≥ 3.10)
