"""局域网服务：提供 dist/emberloot.html 和 AI 铁匠接口。用法：python3 serve.py [端口]"""
import gzip, json, os, socket, subprocess, sys, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

# 项目里有虚拟环境时自动切过去，这样直接用 python3 启动也能找到 anthropic SDK
_root = Path(__file__).resolve().parent / ".venv"
_py = _root / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
if _py.exists() and Path(sys.prefix).resolve() != _root.resolve():
    if os.name == "nt":  # Windows 的 execv 会让终端提前返回，改用子进程
        try:
            sys.exit(subprocess.call([str(_py), *sys.argv]))
        except KeyboardInterrupt:
            sys.exit(0)
    os.execv(str(_py), [str(_py), *sys.argv])
for _s in (sys.stdout, sys.stderr):  # Windows 重定向输出时默认编码可能打不出中文
    if _s is not None:
        _s.reconfigure(encoding="utf-8", errors="replace")

from smith import MODEL, PER_DAY, PER_PLAYER, Smith

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8090
PAGE = Path(__file__).resolve().parent / "dist" / "emberloot.html"
cache = {}
smith = Smith()


def page():  # 重新打包后自动更新，不用重启
    m = PAGE.stat().st_mtime_ns
    if cache.get("m") != m:
        raw = PAGE.read_bytes()
        cache.update(m=m, raw=raw, gz=gzip.compress(raw, 9))
    return cache


class Handler(BaseHTTPRequestHandler):
    timeout = 15

    def reply(self, code, obj):
        data = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def do_POST(self):
        if self.path != "/api/smith":
            return self.send_error(404)
        # 只接受本页面发来的 JSON，防止其他网站借玩家浏览器消耗额度
        origin = self.headers.get("Origin", "")
        if self.headers.get_content_type() != "application/json" or origin.split("://")[-1] != self.headers.get("Host"):
            return self.send_error(403)
        try:
            n = int(self.headers.get("Content-Length", ""))
            if not 0 < n <= 1000:
                raise ValueError
            text = json.loads(self.rfile.read(n))["text"]
        except (ValueError, KeyError, TypeError):
            return self.reply(400, {"error": "bad_text"})
        self.reply(*smith.handle(self.client_address[0], text))

    def do_GET(self, body=True):
        if self.path == "/api/smith" and body:
            on = smith.online()
            return self.reply(200, {"on": on, "left": smith.quota.left(self.client_address[0]) if on else 0})
        if self.path.split("?")[0] not in ("/", "/index.html"):
            return self.send_error(404)
        c = page()
        gz = "gzip" in self.headers.get("Accept-Encoding", "")
        data, etag = (c["gz"] if gz else c["raw"]), f'"{c["m"]}-{int(gz)}"'
        same = self.headers.get("If-None-Match") == etag
        self.send_response(304 if same else 200)
        self.send_header("ETag", etag)
        self.send_header("Cache-Control", "no-cache")
        self.send_header("Vary", "Accept-Encoding")
        if not same:
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            if gz:
                self.send_header("Content-Encoding", "gzip")
        self.end_headers()
        if body and not same:
            self.wfile.write(data)

    def do_HEAD(self):
        self.do_GET(False)


def lan_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("10.255.255.255", 1))  # 只查路由，不发送数据
        return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"
    finally:
        s.close()


if __name__ == "__main__":
    srv = ThreadingHTTPServer(("0.0.0.0", PORT), Handler)
    print(f"余烬拾荒者已启动\n  局域网地址: http://{lan_ip()}:{PORT}\n  按 Ctrl+C 停止", flush=True)
    threading.Thread(target=lambda: print(f"  AI 铁匠: {'在线，' + MODEL if smith.online() else '离线，' + smith.why + '，将使用本地打造'}（每台设备每天 {PER_PLAYER} 次，合计 {PER_DAY} 次）", flush=True), daemon=True).start()
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print("\n已停止")
