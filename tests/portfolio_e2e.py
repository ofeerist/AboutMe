"""Run against a local Wrangler instance. The --live check only uses guest requests."""
import argparse
import json
from datetime import datetime, timezone
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


LOCAL = 'http://127.0.0.1:8787'
LIVE = 'https://aboutme.podvallove.org'
ROOT = Path(__file__).resolve().parents[1]
CASES = [
    ('ru', 1280, 'Шейдеры', 'Скорость импульса'),
    ('en', 390, 'Shaders', 'Pulse speed'),
    ('kk', 360, 'Шейдерлер', 'Импульс жылдамдығы'),
]


def local_case(browser, account, lang, width, shaders, speed_label, record):
    with browser.new_context(viewport={'width': width, 'height': 840}, reduced_motion='reduce') as ctx:
        page = ctx.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(LOCAL + '/?lang=' + lang)
        exhibits = page.locator('#lab > article')
        credits = page.locator('#experience .credits h3')
        notes = page.locator('#engineering h3')
        nav = page.locator('.section-nav a')
        expect(exhibits).to_have_count(2)
        public_projects = credits.all_text_contents()
        public_notes = notes.all_text_contents()
        public_nav = nav.all_text_contents()
        assert len(public_projects) == 3 and len(public_notes) == 2
        expect(page.locator('#education h3')).to_be_visible()
        assert exhibits.evaluate_all('(els) => els.map(e => e.id)') == ['sonar', 'painting']
        assert '/private/' not in page.content()
        record('T01', lang, width)

        page.locator('.language-switch [hreflang="en"]').click()
        page.locator('.language-switch [hreflang="' + lang + '"]').click()
        page.goto(LOCAL + '/')
        expect(page.locator('html')).to_have_attribute('lang', lang)
        expect(nav.first).to_have_text(shaders)
        speed = page.locator('#sonar-speed')
        expect(speed).to_have_attribute('aria-label', speed_label)
        record('T02', lang, width)

        speed.focus()
        speed.press('ArrowRight')
        expect(speed).to_have_value('31')
        page.locator('#sonar .reset').click()
        expect(speed).to_have_value('30')
        page.locator('#sonar .scan-trigger').click()
        expect(page.locator('#sonar .error')).to_be_hidden()
        page.locator('#painting canvas').scroll_into_view_if_needed()
        expect(page.locator('#painting .error')).to_be_hidden()
        record('T03', lang, width)

        page.locator('a.account-link').click()
        page.locator('#username').fill(account['Login'])
        page.locator('#password').fill('incorrect-test-value')
        with page.expect_response(lambda response: response.request.method == 'POST') as failed:
            page.locator('.login-form button').click()
        assert failed.value.status == 401
        expect(page.get_by_role('alert')).to_be_visible()
        # The error page deliberately clears both fields.
        page.locator('#username').fill(account['Login'])
        page.locator('#password').fill(account['Password'])
        page.locator('.login-form button').click()
        expect(page).to_have_url(LOCAL + '/?lang=' + lang)
        expect(exhibits).to_have_count(3)
        record('T04', lang, width)

        scene_ids = exhibits.evaluate_all('(els) => els.map(e => e.id)')
        assert scene_ids[:2] == ['sonar', 'painting']
        assert page.locator('#experience a[href="#' + scene_ids[2] + '"]').count() == 1
        assert nav.all_text_contents() == public_nav
        assert credits.all_text_contents()[:3] == public_projects
        assert notes.all_text_contents()[:2] == public_notes
        expect(credits).to_have_count(5)
        expect(notes).to_have_count(5)
        portrait = page.locator('.profile img.portrait')
        expect(portrait).to_be_visible()
        page.wait_for_function("document.querySelector('.profile img.portrait').naturalWidth > 0")
        page.locator('#experience a[href="#private-engineering"]').click()
        expect(page.locator('#private-engineering h3').first).to_be_in_viewport()
        page.reload()
        expect(exhibits).to_have_count(3)
        record('T05', lang, width)

        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        for link in nav.all():
            box = link.bounding_box()
            assert link.is_visible() and 0 <= box['x'] <= width - box['width'] + 1
        assert not errors
        record('T06', lang, width)

        asset = portrait.get_attribute('src')
        with page.expect_response(lambda response: response.url == LOCAL + asset) as fetched:
            page.reload()
        assert fetched.value.ok and 'no-store' in fetched.value.headers['cache-control']
        page.locator('form button.account-link').click()
        expect(exhibits).to_have_count(2)
        assert credits.all_text_contents() == public_projects
        assert '/private/' not in page.content()
        for path in [asset, '/private/lab.js']:
            denied = ctx.request.get(LOCAL + path)
            assert denied.status == 401 and not denied.body()
        record('T07', lang, width)


def live_case(browser, record):
    with browser.new_context(locale='en') as ctx:
        page = ctx.new_page()
        response = page.goto(LIVE + '/?lang=en')
        assert response.status == 200
        expect(page.locator('#lab > article')).to_have_count(2)
        expect(page.locator('.language-switch a')).to_have_count(3)
        page.locator('a.account-link').click()
        expect(page.locator('.login-form button')).to_have_text('Sign in')
        assert ctx.request.get(LIVE + '/private/portrait.webp').status == 401
        record('T08', 'en', page.viewport_size['width'])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--live', action='store_true', help='Check the published guest site only')
    parser.add_argument('--report', type=Path, help='Write results as JSON')
    args = parser.parse_args()
    results = []

    def record(test, locale, width):
        results.append({'test': test, 'locale': locale, 'width': width, 'result': 'PASS'})
        print(f'{test} {locale} {width}px PASS', flush=True)

    with sync_playwright() as driver:
        browser = driver.chromium.launch(args=['--enable-unsafe-swiftshader'])
        try:
            if args.live:
                live_case(browser, record)
            else:
                details = (ROOT / '.portfolio-login.txt').read_text().splitlines()
                account = dict(line.split(': ', 1) for line in details)
                for case in CASES:
                    local_case(browser, account, *case, record)
        finally:
            if args.report:
                args.report.write_text(json.dumps({
                    'utc': datetime.now(timezone.utc).isoformat(), 'chromium': browser.version,
                    'target': LIVE if args.live else LOCAL, 'passed_checks': results,
                }, indent=2) + '\n')
            browser.close()


if __name__ == '__main__':
    main()
