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

- `js/grains.js` draws one swarm of up to 18,000 grains with WebGL2, behind the whole page. As you scroll, the swarm flies to the next part of the page and takes on its behavior.
- `js/rules.js` holds the small versions of each project's idea: the attraction rule from Specks, the vibrating plate from Sandsong, a four-dimensional solid from Future UI, and an oscillator with a filter from Super Gemini.
- `js/main.js` runs the controls and the full screen view. Links such as `/demo/#run-specks` open straight into a project.

The page respects the "reduce motion" setting, has a Pause button, and still reads well without WebGL.

## Run it locally

Any static file server works, for example `python -m http.server` in this folder.

## Publishing a change

GitHub Pages lets browsers keep each file for ten minutes. When `css/` or `js/` changes, raise every `?v=` number in the head of `index.html`, so nobody gets a mix of old and new files.

## Adding a project

1. Copy one of the `<section class="project">` blocks in `index.html` and add a link in the top bar and the `picks` list.
2. Add its name to `APPS` in `js/main.js`. The screenshot link needs the id `<name>-shot`.
3. Put screenshots in `img/` as WebP, 16:10 for the main one.

## Credits

The typeface is Mona Sans by GitHub, under the SIL Open Font License (`fonts/OFL.txt`). Copyright KYLE INSPIRES LLC. All rights reserved.
