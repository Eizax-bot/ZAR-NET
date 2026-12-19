'use strict';
// ZAR//NET zar çekirdeği: orijinal rnd() rejection-sampling algoritması doğrudan taşındı.
const $=id=>document.getElementById(id);
function rnd(n){const a=new Uint32Array(1),lim=Math.floor(0x100000000/n)*n;do crypto.getRandomValues(a);while(a[0]>=lim);return(a[0]%n)+1;}
const STORAGE_KEY='constant-city-red-dice-v1';
const STATS=['INT','REF','DEX','TECH','COOL','WILL','LUCK','MOVE','BODY','EMP'];
const SKILL_NAMES=['Accounting','Acting','Air Vehicle Tech','Animal Handling','Archery','Athletics','Autofire','Basic Tech','Brawling','Bribery','Bureaucracy','Business','Composition','Conceal/Reveal Object','Concentration','Conversation','Contortionist','Criminology','Cryptography','Cybertech','Dance','Deduction','Demolitions','Drive Land Vehicle','Education','Electronics/Security Tech','Endurance','Evasion','First Aid','Forgery','Gamble','Handgun','Heavy Weapons','Human Perception','Interrogation','Language','Land Vehicle Tech','Library Search','Lip Reading','Local Expert','Martial Arts','Melee Weapon','Paint/Draw/Sculpt','Paramedic','Perception','Persuasion','Personal Grooming','Photography/Film','Pick Lock','Pick Pocket','Pilot Air Vehicle','Pilot Sea Vehicle','Play Instrument','Resist Torture/Drugs','Riding','Science','Sea Vehicle Tech','Shoulder Arms','Stealth','Streetwise','Tactics','Tracking','Trading','Wardrobe & Style','Weaponstech','Wilderness Survival'];
// Corebook pp. 82–84: each Skill is paired with its printed STAT.
const SKILL_STATS={
 'Accounting':'INT','Animal Handling':'INT','Bureaucracy':'INT','Business':'INT','Composition':'INT','Criminology':'INT','Cryptography':'INT','Deduction':'INT','Education':'INT','Gamble':'INT','Language':'INT','Library Search':'INT','Local Expert':'INT','Science':'INT','Tactics':'INT','Wilderness Survival':'INT','Conceal/Reveal Object':'INT','Lip Reading':'INT','Perception':'INT','Tracking':'INT',
 'Athletics':'DEX','Contortionist':'DEX','Dance':'DEX','Brawling':'DEX','Evasion':'DEX','Martial Arts':'DEX','Melee Weapon':'DEX','Stealth':'DEX',
 'Concentration':'WILL','Endurance':'WILL','Resist Torture/Drugs':'WILL',
 'Drive Land Vehicle':'REF','Pilot Air Vehicle':'REF','Pilot Sea Vehicle':'REF','Riding':'REF','Archery':'REF','Autofire':'REF','Handgun':'REF','Heavy Weapons':'REF','Shoulder Arms':'REF',
 'Acting':'COOL','Wardrobe & Style':'COOL','Bribery':'COOL','Interrogation':'COOL','Persuasion':'COOL','Personal Grooming':'COOL','Streetwise':'COOL','Trading':'COOL',
 'Play Instrument':'TECH','Air Vehicle Tech':'TECH','Basic Tech':'TECH','Cybertech':'TECH','Demolitions':'TECH','Electronics/Security Tech':'TECH','First Aid':'TECH','Forgery':'TECH','Land Vehicle Tech':'TECH','Paint/Draw/Sculpt':'TECH','Paramedic':'TECH','Pick Pocket':'TECH','Sea Vehicle Tech':'TECH','Weaponstech':'TECH','Photography/Film':'TECH','Pick Lock':'TECH',
 'Conversation':'EMP','Human Perception':'EMP'
};
const skillOptionsForStat=stat=>SKILL_NAMES.filter(name=>SKILL_STATS[name]===stat).sort((a,b)=>a.localeCompare(b));
const RANGED=['Archery','Autofire','Handgun','Heavy Weapons','Shoulder Arms'];
const MELEE=['Melee Weapon','Brawling','Martial Arts'];
// Hazır karakter profilleri. Yeni profil bu listeye bir satır; Karakter sekmesindeki düğmesi kendiliğinden çıkar.
const PROFILES=[
 {id:'akbaba',name:'Akbaba',stats:{"INT":6,"REF":6,"DEX":7,"TECH":7,"COOL":5,"WILL":3,"LUCK":7,"MOVE":7,"BODY":7,"EMP":5},skills:{"Persuasion":2,"Athletics":2,"Brawling":6,"Evasion":6,"Melee Weapon":6,"Stealth":2,"Conversation":2,"Human Perception":2,"Education":2,"Language":6,"Local Expert":2,"Perception":2,"Science":2,"Shoulder Arms":6,"Basic Tech":6,"Cybertech":6,"Electronics/Security Tech":6,"First Aid":2,"Paramedic":4,"Weaponstech":6,"Concentration":2},weapons:[{name:'Shotgun',type:'Shotgun',dice:5,capacity:7,loaded:7,reserve:0},{name:'Rifle',type:'Rifle',dice:5,capacity:65,loaded:65,reserve:0},{name:'Knife',type:'Melee',dice:1,capacity:0,loaded:0,reserve:0}]},
 {id:'aldaci',name:'Aldacı',stats:{"INT":6,"REF":7,"DEX":7,"TECH":5,"COOL":7,"WILL":7,"LUCK":6,"MOVE":5,"BODY":7,"EMP":6},skills:{"Concentration":2,"Perception":6,"Athletics":6,"Resist Torture/Drugs":6,"Stealth":4,"Education":2,"Language":2,"Local Expert":2,"Brawling":6,"Evasion":6,"Autofire":6,"Handgun":6,"Shoulder Arms":6,"Conversation":2,"Human Perception":2,"Interrogation":6,"Persuasion":2,"Wardrobe & Style":2,"First Aid":2,"Paramedic":3},weapons:[{name:'Assault Rifle',type:'Rifle',dice:5,capacity:25,loaded:25,reserve:50},{name:'Heavy SMG',type:'Heavy SMG',dice:3,capacity:40,loaded:40,reserve:40}]}
];
const blank=()=>({character:{name:'',stats:Object.fromEntries(STATS.map(s=>[s,0])),skills:{}},savedCharacter:null,activeProfile:null,weapons:[],bonus:0,history:[]});
function number(v,min=0,max=99){const n=Number(v);return Number.isFinite(n)?Math.max(min,Math.min(max,Math.trunc(n))):min;}
function normalize(raw){
 const d=blank();if(!raw||typeof raw!=='object'||Array.isArray(raw))return d;
 const c=raw.character&&typeof raw.character==='object'?raw.character:{};
 d.character.name=typeof c.name==='string'?c.name.slice(0,60):'';
 const saved=raw.savedCharacter&&typeof raw.savedCharacter==='object'?raw.savedCharacter:null;
 if(saved){d.savedCharacter={name:typeof saved.name==='string'?saved.name.slice(0,60):'',stats:Object.fromEntries(STATS.map(s=>[s,number(saved.stats?.[s])])),skills:{},weapons:Array.isArray(saved.weapons)?saved.weapons:[]};if(saved.skills&&typeof saved.skills==='object')for(const [k,v] of Object.entries(saved.skills))d.savedCharacter.skills[k.slice(0,60)]=number(v);}
 // Eski kayıtlarda activeProfile yok; o sürümde yedek yalnızca Akbaba yüklenince oluşuyordu.
 if(d.savedCharacter)d.activeProfile=PROFILES.some(p=>p.id===raw.activeProfile)?raw.activeProfile:'akbaba';
 for(const s of STATS)d.character.stats[s]=number(c.stats?.[s]);
 if(c.skills&&typeof c.skills==='object'&&!Array.isArray(c.skills))for(const [k,v] of Object.entries(c.skills)){if(k.trim())d.character.skills[k.slice(0,60)]=number(v);}
 if(Array.isArray(raw.weapons))d.weapons=raw.weapons.slice(0,50).filter(w=>w&&typeof w==='object'&&typeof w.name==='string').map(w=>{const capacity=number(w.capacity,0,999);return{name:w.name.slice(0,60),type:typeof w.type==='string'?w.type.slice(0,40):'',dice:number(w.dice,1,20),capacity,loaded:Math.min(capacity,number(w.loaded,0,999)),reserve:number(w.reserve,0,9999),ammoOnly:w.ammoOnly===true};});
 d.bonus=number(raw.bonus,-99,99);
 if(Array.isArray(raw.history))d.history=raw.history.slice(0,10).filter(h=>h&&typeof h.label==='string'&&Number.isFinite(Number(h.total))).map(h=>({label:h.label.slice(0,100),total:number(h.total,-9999,99999),detail:typeof h.detail==='string'?h.detail.slice(0,500):'',time:number(h.time,0,Number.MAX_SAFE_INTEGER),dice:Array.isArray(h.dice)?h.dice.slice(0,30).map(x=>number(x,1,100)):[],mode:String(h.mode||'').slice(0,20)}));
 return d;
}
let state=blank(),mode='skill',editingWeapon=-1;
try{state=normalize(JSON.parse(localStorage.getItem(STORAGE_KEY)||'null'));}catch{state=blank();}
function save(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(state));}catch(e){console.warn('Local storage unavailable',e);}}
function safe(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
const modes={skill:['SKILL CHECK','STAT + SKILL + d10'],attack:['ATTACK ROLL','STAT + SKILL + d10'],initiative:['INITIATIVE','REF + d10'],damage:['DAMAGE ROLL','SİLAH HASAR ZARI']};
function skillOptions(){return [...new Set([...SKILL_NAMES,...Object.keys(state.character.skills||{})])].sort((a,b)=>a.localeCompare(b));}
function selectOptions(items,selected){return items.map(v=>'<option value="'+safe(v)+'" '+(String(v)===String(selected)?'selected':'')+'>'+safe(v)+'</option>').join('');}
function selectedWeapon(){const el=$('roll-weapon')||$('attack-weapon');if(!el||el.value==='')return null;const i=Number(String(el.value).split('|')[0]);return Number.isInteger(i)?state.weapons[i]||null:null;}
function renderFields(){
 $('mode-title').textContent=modes[mode][0];$('mode-hint').textContent=modes[mode][1];
 const stats=state.character.stats||{};
 if(mode==='skill')$('roll-fields').innerHTML='<label>STAT<select id="roll-stat">'+selectOptions(STATS,'INT')+'</select></label><label>SKILL<select id="roll-skill">'+selectOptions(skillOptionsForStat("INT"),skillOptionsForStat("INT")[0])+'</select></label>';
 else if(mode==='attack')$('roll-fields').innerHTML='<label>SALDIRI TÜRÜ<select id="attack-kind"><option value="ranged">MENZİLLİ</option><option value="melee">YAKIN DÖVÜŞ</option></select></label><div class="fixed-stat"><span id="attack-stat-label">REF</span><strong id="attack-stat-value">'+number(stats.REF)+'</strong></div><label>SKILL<select id="roll-skill">'+selectOptions(RANGED,'Handgun')+'</select></label><label>SİLAH / MERMİ<select id="attack-weapon"><option value="">MÜHİMMAT TAKİBİ YOK</option>'+selectOptions(state.weapons.map((w,i)=>({w,i})).filter(x=>!x.w.ammoOnly).map(x=>String(x.i)+'|'+x.w.name),'')+'</select></label>';
 else if(mode==='initiative')$('roll-fields').innerHTML='<div class="fixed-stat"><span>REF</span><strong>'+number(stats.REF)+'</strong></div>';
 else $('roll-fields').innerHTML='<label>SİLAH<select id="roll-weapon">'+selectOptions(state.weapons.map((w,i)=>String(i)+'|'+w.name),state.weapons.length?'0':'')+'</select></label>';
 $('bonus-value').textContent=(state.bonus>0?'+':'')+state.bonus;
 $('bonus-reset').disabled=state.bonus===0;
}
function statValue(){const el=$('roll-stat');if(el)return number(state.character.stats?.[el.value]);if(mode==='attack')return number(state.character.stats?.[$('attack-kind')?.value==='melee'?'DEX':'REF']);return 0;}
function skillValue(){return number(state.character.skills?.[$('roll-skill')?.value]);}
function renderCharacter(){
 $('profile-name').textContent=state.character.name||'AYARLANMADI';$('char-name').value=state.character.name||'';
 $('stat-fields').innerHTML=STATS.map(s=>'<label>'+s+'<input type="number" min="0" max="99" step="1" data-stat="'+s+'" value="'+number(state.character.stats?.[s])+'"></label>').join('');
 $('skill-fields').innerHTML=skillOptions().map(s=>'<label>'+safe(s)+'<input type="number" min="0" max="99" step="1" data-skill="'+safe(s)+'" value="'+number(state.character.skills?.[s])+'"></label>').join('');
}
function renderProfiles(){
 $('profile-buttons').innerHTML=PROFILES.map(p=>'<button id="'+p.id+'-profile" class="quiet" data-profile="'+p.id+'">'+(state.activeProfile===p.id?'ÖNCEKİ KARAKTERE DÖN':safe(p.name.toLocaleUpperCase('tr'))+' PROFİLİNİ YÜKLE')+'</button>').join('');
}
function renderWeapons(){
 $('weapon-list').innerHTML=state.weapons.length?state.weapons.map((w,i)=>'<article class="weapon"><div><b>'+safe(w.name)+'</b><small>'+safe(w.type||'SİLAH')+(w.ammoOnly?' · MÜHİMMAT':' · '+w.dice+'d6')+'</small><small>'+(w.ammoOnly?'YEDEK MÜHİMMAT '+w.reserve:'MERMİ '+w.loaded+'/'+w.capacity+' · YEDEK '+w.reserve)+'</small></div><div class="weapon-actions">'+(w.ammoOnly?'<button data-action="edit" data-index="'+i+'">DÜZENLE</button><button data-action="delete" data-index="'+i+'">×</button>':'<button data-action="damage" data-index="'+i+'">HASAR AT</button><button data-action="fire" data-index="'+i+'">MERMİ HARCA −1</button><button data-action="reload" data-index="'+i+'">DOLDUR</button><button data-action="edit" data-index="'+i+'">DÜZENLE</button><button data-action="delete" data-index="'+i+'">×</button>')+'</div></article>').join(''):'<p class="muted">Henüz silah eklenmedi.</p>';
}
function renderHistory(){
 $('history-empty').hidden=state.history.length>0;
 $('history').innerHTML=state.history.slice(0,10).map(h=>'<li><span>'+safe(h.label)+'</span><b>'+h.total+'</b><small>'+safe(h.detail)+'</small></li>').join('');
}
function setMode(next){mode=next;document.querySelectorAll('.mode').forEach(b=>b.classList.toggle('active',b.dataset.mode===mode));renderFields();}
function roll(){
 let base=0,label=modes[mode][0],notation='1d10',dice=[],detail='',weapon=null;
 if(mode==='skill'||mode==='attack'){
  if(mode==='attack'){
   const kind=$('attack-kind')?.value||'ranged',skill=$('roll-skill')?.value||'';
   const allowed=kind==='melee'?MELEE:RANGED;
   if(!allowed.includes(skill)){alert('Seçilen saldırı türü için uygun skill seç.');return;}
   base=statValue()+skillValue();label='Attack · '+skill;detail=(kind==='melee'?'DEX':'REF')+' '+statValue()+' + '+skill+' '+skillValue();
   weapon=selectedWeapon();
   if(kind==='ranged'&&weapon&&weapon.loaded<1){alert('Seçili silahın şarjörü boş.');return;}
  }else{const stat=$('roll-stat')?.value||'INT',skill=$('roll-skill')?.value||'';if(SKILL_STATS[skill]!==stat){alert('Seçilen STAT için uygun bir skill seç.');return;}base=statValue()+skillValue();label='Skill Check · '+skill;detail=stat+' '+statValue()+' + '+skill+' '+skillValue();}
  dice=[rnd(10)];notation='1d10';detail+=' + d10 '+dice[0];
 }else if(mode==='initiative'){base=number(state.character.stats?.REF);dice=[rnd(10)];notation='1d10';detail='REF '+base+' + d10 '+dice[0];}
 else{weapon=selectedWeapon();if(!weapon){alert('Önce silah envanterine bir silah ekle.');return;}const count=number(weapon.dice,1,20);dice=Array.from({length:count},()=>rnd(6));notation=count+'d6';label='Damage · '+weapon.name;detail=notation+' → ['+dice.join(', ')+']';}
 const total=base+dice.reduce((a,b)=>a+b,0)+state.bonus;
 detail+=' + BONUS '+(state.bonus>=0?'+':'')+state.bonus+' = '+total;
 if(mode==='attack'&&$('attack-kind')?.value==='ranged'&&weapon){weapon.loaded--;save();renderWeapons();}
 $('total').textContent=total;$('roll-notation').textContent=notation;$('dice-results').innerHTML=dice.map(v=>'<span class="die">'+v+'</span>').join('');$('breakdown').textContent=detail;
 state.history.unshift({label,total,detail,time:Date.now(),dice,mode});state.history=state.history.slice(0,10);save();renderHistory();
}
document.querySelectorAll('.mode').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.mode)));
$('roll-fields').addEventListener('change',e=>{
 if(e.target.id==='roll-stat'){
  const skills=skillOptionsForStat(e.target.value);
  $('roll-skill').innerHTML=selectOptions(skills,skills[0]||'');
 }
 if(e.target.id==='attack-kind'){
  const melee=e.target.value==='melee',stats=state.character.stats||{};
  $('attack-stat-label').textContent=melee?'DEX':'REF';$('attack-stat-value').textContent=number(stats[melee?'DEX':'REF']);
  const skills=melee?MELEE:RANGED,previous=$('roll-skill').value;
  $('roll-skill').innerHTML=selectOptions(skills,skills.includes(previous)?previous:skills[0]);
  $('attack-weapon').disabled=melee;
 }
});
document.querySelectorAll('[data-bonus]').forEach(b=>b.addEventListener('click',()=>{state.bonus=number(state.bonus+Number(b.dataset.bonus),-99,99);save();renderFields();}));
$('bonus-reset').addEventListener('click',()=>{state.bonus=0;save();renderFields();});
$('roll-button').addEventListener('click',roll);
document.querySelectorAll('.nav').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.nav').forEach(x=>x.classList.toggle('active',x===b));document.querySelectorAll('.view').forEach(x=>x.classList.toggle('active',x.id===b.dataset.view+'-view'));}));
$('profile-open').addEventListener('click',()=>document.querySelector('[data-view="character"]').click());
$('save-character').addEventListener('click',()=>{state.character.name=$('char-name').value.trim().slice(0,60);document.querySelectorAll('[data-stat]').forEach(i=>state.character.stats[i.dataset.stat]=number(i.value));document.querySelectorAll('[data-skill]').forEach(i=>state.character.skills[i.dataset.skill]=number(i.value));save();renderAll();});
// Kullanıcının kendi karakteri yalnızca hiçbir profil açık değilken yedeklenir; profilden profile geçmek yedeğe dokunmaz.
function loadProfile(id){
 const p=PROFILES.find(x=>x.id===id);if(!p)return;
 if(state.activeProfile===id){
  const s=state.savedCharacter||blank().character;
  state.character={name:s.name,stats:{...s.stats},skills:{...s.skills}};state.weapons=(s.weapons||[]).map(w=>({...w}));state.savedCharacter=null;state.activeProfile=null;
  $('profile-note').textContent='Önceki karakterin geri yüklendi.';
 }else{
  if(!state.activeProfile)state.savedCharacter={name:state.character.name,stats:{...state.character.stats},skills:{...state.character.skills},weapons:state.weapons.map(w=>({...w}))};
  state.character={name:p.name,stats:{...p.stats},skills:{...p.skills}};state.weapons=p.weapons.map(w=>({...w}));state.activeProfile=id;
  $('profile-note').textContent=p.name+' yüklendi. Önceki karakterin yedekte.';
 }
 save();renderAll();
}
$('profile-buttons').addEventListener('click',e=>{const b=e.target.closest('[data-profile]');if(b)loadProfile(b.dataset.profile);});

