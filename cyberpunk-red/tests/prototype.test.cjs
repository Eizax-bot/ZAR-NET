const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {JSDOM}=require('jsdom');
const root=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const app=fs.readFileSync(path.join(root,'app.js'),'utf8');
function boot(seed=null){
 const dom=new JSDOM(html,{url:'https://constant-city.test/cyberpunk-red/',runScripts:'outside-only',pretendToBeVisual:true});
 const w=dom.window;w.alert=()=>{};w.confirm=()=>true;
 if(seed!==null)w.localStorage.setItem('constant-city-red-dice-v1',seed);
 w.eval(app);
 return {dom,w,$:id=>w.document.getElementById(id)};
}
function addWeapon(x,{name='Test Pistol',dice=2,capacity=10,loaded=3,reserve=12}={}){
 const {$,w}=x;w.document.querySelector('[data-view="weapons"]').click();$('add-weapon').click();
 $('weapon-name').value=name;$('weapon-dice').value=String(dice);$('weapon-cap').value=String(capacity);$('weapon-loaded').value=String(loaded);$('weapon-reserve').value=String(reserve);$('save-weapon').click();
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
 x.dom.window.close();x=boot(stored);assert.equal(x.$('bonus-value').textContent,'+2');
 x.$('bonus-reset').click();assert.equal(x.$('bonus-value').textContent,'0');x.dom.window.close();
});
test('character STAT and skill values feed skill and initiative rolls',()=>{
 const {dom,w,$}=boot();$('char-name').value='Test Runner';
 $('stat-fields').querySelector('[data-stat="REF"]').value='8';$('stat-fields').querySelector('[data-stat="INT"]').value='6';$('stat-fields').querySelector('[data-stat="DEX"]').value='6';
 $('skill-fields').querySelector('[data-skill="Athletics"]').value='4';$('save-character').click();
 w.document.querySelector('[data-mode="skill"]').click();$('roll-stat').value='DEX';$('roll-stat').dispatchEvent(new w.Event('change',{bubbles:true}));$('roll-skill').value='Athletics';$('roll-button').click();
 const skillTotal=Number($('total').textContent);assert.ok(skillTotal>=11&&skillTotal<=20);
 w.document.querySelector('[data-mode="initiative"]').click();$('roll-button').click();
 const init=Number($('total').textContent);assert.ok(init>=9&&init<=18);
 assert.equal($('profile-name').textContent,'Test Runner');dom.window.close();
});
test('ranged attack uses REF and consumes one selected weapon round; melee uses DEX and does not consume ammo',()=>{
 const x=boot(),{dom,w,$}=x;addWeapon(x,{loaded:3,reserve:12});
 $('stat-fields').querySelector('[data-stat="REF"]').value='7';$('stat-fields').querySelector('[data-stat="DEX"]').value='5';
 $('skill-fields').querySelector('[data-skill="Handgun"]').value='3';$('skill-fields').querySelector('[data-skill="Melee Weapon"]').value='4';$('save-character').click();
 w.document.querySelector('[data-view="dice"]').click();w.document.querySelector('[data-mode="attack"]').click();
 assert.equal($('attack-stat-label').textContent,'REF');$('roll-skill').value='Handgun';$('attack-weapon').value='0|Test Pistol';$('roll-button').click();
 assert.match($('weapon-list').textContent,/MERMİ 2\/10/);
 const ranged=Number($('total').textContent);assert.ok(ranged>=11&&ranged<=20);
 $('attack-kind').value='melee';$('attack-kind').dispatchEvent(new w.Event('change',{bubbles:true}));
 assert.equal($('attack-stat-label').textContent,'DEX');assert.equal($('roll-skill').value,'Melee Weapon');
 $('roll-button').click();assert.match($('weapon-list').textContent,/MERMİ 2\/10/);
 const melee=Number($('total').textContent);assert.ok(melee>=10&&melee<=19);dom.window.close();
});
test('weapon CRUD, damage dice and ammunition operations',()=>{
 const {dom,w,$}=boot();addWeapon({dom,w,$});
 assert.match($('weapon-list').textContent,/Test Pistol/);
 $('weapon-list').querySelector('[data-action="fire"]').click();assert.match($('weapon-list').textContent,/MERMİ 2\/10/);
 $('weapon-list').querySelector('[data-action="reload"]').click();assert.match($('weapon-list').textContent,/MERMİ 10\/10/);assert.match($('weapon-list').textContent,/YEDEK 4/);
 $('weapon-list').querySelector('[data-action="edit"]').click();$('weapon-name').value='Edited Pistol';$('save-weapon').click();
 assert.match($('weapon-list').textContent,/Edited Pistol/);
 $('weapon-list').querySelector('[data-action="delete"]').click();assert.match($('weapon-list').textContent,/Henüz silah eklenmedi/);dom.window.close();
});
test('damage dice count, displayed notation and history remain consistent',()=>{
 const x=boot(),{dom,w,$}=x;addWeapon(x,{name:'Shotgun',dice:5,capacity:8,loaded:8,reserve:16});
 w.document.querySelector('[data-view="dice"]').click();w.document.querySelector('[data-mode="damage"]').click();$('roll-button').click();
 assert.equal($('dice-results').querySelectorAll('.die').length,5);assert.equal($('roll-notation').textContent,'5d6');
 const values=[...$('dice-results').querySelectorAll('.die')].map(e=>Number(e.textContent));
 assert.ok(values.every(n=>n>=1&&n<=6));assert.equal(Number($('total').textContent),values.reduce((a,b)=>a+b,0));
 assert.equal($('history').children.length,1);$('clear-history').click();assert.equal($('history').children.length,0);dom.window.close();
});
test('weapon dice are clamped to the supported 1–20 range and notation matches actual dice',()=>{
 const x=boot(),{dom,w,$}=x;addWeapon(x,{name:'Heavy Weapon',dice:99});
 assert.match($('weapon-list').textContent,/20d6/);
 w.document.querySelector('[data-view="dice"]').click();w.document.querySelector('[data-mode="damage"]').click();$('roll-button').click();
 assert.equal($('dice-results').querySelectorAll('.die').length,20);assert.equal($('roll-notation').textContent,'20d6');dom.window.close();
});

