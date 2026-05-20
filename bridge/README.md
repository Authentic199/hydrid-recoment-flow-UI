# M1.6 Visualizer — Claude Code Bridge

Cầu nối giữa frontend tĩnh (`D:\FE\hydrid-recoment\index.html`) và Claude Code CLI để bật **chat live** thay vì chế độ copy-prompt.

## Yêu cầu

- Python ≥ 3.10
- `claude` CLI có trong PATH (Claude Code đã cài). Verify: `claude --version`.
- Port 7868 còn trống (override bằng env `BRIDGE_PORT`).

## Cài đặt

```bash
cd D:\FE\hydrid-recoment\bridge
python -m venv .venv

# Windows
.venv\Scripts\activate
# POSIX
source .venv/bin/activate

pip install -r requirements.txt
```

## Chạy server

```bash
python server.py

# HOẶC
uvicorn server:app --host 127.0.0.1 --port 7868 --reload
```

Mở `http://localhost:7868/health` → kết quả `{"ok": true, "claude_version": "..."}` nghĩa là bridge sẵn sàng. Frontend tự re-probe mỗi 30s, status dot sẽ chuyển 🔴 → 🟢.

## Endpoints

| Method | Path | Body | Response |
|---|---|---|---|
| GET | `/health` | — | `{"ok": bool, "claude_version": str}` |
| POST | `/ask` | `{"prompt": str}` | `{"response": str}` hoặc `{"error": str}` |

Test bằng curl:

```bash
curl -X POST http://localhost:7868/ask \
  -H "Content-Type: application/json" \
  -d "{\"prompt\":\"Giải thích NDCG@10 ngắn gọn.\"}"
```

## Cấu hình qua env

| Env | Default | Mục đích |
|---|---|---|
| `BRIDGE_PORT` | `7868` | Port lắng nghe |
| `CLAUDE_BIN` | `claude` | Tên/path binary CLI |
| `CLAUDE_TIMEOUT` | `120` | Timeout giây cho mỗi câu hỏi |
| `MAX_PROMPT_LEN` | `32000` | Giới hạn ký tự prompt |

## Bảo mật

- **Chỉ chạy trên localhost** (`127.0.0.1`). Không bao giờ expose ra internet.
- CORS mở (`allow_origins=["*"]`) để frontend mở qua `file://` (Origin: `null`) gọi được. Trade-off cho dev local.
- Đóng bridge khi không dùng — frontend tự fallback sang **copy-prompt mode**, vẫn hoạt động.

## Troubleshooting

**1. `claude not found in PATH`** → set env `CLAUDE_BIN` tới đường dẫn tuyệt đối:
```bash
set CLAUDE_BIN=C:\Users\You\AppData\Roaming\npm\claude.cmd
```

**2. CORS error trong console browser** → mở qua HTTP thay vì file://:
```bash
cd D:\FE\hydrid-recoment
python -m http.server 8000
```

**3. Timeout** → tăng `CLAUDE_TIMEOUT` (vd 300s).
