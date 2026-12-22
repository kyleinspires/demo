# Kyle Inspires: demo page

One page that shows four browser projects, with screenshots, live specimens, and a way to run each project full screen without leaving the page.

Live: https://kyleinspires.github.io/demo/

| Project | Live | Source |
|---|---|---|
| Future UI | https://kyleinspires.github.io/futureui/ | https://github.com/kyleinspires/futureui |
| Sandsong | https://kyleinspires.github.io/sandsong/ | https://github.com/kyleinspires/sandsong |
| Specks | https://kyleinspires.github.io/specks/ | https://github.com/kyleinspires/specks |
| Super Gemini | https://kyleinspires.github.io/supergemini/ | https://github.com/kyleinspires/supergemini |

## How it works

Plain HTML, CSS and JavaScript modules. No build step and no libraries.

- `js/grains.js` draws one swarm of up to 18,000 specks with WebGL2, behind the whole page. As you scroll, the swarm flies to the next part of the page and takes on its behavior.
- `js/dish.js` runs a real Specks dish inside the page. The simulation is an unchanged copy from the Specks repo, in `js/specks-9bde826/` (the name is the commit it came from).
- `js/rules.js` holds small versions of the other projects' ideas: the vibrating plate from Sandsong, a four-dimensional solid from Future UI, and an oscillator with a filter from Super Gemini.
- `js/main.js` runs the controls and the full screen view. Links such as `/demo/#run-specks` open straight into a project.

The page respects the "reduce motion" setting, has a Pause button, and still reads well without WebGL.

## Run it locally

Any static file server works, for example `python -m http.server` in this folder.

## Publishing a change

GitHub Pages lets browsers keep each file for ten minutes. When `css/` or `js/` changes, raise every `?v=` number in the head of `index.html`, so nobody gets a mix of old and new files.

## Updating the pictures

- Future UI: open `screens/<name>.html?embed=1` at 1440 by 810 with a device scale of 1.25. Save `img/future-<name>.webp` at 1800 by 1012 and `-sm.webp` at 640 by 360.
- Specks: open a dish link at 1440 by 900 with a device scale of 1.25. Save `img/specks-<id>.webp` at 1800 by 1125 and `-sm.webp` at 800 by 500. The dishes are listed in `SPECIES` in `js/dish.js`.
- To update the Specks simulation, copy `sim`, `life`, `creatures`, `genes`, `pool`, `rng`, `world` and `names` from `app/js/` into a new `js/specks-<commit>/` folder. Then change the folder name in `js/dish.js` and `index.html`.

## Adding a project

1. Copy one of the `<section class="project">` blocks in `index.html` and add a link in the top bar and the `picks` list.
2. Add its name to `APPS` in `js/main.js`. The screenshot link needs the id `<name>-shot`.
3. Put screenshots in `img/` as WebP, 16:10 for the main one.

## Credits

The typeface is Mona Sans by GitHub, under the SIL Open Font License (`fonts/OFL.txt`). Copyright KYLE INSPIRES LLC. All rights reserved.
