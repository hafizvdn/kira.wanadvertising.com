# Capture real app states (fictional demo rates; the real price sheet is never contacted).
import json, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

OUT = Path(sys.argv[1])
BASE = 'http://localhost:5199/'
DEMO = {  # fictional illustrative rates, NOT the shop's real prices
    'banner.tarpaulin': 2.5, 'banner.bunting': 3, 'banner.mesh': 3.5, 'banner.minimum': 15,
    'banner.finish.eyelet': 3, 'banner.finish.rope': 5, 'banner.finish.pole_pocket': 6,
    'sticker.white': 6, 'board.acrylic.3': 8, 'board.uv': 6, 'signboard.lightbox_uv_package': 45,
    'quote.validity_days': 14,
}
boxes = {}

with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome')
    ctx = b.new_context(viewport={'width': 1440, 'height': 900}, device_scale_factor=2, color_scheme='light')
    ctx.route('**/script.google.com/**', lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps(DEMO)))
    ctx.add_init_script("""localStorage.setItem('wan-staff-v1', JSON.stringify({kind:'token', value:'demo', expires: Date.now()+864e5}));
      localStorage.setItem('wan-theme','light'); localStorage.removeItem('wan-staff-name');""")
    pg = ctx.new_page()

    def shot(name):
        pg.wait_for_timeout(500)
        pg.evaluate('document.fonts.ready')
        pg.screenshot(path=str(OUT / f'{name}.png'))

    def box(name, loc):
        bb = loc.bounding_box(); boxes[name] = bb

    pg.goto(BASE + '#/'); pg.wait_for_selector('text=Price Calculator'); pg.wait_for_timeout(1200)
    pg.mouse.move(0, 899)
    shot('home')
    for c in ['Banner', 'Sticker', 'Board', 'Signboard']:
        box('home_' + c, pg.locator('main a').filter(has_text=c).first)

    pg.goto(BASE + '#/banner'); pg.wait_for_selector('text=TOTAL SELLING PRICE >> visible=true'); pg.wait_for_timeout(800)
    pg.mouse.move(0, 899)
    shot('banner0')
    for n in ['10×4 ft']:
        box('banner_preset', pg.get_by_role('button', name=n))
    pg.get_by_role('button', name='10×4 ft').click(); pg.mouse.move(0, 899); shot('banner1')
    q5 = pg.get_by_role('button', name='5', exact=True).first
    box('banner_qty5', q5); q5.click(); pg.mouse.move(0, 899); shot('banner2')
    ey = pg.get_by_role('radio', name='Eyelet').or_(pg.get_by_role('button', name='Eyelet')).first
    box('banner_eyelet', ey); ey.click(); pg.mouse.move(0, 899); shot('banner3')
    box('banner_total', pg.locator('text=TOTAL SELLING PRICE >> visible=true').locator('xpath=ancestor::div[contains(@class,"rounded-2xl")][1]').first)
    box('banner_whatsapp', pg.get_by_role('button', name='WhatsApp').first)
    boxes['banner_text'] = pg.evaluate('document.querySelector("main").innerText.slice(0,400)')

    pg.goto(BASE + '#/board'); pg.wait_for_selector('text=TOTAL SELLING PRICE >> visible=true'); pg.wait_for_timeout(800)
    pg.mouse.move(0, 899)
    for i, q in enumerate(['1', '5', '10', '20']):
        pg.get_by_role('button', name=q, exact=True).first.click(); pg.mouse.move(0, 899); pg.wait_for_timeout(400)
        pg.get_by_role('img', name='Board cutting layout').first.screenshot(path=str(OUT / f'boardsvg{i}.png'))
        pg.locator('text=Pieces / board').first.locator('xpath=ancestor::div[contains(@class,"grid")][1]').screenshot(path=str(OUT / f'boardstats{i}.png'))
    (OUT / 'boxes.json').write_text(json.dumps(boxes, indent=1))
    b.close()
print('ok')
