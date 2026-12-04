"""Browser QA for Serveza. Usage: npm run build && python3 qa/browser_test.py  (needs: pip install playwright; playwright install chromium)
Serves ./dist with SPA fallback on port 4174 unless BASE_URL is set."""
import http.server, os, re, socketserver, sys, threading, time
from playwright.sync_api import sync_playwright
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dist')
B = os.environ.get('BASE_URL')
if not B:
    class H(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **k): super().__init__(*a, directory=ROOT, **k)
        def do_GET(self):
            p = self.path.split('?')[0]
            if p == '/' or not os.path.exists(os.path.join(ROOT, p.lstrip('/'))): self.path = '/index.html'
            return super().do_GET()
        def log_message(self, *a): pass
    socketserver.TCPServer.allow_reuse_address = True
    srv = socketserver.TCPServer(('', 4174), H); threading.Thread(target=srv.serve_forever, daemon=True).start(); B = 'http://localhost:4174'; time.sleep(0.5)
adm = ['', 'orders', 'menu', 'tables-qr', 'kitchen', 'waiters', 'inventory', 'suppliers', 'customers', 'staff', 'reservations', 'expenses', 'analytics', 'reports', 'settings', 'billing']
sup = ['', 'restaurants', 'subscriptions', 'analytics', 'support', 'audit-log', 'settings']; spl = ['', 'catalogue', 'purchase-orders', 'order-status', 'history', 'profile']
routes = ['/', '/features', '/pricing', '/about', '/contact', '/login', '/register', '/forgot-password', '/demo', '/demo/customer', '/demo/customer/profile', '/demo/kitchen', '/demo/waiter', '/nope']
routes += ['/demo/admin/' + s for s in adm] + ['/demo/super/' + s for s in sup] + ['/demo/supplier/' + s for s in spl]
fails = []; R = {}
def chk(name, ok): R[name] = bool(ok); (None if ok else fails.append(name))
with sync_playwright() as p:
    b = p.chromium.launch(); over = []; errs = []; missing = []
    for w in [360, 390, 768, 1024, 1366]:
        pg = b.new_page(viewport={'width': w, 'height': 800})
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None); pg.on('pageerror', lambda e: errs.append(str(e)))
        for r in routes:
            pg.goto(B + r); pg.wait_for_load_state('networkidle')
            if pg.evaluate('document.documentElement.scrollWidth>document.documentElement.clientWidth'): over.append((w, r))
            if r.count('/') >= 3 and r.startswith('/demo/') and pg.get_by_text('Section not found').count(): missing.append(r)
        pg.close()
    print(f'routes x widths: {len(routes)} x 5 | overflow={over} | console/page errors={errs[:3]} ({len(errs)}) | missing sections={missing}')
    chk('no overflow', not over); chk('no console errors', not errs); chk('no missing sections', not missing)
    # fonts
    pg = b.new_page(viewport={'width': 1024, 'height': 800}); fonts = []
    pg.on('response', lambda r: fonts.append((r.url, r.status)) if '.woff' in r.url else None)
    pg.goto(B + '/'); pg.wait_for_load_state('networkidle'); pg.evaluate('document.fonts.ready')
    chk('font files fetched 200', fonts and all(s == 200 for _, s in fonts))
    chk('Cormorant loaded', pg.evaluate("document.fonts.check('600 32px \"Cormorant Garamond\"')") and any('cormorant' in u for u, _ in fonts))
    chk('DM Sans loaded', pg.evaluate("document.fonts.check('400 16px \"DM Sans\"')") and any('dm-sans' in u for u, _ in fonts))
    chk('no external font host', not any('googleapis' in u or 'gstatic' in u for u, _ in fonts))
    pg.close()
    # fallback fonts: block font files
    ctx = b.new_context(viewport={'width': 390, 'height': 800}); ctx.route('**/*.woff*', lambda r: r.abort()); pg = ctx.new_page(); pg.goto(B + '/'); pg.wait_for_load_state('networkidle'); pg.screenshot(path='/tmp/fallback.png'); ctx.close()
    # keyboard + focus
    pg = b.new_page(viewport={'width': 1024, 'height': 800}); pg.goto(B + '/'); pg.keyboard.press('Tab')
    chk('skip link visible on Tab', pg.get_by_text('Skip to content').is_visible()); pg.keyboard.press('Enter'); chk('skip link moves to main', pg.evaluate('location.hash')=='#main')
    pg.goto(B + '/features'); pg.keyboard.press('Tab'); pg.keyboard.press('Tab')
    chk('visible focus outline', pg.evaluate("(()=>{const s=getComputedStyle(document.activeElement);return s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>=2})()"))
    pg.goto(B + '/demo/kitchen'); pg.get_by_label('Station').focus(); pg.keyboard.press('Tab'); pg.keyboard.press('Tab')
    chk('on-dark focus colour is light', pg.evaluate("(()=>{const e=document.activeElement.matches(':focus-visible')?getComputedStyle(document.activeElement).outlineColor:'';return e==='rgb(242, 237, 227)'})()")); pg.close()
    pg = b.new_page(viewport={'width': 360, 'height': 800}); pg.goto(B + '/'); pg.get_by_label('Toggle menu').click(); pg.keyboard.press('Escape')
    chk('marketing menu Esc closes + focus returns', pg.get_by_label('Mobile').count() == 0 and pg.evaluate("document.activeElement.getAttribute('aria-label')")=='Toggle menu')
    pg.goto(B + '/demo/admin'); pg.get_by_label('Profile menu').click(); pg.keyboard.press('End'); chk('menu End key', pg.evaluate("document.activeElement.getAttribute('role')")=='menuitem')
    pg.keyboard.press('Tab'); chk('menu closes when focus leaves', pg.get_by_role('menu').count() == 0)
    pg.get_by_label('Profile menu').click(); pg.keyboard.press('Escape'); chk('menu Esc returns focus', pg.evaluate("document.activeElement.getAttribute('aria-label')")=='Profile menu')
    pg.goto(B + '/demo/customer'); pg.get_by_role('tab', name='Starters').focus(); pg.keyboard.press('End'); chk('tabs End key', pg.get_by_role('tab', name='Drinks').get_attribute('aria-selected') == 'true')
    pg.get_by_label(re.compile('Open cart')).click(); pg.keyboard.press('Escape'); chk('dialog Esc + focus returns', pg.get_by_role('dialog').count() == 0 and 'Open cart' in (pg.evaluate("document.activeElement.getAttribute('aria-label')") or ''))
    pg.goto(B + '/demo/admin'); pg.get_by_label('Open navigation').click(); pg.keyboard.press('Escape'); chk('drawer Esc', pg.get_by_label('Close navigation').count() == 0)
    # demo functionality: admin
    pg.goto(B + '/demo/admin/menu'); n = pg.locator('tbody tr').count(); pg.get_by_role('button', name='Add item (demo)').click(); pg.get_by_role('button', name='Add row (demo)').click()
    chk('add row validates', pg.get_by_role('dialog').get_by_text('Enter a value for Item').count() > 0)
    pg.get_by_role('dialog').get_by_label('Item').fill('Sample new dish'); pg.get_by_role('button', name='Add row (demo)').click(); chk('add row works', pg.locator('tbody tr').count() == n + 1 and pg.get_by_role('status').count() > 0)
    pg.get_by_role('button', name='Details for Sample new dish').click(); pg.get_by_role('button', name='Remove row (demo)').click(); pg.get_by_role('button', name='Remove', exact=True).click(); chk('remove row w/ confirm', pg.locator('tbody tr').count() == n)
    pg.goto(B + '/demo/admin/settings'); pg.get_by_label('Restaurant name').fill('Changed'); pg.get_by_role('button', name='Save (demo)').click(); chk('settings editable + save msg', pg.get_by_role('status').count() > 0)
    pg.get_by_role('button', name='Reset').click(); chk('settings reset', pg.get_by_label('Restaurant name').input_value() == 'Sample Restaurant')
    pg.get_by_role('button', name=re.compile('Branch selector')).click(); pg.get_by_role('menuitem', name='Riverside').click(); chk('branch selector works', pg.get_by_role('button', name=re.compile('current: Riverside')).count() == 1)
    pg.get_by_role('button', name=re.compile('Notifications, 3 unread')).click(); pg.get_by_role('button', name='Mark all as read').click(); chk('notifications mark read', pg.get_by_role('button', name='Mark all as read').is_disabled()); pg.keyboard.press('Escape')
    # customer
    pg.goto(B + '/demo/customer'); pg.get_by_role('button', name='Customise').first.click(); pg.get_by_role('button', name=re.compile('Add to demo cart')).click(); pg.get_by_label(re.compile('Open cart')).click()
    pg.get_by_role('button', name='Preview order (demo)').click(); chk('order preview labelled demo', pg.get_by_text('no order was sent').is_visible())
    pg.get_by_role('button', name='Clear cart').click(); chk('clear cart', pg.get_by_text('Cart is empty').is_visible() and pg.get_by_role('button', name='Preview order (demo)').is_disabled()); pg.keyboard.press('Escape')
    pg.goto(B + '/demo/customer/profile'); pg.get_by_label('Name').fill('X'); pg.get_by_role('button', name='Save (demo)').click(); chk('profile edit', pg.get_by_role('status').is_visible())
    # waiter + kitchen
    pg.goto(B + '/demo/waiter'); pg.get_by_role('button', name='Mark handed over (demo)').click(); chk('parcel handover demo', pg.get_by_role('button', name='Undo handover (demo)').count() == 1 and pg.get_by_role('button', name='Not ready yet').is_disabled())
    pg.goto(B + '/demo/kitchen'); pg.get_by_role('button', name=re.compile('Move #1044 to Accepted')).click(); chk('kitchen move', pg.get_by_role('button', name=re.compile('Move #1044 to Preparing')).count() == 1)
    pg.get_by_role('button', name='Reset demo').click(); chk('kitchen reset', pg.get_by_role('button', name=re.compile('Move #1044 to Accepted')).count() == 1)
    # roles
    side = lambda path: (pg.goto(B + path), pg.evaluate("getComputedStyle(document.querySelector('aside')).backgroundColor"))[1]
    pg.set_viewport_size({'width': 1366, 'height': 800}); a, s, u = side('/demo/admin'), side('/demo/super'), side('/demo/supplier')
    chk('three distinct sidebar identities', len({a, s, u}) == 3)
    pg.goto(B + '/demo/super'); chk('super: service status panel', pg.get_by_text('Service status (sample)').is_visible()); chk('super header title', pg.get_by_text('Platform console').is_visible())
    pg.goto(B + '/demo/supplier'); chk('supplier: order pipeline', pg.get_by_label('Order pipeline (sample)').is_visible()); chk('supplier header title', pg.get_by_text('Supplier portal', exact=False).first.is_visible())
    pg.goto(B + '/demo/admin'); chk('admin: branch selector present', pg.get_by_role('button', name=re.compile('Branch selector')).is_visible())
    pg.screenshot(path='/tmp/admin.png'); pg.goto(B + '/demo/super'); pg.wait_for_timeout(700); pg.screenshot(path='/tmp/super.png'); pg.goto(B + '/demo/supplier'); pg.wait_for_timeout(700); pg.screenshot(path='/tmp/supplier.png')
    b.close()
for k, v in R.items(): print(('PASS ' if v else 'FAIL ') + k)
print(f'{sum(R.values())}/{len(R)} checks passed'); sys.exit(1 if fails else 0)
