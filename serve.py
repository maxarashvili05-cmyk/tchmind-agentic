# Local server with the CORS header that the hackathon checker needs: python serve.py
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


print("Open http://localhost:8000")
ThreadingHTTPServer(("127.0.0.1", 8000), Handler).serve_forever()
