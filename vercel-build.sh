#!/bin/sh
# Runs on Vercel. Checks the site, puts the public files in dist/, gives every design a small
# page of its own, and writes the site's real address into the share previews and sitemap.
set -e

# Stop before going live if a file the site uses is missing. The live site then stays as it was.
missing=$(
  {
    grep -ohE '(src|srcset|href|content)="[^"]*"' index.html 404.html privacy.html || true
    cat site.webmanifest
    grep -ohE "url\('\.\./[^']+'\)" assets/css/*.css | sed "s#url('\.\./#assets/#" || true
  } | grep -oE 'assets/[A-Za-z0-9_./-]+\.[A-Za-z0-9]+' | sort -u | while read -r file; do
    [ -f "$file" ] || echo "  $file"
  done
)
if [ -n "$missing" ]; then
  echo "Stopped: the site uses these files, but they are missing:"
  echo "$missing"
  exit 1
fi
# ...or if a script has a typing mistake, such as a missing quote mark
if command -v node >/dev/null 2>&1; then
  for script in assets/js/*.js; do node --check "$script"; done
fi

rm -rf dist
mkdir dist
cp -r index.html 404.html privacy.html favicon.svg robots.txt sitemap.xml site.webmanifest assets dist/

# A small page for every design, so a shared design shows its own picture and name (see README).
# The site works without them, so a problem here never stops a deploy.
pages="dist/index.html dist/privacy.html dist/robots.txt"
mkdir dist/design
if awk -v out=dist/design -f scripts/design-pages.awk index.html && ls dist/design/*.html >/dev/null 2>&1; then
  sed -i 's#<html lang="en">#<html lang="en" data-design-pages>#' dist/index.html
  pages="$pages dist/design/*.html"
else
  echo "Note: the design pages were left out. Shared designs open on the main page instead."
  rm -rf dist/design
fi

# $pages is left unquoted on purpose: it is a list, and holds a * to fill in
if [ -n "$VERCEL_PROJECT_PRODUCTION_URL" ]; then
  sed -i "s#https://krishna-fiber\.vercel\.app#https://$VERCEL_PROJECT_PRODUCTION_URL#g" $pages dist/sitemap.xml
else
  # The real address is unknown. No link is better than one that may lead to somebody else's site.
  echo "Note: the site's address is unknown, so shared links will show no picture. On Vercel, turn on"
  echo "Environment Variables > Enable access to System Environment Variables, then deploy again."
  sed -i '/https:\/\/krishna-fiber\.vercel\.app/d' $pages
  rm dist/sitemap.xml
fi