function openEditor(i=-1){editingWeapon=i;const w=i>=0?state.weapons[i]:{name:'',dice:1,capacity:10,loaded:10,reserve:20,type:''};$('weapon-editor').classList.remove('hidden');$('weapon-name').value=w.name;$('weapon-dice').value=w.dice;$('weapon-cap').value=w.capacity;$('weapon-loaded').value=w.loaded;$('weapon-reserve').value=w.reserve;$('weapon-type').value=w.type||'';}
$('add-weapon').addEventListener('click',()=>openEditor());
$('cancel-weapon').addEventListener('click',()=>$('weapon-editor').classList.add('hidden'));
$('save-weapon').addEventListener('click',()=>{const capacity=number($('weapon-cap').value,0,999),w={name:$('weapon-name').value.trim().slice(0,60),dice:number($('weapon-dice').value,1,20),capacity,loaded:Math.min(capacity,number($('weapon-loaded').value,0,999)),reserve:number($('weapon-reserve').value,0,9999),type:$('weapon-type').value.trim().slice(0,40)};if(!w.name){alert('Silah adı gerekli.');return;}if(editingWeapon<0)state.weapons.push(w);else state.weapons[editingWeapon]=w;save();renderWeapons();renderFields();$('weapon-editor').classList.add('hidden');});
$('weapon-list').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const i=Number(b.dataset.index),w=state.weapons[i];if(!w)return;switch(b.dataset.action){case'fire':if(w.loaded>0){w.loaded--;save();renderWeapons();}else alert('Şarjör boş.');break;case'damage':setMode('damage');document.querySelector('[data-view="dice"]').click();$('roll-weapon').value=String(i);break;case'reload':{const n=Math.min(w.capacity-w.loaded,w.reserve);w.loaded+=n;w.reserve-=n;save();renderWeapons();break;}case'edit':openEditor(i);break;case'delete':if(confirm(w.name+' silinsin mi?')){state.weapons.splice(i,1);save();renderWeapons();renderFields();}break;}});
$('clear-history').addEventListener('click',()=>{state.history=[];save();renderHistory();});
$('reset-app').addEventListener('click',()=>{if(confirm('Bu modülün karakter, silah ve zar geçmişi verileri silinsin mi?')){localStorage.removeItem(STORAGE_KEY);state=blank();renderAll();}});
function renderAll(){renderCharacter();renderProfiles();renderWeapons();renderFields();renderHistory();}
renderAll();
if('serviceWorker'in navigator&&location.protocol!=='file:'){addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));}
