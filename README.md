# Sangam Fabricators

Website for a fibre and resin workshop in Lucknow that makes god statues, wedding and event gates, portraits and wall reliefs to order. One static page, no database and no backend: enquiries open a pre-filled WhatsApp chat.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | The whole site |
| `404.html` | Page-not-found screen |
| `assets/css/luxury.css` | Custom styles |
| `assets/css/interactions.css` | Theme switch, saved designs, search and other small interactions |
| `assets/css/theme-light.css` | Light theme colours (dark is the default) |
| `assets/css/tailwind.css` | Generated Tailwind utilities, don't edit by hand |
| `assets/js/luxury.js` | Filters, photo viewer, slider, quote form, 3D model |
| `assets/js/interactions.js` | Theme switch, saved designs, magnetic and hold buttons |
| `assets/images/` | Photos in two sizes, share image, app icons |
| `tailwind.config.js`, `tailwind.input.css` | Only used to regenerate `tailwind.css` |
| `vercel.json`, `vercel-build.sh` | Vercel settings and build |

## Before going live

1. **Phone number:** replace every `919450000000` in `index.html` with the real number (country code first, no spaces). The quote form and the number shown on the page follow automatically.
2. **Google Analytics (optional):** replace `G-XXXXXXXXXX` in `index.html` and `404.html`. Nothing loads until then.

## Deploying on Vercel

1. Push this repository to GitHub.
2. On [vercel.com/new](https://vercel.com/new), import the repository and press **Deploy**. `vercel.json` already holds every setting.

Each later push to `main` updates the site. The build writes the project's real address into the share previews and sitemap, including after you add a custom domain (redeploy once after adding it).

Vercel's free Hobby plan is for personal, non-commercial use under its [terms](https://vercel.com/legal/terms). A live business site needs the Pro plan, or a host whose free plan allows business use.

## Changing things

**Preview locally:** `python -m http.server 8000`, then open http://localhost:8000.

**New photos:** save each one as WebP at 640px and 1024px wide, named like `ganesha_statue-640.webp` and `ganesha_statue-1024.webp`.

**New Tailwind classes:** `tailwind.css` only contains classes already in use. After adding one, rebuild it (needs [Node.js](https://nodejs.org)):

```
npx tailwindcss@3.4.17 -i tailwind.input.css -o assets/css/tailwind.css --minify
```

## Author

Om Shiv Verma