test('Skill Check filters skills by the Corebook STAT mapping and changes the list safely',()=>{
 const {dom,w,$}=boot();
 const options=()=>[...$('roll-skill').options].map(o=>o.value);
 assert.ok(options().includes('Accounting'));
 assert.ok(!options().includes('Athletics'));
 $('roll-stat').value='DEX';$('roll-stat').dispatchEvent(new w.Event('change',{bubbles:true}));
 assert.ok(options().includes('Athletics'));assert.ok(options().includes('Evasion'));assert.ok(options().includes('Brawling'));
 assert.ok(!options().includes('Accounting'));assert.ok(!options().includes('Handgun'));
 $('roll-stat').value='TECH';$('roll-stat').dispatchEvent(new w.Event('change',{bubbles:true}));
 assert.ok(options().includes('First Aid'));assert.ok(options().includes('Cybertech'));assert.ok(!options().includes('Athletics'));
 $('roll-stat').value='EMP';$('roll-stat').dispatchEvent(new w.Event('change',{bubbles:true}));
 assert.deepEqual(options(),['Conversation','Human Perception']);
 dom.window.close();
});
test('Skill Check rejects a mismatched STAT and Skill even if the DOM is tampered with',()=>{
 const {dom,w,$}=boot();let alerts=0;w.alert=()=>{alerts++;};
 $('roll-stat').value='INT';$('roll-skill').innerHTML='<option value="Athletics" selected>Athletics</option>';
 $('roll-button').click();
 assert.equal(alerts,1);assert.equal($('history').children.length,0);
 dom.window.close();
});

test('malformed stored state safely falls back to a blank character',()=>{
 const {dom,$}=boot('{not-json');assert.equal($('profile-name').textContent,'AYARLANMADI');assert.equal($('bonus-value').textContent,'0');dom.window.close();
});

test('Akbaba preset loads screenshot stats and skills without losing the previous character',()=>{
 const {dom,$}=boot();
 $('char-name').value='Existing Character';
 $('stat-fields').querySelector('[data-stat="REF"]').value='4';
 $('skill-fields').querySelector('[data-skill="Handgun"]').value='5';
 $('save-character').click();
 $('akbaba-profile').click();
 assert.equal($('profile-name').textContent,'Akbaba');
 assert.equal($('stat-fields').querySelector('[data-stat="INT"]').value,'6');
 assert.equal($('stat-fields').querySelector('[data-stat="REF"]').value,'6');
 assert.equal($('stat-fields').querySelector('[data-stat="DEX"]').value,'7');
 assert.equal($('stat-fields').querySelector('[data-stat="EMP"]').value,'5');
 assert.equal($('skill-fields').querySelector('[data-skill="Persuasion"]').value,'2');
 assert.equal($('skill-fields').querySelector('[data-skill="Athletics"]').value,'2');
 assert.equal($('skill-fields').querySelector('[data-skill="Brawling"]').value,'6');
 assert.equal($('skill-fields').querySelector('[data-skill="Shoulder Arms"]').value,'6');
 assert.equal($('skill-fields').querySelector('[data-skill="First Aid"]').value,'2');
 $('akbaba-profile').click();
 assert.equal($('profile-name').textContent,'Existing Character');
 assert.equal($('stat-fields').querySelector('[data-stat="REF"]').value,'4');
 assert.equal($('skill-fields').querySelector('[data-skill="Handgun"]').value,'5');
 dom.window.close();
});

