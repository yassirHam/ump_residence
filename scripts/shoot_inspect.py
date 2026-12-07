"""Visual check of click-to-inspect: scroll into the build, click parts of the model,
screenshot the zoomed view and detail panel, then close with Escape.

Usage: npm run build ; .venv\\Scripts\\python.exe scripts\\shoot_inspect.py
Outputs: tmp_frames/shots/inspect_*.png
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from shoot_story import OUT, serve  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

# (story progress, click x fraction, click y fraction, name)
CLICKS = [
    (0.73, 0.50, 0.55, "facade"),
    (0.73, 0.45, 0.33, "roof"),
    (0.86, 0.40, 0.52, "louvers"),
]


def main() -> None:
    httpd, port = serve()
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        page = browser.new_page(viewport={"width": 1440, "height": 900})
        errors: list[str] = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(f"http://127.0.0.1:{port}/", wait_until="networkidle")
        page.wait_for_timeout(2500)
        span = page.evaluate("() => document.getElementById('construction').offsetHeight - innerHeight")
        for prog, fx, fy, name in CLICKS:
            page.evaluate(f"window.scrollTo(0, {int(span * prog)})")
            page.wait_for_timeout(5000)
            page.mouse.move(1440 * fx, 900 * fy)
            page.wait_for_timeout(500)
            page.screenshot(path=str(OUT / f"inspect_{name}_hover.png"))
            page.mouse.click(1440 * fx, 900 * fy)
            page.wait_for_timeout(2600)
            page.screenshot(path=str(OUT / f"inspect_{name}.png"))
            title = page.evaluate("() => document.querySelector('[role=dialog] h2')?.textContent ?? null")
            print(name, "->", title)
            page.keyboard.press("Escape")
            page.wait_for_timeout(1500)
            still = page.evaluate("() => !!document.querySelector('[role=dialog]')")
            print("  closed:", not still)
        browser.close()
    httpd.shutdown()
    print("errors:", errors or "none")


if __name__ == "__main__":
    main()


