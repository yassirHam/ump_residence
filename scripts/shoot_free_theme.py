"""Regression check: switching light/dark mode while exploring the free 3D view.
Enters the free view, orbits, toggles the theme twice, and checks that the view,
the scroll position, the scroll lock and the canvas all survive.

Usage: npm run build ; .venv\\Scripts\\python.exe scripts\\shoot_free_theme.py
Outputs: tmp_frames/shots/free_theme_*.png
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from shoot_story import OUT, serve  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402


def main() -> None:
    httpd, port = serve()
    fails: list[str] = []
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        pg = b.new_page(viewport={"width": 1440, "height": 900})
        errs: list[str] = []
        logs: list[str] = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: m.type in ("error", "warning") and logs.append(m.text[:200]))
        pg.goto(f"http://127.0.0.1:{port}/", wait_until="networkidle")
        pg.wait_for_timeout(2500)
        span = pg.evaluate("() => document.getElementById('construction').offsetHeight - innerHeight")
        pg.evaluate(f"window.scrollTo(0,{int(span * 0.86)})")
        pg.wait_for_timeout(4000)
        dialog = lambda: pg.evaluate("() => document.querySelector('[role=dialog] h2')?.textContent ?? null")  # noqa: E731
        toolbar = lambda: pg.evaluate("() => !!document.querySelector('[role=toolbar]')")  # noqa: E731

        pg.get_by_role("button", name="Tourner autour du bâtiment").click()
        pg.wait_for_timeout(1500)
        pg.mouse.move(650, 450)
        pg.mouse.down()
        for k in range(1, 13):
            pg.mouse.move(650 + 300 * k / 12, 450)
            pg.wait_for_timeout(16)
        pg.mouse.up()
        pg.wait_for_timeout(1500)
        y0 = pg.evaluate("scrollY")
        pg.screenshot(path=str(OUT / "free_theme_0.png"))

        theme_btn = pg.locator("button[aria-label^='Passer en mode']")
        for i in (1, 2):
            theme_btn.click()
            pg.wait_for_timeout(2500)
            pg.screenshot(timeout=90000, path=str(OUT / f"free_theme_{i}.png"))
            state = pg.evaluate("() => ({ light: document.documentElement.classList.contains('light'), y: scrollY })")
            print(f"toggle {i}:", state, "toolbar:", toolbar(), "dialog:", dialog())
            if not toolbar():
                fails.append(f"toggle {i} left the free view")
            if dialog():
                fails.append(f"toggle {i} opened a panel: {dialog()}")
            if abs(state["y"] - y0) > 2:
                fails.append(f"toggle {i} moved the page: {y0} -> {state['y']}")

        # The view must still respond and the wheel must still zoom, not scroll
        pg.mouse.move(700, 450)
        pg.mouse.wheel(0, -500)
        pg.wait_for_timeout(1200)
        if abs(pg.evaluate("scrollY") - y0) > 2:
            fails.append("wheel scrolled the page after the theme switch")
        pg.mouse.move(650, 450)
        pg.mouse.down()
        for k in range(1, 13):
            pg.mouse.move(650 - 250 * k / 12, 450 + 60 * k / 12)
            pg.wait_for_timeout(16)
        pg.mouse.up()
        pg.wait_for_timeout(1500)
        pg.screenshot(path=str(OUT / "free_theme_3.png"))
        if dialog():
            fails.append("drag after theme switch opened a panel")

        pg.keyboard.press("Escape")
        pg.wait_for_timeout(1500)
        if toolbar():
            fails.append("Escape did not leave the free view after theme switch")
        pg.mouse.wheel(0, 800)
        pg.wait_for_timeout(1500)
        if abs(pg.evaluate("scrollY") - y0) < 2:
            fails.append("page does not scroll after leaving the free view")
        b.close()
        print("page errors:", errs or "none")
        print("console:", logs[:8] or "none")
    httpd.shutdown()
    print("FAILS:", fails or "none")


if __name__ == "__main__":
    main()
