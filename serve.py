#!/usr/bin/env python3
"""Local preview server that behaves like GitHub Pages.

`python3 -m http.server` answers unknown paths with its own plain-text error,
so the site's 404.html never shows up locally. Pages serves the repo-root
404.html for every miss (with a real 404 status, no redirect) — this does the
same, so what you see locally is what gets deployed.

    python3 serve.py [port]     # default 8000
"""
import sys
from functools import partial
from http.server import HTTPServer, SimpleHTTPRequestHandler
from pathlib import Path

ROOT = Path(__file__).resolve().parent
NOT_FOUND = ROOT / '404.html'


class PagesHandler(SimpleHTTPRequestHandler):
    def send_error(self, code, message=None, explain=None):
        if code != 404 or not NOT_FOUND.is_file():
            return super().send_error(code, message, explain)
        body = NOT_FOUND.read_bytes()
        self.send_response(404, message)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        # the page is edited constantly during preview; never let it cache
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        if self.command != 'HEAD':
            self.wfile.write(body)

    def end_headers(self):
        # python's dev server sends no Cache-Control, so browsers cache the
        # site heuristically and edits look like they did not apply
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    handler = partial(PagesHandler, directory=str(ROOT))
    print(f'serving {ROOT} at http://localhost:{port}/  (404 -> 404.html)')
    HTTPServer(('127.0.0.1', port), handler).serve_forever()
