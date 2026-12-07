"""Check of the free 3D view: enter it, drag to orbit (must NOT open a part panel),
use the view buttons (must NOT open a part panel), short-click a part (must open it),
then leave with Escape and confirm the page scrolls again.

Usage: npm run build ; .venv\\Scripts\\python.exe scripts\\shoot_free.py
Outputs: tmp_frames/shots/free_*.png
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
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto(f"http://127.0.0.1:{port}/", wait_until="networkidle")
        pg.wait_for_timeout(2500)
        span = pg.evaluate("() => document.getElementById('construction').offsetHeight - innerHeight")
        pg.evaluate(f"window.scrollTo(0,{int(span * 0.86)})")
        pg.wait_for_timeout(4000)
        dialog = lambda: pg.evaluate("() => document.querySelector('[role=dialog] h2')?.textContent ?? null")  # noqa: E731

        pg.get_by_role("button", name="Tourner autour du bâtiment").click()
        pg.wait_for_timeout(1500)
        y0 = pg.evaluate("scrollY")

        # Drags that start and end on the building
        for i, (x, y, dx, dy) in enumerate([(650, 450, 300, 0), (700, 400, -200, 120), (600, 500, 0, -150)]):
            pg.mouse.move(x, y)
            pg.mouse.down()
            for k in range(1, 13):
                pg.mouse.move(x + dx * k / 12, y + dy * k / 12)
                pg.wait_for_timeout(16)
            pg.mouse.up()
            pg.wait_for_timeout(1200)
            pg.screenshot(path=str(OUT / f"free_drag{i}.png"))
            if dialog():
                fails.append(f"drag {i} opened a panel: {dialog()}")
                pg.keyboard.press("Escape")
                pg.wait_for_timeout(800)

        # Wheel zoom must not scroll the page
        pg.mouse.move(700, 450)
        pg.mouse.wheel(0, -600)
        pg.wait_for_timeout(1200)
        if pg.evaluate("scrollY") != y0:
            fails.append("wheel scrolled the page in free view")

        # View buttons
        tb = pg.get_by_role("toolbar", name="Vue libre du bâtiment")
        for name in ["Dessus", "Sud", "Est", "Nord", "Ouest", "3/4"]:
            tb.get_by_role("button", name=name, exact=True).click()
            pg.wait_for_timeout(1800)
            pg.screenshot(timeout=90000, path=str(OUT / f"free_{name.replace('/', '-')}.png"))
            if dialog():
                fails.append(f"view button {name} opened a panel")

        # Short click on the building opens a part (try a few points)
        opened = None
        for x, y in [(700, 450), (640, 500), (760, 420), (560, 470)]:
            pg.mouse.click(x, y)
            pg.wait_for_timeout(2200)
            opened = dialog()
            if opened:
                pg.screenshot(path=str(OUT / "free_inspect.png"))
                break
        if not opened:
            fails.append("short click opened nothing")
        pg.keyboard.press("Escape")
        pg.wait_for_timeout(1200)
        if dialog():
            fails.append("Escape did not close the panel")
        still_free = pg.evaluate("() => !!document.querySelector('[role=toolbar]')")
        if not still_free:
            fails.append("closing the panel left the free view")
        pg.keyboard.press("Escape")
        pg.wait_for_timeout(1500)
        if pg.evaluate("() => !!document.querySelector('[role=toolbar]')"):
            fails.append("Escape did not leave the free view")
        pg.mouse.wheel(0, 800)
        pg.wait_for_timeout(1500)
        if pg.evaluate("scrollY") == y0:
            fails.append("page does not scroll after leaving the free view")
        b.close()
        print("opened:", opened)
        print("page errors:", errs or "none")
    httpd.shutdown()
    print("FAILS:", fails or "none")


if __name__ == "__main__":
    main()

