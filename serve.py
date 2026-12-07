#!/usr/bin/env python3
"""Serve the simulation locally (offline) with caching switched off, so the browser always
loads the latest files after an edit. Usage: python3 serve.py [port]  (default 8000)"""
import http.server, socketserver, sys

class NoCache(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.mjs': 'text/javascript', '.webp': 'image/webp'}
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
socketserver.TCPServer.allow_reuse_address = True
with socketserver.TCPServer(('', port), NoCache) as httpd:
    print(f'Friction Hill Climb: open http://localhost:{port}  (Ctrl+C to stop)')
    httpd.serve_forever()
