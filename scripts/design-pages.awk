# Writes a small page for every design card in index.html. Run by vercel-build.sh:
#   awk -v out=dist/design -f scripts/design-pages.awk index.html
# A link to /design/<id>.html shows that design's picture and name when it is shared, then opens
# the design on the main page. The picture is assets/images/previews/<id>.jpg, or the
# site's own share picture when a design has none yet. <id> is the card's data-cutout name.

function attr(s) { gsub(/"/, "\\&quot;", s); return s }
function inner(s) { sub(/^[^>]*>/, "", s); sub(/<\/.*$/, "", s); gsub(/^[ \t\r]+|[ \t\r]+$/, "", s); return s }

function page(   file, site, picture, t, a) {
  site = "https://krishna-fiber.vercel.app"  # vercel-build.sh puts the real address in afterwards
  picture = "assets/images/previews/" id ".jpg"
  if (system("test -f '" picture "'") != 0) picture = "assets/images/share-project.jpg"
  t = attr(title); a = attr(about)
  file = out "/" id ".html"
  print "<!DOCTYPE html>" > file
  print "<html lang=\"en\">" > file
  print "<head>" > file
  print "<meta charset=\"UTF-8\">" > file
  print "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">" > file
  print "<title>" title " | Krishna Fiber</title>" > file
  print "<meta name=\"description\" content=\"" a "\">" > file
  print "<meta name=\"author\" content=\"Om Shiv Verma\">" > file
  print "<meta name=\"robots\" content=\"noindex\">" > file
  print "<meta property=\"og:type\" content=\"website\">" > file
  print "<meta property=\"og:site_name\" content=\"Krishna Fiber, a personal project\">" > file
  print "<meta property=\"og:title\" content=\"" t "\">" > file
  print "<meta property=\"og:description\" content=\"" a "\">" > file
  print "<meta property=\"og:url\" content=\"" site "/design/" id ".html\">" > file
  print "<meta property=\"og:image\" content=\"" site "/" picture "\">" > file
  print "<meta property=\"og:image:width\" content=\"1200\">" > file
  print "<meta property=\"og:image:height\" content=\"630\">" > file
  print "<meta property=\"og:image:alt\" content=\"" t "\">" > file
  print "<meta name=\"twitter:card\" content=\"summary_large_image\">" > file
  print "<meta name=\"theme-color\" content=\"#020204\">" > file
  print "<link rel=\"icon\" type=\"image/svg+xml\" href=\"/favicon.svg\">" > file
  print "<script>location.replace('/#design-" id "');</script>" > file
  print "</head>" > file
  print "<body style=\"margin:0;padding:30vh 24px;background:#020204;font:18px/1.5 Georgia,serif;text-align:center\">" > file
  print "<a href=\"/#design-" id "\" style=\"color:#3b82f6\">" title "</a>" > file
  print "</body>" > file
  print "</html>" > file
  close(file)
  made++
}

/class="portfolio-card/ && /data-cutout="/ {
  id = $0; sub(/.*data-cutout="/, "", id); sub(/".*/, "", id)
  title = ""; about = ""
  next
}
id != "" && title == "" && /<h3/ { s = $0; sub(/.*<h3/, "", s); title = inner(s); next }
id != "" && title != "" && /<p/ { s = $0; sub(/.*<p/, "", s); about = inner(s); page(); id = "" }

END { print "Design pages: " made + 0 }
