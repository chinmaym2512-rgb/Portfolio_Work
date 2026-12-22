#!/usr/bin/env python3
"""Merge the two Stitch exports into the production single-page site.
Responsive export = shared shell; desktop export = Work Experience + Skills
(the responsive export replaced them with a story timeline / dropped Skills).
"""
import re, os, html

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
resp = open(f"{ROOT}/reference/responsive.html", encoding="utf-8").read()
desk = open(f"{ROOT}/reference/desktop.html", encoding="utf-8").read()

# --- splice desktop experience + skills over responsive story timeline ---
story_start = resp.index("<!-- CONTINUOUS WAVE TIMELINE STORY -->")
services_start = resp.index("<!-- SERVICES SECTION")
exp_start = desk.index("<!-- COMPANY-WISE WORK EXPERIENCE SLIDER -->")
desk_services = desk.index("<!-- SERVICES SECTION")
desktop_block = desk[exp_start:desk_services]
# desktop block ends with skills </section>; responsive story block ends with
# about </section> which is included in desktop block before skills.
s = resp[:story_start] + desktop_block + resp[services_start:]

# mobile padding for spliced blocks (desktop used px-gutter-lg everywhere)
s = s.replace('class="max-w-6xl mx-auto px-gutter-lg mt-14"',
              'class="max-w-6xl mx-auto px-gutter-md sm:px-gutter-lg mt-12 sm:mt-14"')
s = s.replace('<section id="skills" class="bg-dark-surface py-14 lg:py-20',
              '<section id="skills" class="bg-dark-surface py-12 sm:py-14 lg:py-20 scroll-zoom-section" data-zoom')
s = s.replace('class="max-w-6xl mx-auto px-gutter-lg">\n          <div class="flex flex-col sm:flex-row sm:items-end',
              'class="max-w-6xl mx-auto px-gutter-md sm:px-gutter-lg">\n          <div class="flex flex-col sm:flex-row sm:items-end')
# experience cards: fit small phones, keep desktop size
s = s.replace('class="w-80 sm:w-96 shrink-0 snap-start',
              'class="w-[85vw] max-w-80 sm:max-w-none sm:w-96 shrink-0 snap-start')

# --- image mapping by alt text (original mapping preserved) ---
ALT_MAP = {
 "Smiling, welcoming low-poly faceted geometric vector portrait of Chinmay Mandawat": "chinmay-portrait.webp",
 "Homen smart home energy mobile app UI": "haven-handheld-dashboard.jpg",
 "Borne independent cafe brand identity": "borne-wordmark-cover.jpg",
 "Cooksnap food and recipe mobile app": "cooksnap-app-brand.jpg",
 "Dell Technologies Bags and Cases product brochure": "dell-bags-cases-cover.jpg",
 "NexHub enterprise brand identity and stationery": "nexhub-stationery-flatlay.jpg",
 "Dell Technologies Bags and Cases brochure": "dell-bags-cases-cover.jpg",
 "NexHub stationery and brand system": "nexhub-stationery-flatlay.jpg",
 "Lyke Vegan Tea Premix packaging design": "lyke-vegan-tea-packaging.jpg",
 "Dell Technologies Bags and Cases flat-lay cover": "dell-bags-cases-cover.jpg",
 "Dell EcoLoop backpack features at a glance anatomy": "dell-ecoloop-features.jpg",
 "Dell Technologies Bags and Cases hero brochure spread": "dell-bags-cases-hero-spread.jpg",
 "Dell EcoLoop environmental sustainability spread": "dell-ecoloop-environment.jpg",
 "Dell Bags and Cases series lineup overview": "dell-bags-cases-series.jpg",
 "Choose the right Dell Bags and Cases selector": "dell-bags-cases-selector.jpg",
 "NexHub enterprise brand identity, negative space logo grid, and stationery": "nexhub-identity-grid.jpg",
 "NexHub luxury presentation box mockup": "nexhub-presentation-box.jpg",
 "NexHub corporate stationery flat-lay": "nexhub-stationery-flatlay.jpg",
 "NexHub letterhead and business card system": "nexhub-stationery-flatlay.jpg",
 "Borne Coffee Shop retro-geometric wordmark cover": "borne-wordmark-cover.jpg",
 "Borne Coffee Shop cup, pastry pouch, and carry bag packaging": "borne-packaging.jpg",
 "Borne café interior and overview in Davao City": "borne-cafe-interior.jpg",
 "Borne B monogram construction grid and wordmark refinement": "borne-monogram-grid.jpg",
 "Borne Coffee Shop target audience and brand color palette": "borne-audience-palette.jpg",
 "HAVEN Smart Home Control Mobile App handheld home dashboard": "haven-handheld-dashboard.jpg",
 "HAVEN four-screen mobile UI flow showing onboarding, dashboard, air purifier, and devices": "haven-four-screen-flow.jpg",
 "HAVEN three-screen floating device and energy control preview": "haven-three-screen-preview.jpg",
 "HAVEN smart home devices list and room filter UI": "haven-devices-list.jpg",
 "HAVEN angled mobile UI showcase for air quality and energy tracking": "haven-angled-showcase.jpg",
}
from PIL import Image
def dims(fn):
    with Image.open(f"{ROOT}/site/assets/images/{fn}") as im:
        return im.size

