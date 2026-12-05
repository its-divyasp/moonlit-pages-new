"""Local server for Moonlit Pages.

Serves the static site from the sibling `frontend/` folder with caching
disabled so edits show up on refresh. Run it from anywhere:

    python backend/serve.py
"""
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

FRONTEND_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "frontend")
HOST = "0.0.0.1"
PORT = int(os.environ.get("PORT", 4173))


class NoCacheHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        self.send_header("Expires", "0")
        super().end_headers()


if __name__ == "__main__":
    handler = partial(NoCacheHandler, directory=FRONTEND_DIR)
    print(f"Moonlit Pages running at http://{HOST}:{PORT}")
    ThreadingHTTPServer((HOST, PORT), handler).serve_forever()