test('Akbaba preset includes shotgun, rifle and knife and restores prior weapons',()=>{
 const x=boot();
 const {dom,$}=x;
 addWeapon(x,{name:'Old Weapon',dice:2,capacity:8,loaded:8,reserve:0});
 $('akbaba-profile').click();
 const weapons=[...dom.window.document.querySelectorAll('.weapon')];
 assert.equal(weapons.length,3);
 assert.match(weapons[0].textContent,/Shotgun/);
 assert.match(weapons[0].textContent,/7\/7/);
 assert.match(weapons[1].textContent,/Rifle/);
 assert.match(weapons[1].textContent,/65\/65/);
 assert.match(weapons[2].textContent,/Knife/);
 $('akbaba-profile').click();
 assert.equal(dom.window.document.querySelectorAll('.weapon').length,1);
 assert.match(dom.window.document.querySelector('.weapon').textContent,/Old Weapon/);
 dom.window.close();
});

const ALDACI_STATS={INT:6,REF:7,DEX:7,TECH:5,COOL:7,WILL:7,LUCK:6,MOVE:5,BODY:7,EMP:6};
const ALDACI_SKILLS={'Concentration':2,'Perception':6,'Athletics':6,'Resist Torture/Drugs':6,'Stealth':4,'Education':2,'Language':2,'Local Expert':2,'Brawling':6,'Evasion':6,'Autofire':6,'Handgun':6,'Shoulder Arms':6,'Conversation':2,'Human Perception':2,'Interrogation':6,'Persuasion':2,'Wardrobe & Style':2,'First Aid':2,'Paramedic':3};
const statValue=($,s)=>$('stat-fields').querySelector('[data-stat="'+s+'"]').value;
// Seçici yerine dataset ile aranır: bazı jsdom sürümleri "Wardrobe & Style" gibi & içeren değerleri seçiciyle bulamıyor.
const skillValue=($,s)=>[...$('skill-fields').querySelectorAll('[data-skill]')].find(i=>i.dataset.skill===s).value;

test('Aldacı preset loads its stats, skills and weapons and restores the previous character',()=>{
 const x=boot(),{dom,$}=x,doc=dom.window.document;
 $('char-name').value='Existing Character';
 $('stat-fields').querySelector('[data-stat="REF"]').value='4';
 $('skill-fields').querySelector('[data-skill="Handgun"]').value='5';
 $('save-character').click();
 addWeapon(x,{name:'Old Weapon',dice:2,capacity:8,loaded:8,reserve:0});
 $('aldaci-profile').click();
 assert.equal($('profile-name').textContent,'Aldacı');
 assert.equal($('aldaci-profile').textContent,'ÖNCEKİ KARAKTERE DÖN');
 assert.equal($('akbaba-profile').textContent,'AKBABA PROFİLİNİ YÜKLE');
 for(const [s,v] of Object.entries(ALDACI_STATS))assert.equal(statValue($,s),String(v),s);
 for(const [s,v] of Object.entries(ALDACI_SKILLS))assert.equal(skillValue($,s),String(v),s);
 const weapons=[...doc.querySelectorAll('.weapon')];
 assert.equal(weapons.length,2);
 assert.match(weapons[0].textContent,/Assault Rifle/);
 assert.match(weapons[0].textContent,/Rifle · 5d6/);
 assert.match(weapons[0].textContent,/MERMİ 25\/25 · YEDEK 50/);
 assert.match(weapons[1].textContent,/Heavy SMG/);
 assert.match(weapons[1].textContent,/Heavy SMG · 3d6/);
 assert.match(weapons[1].textContent,/MERMİ 40\/40 · YEDEK 40/);
 $('aldaci-profile').click();
 assert.equal($('profile-name').textContent,'Existing Character');
 assert.equal($('aldaci-profile').textContent,'ALDACI PROFİLİNİ YÜKLE');
 assert.equal(statValue($,'REF'),'4');
 assert.equal(skillValue($,'Handgun'),'5');
 assert.equal(doc.querySelectorAll('.weapon').length,1);
 assert.match(doc.querySelector('.weapon').textContent,/Old Weapon/);
 dom.window.close();
});

