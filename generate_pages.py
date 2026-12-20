import os

BASE_URL = "https://micro-mandala-tools.kdh8055.workers.dev"

PRESETS = [
    ("sacred-mandala-coaster-svg", "Sacred Mandala Coaster SVG Generator", "mandala", "circle", 100, 12, 4, "Generate 100mm circular mandala coaster SVGs for Glowforge, xTool, and LightBurn."),
    ("hexagon-mandala-coaster-svg", "Hexagon Mandala Coaster SVG Generator", "mandala", "hexagon", 100, 12, 4, "Free hexagonal mandala coaster SVG generator ready for wood or slate laser engraving."),
    ("square-mandala-coaster-svg", "Square Mandala Coaster SVG Generator", "mandala", "square", 100, 16, 4, "Create rounded square mandala coaster laser cut files in seconds."),
    ("wall-art-mandala-200mm-svg", "200mm Mandala Wall Art SVG Generator", "mandala", "circle", 200, 16, 6, "Free 200mm sacred geometry wall art SVG pattern generator."),
    ("large-mandala-wall-art-300mm", "300mm Large Mandala Wall Art SVG", "mandala", "circle", 300, 24, 7, "Generate large 12-inch (300mm) laser cut mandala wall decor SVGs."),
    ("hex-honeycomb-coaster-svg", "Hexagon Honeycomb Coaster SVG", "hexgrid", "hexagon", 100, 12, 3, "Modern honeycomb hexagon coaster SVG generator for laser cutting."),
    ("round-honeycomb-wall-art-svg", "Round Honeycomb Wall Art SVG", "hexgrid", "circle", 250, 12, 5, "Create minimalist geometric honeycomb wall decor SVG files."),
    ("square-hex-grid-trivet-svg", "Square Hex Grid Trivet SVG Generator", "hexgrid", "square", 180, 12, 4, "Laser cut geometric trivet and hot pad SVG generator."),
    ("fibonacci-spiral-coaster-svg", "Fibonacci Spiral Coaster SVG", "spiral", "circle", 100, 12, 5, "Generate hypnotic geometric spiral coaster SVGs for wood and acrylic."),
    ("spiral-wall-art-decor-svg", "Geometric Spiral Wall Art SVG", "spiral", "circle", 250, 18, 6, "Free browser-based spiral geometric wall art SVG generator."),
    ("starburst-coaster-svg-free", "Starburst Geometric Coaster SVG", "starburst", "circle", 100, 16, 4, "Minimalist radial starburst coaster SVG for laser engraving."),
    ("starburst-ornament-svg", "Starburst Christmas Ornament SVG", "starburst", "circle", 80, 12, 3, "Create custom geometric ornament SVGs in mm and inches."),
    ("hexagon-starburst-wall-art", "Hexagon Starburst Wall Art SVG", "starburst", "hexagon", 220, 12, 5, "Modern geometric starburst hexagon wall art SVG template."),
    ("slate-coaster-mandala-svg", "Slate Coaster Mandala Engraving SVG", "mandala", "square", 100, 12, 5, "Precision mandala SVG generator tuned for 4-inch slate coasters."),
    ("cork-coaster-pattern-svg", "Cork Coaster Laser Pattern SVG", "hexgrid", "circle", 95, 12, 3, "Generate clean vector patterns for round cork coasters."),
    ("bamboo-trivet-mandala-svg", "Bamboo Trivet Mandala SVG", "mandala", "circle", 180, 16, 5, "Create laser-ready mandala trivet SVGs for kitchen decor."),
    ("geometric-bookmark-motif-svg", "Geometric Mandala Motif SVG", "mandala", "circle", 60, 10, 3, "Small circular geometric motif SVG for jewelry and keychains."),
    ("minimal-line-wall-art-svg", "Minimalist Radial Wall Art SVG", "starburst", "square", 240, 20, 6, "Generate clean Dieter Rams style radial geometric line art SVGs."),
    ("sacred-geometry-ornament-svg", "Sacred Geometry Ornament SVG", "mandala", "hexagon", 90, 12, 4, "Hexagonal sacred geometry laser ornament SVG maker."),
    ("custom-laser-coaster-svg-free", "Custom Laser Cut Coaster SVG Maker", "mandala", "circle", 100, 12, 4, "Free online laser cut coaster and wall art SVG generator."),
]

os.makedirs("templates", exist_ok=True)
with open("index.html", "r", encoding="utf-8") as f:
    base_html = f.read()

urls = [f"{BASE_URL}/"]

for slug, title, pat, shape, size, layers, rings, desc in PRESETS:
    page = base_html
    page = page.replace("<title>Free Geometric Coaster &amp; Wall Art SVG Generator (Laser Cut)</title>", f"<title>{title} | Free SVG</title>")
    page = page.replace('content="Generate custom geometric coasters, mandala wall art, and decorative laser cut SVG patterns in mm or inches. Free browser-based download for Glowforge, xTool, and LightBurn."', f'content="{desc}"')
    page = page.replace("<h1>Free Geometric Coaster &amp; Wall Art SVG Generator</h1>", f"<h1>{title}</h1>")
    page = page.replace(f'<option value="{pat}">', f'<option value="{pat}" selected>')
    page = page.replace(f'<option value="{shape}">', f'<option value="{shape}" selected>')
    page = page.replace('id="size" type="number" step="any" value="100"', f'id="size" type="number" step="any" value="{size}"')
    page = page.replace('id="layers" type="number" value="12"', f'id="layers" type="number" value="{layers}"')
    page = page.replace('id="rings" type="number" value="4"', f'id="rings" type="number" value="{rings}"')

    links_html = '<div style="margin-top:24px;font-size:12px;line-height:1.8;color:#9aa3b2;"><strong>More Free Coaster &amp; Wall Art SVGs:</strong> '
    links_html += " · ".join([f'<a href="/templates/{s}.html" style="color:#38bdf8;text-decoration:none;">{t.replace("Free ","").replace(" Generator","")}</a>' for s, t, *_ in PRESETS])
    links_html += '</div>'
    page = page.replace("<!-- Future AdSense / Gumroad slot -->", links_html + "\n    <!-- Future AdSense / Gumroad slot -->")

    with open(f"templates/{slug}.html", "w", encoding="utf-8") as out:
        out.write(page)
    urls.append(f"{BASE_URL}/templates/{slug}.html")

sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
for u in urls:
    sitemap += f"  <url><loc>{u}</loc></url>\n"
sitemap += "</urlset>\n"

with open("sitemap.xml", "w", encoding="utf-8") as f:
    f.write(sitemap)
print(f"Generated {len(PRESETS)} mandala SEO pages.")
