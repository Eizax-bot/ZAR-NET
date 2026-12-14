'use strict';
// ZAR//NET'ten ayrıştırılmış zar çekirdeği: crypto.getRandomValues + rejection sampling.
const $=id=>document.getElementById(id);
const STORAGE_KEY='constant-city-red-dice-v1';
const STATS=['INT','REF','DEX','TECH','COOL','WILL','LUCK','MOVE','BODY','EMP'];
const SKILL_NAMES=['Athletics','Brawling','Evasion','Melee Weapon','Handgun','Shoulder Arms','Archery','Autofire','Basic Tech','Concentration','Perception','Stealth'];
const blank=()=>({character:{name:'',stats:Object.fromEntries(STATS.map(s=>[s,0])),skills:{}},weapons:[],bonus:0,history:[]});
let state=blank(),mode='skill',editingWeapon=-1;
try{const saved=JSON.parse(localStorage.getItem(STORAGE_KEY)||'null');if(saved)state={...blank(),...saved};}catch{}
function save(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(state));}catch{}}
function randomDie(sides){const a=new Uint32Array(1),limit=Math.floor(0x100000000/sides)*sides;do{crypto.getRandomValues(a);}while(a[0]>=limit);return a[0]%sides+1;}
function safe(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
const modes={skill:['SKILL CHECK','STAT + SKILL + d10'],attack:['ATTACK ROLL','STAT + SKILL + d10'],initiative:['INITIATIVE','REF + d10'],damage:['DAMAGE ROLL','SİLAH HASAR ZARI']};
function selectOptions(items,selected){return items.map(v=>'<option value="'+safe(v)+'" '+(String(v)===String(selected)?'selected':'')+'>'+safe(v)+'</option>').join('');}
function skillOptions(){const keys=[...new Set([...SKILL_NAMES,...Object.keys(state.character.skills||{})])];return keys;}
function renderFields(){
 $('mode-title').textContent=modes[mode][0];$('mode-hint').textContent=modes[mode][1];
 const stats=state.character.stats||{};
 if(mode==='skill')$('roll-fields').innerHTML='<label>STAT<select id="roll-stat">'+selectOptions(STATS,'INT')+'</select></label><label>SKILL<select id="roll-skill">'+selectOptions(skillOptions(),'')+'</select></label>';
 else if(mode==='attack')$('roll-fields').innerHTML='<label>SALDIRI TÜRÜ<select id="attack-kind"><option value="ranged">MENZİLLİ</option><option value="melee">YAKIN DÖVÜŞ</option></select></label><label>STAT<select id="roll-stat">'+selectOptions(STATS,'REF')+'</select></label><label>SKILL<select id="roll-skill">'+selectOptions(skillOptions(),'')+'</select></label>';
 else if(mode==='initiative')$('roll-fields').innerHTML='<div class="fixed-stat"><span>REF</span><strong>'+Number(stats.REF||0)+'</strong></div>';
 else $('roll-fields').innerHTML='<label>SİLAH<select id="roll-weapon">'+selectOptions(state.weapons.map((w,i)=>i+'|'+w.name),state.weapons.length?'0|'+state.weapons[0].name:'')+'</select></label>';
 $('bonus-value').textContent=(state.bonus>0?'+':'')+state.bonus;
 const bonusReset=$('bonus-reset');bonusReset.disabled=state.bonus===0;
}
function statValue(){const el=$('roll-stat');return el?Number(state.character.stats?.[el.value]||0):0;}
function skillValue(){const el=$('roll-skill');return el?Number(state.character.skills?.[el.value]||0):0;}
function selectedWeapon(){const el=$('roll-weapon');if(!el||!el.value)return null;return state.weapons[Number(el.value.split('|')[0])]||null;}
function renderCharacter(){
 $('profile-name').textContent=state.character.name||'AYARLANMADI';$('char-name').value=state.character.name||'';
 $('stat-fields').innerHTML=STATS.map(s=>'<label>'+s+'<input type="number" min="0" max="99" data-stat="'+s+'" value="'+Number(state.character.stats?.[s]||0)+'"></label>').join('');
 $('skill-fields').innerHTML=skillOptions().map(s=>'<label>'+safe(s)+'<input type="number" min="0" max="99" data-skill="'+safe(s)+'" value="'+Number(state.character.skills?.[s]||0)+'"></label>').join('');
}
function renderWeapons(){
 $('weapon-list').innerHTML=state.weapons.length?state.weapons.map((w,i)=>'<article class="weapon"><div><b>'+safe(w.name)+'</b><small>'+safe(w.type||'SİLAH')+' · '+w.dice+'d6</small><small>MERMİ '+w.loaded+'/'+w.capacity+' · YEDEK '+w.reserve+'</small></div><div class="weapon-actions"><button data-action="damage" data-index="'+i+'">HASAR AT</button><button data-action="fire" data-index="'+i+'">MERMİ HARCA −1</button><button data-action="reload" data-index="'+i+'">DOLDUR</button><button data-action="edit" data-index="'+i+'">DÜZENLE</button><button data-action="delete" data-index="'+i+'">×</button></div></article>').join(''):'<p class="muted">Henüz silah eklenmedi.</p>';
}
function renderHistory(){
 $('history-empty').hidden=state.history.length>0;
 $('history').innerHTML=state.history.slice(0,10).map(h=>'<li><span>'+safe(h.label)+'</span><b>'+h.total+'</b><small>'+safe(h.detail)+'</small></li>').join('');
}
function setMode(next){mode=next;document.querySelectorAll('.mode').forEach(b=>b.classList.toggle('active',b.dataset.mode===mode));renderFields();}
function roll(){
 let base=0,label=modes[mode][0],notation='1d10',dice=[],detail='';
 if(mode==='skill'||mode==='attack'){
  base=statValue()+skillValue();const stat=$('roll-stat')?.value||'—',skill=$('roll-skill')?.value||'Skill seçilmedi';label=(mode==='attack'?'Attack':'Skill Check')+' · '+skill;dice=[randomDie(10)];notation='1d10';detail=stat+' '+(base)+' + '+skill+' '+skillValue()+' + d10 '+dice[0];
 }else if(mode==='initiative'){base=Number(state.character.stats?.REF||0);dice=[randomDie(10)];label='Initiative · REF';notation='1d10';detail='REF '+base+' + d10 '+dice[0];}
 else {const w=selectedWeapon();if(!w){alert('Önce silah envanterine bir silah ekle.');return;}base=0;dice=Array.from({length:Math.max(1,Math.min(20,Number(w.dice)||1))},()=>randomDie(6));notation=w.dice+'d6';label='Damage · '+w.name;detail=notation+' → ['+dice.join(', ')+']';}
 const total=base+dice.reduce((a,b)=>a+b,0)+state.bonus;
 if(mode!=='damage')detail+=' + BONUS '+(state.bonus>=0?'+':'')+state.bonus+' = '+total;else detail+=' + BONUS '+(state.bonus>=0?'+':'')+state.bonus+' = '+total;
 $('total').textContent=total;$('dice-results').innerHTML=dice.map((v,i)=>'<span class="die">'+v+'</span>').join('');$('breakdown').textContent=detail;
 state.history.unshift({label,total,detail,time:Date.now(),dice,mode});state.history=state.history.slice(0,10);save();renderHistory();
}
document.querySelectorAll('.mode').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.mode)));
document.querySelectorAll('[data-bonus]').forEach(b=>b.addEventListener('click',()=>{state.bonus=Math.max(-99,Math.min(99,state.bonus+Number(b.dataset.bonus)));save();renderFields();}));
$('bonus-reset').addEventListener('click',()=>{state.bonus=0;save();renderFields();});
$('roll-button').addEventListener('click',roll);
document.querySelectorAll('.nav').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.nav').forEach(x=>x.classList.toggle('active',x===b));document.querySelectorAll('.view').forEach(x=>x.classList.toggle('active',x.id===b.dataset.view+'-view'));}));
$('profile-open').addEventListener('click',()=>document.querySelector('[data-view="character"]').click());
$('save-character').addEventListener('click',()=>{state.character.name=$('char-name').value.trim();document.querySelectorAll('[data-stat]').forEach(i=>state.character.stats[i.dataset.stat]=Number(i.value)||0);document.querySelectorAll('[data-skill]').forEach(i=>state.character.skills[i.dataset.skill]=Number(i.value)||0);save();renderCharacter();renderFields();});
function openEditor(i=-1){editingWeapon=i;const w=i>=0?state.weapons[i]:{name:'',dice:1,capacity:10,loaded:10,reserve:20,type:''};$('weapon-editor').classList.remove('hidden');$('weapon-name').value=w.name;$('weapon-dice').value=w.dice;$('weapon-cap').value=w.capacity;$('weapon-loaded').value=w.loaded;$('weapon-reserve').value=w.reserve;$('weapon-type').value=w.type||'';}
$('add-weapon').addEventListener('click',()=>openEditor());
$('cancel-weapon').addEventListener('click',()=>$('weapon-editor').classList.add('hidden'));
$('save-weapon').addEventListener('click',()=>{const w={name:$('weapon-name').value.trim(),dice:Math.max(1,Number($('weapon-dice').value)||1),capacity:Math.max(0,Number($('weapon-cap').value)||0),loaded:Math.max(0,Number($('weapon-loaded').value)||0),reserve:Math.max(0,Number($('weapon-reserve').value)||0),type:$('weapon-type').value.trim()};if(!w.name){alert('Silah adı gerekli.');return;}w.loaded=Math.min(w.loaded,w.capacity);if(editingWeapon<0)state.weapons.push(w);else state.weapons[editingWeapon]=w;save();renderWeapons();renderFields();$('weapon-editor').classList.add('hidden');});
$('weapon-list').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const i=Number(b.dataset.index),w=state.weapons[i];if(!w)return;switch(b.dataset.action){case'fire':if(w.loaded>0){w.loaded--;save();renderWeapons();}else alert('Şarjör boş.');break;case'damage':setMode('damage');document.querySelector('[data-view="dice"]').click();renderFields();$('roll-weapon').value=i+'|'+w.name;break;case'reload':{const n=Math.min(w.capacity-w.loaded,w.reserve);w.loaded+=n;w.reserve-=n;save();renderWeapons();break;}case'edit':openEditor(i);break;case'delete':if(confirm(w.name+' silinsin mi?')){state.weapons.splice(i,1);save();renderWeapons();renderFields();}break;}});
$('clear-history').addEventListener('click',()=>{state.history=[];save();renderHistory();});
$('reset-app').addEventListener('click',()=>{if(confirm('Bu modülün karakter, silah ve zar geçmişi verileri silinsin mi?')){localStorage.removeItem(STORAGE_KEY);state=blank();renderAll();}});
function renderAll(){renderCharacter();renderWeapons();renderFields();renderHistory();}
renderAll();

if('serviceWorker' in navigator && location.protocol!=='file:'){addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));}
