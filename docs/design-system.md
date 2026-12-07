# Website design system and interaction

## Palette

Sampled from the architect's render (`public/plans/hero-render.webp`) with k-means and snapped to the nearest Radix Colors steps (`@radix-ui/colors`). Reproduce with `.venv\Scripts\python.exe scripts\palette_from_render.py`. Tokens live in `src/index.css` (`@theme`).

| Token | Hex | Source |
|---|---|---|
| night | #11130c | foliage shadow → lime dark 1 |
| night-2 / night-3 | #151a10 / #212220 | lime dark 2 / olive dark 3 |
| rule / rule-strong | #383a36 / #454843 | olive dark 6 / 7 |
| mute / soft / paper | #687066 / #afb5ad / #eceeec | olive dark 9 / 11 (concrete) / 12 |
| timber / timber-hi | #a39073 / #cbb99f | timber louvers → gold dark 10 / 11 |
| track / track-hi | #197cae / #75c7f0 | athletics track → sky dark 8 / 11 |
| ember / ember-hi | #ec6142 / #ff977d | tomato dark 10 / 11, heat and overheating |
| leaf | #bde56c | lime dark 11, internal gains |

Charts keep one hue per quantity: heating and overheating = ember, cooling and cold = track-hi, sun = timber-hi. In year comparisons 2025 = timber-hi, 2026 = track-hi (dashed).

Typeface: Archivo variable (width axis 62–125); display at width 125, light weight.

## Provenance marks

Every figure carries a mark: filled dot = project data (CPS, plans, workbooks), ring = computed, dashed ring = assumption (`src/ui/Provenance.tsx`).

## Construction story (`src/story/`)

- One pinned section, 1100vh. ScrollTrigger progress in a ref; 9 phases in `phases.ts`.
- Geometry in metres traced from the RDC plan crop (1 px = 0.05 m), `buildingModel.ts`. three r175 builds no extrusion caps with `bevelEnabled: false`; the model uses a zero bevel (`NO_BEVEL`).
- The camera follows a spline; while the HUD is visible the projection is shifted with `setViewOffset` so the building sits left of the phase panel (desktop) or above it (mobile).
- Phase panel is collapsible; the plan sheet opens on demand.

## Click to inspect

Between the plan phase and the render wipe, every part of the model is clickable: dallage, floors, columns, walls, stair towers, each window type (F1, P1, F3, F2), roof, solar collectors, louvers. A click flies the camera to the part, locks page scroll, and opens a panel built from project data and the live simulation (`parts.ts`, `PartPanel.tsx`). Exit with Escape, wheel, click outside, or "Retour à la visite".

## Period selection

The climate and simulation sections share one `{ year: 2025 | 2026 | compare, month: Année | Jan..Déc }` state held in `App.tsx`.

- 2025: Open-Meteo reanalysis hourly, full year. 2026: Open-Meteo reanalysis hourly from 1 January to the last available hour (`data/oujda_hourly_2026.json`, fetched from archive-api.open-meteo.com, merged by `scripts/build_web_data.py`).
- The simulation runs a full year for each. For 2026 the missing tail is completed with the same hours of 2025 (`weatherForYear`), and those hours are excluded from every figure shown; the UI says so.
- Incomplete months are left out of monthly bar charts.

## Light mode

A sun/moon button in the navigation switches themes; the choice is saved in `localStorage` (key `theme`), otherwise the system preference applies. An inline script in `index.html` sets `html.light` before first paint. Light tokens use the same roles on Radix light steps (`src/index.css`). Charts and SVGs read colours from CSS variables, so they follow the theme. The construction story follows the theme too: in light mode it opens on a pale drafting table (light sky and ground, dark ink plan lines, the site plan printed as-is) instead of a night scene, and both modes converge on the same daylight before the render wipe (`SCENE_THEME` in `BuildingScene.tsx`). The heatmap colour ramps are data colours and do not change.

## Free view

`Tourner autour du b�timent` switches the story camera to an orbit around the model (`src/story/freeView.ts`, `FreeControls` in `BuildingScene.tsx`). Drag orbits; right-drag or Shift-drag pans; the wheel, pinch and `+`/`-` zoom; the toolbar holds the presets (3/4, Dessus, Sud, Nord, Est, Ouest); Esc or `Reprendre la visite` returns to the scroll story.

- Scroll is frozen with `lenis.stop()` (`lockScroll`). `overflow:hidden` on `<html>` breaks the sticky stage.
- Click vs drag: view buttons are DOM elements outside the canvas. A pointer move over 4 px sets `free.dragging`; picking, hover and `onPointerMissed` ignore events while it is set, and it is released one frame after pointerup.
- Elements whose look depends on the theme but whose opacity/transform is written by the scroll `paint()` must switch theme with classes, never a React `style` prop: a re-render on theme change would overwrite the imperative styles (the site plan reappeared over the model). Check: `scripts/shoot_free_theme.py`.

## Before/after at the end of the story

Once the architect's render has settled (scroll progress >= 0.985, `FINALE_ON` in `BuildStory.tsx`), a slider (`src/story/BeforeAfter.tsx`) compares an engineer's pencil sketch (left of the handle) with the render (right). It opens at 50 %, can be dragged anywhere on the picture or tapped, and responds to the arrow, Home and End keys. Vertical swipes still scroll the page (`touch-action: pan-y`). Scrolling back into the 3D model hides it and resets it.

- The sketch `public/story/hero-sketch.webp` comes from the render itself (`scripts/sketch_from_render.py`: colour-dodge graphite, edges, hatching, squared paper), so its lines sit exactly on the building. Rerun the script if the render changes.
- The annotations (level heights, total height, length, roof, louvres, the sun angle on 21 June, the title block) are SVG drawn in the render's pixel frame (2200 x 926). The layer is laid out like the render `<img>` (object-cover, `object-position 38% 50%`). If you change one, change the other (`POS_X`).
- The values come from `projectData` and `buildingModel` (`CLEAR_HEIGHT`, `ROOF_Y`, `MAIN`). The sun angle is computed for latitude 34.65� N.
- The handwriting font is Architects Daughter (`--font-hand`), loaded in `index.html`.
- Check: `scripts/shoot_before_after.py [--mobile]`.

- Weather is reanalysis, not station measurements: the UI says "données", never "mesures".
