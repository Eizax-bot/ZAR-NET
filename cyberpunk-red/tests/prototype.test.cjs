const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {JSDOM}=require('jsdom');
const root=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const app=fs.readFileSync(path.join(root,'app.js'),'utf8');
function boot(){
 const dom=new JSDOM(html,{url:'https://constant-city.test/cyberpunk-red/',runScripts:'outside-only',pretendToBeVisual:true});
 const w=dom.window;w.alert=()=>{};w.confirm=()=>true;
 w.eval(app);
 return {dom,w,$:id=>w.document.getElementById(id)};
}
test('app initializes all four modes and navigation',()=>{
 const {dom,w,$}=boot();
 assert.equal($('mode-title').textContent,'SKILL CHECK');
 for(const mode of ['attack','initiative','damage']){w.document.querySelector('[data-mode="'+mode+'"]').click();assert.ok($('mode-title').textContent.length>0);}
 w.document.querySelector('[data-view="weapons"]').click();assert.ok($('weapons-view').classList.contains('active'));
 dom.window.close();
});
test('bonus persists across rolls and page reload',()=>{
 let x=boot();x.w.document.querySelector('[data-bonus="1"]').click();x.w.document.querySelector('[data-bonus="1"]').click();
 assert.equal(x.$('bonus-value').textContent,'+2');
 x.$('roll-button').click();assert.match(x.$('breakdown').textContent,/BONUS \+2/);
 const stored=x.w.localStorage.getItem('constant-city-red-dice-v1');assert.ok(stored);
 x.dom.window.close();x=boot();assert.equal(x.$('bonus-value').textContent,'+2');
 x.$('bonus-reset').click();assert.equal(x.$('bonus-value').textContent,'0');x.dom.window.close();
});
test('character STAT and skill values feed skill and initiative rolls',()=>{
 const {dom,w,$}=boot();
 $('char-name').value='Test Runner';
 $('stat-fields').querySelector('[data-stat="REF"]').value='8';
 $('stat-fields').querySelector('[data-stat="INT"]').value='6';
 $('skill-fields').querySelector('[data-skill="Athletics"]').value='4';
 $('save-character').click();
 w.document.querySelector('[data-mode="skill"]').click();
 $('roll-stat').value='INT';$('roll-skill').value='Athletics';$('roll-button').click();
 const skillTotal=Number($('total').textContent);assert.ok(skillTotal>=11&&skillTotal<=20);
 w.document.querySelector('[data-mode="initiative"]').click();$('roll-button').click();
 const init=Number($('total').textContent);assert.ok(init>=9&&init<=18);
 assert.equal($('profile-name').textContent,'Test Runner');dom.window.close();
});
test('weapon CRUD, damage dice and ammunition operations',()=>{
 const {dom,w,$}=boot();
 w.document.querySelector('[data-view="weapons"]').click();$('add-weapon').click();
 $('weapon-name').value='Test Pistol';$('weapon-dice').value='2';$('weapon-cap').value='10';$('weapon-loaded').value='3';$('weapon-reserve').value='12';$('save-weapon').click();
 assert.match($('weapon-list').textContent,/Test Pistol/);
 let weaponButton=$('weapon-list').querySelector('[data-action="fire"]');weaponButton.click();
 assert.match($('weapon-list').textContent,/MERMİ 2\/10/);
 $('weapon-list').querySelector('[data-action="reload"]').click();
 assert.match($('weapon-list').textContent,/MERMİ 10\/10/);assert.match($('weapon-list').textContent,/YEDEK 4/);
 $('weapon-list').querySelector('[data-action="edit"]').click();$('weapon-name').value='Edited Pistol';$('save-weapon').click();
 assert.match($('weapon-list').textContent,/Edited Pistol/);
 $('weapon-list').querySelector('[data-action="delete"]').click();assert.match($('weapon-list').textContent,/Henüz silah eklenmedi/);
 dom.window.close();
});
test('damage roll displays exactly configured d6 dice and history can be cleared',()=>{
 const {dom,w,$}=boot();
 w.document.querySelector('[data-view="weapons"]').click();$('add-weapon').click();
 $('weapon-name').value='Shotgun';$('weapon-dice').value='5';$('weapon-cap').value='8';$('weapon-loaded').value='8';$('weapon-reserve').value='16';$('save-weapon').click();
 w.document.querySelector('[data-mode="damage"]').click();$('roll-button').click();
 assert.equal($('dice-results').querySelectorAll('.die').length,5);
 const values=[...$('dice-results').querySelectorAll('.die')].map(e=>Number(e.textContent));
 assert.ok(values.every(n=>n>=1&&n<=6));assert.equal(Number($('total').textContent),values.reduce((a,b)=>a+b,0));
 assert.equal($('history').children.length,1);$('clear-history').click();assert.equal($('history').children.length,0);
 dom.window.close();
});
