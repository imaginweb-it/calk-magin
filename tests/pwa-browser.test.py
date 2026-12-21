"""Optional real-browser integration test for PWA, using localhost (secure context).
Requires Python Playwright and its installed Chromium browser."""
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright
import os

root = Path(__file__).resolve().parents[1]
# Use a subfolder URL, like a GitHub Pages project.
server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=str(root.parent)))
thread = Thread(target=server.serve_forever, daemon=True)
thread.start()
base = f"http://127.0.0.1:{server.server_port}/{root.name}/"
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"))
        context = browser.new_context(viewport={"width":390,"height":844}, has_touch=True, is_mobile=True)
        page = context.new_page()
        page.goto(base + "calk.html")
        page.wait_for_function("navigator.serviceWorker.controller !== null", timeout=25000)
        page.evaluate("navigator.serviceWorker.ready")
        page.locator("#settings-open").click()
        page.wait_for_function("document.querySelector('#pwa-status').textContent.includes('Disponibile offline')")
        page.locator("#settings button.primary").click()
        def press(key):
            page.locator(f'[data-key="{key}"]').click()
        for k in ["2", ".", "6", "3", "/", "2", "="]:
            press(k)
        assert page.locator("#result").inner_text() == "1,315"
        context.set_offline(True)
        page.reload(wait_until="load")
        assert page.locator("#result").inner_text() == "1,315"
        page.locator("#settings-open").click()
        page.locator("#decimals").select_option("2")
        page.locator("#settings button.primary").click()
        assert page.locator("#result").inner_text() == "1,32"
        press("clear")
        for k in ["1", "2", "+", "3", "="]:
            press(k)
        assert page.locator("#result").inner_text() == "15,00"
        page.goto(base)
        assert page.locator("#result").inner_text() == "15,00"
        print("OK PWA: installazione service worker, ricarica offline, calcolo offline e persistenza.")
        browser.close()
finally:
    server.shutdown()
    server.server_close()
