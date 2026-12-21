# Krishna Fiber

Website for a fibre and resin workshop in Lucknow that makes god statues, wedding and event gates, portraits and wall reliefs to order. One static page, no database and no backend: enquiries open a pre-filled WhatsApp chat.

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
| `assets/css/showcase.css` | Real-size viewer, sketch-to-statue scene, workshop section |
| `assets/css/motion.css` | Opening animation, pen drawing and layered view |
| `assets/js/business.js` | **Your details:** phone, email, owner, address, hours, GST, links to your pages, answers to questions, festival notice, reviews, workshop photos |
| `assets/js/luxury.js` | Filters, search, photo viewer, phone menu, slider, quote form, 3D model |
| `assets/js/interactions.js` | Theme switch, saved designs, magnetic and hold buttons |
| `assets/js/showcase.js` | Real-size viewer, sketch-to-statue scene, shows what is in `business.js` |
| `assets/js/motion.js` | Animations made with anime.js; the site works without them |
| `assets/js/anime.umd.min.js` | anime.js 5.1.0 (MIT licence), don't edit by hand |
| `assets/images/` | Photos in two sizes, share image, app icons |
| `assets/images/share/` | The picture each design shows when its link is shared, named after its `data-cutout` |
| `assets/images/cutouts/` | Designs without their background, for the opening screen and the real-size viewer |
| `assets/images/making-lines.svg` | The line drawing the pen draws |
| `tailwind.config.js`, `tailwind.input.css` | Only used to regenerate `tailwind.css` |
| `vercel.json`, `vercel-build.sh` | Vercel settings and build |
| `scripts/design-pages.awk` | Used by the build to give every design a small page of its own |

## Before going live

1. **Your details:** `assets/js/business.js` has the phone, owner, address and starting year. Email, opening hours, GST number, Google Maps link, links to your Instagram or other pages, answers about order times, payment, installation, guarantee and rental, a rough price guide, a festival notice, reviews and workshop photos are still empty; each one appears on the page once you add it. Every call and WhatsApp button uses the number in this file. If any of these change, also change the copy in `index.html`, which is there for Google and for visitors without JavaScript.
2. **Photos:** the collection pictures are placeholders that show the style of each design. Replace them with photos of your own work as soon as you can (see below).
3. **Google Analytics (optional):** replace `G-XXXXXXXXXX` in `index.html` and `404.html`. Nothing loads until then. Once it is on, it also counts taps on WhatsApp and call buttons for each design (`whatsapp_tap`, `call_tap`), sent quote forms (`quote_form_sent`) and shared designs (`design_share`).

## Deploying on Vercel

1. Push this repository to GitHub.
2. On [vercel.com/new](https://vercel.com/new), import the repository and press **Deploy**. `vercel.json` already holds every setting.

Each later push to `main` updates the site. The build writes the project's real address into the share previews and sitemap, including after you add a custom domain (redeploy once after adding it).

The build also gives every design a small page of its own, `/design/<data-cutout>.html`. Shared on WhatsApp, it shows that design's picture from `assets/images/share/` and its name, then opens the design on the site. Enquiries about a design carry the same link, so the workshop sees which one is meant. These pages only exist after a deploy; when you preview locally, design links stay as `/#design-...`.

Before anything goes live, the build checks that every picture and file the site uses exists, and that the scripts have no typing mistakes, such as a missing quote mark in `business.js`. If one does, the deploy stops, Vercel shows which file is wrong, and the live site stays as it was.

Vercel's free Hobby plan is for personal, non-commercial use under its [terms](https://vercel.com/legal/terms). A live business site needs the Pro plan, or a host whose free plan allows business use.

## Changing things

**Preview locally:** `python -m http.server 8000`, then open http://localhost:8000.

**New photos:** save each one as WebP at 640px and 1024px wide, named like `ganesha_statue-640.webp` and `ganesha_statue-1024.webp`. Each card in the collection also has a `data-cutout` name that matches a transparent picture in `assets/images/cutouts/`. That name is also its share link (`/#design-shiva`) and how visitors' saved designs are remembered, so keep it when you only change a photo or a title. After changing a design's photo, also replace or delete its picture in `assets/images/share/`; without one, the site's main share picture is used.

**New design names:** when a card's title changes, change it in its WhatsApp link too. `data-keywords` holds other words people may search for, in English or Hindi.

**Opening statue:** visitors see `cutouts/ganesha.webp` first. The 3D model from Sketchfab replaces it once it has loaded; slow connections, data saver and low-memory phones keep the picture.

**New Tailwind classes:** `tailwind.css` only contains classes already in use. After adding one, rebuild it (needs [Node.js](https://nodejs.org)):

```
npx tailwindcss@3.4.17 -i tailwind.input.css -o assets/css/tailwind.css --minify
```

## Author

Om Shiv Verma
