# Minamo House · a flat floor plan you can walk into

You scroll, the walls rise out of a flat floor plan, and you walk through a Japanese house, one room and one garden at a time. Everything is made in code with Three.js: no photos, no image files and no downloaded 3D models inside the house. GPT-6.3 Astra built it and polished it first, then Claude Opus 5.6 took that polished copy and worked on the details. Both versions are here with their full code.

| | Walk through it | Download the code |
|---|---|---|
| **Astra 6.3** | [Open it](https://sam1983aing.github.io/minamo-house/astra-6-3/) | [minamo-house-astra-6-3.zip](https://sam1983aing.github.io/minamo-house/downloads/minamo-house-astra-6-3.zip) |
| **Opus 5.6** | [Open it](https://sam1983aing.github.io/minamo-house/opus-5-6/) | [minamo-house-opus-5-6.zip](https://sam1983aing.github.io/minamo-house/downloads/minamo-house-opus-5-6.zip) |

**Everything on one page:** https://sam1983aing.github.io/minamo-house/

**Detail sheet:** https://sam1983aing.github.io/minamo-house/detail-sheet.html

[![The sunken living room of the house, with the kitchen behind it still half drawn in lines](img/share.jpg)](https://sam1983aing.github.io/minamo-house/)

## What is on the detail sheet

- The starter prompt to build your own house
- The six steps in the order of the video: the plan, the camera, the rooms, the polish, the bugs and the speed
- 23 techniques in plain words, with what to type and where each one lives in the code
- 20 words to know, so you can ask for what you want
- The 17 free skills I used, and the hours each room took

You can also get it as a [PDF](downloads/minamo-house-detail-sheet.pdf) or as [Markdown](downloads/minamo-house-detail-sheet.md).

## Run it on your computer

It's plain HTML, CSS and JavaScript with no build step.

```bash
git clone https://github.com/Sam1983Aing/minamo-house.git
cd minamo-house
python3 -m http.server 8000
```

On Windows the last line is `py -m http.server 8000`. Then open http://localhost:8000/ in your browser. Double-clicking `index.html` won't work for the houses, because browsers only run this kind of code from a server.

The first visit takes a while. Your computer builds the whole house from code before you can walk in. The very first time on my Mac it took 34 seconds for Astra and 56 for Opus, then much less after that. Use a laptop or desktop with a browser that has WebGL 2. I haven't tested it on a real phone.

## What's in the folder

| Path | What it holds |
|---|---|
| `index.html` | The page with both houses, the before and after slider and the starter prompt |
| `detail-sheet.html` | The detail sheet |
| `astra-6-3/` | The Astra 6.3 house: 92 files, 2.9 MB |
| `opus-5-6/` | The Opus 5.6 house: 102 files, 3.2 MB |
| `downloads/` | Both houses as zips, and the sheet as PDF and Markdown |

Inside each house, `shared/route.js` is the camera route, `shared/survey.js` is the scanning wave that builds the rooms, and the `shared/*-plan.js` files hold the measurements in metres. Each zip has a README with the first things to change.

## Good to know

- Minamo House is an invented house. You'll see older names in the comments, like Lintel and Casa Serra. It's the same house.
- Three.js r160 is included and has its own MIT licence. The fonts on the page are under the SIL Open Font License.
- The skills come from [Meng To's free skills library](https://github.com/MengTo/Skills).

## Licence

The code of both houses is under the [MIT licence](LICENSE). You can use it, change it and build on it, paid work included. Just keep the licence file with it.
