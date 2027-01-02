"""Serve the Studio on IPv4 loopback with Python 3."""

import argparse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


ROOT = Path(__file__).resolve().parent
ASSETS = {
    "/" + file.name: file
    for file in ROOT.iterdir()
    if (file.name == "index.html" or file.suffix == ".js")
    and file.is_file() and not file.is_symlink()
}


class StudioHandler(BaseHTTPRequestHandler):
    def do_HEAD(self):
        self.serve_asset(False)

    def do_GET(self):
        self.serve_asset(True)

    def serve_asset(self, send_body):
        route = self.path.partition("?")[0]
        file = ASSETS.get("/index.html" if route == "/" else route)
        if file is None or file.resolve().parent != ROOT or file.is_symlink():
            self.send_error(404)
            return
        try:
            body = file.read_bytes()
        except OSError:
            self.send_error(404)
            return
        mime = "text/javascript" if file.suffix == ".js" else "text/html"
        self.send_response(200)
        self.send_header("Content-Type", mime + "; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        if send_body:
            self.wfile.write(body)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8766)
    args = parser.parse_args()
    with ThreadingHTTPServer(("127.0.0.1", args.port), StudioHandler) as server:
        print(f"http://127.0.0.1:{server.server_port}/", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