test('switching from Akbaba to Aldacı keeps the original character as the backup, also after reload',()=>{
 let x=boot();
 x.$('char-name').value='Own Runner';
 x.$('stat-fields').querySelector('[data-stat="COOL"]').value='3';
 x.$('skill-fields').querySelector('[data-skill="Streetwise"]').value='4';
 x.$('save-character').click();
 addWeapon(x,{name:'Own Pistol',dice:2,capacity:12,loaded:5,reserve:24});
 x.$('akbaba-profile').click();
 assert.equal(x.$('profile-name').textContent,'Akbaba');
 x.$('aldaci-profile').click();
 assert.equal(x.$('profile-name').textContent,'Aldacı');
 assert.equal(x.$('akbaba-profile').textContent,'AKBABA PROFİLİNİ YÜKLE');
 assert.equal(x.$('aldaci-profile').textContent,'ÖNCEKİ KARAKTERE DÖN');
 assert.equal(skillValue(x.$,'Melee Weapon'),'0');
 assert.equal(x.w.document.querySelectorAll('.weapon').length,2);
 const stored=x.w.localStorage.getItem('constant-city-red-dice-v1');
 assert.equal(JSON.parse(stored).activeProfile,'aldaci');
 assert.equal(JSON.parse(stored).savedCharacter.name,'Own Runner');
 x.dom.window.close();
 x=boot(stored);
 assert.equal(x.$('profile-name').textContent,'Aldacı');
 assert.equal(x.$('aldaci-profile').textContent,'ÖNCEKİ KARAKTERE DÖN');
 x.$('aldaci-profile').click();
 assert.equal(x.$('profile-name').textContent,'Own Runner');
 assert.equal(statValue(x.$,'COOL'),'3');
 assert.equal(skillValue(x.$,'Streetwise'),'4');
 assert.equal(skillValue(x.$,'Interrogation'),'0');
 const weapons=x.w.document.querySelectorAll('.weapon');
 assert.equal(weapons.length,1);
 assert.match(weapons[0].textContent,/Own Pistol/);
 assert.match(weapons[0].textContent,/MERMİ 5\/12 · YEDEK 24/);
 assert.equal(x.$('akbaba-profile').textContent,'AKBABA PROFİLİNİ YÜKLE');
 assert.equal(x.$('aldaci-profile').textContent,'ALDACI PROFİLİNİ YÜKLE');
 const after=JSON.parse(x.w.localStorage.getItem('constant-city-red-dice-v1'));
 assert.equal(after.activeProfile,null);
 assert.equal(after.savedCharacter,null);
 x.dom.window.close();
});

test('an Akbaba state saved before the profile list still returns to the previous character',()=>{
 const legacy=JSON.stringify({character:{name:'Akbaba',stats:{INT:6,REF:6,DEX:7},skills:{Brawling:6}},savedCharacter:{name:'Legacy Runner',stats:{REF:5},skills:{Handgun:4},weapons:[{name:'Legacy Pistol',type:'Handgun',dice:2,capacity:10,loaded:9,reserve:20}]},weapons:[{name:'Shotgun',type:'Shotgun',dice:5,capacity:7,loaded:7,reserve:0}],bonus:0,history:[]});
 let x=boot(legacy);
 assert.equal(x.$('akbaba-profile').textContent,'ÖNCEKİ KARAKTERE DÖN');
 assert.equal(x.$('aldaci-profile').textContent,'ALDACI PROFİLİNİ YÜKLE');
 x.$('akbaba-profile').click();
 assert.equal(x.$('profile-name').textContent,'Legacy Runner');
 assert.equal(statValue(x.$,'REF'),'5');
 assert.equal(skillValue(x.$,'Handgun'),'4');
 assert.match(x.w.document.querySelector('.weapon').textContent,/Legacy Pistol/);
 x.dom.window.close();
 x=boot(legacy);
 x.$('aldaci-profile').click();
 assert.equal(x.$('profile-name').textContent,'Aldacı');
 x.$('aldaci-profile').click();
 assert.equal(x.$('profile-name').textContent,'Legacy Runner');
 assert.match(x.w.document.querySelector('.weapon').textContent,/Legacy Pistol/);
 x.dom.window.close();
});

test('resetting the app clears the active profile and its button labels',()=>{
 const {dom,$}=boot();
 $('akbaba-profile').click();
 assert.equal($('akbaba-profile').textContent,'ÖNCEKİ KARAKTERE DÖN');
 $('reset-app').click();
 assert.equal($('profile-name').textContent,'AYARLANMADI');
 assert.equal($('akbaba-profile').textContent,'AKBABA PROFİLİNİ YÜKLE');
 assert.equal($('aldaci-profile').textContent,'ALDACI PROFİLİNİ YÜKLE');
 dom.window.close();
});
