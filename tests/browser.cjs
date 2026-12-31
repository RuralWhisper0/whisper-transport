const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const origin = 'http://127.0.0.1:8000';

async function test(engine, width) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({viewport: {width, height: 844}, reducedMotion: 'reduce', serviceWorkers: 'block'});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => {
      if (route.request().url().startsWith(origin + '/')) return route.continue();
      return route.abort();
    });
    async function audit() {
      await page.addScriptTag({path: require.resolve('axe-core/axe.min.js')});
      const report = await page.evaluate(async () => {
        const result = await axe.run(document, {runOnly: ['wcag2a','wcag2aa','wcag21a','wcag21aa']});
        const nav = performance.getEntriesByType('navigation')[0];
        return {
          width: document.documentElement.scrollWidth,
          ready: nav.domContentLoadedEventEnd,
          bytes: nav.encodedBodySize,
          issues: result.violations.map(v => [v.id, v.impact, v.nodes.slice(0, 3).map(n => n.target)])
        };
      });
      console.log(engine.name(), page.url(), JSON.stringify(report));
      assert.ok(report.width <= width && report.ready < 4000 && report.bytes < 600000);
      assert.deepEqual(report.issues.filter(v => ['serious','critical'].includes(v[1])), []);
    }
    await page.goto(origin + '/');
    if (width <= 650) {
      const sizes = await page.evaluate(() => {
        const hero = document.querySelector('#youtube');
        const title = document.querySelector('#video-title');
        const festive = document.body.classList.contains('festive');
        const measure = () => [getComputedStyle(title).fontSize, hero.offsetHeight];
        document.body.classList.remove('festive');
        const ordinary = measure();
        document.body.classList.add('festive');
        const december = measure();
        document.body.classList.toggle('festive', festive);
        return { ordinary, december };
      });
      assert.deepEqual(sizes.december, sizes.ordinary);
    }
    await page.locator('#video-trail .ticket').first().waitFor();
    assert.equal(await page.locator('#posts .ticket').count(), 3);
    await audit();
    if (width < 960) {
      await page.click('#menu');
      assert.ok(await page.isVisible('#sections'));
      await page.keyboard.press('Escape');
      assert.ok(!await page.isVisible('#sections'));
    }
    await page.fill('.finder input', 'Mayflower');
    await page.click('.finder button');
    await page.waitForSelector('#collection');
    await page.getByRole('button', {name:'Trains', exact:true}).click();
    assert.ok(await page.locator('.tile:visible').count());
    await page.fill('.finder input','no-such-upload-12345');
    assert.ok(await page.isDisabled('#random'));
    await page.fill('.finder input','Imperial Wharf');
    await audit();
    await page.click('#random');
    await page.waitForSelector('.screen');
    assert.match(page.url(), /n_V1ulFgnGM/);
    await audit();
    await page.locator('.tools a[href^="/map"]').click();
    await page.waitForSelector('#recording:not(:empty)');
    assert.match(await page.textContent('#recording'), /Mayflower/);
    await page.goto(origin + '/fleet/?class=377');
    const train = page.locator('#fleet-list .tile:visible');
    assert.ok(await train.count() > 5);
    await page.fill('#fleet-controls input', '377111');
    assert.match(await train.first().textContent(), /377 111/);
    await page.waitForSelector('#fleet-map .leaflet-interactive');
    await page.selectOption('#fleet-place', {index: 1});
    assert.ok(await train.count() > 0);
    await audit();
    await page.click('#fleet-controls button');
    assert.ok(await train.count() > 100);
    await page.selectOption('[name="operator"]', 'LNER');
    assert.ok(await train.count() > 0);
    await page.fill('#fleet-controls input', '000000');
    assert.equal(await train.count(), 0);
    // The new-year Instagram post must reveal without a reload at UK midnight,
    // even with decorative animations disabled.
    await page.clock.install({time: new Date('2026-12-31T23:59:40Z')});
    await page.clock.pauseAt(new Date('2026-12-31T23:59:54Z'));
    await page.goto(origin + '/');
    const newYear = page.locator('#new-year-feature');
    assert.ok(!await newYear.isVisible());
    await page.clock.runFor(7000);
    assert.ok(await newYear.isVisible());
    await page.clock.resume();
    assert.equal(await newYear.locator('a').last().getAttribute('href'), 'https://www.instagram.com/p/DhoGjWcAJLV/');
    await newYear.locator('img').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.querySelector('#new-year-feature img').naturalWidth === 1080);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= width);
    await page.clock.setSystemTime(new Date('2027-01-02T00:00:01Z'));
    await page.evaluate(() => window.dispatchEvent(new Event('pageshow')));
    assert.ok(!await newYear.isVisible());
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
(async () => {
  await test(chromium, 1440);
  await test(webkit, 390);
})().catch(error => { console.error(error); process.exitCode = 1; });
