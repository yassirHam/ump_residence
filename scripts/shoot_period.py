"""Visual check of the year/month selectors on the climate and simulation sections.

Usage: npm run build ; .venv\\Scripts\\python.exe scripts\\shoot_period.py
Outputs: tmp_frames/shots/period_*.png
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from shoot_story import OUT, serve  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402


def main() -> None:
    httpd, port = serve()
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        page = browser.new_page(viewport={"width": 1440, "height": 900})
        errors: list[str] = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.goto(f"http://127.0.0.1:{port}/", wait_until="networkidle")
        page.wait_for_timeout(2500)

        def shot(sec: str, name: str, offset: int = 0) -> None:
            page.evaluate(f"(() => {{ const el = document.getElementById('{sec}'); window.scrollTo(0, el.getBoundingClientRect().top + scrollY + {offset}); }})()")
            page.wait_for_timeout(1800)
            page.screenshot(path=str(OUT / f"period_{name}.png"))

        clim = page.locator("#climat")
        shot("climat", "clim_aug2025", 560)
        clim.get_by_role("radio", name="Comparer").click()
        page.wait_for_timeout(800)
        shot("climat", "clim_aug_compare", 560)
        shot("climat", "clim_aug_compare_detail", 1500)
        clim.get_by_role("radio", name="Année").click()
        page.wait_for_timeout(800)
        shot("climat", "clim_year_compare", 1500)

        sim = page.locator("#simulation")
        sim.get_by_role("radio", name="Juil").click()
        page.wait_for_timeout(1200)
        shot("simulation", "sim_jul_compare", 560)
        shot("simulation", "sim_jul_compare_charts", 1400)
        sim.get_by_role("radio", name="2026", exact=True).click()
        page.wait_for_timeout(1200)
        shot("simulation", "sim_jul_2026", 560)
        browser.close()
    httpd.shutdown()
    print("errors:", errors or "none")


if __name__ == "__main__":
    main()