def img_repl(m):
    tag = m.group(0)
    alt = html.unescape(re.search(r'alt="([^"]*)"', tag).group(1))
    fn = ALT_MAP.get(alt)
    if fn:
        w, h = dims(fn)
        srcset = ""
        if fn.endswith(".jpg") and w > 800:
            srcset = (f' srcset="assets/images/{fn[:-4]}-800.jpg 800w, '
                      f'assets/images/{fn} {w}w" sizes="(max-width: 640px) 100vw, '
                      f'(max-width: 1024px) 60vw, 640px"')
        tag = re.sub(r'src="[^"]+"', f'src="assets/images/{fn}"{srcset} width="{w}" height="{h}"', tag)
    if "chinmay-portrait" in tag:
        tag = tag.replace("<img ", '<img fetchpriority="high" decoding="async" ')
    else:
        tag = tag.replace("<img ", '<img loading="lazy" decoding="async" ')
    return tag
s = re.sub(r'<img[^>]*>', img_repl, s)


# 02 gallery: stationery + letterhead slots were the identical photo in the
# export. Drop the duplicate slot; the remaining stationery image spans the
# full expanded row.
s = re.sub(
    r'(<div class="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">\s*'
    r'<div class="h-44 sm:h-48 rounded-2xl overflow-hidden border border-dark-outline bg-dark-surface">\s*'
    r'<img[^>]*alt="NexHub corporate stationery flat-lay"[^>]*>\s*</div>)\s*'
    r'<div class="h-44 sm:h-48 rounded-2xl overflow-hidden border border-dark-outline bg-dark-surface">\s*'
    r'<img[^>]*alt="NexHub letterhead and business card system"[^>]*>\s*</div>',
    lambda m: m.group(1).replace("sm:grid-cols-2", "sm:grid-cols-1")
                          .replace("h-44 sm:h-48", "h-52 sm:h-64"),
    s)

# --- Dell case-study links -> in-page modal buttons (file not supplied) ---
def dell_repl(m):
    opening, inner = m.group(1), m.group(2)
    cls = re.search(r'class="([^"]*)"', opening).group(1)
    label = "Open Dell Product Brochure project details"
    return (f'<button type="button" data-project="dell" aria-label="{label}" '
            f'class="open-project-btn {cls} text-left">{inner}</button>')
s = re.sub(r'(<a href="\.\./dell-brochure-case-study/DellBrochurePortfolio\.html"[^>]*>)(.*?)</a>',
           dell_repl, s, flags=re.S)

# --- head: production metadata, compiled CSS, no Tailwind CDN ---
head_extra = """  <meta name="description" content="Chinmay Mandawat is a multidisciplinary designer crafting brand identity, UI/UX, motion and enterprise design systems.">
  <meta name="theme-color" content="#07090D">
  <meta property="og:type" content="website">
  <meta property="og:title" content="Chinmay Mandawat — 3D Creative Portfolio">
  <meta property="og:description" content="Brand identity, UI/UX, motion and enterprise systems by Chinmay Mandawat.">
  <meta property="og:image" content="assets/images/chinmay-portrait.webp">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%239333EA'/%3E%3Cstop offset='1' stop-color='%23C026D3'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='64' height='64' rx='14' fill='%2307090D'/%3E%3Ctext x='32' y='43' font-family='Arial,sans-serif' font-size='30' font-weight='700' fill='url(%23g)' text-anchor='middle'%3EC%3C/text%3E%3C/svg%3E">
  <link rel="preload" href="assets/fonts/plus-jakarta-sans-800-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="assets/fonts/plus-jakarta-sans-600-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="assets/fonts/plus-jakarta-sans-400-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="assets/fonts/space-grotesk-700-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="assets/fonts/material-symbols-outlined.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="assets/images/chinmay-portrait.webp" as="image" fetchpriority="high">
  <link rel="stylesheet" href="assets/css/styles.css">
"""
s = s.replace("<title>Chinmay Mandawat — Responsive Portfolio</title>",
              "<title>Chinmay Mandawat — 3D Creative Portfolio</title>\n" + head_extra)
