# Copyright (C) 2026 caoln <cln001x@163.com>
# SPDX-License-Identifier: GPL-3.0-only
# Digital Shaoda | caoln | cln001x@163.com | 3971c21485942cd5
"""Start the public edition with an IPv4 loopback server and no third-party dependencies."""
import argparse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import re
import webbrowser
from urllib.parse import unquote, urlsplit

BASE = Path(__file__).resolve().parent
FILES = re.compile(
    r"(?:index\.html|credits\.html|[A-Za-z0-9_][A-Za-z0-9_.-]*\.(?:js|css)|(?:map|background)\.json|spatial/heights\.js|"
    r"vendor/[\w.-]+\.(?:js|wasm)|assets/(?:(?:players|crowd|aircraft|equipment)/)?"
    r"[\w.-]+\.(?:glb|ktx2|z|hdr|json|jpe?g|png|webp|ico|ogg|mp4|dds))", re.ASCII
)
MIME = {
    ".html":"text/html; charset=utf-8", ".css":"text/css", ".js":"text/javascript",
    ".json":"application/json", ".wasm":"application/wasm", ".glb":"model/gltf-binary",
    ".ktx2":"image/ktx2", ".jpeg":"image/jpeg", ".jpg":"image/jpeg", ".ico":"image/x-icon",
    ".webp":"image/webp", ".png":"image/png", ".ogg":"audio/ogg", ".mp4":"video/mp4",
}

class CampusServer(ThreadingHTTPServer):
    request_queue_size = 64
    allow_reuse_address = False

class Page(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    timeout = 15

    def log_message(self, *args):
        pass

    def handle(self):
        try:
            super().handle()
        except (ConnectionResetError, ConnectionAbortedError, BrokenPipeError):
            pass

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.send_header("Content-Security-Policy",
            "default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; "
            "worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; "
            "connect-src 'self' blob:; media-src 'self' blob:; frame-ancestors 'none'; object-src 'none'")
        super().end_headers()

    def do_GET(self):
        if self.headers.get("Host") != f"127.0.0.1:{self.server.server_port}":
            return self.send_error(403)
        name = unquote(urlsplit(self.path).path).removeprefix("/") or "index.html"
        if not FILES.fullmatch(name):
            return self.send_error(404)
        target = BASE / name
        if target.resolve() != target or not target.is_file():
            return self.send_error(404)
        with target.open("rb") as stream:
            size = os.fstat(stream.fileno()).st_size
            lo, hi = 0, size - 1
            span = self.headers.get("Range")
            if span:
                m = re.fullmatch(r"bytes=(\d{0,15})-(\d{0,15})", span)
                if not m or not any(m.groups()):
                    lo = size
                elif m[1]:
                    lo = int(m[1])
                    if m[2]:
                        hi = min(int(m[2]), hi)
                else:
                    lo = max(0, size - int(m[2]))
                if lo > hi:
                    self.send_response(416)
                    self.send_header("Content-Range", f"bytes */{size}")
                    self.send_header("Content-Length", "0")
                    self.end_headers()
                    return
            self.send_response(206 if span else 200)
            self.send_header("Content-Type", MIME.get(target.suffix, "application/octet-stream"))
            self.send_header("Content-Length", str(hi - lo + 1))
            self.send_header("Accept-Ranges", "bytes")
            if span:
                self.send_header("Content-Range", f"bytes {lo}-{hi}/{size}")
            self.end_headers()
            if self.command == "HEAD":
                return
            stream.seek(lo)
            while lo <= hi:
                chunk = stream.read(min(hi - lo + 1, 256 * 1024))
                if not chunk:
                    break
                self.wfile.write(chunk)
                lo += len(chunk)

    do_HEAD = do_GET

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=19436)
    parser.add_argument("--no-browser", action="store_true")
    args = parser.parse_args()
    with CampusServer(("127.0.0.1", args.port), Page) as server:
        url = f"http://127.0.0.1:{server.server_port}/"
        print(f"Digital Shaoda | {url} | Press Ctrl+C to stop", flush=True)
        if not args.no_browser:
            webbrowser.open(url, new=2)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass

if __name__ == "__main__":
    main()
