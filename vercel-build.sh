#!/bin/sh
# Runs on Vercel. Puts the public files in dist/ and writes the site's real
# address into the share previews, canonical link, robots.txt and sitemap.
set -e
rm -rf dist
mkdir dist
cp -r index.html 404.html favicon.svg robots.txt sitemap.xml site.webmanifest assets dist/
if [ -n "$VERCEL_PROJECT_PRODUCTION_URL" ]; then
  sed -i "s#https://sangam-fabricators\.vercel\.app#https://$VERCEL_PROJECT_PRODUCTION_URL#g" \
    dist/index.html dist/robots.txt dist/sitemap.xml
fi