s = re.sub(r'\s*<script src="https://cdn\.tailwindcss\.com[^>]*></script>', "", s)
s = re.sub(r'\s*<script id="tailwind-config">.*?</script>', "", s, flags=re.S)
# extract custom <style> to src/custom.css (appended after compiled Tailwind)
style = re.search(r'\s*<style>(.*?)</style>', s, flags=re.S).group(1)
open(f"{ROOT}/src/custom.css", "w").write(style.strip() + "\n")
s = re.sub(r'\s*<style>.*?</style>', "", s, flags=re.S, count=1)
s = s.replace("<style></style>", "")
# fonts are self-hosted in assets/fonts (see src/fonts.css)
s = re.sub(r'\s*<link href="https://fonts\.googleapis\.com[^>]*>', "", s)

# --- clean export artefacts ---
s = re.sub(r'\s*data-(?:new-gr|gr-|stitch-vh)[^=]*="[^"]*"', "", s)
s = re.sub(r'\s*data-gr-ext-installed', "", s)
s = re.sub(r'<grammarly[^>]*>.*?</grammarly[^>]*>', "", s, flags=re.S)
s = re.sub(r'<grammarly[^>]*/>', "", s)
s = re.sub(r'\s*style="transform: (?:scale\([\d.]+\)|translate3d\([^)]*\));"', "", s)
s = s.replace('class="min-h-[884px] flex flex-col relative overflow-x-clip"',
              'class="min-h-screen flex flex-col relative overflow-x-clip"')
s = s.replace(">auto_fix_high<", ">auto_fix<")  # renamed in current Material Symbols
s = s.replace("<!-- Chinmay Mandawat — Responsive Portfolio -->",
              "<!-- Chinmay Mandawat — 3D Creative Portfolio (production build from Google Stitch exports) -->")

# --- form: autocomplete, status region, honeypot ---
s = s.replace('<form id="visitor-inquiry-form" class="flex flex-col gap-5">',
              '<form id="visitor-inquiry-form" class="flex flex-col gap-5" novalidate>')
s = s.replace('<input id="inq-name" name="name" type="text" required',
              '<input id="inq-name" name="name" type="text" required autocomplete="name" aria-describedby="inq-form-status"')
s = s.replace('<input id="inq-email" name="email" type="email" required',
              '<input id="inq-email" name="email" type="email" required autocomplete="email" aria-describedby="inq-form-status"')
s = s.replace('<textarea id="inq-brief" name="brief" rows="4" required',
              '<textarea id="inq-brief" name="brief" rows="4" required aria-describedby="inq-form-status"')
s = s.replace("""              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">""",
              """              <p id="inq-form-status" role="status" aria-live="polite" class="hidden text-body-md text-violet-accent"></p>
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">""")

# --- modal: image slot + mobile-safe sizing ---
s = s.replace('class="m-auto w-full max-w-xl rounded-3xl border border-dark-outline bg-dark-surface-container text-dark-on-surface p-8 backdrop:bg-black/80 backdrop:backdrop-blur-sm"',
              'class="m-auto w-[calc(100%-2rem)] max-w-xl max-h-[90dvh] overflow-y-auto rounded-3xl border border-dark-outline bg-dark-surface-container text-dark-on-surface p-6 sm:p-8 backdrop:bg-black/80 backdrop:backdrop-blur-sm"')
s = s.replace('<p id="pm-desc"',
              '<img id="pm-image" src="assets/images/dell-bags-cases-cover.jpg" alt="" width="1600" height="900" class="w-full h-52 sm:h-64 object-cover rounded-2xl border border-dark-outline mb-6">\n      <p id="pm-desc"')

# --- external JS instead of inline script ---
s = re.sub(r'\s*<script>\s*\(function \(\) \{.*?\}\)\(\);\s*</script>',
           '\n  <script src="assets/js/main.js" defer></script>', s, flags=re.S)
s = re.sub(r'<iframe data-snapdom-internal.*?</iframe>', "", s, flags=re.S)

open(f"{ROOT}/site/index.html", "w").write(s)
print("index.html", len(s), "chars; remaining aida refs:", s.count("googleusercontent"))
print("dell links left:", s.count("dell-brochure-case-study"))
