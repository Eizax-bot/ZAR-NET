const { chromium } = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ serviceWorkers: 'block' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));

  try {
    const base = process.env.BASE_URL || 'http://127.0.0.1:4173';
    const response = await page.goto(base + '/', { waitUntil: 'networkidle' });
    assert.equal(response.status(), 200, 'ZAR//NET ana sayfası HTTP 200 dönmeli');
    assert.equal(await page.locator('#roll').isEnabled(), true, 'Varsayılan zar seti atışa hazır olmalı');

    await page.locator('#types button[data-s="6"]').click();
    assert.match(await page.locator('#roll-label').textContent(), /1d20.*1d6/, 'd6 sete eklenmeli');
    await page.locator('.step[data-target="mod"][data-delta="1"]').click();
    assert.equal((await page.locator('#mod-val').textContent()).trim(), '+1', 'Bonus artırılmalı');

    await page.locator('#roll').click();
    await page.waitForFunction(() => /^-?\d+$/.test(document.getElementById('total').textContent.trim()), null, { timeout: 6000 });
    await page.waitForFunction(() => document.getElementById('result').classList.contains('landed'), null, { timeout: 5000 });
    const total = Number((await page.locator('#total').textContent()).trim());
    assert.ok(Number.isFinite(total), 'Zar sonucu sayısal olmalı');

    await page.locator('.tabs button[data-tab="tab-hist"]').click();
    assert.equal(await page.locator('#history li').count(), 1, 'Atış geçmişe kaydedilmeli');

    await page.reload({ waitUntil: 'networkidle' });
    await page.locator('.tabs button[data-tab="tab-hist"]').click();
    assert.equal(await page.locator('#history li').count(), 1, 'Atış geçmişi yenilemeden sonra korunmalı');

    await page.locator('#clear-hist').click();
    await page.locator('#clear-hist').click();
    assert.equal(await page.locator('#history li').count(), 0, 'İki aşamalı geçmiş temizleme çalışmalı');

    // Cenaze İşi aynı repoda ayrı bir tarayıcı akışı olarak sınanır.
    await page.goto(base + '/cenaze/', { waitUntil: 'networkidle' });
    assert.match(await page.title(), /Cenaze İşi/);
    await page.locator('#start').click();
    assert.ok(await page.locator('.char').count() > 0, 'Karakter seçimi açılmalı');
    await page.locator('.char').first().click();
    await page.waitForFunction(() => document.querySelectorAll('.choice').length > 0, null, { timeout: 5000 });
    await page.locator('.choice').first().click();
    await page.waitForSelector('#next', { timeout: 6000 });
    assert.ok(await page.locator('.verdict').count() > 0, 'Seçim sonrası zar sonucu ve karar özeti görünmeli');

    await page.reload({ waitUntil: 'networkidle' });
    await page.locator('#cont').click();
    await page.waitForSelector('#next', { timeout: 5000 });
    assert.ok(await page.locator('.verdict').count() > 0, 'Kaydedilmiş sonuç devam et akışıyla geri yüklenmeli');

    assert.deepEqual(errors, [], 'Tarayıcıda yakalanmamış JavaScript hatası olmamalı');
    console.log('PASS ZAR//NET: zar seti, bonus, atış, geçmiş, kalıcı kayıt, Cenaze İşi ve devam et.');
  } finally {
    await context.close();
    await browser.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
