const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:4173/cyberpunk-red/',{waitUntil:'networkidle'});
  await page.locator('[data-view="character"]').click();
  await page.locator('#char-name').fill('Browser Runner');
  await page.locator('[data-stat="REF"]').fill('7');
  await page.locator('[data-stat="DEX"]').fill('5');
  await page.locator('[data-skill="Handgun"]').fill('3');
  await page.locator('[data-skill="Melee Weapon"]').fill('4');
  await page.locator('#save-character').click();
  await page.locator('[data-view="weapons"]').click();
  await page.locator('#add-weapon').click();
  await page.locator('#weapon-name').fill('Browser Pistol');
  await page.locator('#weapon-dice').fill('2');
  await page.locator('#weapon-cap').fill('10');
  await page.locator('#weapon-loaded').fill('3');
  await page.locator('#weapon-reserve').fill('12');
  await page.locator('#save-weapon').click();
  await page.locator('[data-view="dice"]').click();
  await page.locator('[data-mode="attack"]').click();
  await page.locator('#attack-weapon').selectOption('0|Browser Pistol');
  await page.locator('#roll-button').click();
  await page.getByText('MERMİ 2/10').waitFor();
  const ranged=Number(await page.locator('#total').textContent());
  assert.ok(ranged>=11&&ranged<=20,'ranged attack total should include REF + Handgun + d10');
  await page.locator('[data-mode="damage"]').click();
  await page.locator('#roll-button').click();
  assert.equal(await page.locator('#dice-results .die').count(),2);
  assert.equal(await page.locator('#roll-notation').textContent(),'2d6');
  assert.deepEqual(errors,[],'browser console page errors should be empty');
  console.log('Cyberpunk RED mobile browser smoke test: PASS');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
