# Krishna Fiber

A personal, non-commercial project by Om Shiv Verma. The site is about Krishna Fiber, a fibre workshop in Lucknow: its kind of statues and gates, how big such pieces are, and how they are made.

It is not the workshop's own website. It was not sold to them and they don't own or run it. Nothing is sold here: there are no prices, orders, enquiries, payments or ads.

It is one static page, with no database and no backend.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | The whole site |
| `404.html` | Page-not-found screen |
| `privacy.html` | Short privacy note, linked in the footer |
| `assets/css/luxury.css` | Custom styles, opening screen, print layout |
| `assets/css/interactions.css` | Theme switch, saved designs, search and other small interactions |
| `assets/css/theme-light.css` | Light theme colours (dark is the default) |
| `assets/css/tailwind.css` | Generated Tailwind utilities, don't edit by hand |
| `assets/css/showcase.css` | Real-size viewer, sketch-to-statue scene, project and workshop sections |
| `assets/css/motion.css` | Opening animation, pen drawing and layered view |
| `assets/js/luxury.js` | Filters, search, photo viewer, phone menu, slider, "Imagine Your Own", 3D model |
| `assets/js/interactions.js` | Theme switch, saved designs, magnetic and hold buttons |
| `assets/js/showcase.js` | Real-size viewer, sketch-to-statue scene, material layers |
| `assets/js/motion.js` | Animations made with anime.js; the site works without them |
| `assets/js/anime.umd.min.js` | anime.js 5.1.0 (MIT licence), don't edit by hand |
| `assets/images/` | Pictures in two sizes, share picture, app icons |
| `assets/images/previews/` | The picture each design shows when its link is shared, named after its `data-cutout` |
| `assets/images/cutouts/` | Designs without their background, for the opening screen and the real-size viewer |
| `assets/images/making-lines.svg` | The line drawing the pen draws |
| `tailwind.config.js`, `tailwind.input.css` | Only used to regenerate `tailwind.css` |
| `vercel.json`, `vercel-build.sh` | Vercel settings and build |
| `scripts/design-pages.awk` | Used by the build to give every design a small page of its own |

## Deploying on Vercel

1. Push this repository to GitHub.
2. On [vercel.com/new](https://vercel.com/new), import the repository and press **Deploy**. `vercel.json` already holds every setting. The project name you choose there becomes the address, for example `krishna-fiber.vercel.app` if it is free.

Each later push to `main` updates the site. The build writes the project's real address into the share previews and sitemap. It gets the address from Vercel's System Environment Variables, which are on for new projects; without them the site still works, but shared links show no picture.

Vercel's free Hobby plan is for personal or non-commercial use ([terms](https://vercel.com/legal/terms), section 4). This project fits for as long as it stays what the first lines above say. If it ever takes orders, advertises somebody's products or is paid for, it needs a paid plan or another host.

The build also gives every design a small page of its own, `/design/<data-cutout>.html`. When it is shared, it shows that design's picture from `assets/images/previews/` and its name, then opens the design on the site. These pages only exist after a deploy; when you preview locally, design links stay as `/#design-...`.

Before anything goes live, the build checks that every picture and file the site uses exists, and that the scripts have no typing mistakes. If something is wrong, the deploy stops, Vercel shows which file it is, and the live site stays as it was.

**Google Analytics (optional):** replace `G-XXXXXXXXXX` in `index.html` and `404.html`. Nothing loads until then.

## Changing things

**Preview locally:** `python -m http.server 8000`, then open http://localhost:8000.

**The pictures** show the style of each design. They are not photos of the workshop's own pieces.

**New pictures:** save each one as WebP at 640px and 1024px wide, named like `ganesha_statue-640.webp` and `ganesha_statue-1024.webp`. Each card in the collection also has a `data-cutout` name that matches a transparent picture in `assets/images/cutouts/`. That name is also its share link (`/#design-shiva`) and how visitors' saved designs are remembered, so keep it when you only change a picture or a title. After changing a design's picture, also replace or delete its picture in `assets/images/previews/`; without one, the site's main share picture is used.

**Search:** `data-keywords` on a card holds other words people may search for, in English or Hindi.

**Opening statue:** visitors see `cutouts/ganesha.webp` first. The 3D model from Sketchfab replaces it once it has loaded; slow connections, data saver and low-memory phones keep the picture.

**New Tailwind classes:** `tailwind.css` only contains classes already in use. After adding one, rebuild it (needs [Node.js](https://nodejs.org)):

```
npx tailwindcss@3.4.17 -i tailwind.input.css -o assets/css/tailwind.css --minify
```

## Author

Om Shiv Verma
