"""Visual check of the production build: screenshots of the construction story
at several scroll positions and of each dashboard section.

Serves dist/ in-process (no dev server needed), drives headless Chromium.
Usage: npm run build ; .venv\\Scripts\\python.exe scripts\\shoot_story.py [--mobile]
Outputs: tmp_frames/shots/*.png
"""
import functools
import http.server
import socketserver
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
OUT = ROOT / "tmp_frames" / "shots"
OUT.mkdir(parents=True, exist_ok=True)
MOBILE = "--mobile" in sys.argv

STORY_POINTS = [0.0, 0.05, 0.12, 0.25, 0.38, 0.5, 0.56, 0.63, 0.73, 0.83, 0.92, 0.97, 1.0]
SECTIONS = ["climat", "enveloppe", "simulation", "bilan", "scenarios", "zones", "ecarts", "livrables"]


def serve() -> tuple[socketserver.TCPServer, int]:
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(DIST))
    handler.log_message = lambda *a, **k: None  # type: ignore[assignment]
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, httpd.server_address[1]


def main() -> None:
    httpd, port = serve()
    tag = "m" if MOBILE else "d"
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        vp = {"width": 390, "height": 844} if MOBILE else {"width": 1440, "height": 900}
        page = browser.new_page(viewport=vp, device_scale_factor=1)
        logs: list[str] = []
        page.on("console", lambda m: logs.append(f"{m.type}: {m.text}") if m.type in ("error", "warning") else None)
        page.on("pageerror", lambda e: logs.append(f"pageerror: {e}"))
        page.goto(f"http://127.0.0.1:{port}/", wait_until="networkidle")
        page.wait_for_timeout(2500)
        span = page.evaluate("() => { const el = document.getElementById('construction'); return el.offsetHeight - innerHeight; }")
        for pt in STORY_POINTS:
            page.evaluate(f"window.scrollTo(0, {int(span * pt)})")
            page.wait_for_timeout(2200)
            page.screenshot(path=str(OUT / f"{tag}_story_{int(pt * 100):03d}.png"))
        for sid in SECTIONS:
            page.evaluate(f"document.getElementById('{sid}').scrollIntoView()")
            page.wait_for_timeout(1500)
            page.screenshot(path=str(OUT / f"{tag}_sec_{sid}.png"))
        browser.close()
    httpd.shutdown()
    print("\n".join(logs[:30]) or "no console errors")
    print("shots in", OUT)


if __name__ == "__main__":
    main()
