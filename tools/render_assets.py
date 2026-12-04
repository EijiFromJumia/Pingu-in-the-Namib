"""Rend les SVG de tools/assets_src.py en PNG transparents dans assets/ (via Chrome).
Usage : python3 tools/render_assets.py
Nécessite : pip install playwright pillow && playwright install chromium"""
import io
import os
import sys
from PIL import Image
from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(__file__))
from assets_src import ASSETS  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OUT = os.path.join(ROOT, 'assets')
SS = 4  # suréchantillonnage

with sync_playwright() as p:
    try:
        browser = p.chromium.launch()
    except Exception:
        browser = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    page = browser.new_page(device_scale_factor=SS)
    for name, fn in ASSETS.items():
        src = fn()
        size = int(src.split('width="')[1].split('"')[0])
        page.set_content(f'<html><body style="margin:0;background:transparent">{src}</body></html>')
        png = page.locator('svg').screenshot(omit_background=True)
        Image.open(io.BytesIO(png)).convert('RGBA').resize((size, size), Image.LANCZOS).save(os.path.join(OUT, name + '.png'))
        print(name, size)
    browser.close()
