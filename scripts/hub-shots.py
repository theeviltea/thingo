"""Снимки экранов для хаба в обеих темах: assets/hub/<версия>-<экран>.webp и <версия>-<экран>-light.webp.

Запуск после `npm run preview`: python3 scripts/hub-shots.py
Нужны playwright с Chromium (путь к своему можно дать в CHROME) и pillow. Версии и экраны берутся с самого хаба, по подписям кнопок.
"""
import http.server, io, os, pathlib, re, socketserver, sys, threading
from PIL import Image
from playwright.sync_api import sync_playwright

root = pathlib.Path(__file__).resolve().parent.parent
page_html = (root / 'dist/preview.html').read_bytes()
src = (root / 'src/hub/versions.ts').read_text()
screens = re.findall(r"\{ id: '(\w+)', text: '([^']+)' \}", src)
versions = re.findall(r"id: '(\w+)',\s*name: '([^']+)'", src)
only = set(sys.argv[1:])


class Site(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        self.send_header('content-type', 'text/html; charset=utf-8')
        self.end_headers()
        self.wfile.write(page_html)

    def log_message(self, *a):
        pass


site = socketserver.ThreadingTCPServer(('127.0.0.1', 0), Site)
threading.Thread(target=site.serve_forever, daemon=True).start()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROME') or None)
    for vid, vname, sid, sname, theme in [(*v, *s, t) for v in versions for s in screens for t in ('', '-light')]:
        if only and f'{vid}-{sid}{theme}' not in only:
            continue
        page = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True).new_page()
        page.goto(f'http://127.0.0.1:{site.server_address[1]}/')
        if theme:
            # Светлую включаем там же, где её включает человек: в настройках.
            page.get_by_role('button', name='Мой профиль', exact=True).tap()
            page.get_by_role('button', name='Danik 1.0 Beta: открыть «Мой профиль»').tap()
            page.get_by_role('button', name='Настройки').last.tap()
            page.get_by_role('radio', name='Светлая').tap()
            page.get_by_role('button', name='Другие версии').tap()
        page.get_by_role('button', name=sname, exact=True).first.tap()
        page.get_by_role('button', name=f'{vname}: открыть «{sname}»').tap()
        page.wait_for_timeout(3500)
        shot = Image.open(io.BytesIO(page.screenshot())).convert('RGB').resize((640, 1385), Image.LANCZOS)
        out = root / f'assets/hub/{vid}-{sid}{theme}.webp'
        shot.save(out, quality=78, method=6)
        print(out.name, out.stat().st_size // 1024, 'КБ')
        page.context.close()
    browser.close()
