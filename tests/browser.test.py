"""Browser integration tests; optional dev dependency: Python Playwright + Chromium."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os

ROOT = Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'))
    context = browser.new_context(viewport={'width':1280,'height':800}, accept_downloads=True)
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto((ROOT/'calk.html').as_uri())
    page.evaluate('localStorage.clear()')
    page.reload()
    def click(k): page.locator(f'[data-key="{k}"]').click()
    def result(v): assert page.locator('#result').inner_text() == v
    def mode(m): page.locator(f'[data-mode="{m}"]').click()
    for k in ['2','+','3','*','4','=']: click(k)
    result('20')
    mode('scientific')
    for k in ['2','+','3','*','4','=']: click(k)
    result('14')
    mode('expression')
    page.locator('#entry').fill('(2+3)^2%7')
    click('='); result('4')
    mode('list')
    page.locator('#note').fill('<img src=x onerror=alert(1)>')
    page.locator('#note-form button').click()
    for k in ['1','2','5','0']: click(k)
    assert page.locator('#entry').input_value() == '1.250'
    for k in ['.','5','=']: click(k)
    result('1.250,5')
    assert page.locator('.operation .note').last.inner_text() == '<img src=x onerror=alert(1)>'
    assert page.locator('#nastro img').count() == 0
    page.reload(); result('1.250,5')
    assert page.locator('[data-mode="list"]').get_attribute('aria-pressed') == 'true'
    page.locator('#settings-open').click()
    page.locator('#format').select_option('original')
    page.locator('#decimals').select_option('2')
    page.locator('#settings button.primary').click()
    result("1'250.50")
    page.locator('#nastro .total .amount').last.dblclick()
    assert page.locator('#entry').input_value() == "1'250.5"
    for id_, extension in [('export-txt','txt'),('export-csv','csv')]:
        with page.expect_download() as info: page.locator('#'+id_).click()
        dl = info.value
        assert dl.suggested_filename.endswith('.'+extension)
        assert '1250' in Path(dl.path()).read_text(encoding='utf-8').replace("'", '').replace('.','')
    # Force clipboard fallback to test availability on older or restricted browsers.
    page.evaluate("Object.defineProperty(navigator,'clipboard',{value:{writeText:()=>Promise.reject(new Error('blocked'))}, configurable:true})")
    page.locator('#copy-result').click()
    assert page.locator('#copy-fallback').is_visible()
    assert page.locator('#copy-text').input_value() == '1250.50'
    page.locator('#copy-fallback button.primary').click()
    page.locator('#copy-tape').click()
    assert '<img src=x' in page.locator('#copy-text').input_value()
    page.locator('#copy-fallback button.primary').click()
    # Keyboard, clear, errors and no data loss.
    click('clear'); mode('normal')
    page.locator('#entry').focus()
    page.keyboard.type('2+3=')
    result('5.00')
    page.keyboard.type('10/0=')
    assert 'Divisione per zero' in page.locator('#status').inner_text()
    result('10.00')
    # Ensure no horizontal overflow across both phone widths and the old popup.
    for width,height in [(210,600),(320,568),(390,844),(844,390),(1280,800)]:
        page.set_viewport_size({'width':width,'height':height})
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), f'overflow {width}'
        assert page.locator('#keypad').is_visible()
        print(f'OK layout {width}×{height}')
    page.emulate_media(media='print')
    assert not page.locator('#keypad').is_visible()
    assert page.locator('#nastro').is_visible()
    page.emulate_media(media='screen')
    page.locator('#settings-open').click()
    page.locator('#autosave').uncheck()
    page.locator('#settings button.primary').click()
    page.reload(); result('0.00')
    # Live grouping, raw caret edits, and complete touch keypad.
    page.locator('#entry').focus()
    page.keyboard.type('1234567')
    assert page.locator('#entry').input_value() == "1'234'567"
    page.keyboard.press('Backspace')
    assert page.locator('#entry').input_value() == "123'456"
    page.keyboard.press('Home')
    page.keyboard.press('Delete')
    assert page.locator('#entry').input_value() == "23'456"
    mobile = browser.new_context(viewport={'width':320,'height':568}, has_touch=True, is_mobile=True)
    mp = mobile.new_page(); mp.goto((ROOT/'calk.html').as_uri())
    for width,height in [(320,568),(390,844),(844,390)]:
        mp.set_viewport_size({'width':width,'height':height})
        for m in ['normal','scientific','expression','list']:
            mp.locator(f'[data-mode="{m}"]').click()
            assert not mp.locator('#entry').is_visible()
            last = mp.locator('[data-key="="]').bounding_box()
            assert last['y']+last['height'] <= height + 1, (width,height,m,last)
    mp.locator('[data-mode="normal"]').click()
    for k in ['1','2','3','4']: mp.locator(f'[data-key="{k}"]').click()
    assert mp.locator('#mobile-value').inner_text() == '1.234'
    assert not errors, errors
    print('OK modalità, tastiera, recupero, export, copia manuale, stampa, persistenza, errori')
    browser.close()
