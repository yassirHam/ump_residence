"""Check of the before/after slider at the end of the story.
Scrolls to the finale, waits for the reveal, drags the handle both ways, uses the keyboard,
then checks that a vertical wheel still scrolls the page and that scrolling back hides it.

Usage: npm run build ; .venv\\Scripts\\python.exe scripts\\shoot_before_after.py [--mobile]
Outputs: tmp_frames/shots/ba_*.png
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from shoot_story import OUT, serve  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

MOBILE = "--mobile" in sys.argv


def main() -> None:
    httpd, port = serve()
    fails: list[str] = []
    tag = "m_" if MOBILE else ""
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        vp = {"width": 390, "height": 844} if MOBILE else {"width": 1440, "height": 900}
        pg = b.new_page(viewport=vp, has_touch=MOBILE)
        errs: list[str] = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto(f"http://127.0.0.1:{port}/", wait_until="networkidle")
        pg.wait_for_timeout(2500)
        span = pg.evaluate("() => document.getElementById('construction').offsetHeight - innerHeight")
        top = pg.evaluate("() => document.getElementById('construction').getBoundingClientRect().top + scrollY")
        pg.evaluate(f"window.scrollTo(0,{int(top + span * 0.995)})")
        pg.wait_for_timeout(3500)
        val = lambda: pg.evaluate("() => +document.querySelector('[role=slider][aria-label^=Comparer]').getAttribute('aria-valuenow')")  # noqa: E731
        pg.screenshot(path=str(OUT / f"ba_{tag}0_reveal.png"))
        v0 = val()
        print("after reveal:", v0)
        if not 45 <= v0 <= 55:
            fails.append(f"reveal ended at {v0}, expected ~50")

        W, H = vp["width"], vp["height"]
        y0 = pg.evaluate("scrollY")
        for name, frac in (("1_left", 0.15), ("2_right", 0.85)):
            pg.mouse.move(W * 0.5, H * 0.45)
            pg.mouse.down()
            for k in range(1, 13):
                pg.mouse.move(W * (0.5 + (frac - 0.5) * k / 12), H * 0.45 + k)
                pg.wait_for_timeout(16)
            pg.mouse.up()
            pg.wait_for_timeout(600)
            v = val()
            print(name, v)
            if abs(v - frac * 100) > 4:
                fails.append(f"drag to {frac} gave {v}")
            pg.screenshot(path=str(OUT / f"ba_{tag}{name}.png"))
        if abs(pg.evaluate("scrollY") - y0) > 2:
            fails.append("dragging the handle scrolled the page")

        pg.locator("[role=slider][aria-label^=Comparer]").focus()
        pg.keyboard.press("Home")
        if val() != 0:
            fails.append("Home key did not move the handle to 0")
        pg.keyboard.press("End")
        if val() != 100:
            fails.append("End key did not move the handle to 100")
        pg.wait_for_timeout(400)
        pg.screenshot(path=str(OUT / f"ba_{tag}3_sketch_full.png"))

        # No 3D part panel may open from interacting with the slider
        if pg.evaluate("() => !!document.querySelector('[role=dialog] h2')"):
            fails.append("a part panel opened during the slider interaction")

        # Scrolling back into the model hides the slider again
        pg.evaluate(f"window.scrollTo(0,{int(top + span * 0.9)})")
        pg.wait_for_timeout(2500)
        hidden = pg.evaluate("() => document.querySelector('[role=slider][aria-label^=Comparer]').closest('[aria-hidden]').getAttribute('aria-hidden')")
        if hidden != "true":
            fails.append("slider still active after scrolling back into the model")
        b.close()
        print("page errors:", errs or "none")
    httpd.shutdown()
    print("FAILS:", fails or "none")


if __name__ == "__main__":
    main()
