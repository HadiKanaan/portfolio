# Hadi — Portfolio

A lightweight, zero-dependency portfolio (no framework, no build step) with a
**dark arcane / fantasy-tech** theme and an **opt-in side-scroller mini-game** for
navigating between sections.

> The mini-game is completely optional. The site is fully usable by scrolling and
> using the top navigation — non-technical visitors never need to touch it.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Markup + content structure |
| `styles.css` | All styling (theme, layout, responsive, reduced-motion) |
| `main.js` | Renders project/skill/timeline data, scroll reveals, launch buttons |
| `game.js` | The opt-in canvas side-scroller (`Adventure Mode`) |

## Run locally

It's static — just open `index.html`, or serve the folder:

```bash
# Python
python -m http.server 5500
# or Node
npx serve . -l 5500
```

Then visit http://localhost:5500

## Deploy

### Vercel (recommended)
1. Push this folder to a GitHub repo.
2. On vercel.com → **Add New… → Project** → import the repo.
3. Framework preset: **Other**. Build command: *(none)*. Output dir: `./`.
4. Deploy. (`vercel.json` is already included.)

Or from the CLI:
```bash
npm i -g vercel
vercel        # preview
vercel --prod # production
```

### GitHub Pages
1. Push to a repo, e.g. `your-username/portfolio`.
2. Settings → Pages → Source: **Deploy from a branch** → `main` / root.
3. Your site goes live at `https://your-username.github.io/portfolio/`.

## Before you ship — quick edits

- **Contact links:** in `index.html`, replace the two `https://github.com/your-username`
  and `https://www.linkedin.com/in/your-handle` placeholders with your real profiles.
- **Email** is set to `hasan.kanaan97@gmail.com` — change if needed.
- **Projects / Skills / Timeline:** edit the `PROJECTS`, `SKILLS`, and `TIMELINE`
  arrays at the top of `main.js`. Section banners in the game live in `BANNERS` in `game.js`.

## The mini-game (Adventure Mode)

Click any **🎮 Adventure Mode** button. Controls:

- **← → / A D** — move
- **Space / ↑ / W** — jump
- **Enter / E** — travel to the section whose banner you're standing on
- **Esc** — exit back to the normal site

It respects `prefers-reduced-motion` and provides on-screen touch buttons on phones.
