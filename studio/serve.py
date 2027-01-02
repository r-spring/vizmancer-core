"""Serve the Studio on IPv4 loopback with Python 3."""

import argparse
import json
import subprocess
import tempfile
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


ROOT = Path(__file__).resolve().parent
ASSETS = {
    "/" + file.name: file
    for file in ROOT.iterdir()
    if (file.name == "index.html" or file.suffix == ".js")
    and file.is_file() and not file.is_symlink()
}


CHECK = ROOT.parent / "out" / "bin" / "studio_graph"
SLOT = threading.BoundedSemaphore(1)


def encode_graph(data):
    if not isinstance(data, list) or len(data) != 2:
        raise ValueError()
    nodes, edges = data
    if not isinstance(nodes, list) or not isinstance(edges, list) or len(nodes) > 150 or len(edges) > 300:
        raise ValueError()
    words = [len(nodes), len(edges)]
    for rows, width in ((nodes, 2), (edges, 3)):
        for row in rows:
            if not isinstance(row, list) or len(row) != width:
                raise ValueError()
            if any(type(value) is not int or not 0 <= value <= 150 for value in row):
                raise ValueError()
            words.extend(row)
    return (" ".join(map(str, words)) + "\n").encode("ascii")


class StudioHandler(BaseHTTPRequestHandler):
    def do_POST(self):
        origin = f"127.0.0.1:{self.server.server_port}"
        if (self.path != "/check" or self.headers.get("Host") != origin
                or self.headers.get("Origin") != "http://" + origin
                or self.headers.get_content_type() != "application/json"):
            return self.send_error(403)
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 16384:
                return self.send_error(413)
            self.connection.settimeout(5)
            payload = encode_graph(json.loads(self.rfile.read(size)))
        except (ValueError, RecursionError, TimeoutError):
            return self.send_error(400)
        if not CHECK.is_file():
            return self.send_error(503)
        if not SLOT.acquire(blocking=False):
            return self.send_error(429)
        try:
            with tempfile.TemporaryFile() as source:
                source.write(payload)
                source.seek(0)
                proc = subprocess.run([str(CHECK)], stdin=source, capture_output=True, timeout=5)
            if proc.returncode == 0 and proc.stdout.strip() == b"OK":
                status = 204
            elif proc.returncode == 1 and proc.stdout.strip() == b"ERROR":
                status = 422
            else:
                status = 502
        except (OSError, subprocess.TimeoutExpired):
            status = 502
        finally:
            SLOT.release()
        self.send_response(status)
        self.end_headers()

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
    parser.add_argument("--port", type=int, default=57283)
    args = parser.parse_args()
    with ThreadingHTTPServer(("127.0.0.1", args.port), StudioHandler) as server:
        print(f"http://127.0.0.1:{server.server_port}/", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
