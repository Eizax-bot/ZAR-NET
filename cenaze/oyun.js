'use strict';
/* Constant City: Cenaze İşi — seçmeli hikâye oyunu */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function d10() {
  const a = new Uint32Array(1), lim = Math.floor(0x100000000 / 10) * 10;
  do crypto.getRandomValues(a); while (a[0] >= lim);
  return (a[0] % 10) + 1;
}
const vibrate = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- VERİ ---------- */
const KIND = {
  dovus:   { ad: 'DÖVÜŞ',   ikon: '✊' },
  konusma: { ad: 'KONUŞMA', ikon: '☊' },
  teknik:  { ad: 'TEKNİK',  ikon: '⌁' },
};
const YETENEK_HAK = 2;   // oyun başına özel yetenek hakkı
const INTEL = 2;          // BİLGİ bonusu, bir sonraki atışa
const UZMAN = 3;          // karakterin iyi olduğu işte bonus

const CHARS = {
  aldaci: { ad: 'Aldacı', rol: 'SOLO', uzman: 'dovus', hp: 50, eb: 100, glyph: 'A',
    yetenek: { ad: 'IŞIKLAR GİTTİ', kisa: 'Zara +5, başarısız olsan da hasar yok.',
      uzun: 'İkitelli\'deki bodrumdaki gibi: elektriği kes, sis ve flaş at, karanlıktan namlu ışıklarına ateş et. Bu atışa <b>+5</b>; başarısız olsan bile <b>can kaybetmezsin</b>.' },
    desc: 'Koruma. Yalnız kurt; insanlardan pek hoşlanmaz, az konuşur. Adını Erlik\'in ölüm habercisinden alır. Siyah zırh, koyu gözlük, krom sol kol.' },
  mehmet: { ad: 'Mehmet', rol: 'ROCKERBOY', uzman: 'konusma', hp: 40, eb: 150, glyph: 'M',
    yetenek: { ad: 'KONSEEEER!', kisa: 'Coşturucu çek: iki zar at, iyisini al. Bedeli 3 can.',
      uzun: 'İnhaler\'dan derin bir nefes, sonra bağır: "KONSEEEER!" Bu atışta <b>iki zar atılır, iyisi sayılır</b>. Coşturucunun bedeli <b>3 can</b>.', bedel: 3 },
    desc: 'Ateşböcekleri\'nin solisti. Kısık sesi ve karizmasıyla kalabalığı avucunda tutar. Cebinde hep coşturucu inhaler\'ı.' },
  akbaba: { ad: 'Akbaba', rol: 'TECH', uzman: 'teknik', hp: 40, eb: 100, glyph: 'K',
    yetenek: { ad: 'NİŞAN', kisa: 'Zarı seçmeden önce gör, ona göre seç.',
      uzun: 'Harabe duvarın arkasına sin, metal kolla tüfeği sabitle, bekle. <b>Zar önceden atılır ve görünür</b>; sonra hangi seçeneği kullanacağına karar verirsin.' },
    desc: 'Tozlu zeytin yeşili atkısı ve metal sol koluyla nomad sanılır ama asıl işi elektronik: kilit, kamera, dron. Hiç konuşmaz, her şeyi işaret diliyle anlatır.' },
};

const SCENES = [
  { yer: 'MELDA\'NIN BARI · KONSERDEN SONRA · 23:40', baslik: 'Fixer Fil',
    metin: [
      'Konser bitti, bar paramparça. Dev ekran hâlâ parazitli, yerde cam kırıkları ve bir baygın hayran. Melda kırılan her bardağı tek tek sayıyor.',
      'Kapı açılıyor ve <b>Fixer Fil</b> içeri giriyor: uzun boylu, iri yapılı, kocaman gözlüklü, kıvırcık gri saçlı, bıyıklı. Eski bir resmi takımın üstünde uzun kahverengi palto. Yürüyüşünden emekli asker olduğu belli. Bir sandalye çekip oturuyor.',
      '<span class="quote">"Bir cenaze işi var. <em>Hanako Takata</em>\'nın cesedi yarın sabah Yedikule Krematoryumu\'nda yakılacak. Yakılmadan bana getireceksin: <b>2000 eb</b>. Neden diye sorma."</span>',
      'Avans yok, plan yok. Fil gözlüklerinin üstünden seni süzüyor.',
    ],
    secenek: [
      { tur: 'dovus', dc: 8, txt: 'Fil\'e masada bilek güreşi teklif et. Kazanırsan avans.',
        ok: { metin: 'Yaşlı askerin kolu taş gibi ama sonunda masaya iniyor. Fil ilk kez gülümsüyor: "Fena değil. Avans." Bir kredi çipi kayıyor önüne.', eb: 300 },
        no: { metin: 'Fil bileğini bir hamlede masaya yapıştırdı, bileğin çıktı. "Avans yok, evlat. İşi yaparsan konuşuruz."', hp: -6 } },
      { tur: 'konusma', dc: 7, txt: 'Fil\'le pazarlık et: hem avans hem de krematoryumun güvenlik planını iste.',
        ok: { metin: '"Ağzın laf yapıyor." Fil 200 eb ve krematoryumun nöbet çizelgesini gönderiyor.', eb: 200, intel: true },
        no: { metin: 'Fil esniyor. "Pazarlık bitti." Kalkarken Melda kırılan bardakların hesabını senin önüne bırakıyor.', eb: -50 } },
      { tur: 'teknik', dc: 7, txt: 'Fil paltosunu asarken cebindeki datapad\'e kablosuz sız.',
        ok: { metin: 'İçeride cenazenin dosyası var: krematoryumun planı ve kamera yerleşimi. Fil hiçbir şey fark etmedi.', intel: true },
        no: { metin: 'Datapad\'in ICE\'ı seni sinir uçlarından çarptı, burnun kanıyor. Fil başını bile çevirmiyor: "Merak iyi değil, evlat."', hp: -5 } },
    ] },

  { yer: 'OTOYOL 9 ALTGEÇİDİ · 03:15', baslik: 'Kemik Kuzgunları',
    metin: [
      'Krematoryuma giden tek yol altgeçitten geçiyor. Yanan varillerin arasında yarım düzine <b>Kemik Kuzgunu</b>: kafatası maskeler, zincirler, kendi yaptıkları dronlar.',
      '<span class="quote">"Geçiş ücreti iki yüz, güzelim. Yoksa seni de gömeriz."</span>',
    ],
    secenek: [
      { tur: 'dovus', dc: 8, txt: 'Liderin üstüne yürü, barikatı zorla aş.',
        ok: { metin: 'Üç Kuzgun yerde inliyor, lider kaçtı. Cebinden düşen kredi çipini cebine atıyorsun.', eb: 150, hp: -3 },
        no: { metin: 'Zincir boynuna dolandı. Kurtuldun ama kaburgaların kırıldı sanki.', hp: -12 } },
      { tur: 'konusma', dc: 8, txt: 'Maskeni çıkar, adını söyle. Seni tanımayan sokak çetesi yok.',
        ok: { metin: 'Lider maskesini kaldırıyor: "Ulan sen o adamsın!" Barikat açılıyor, sana kestirme bir yol bile gösteriyorlar.', intel: true },
        no: { metin: '"Tanımıyoruz seni." Ücreti ödedin, üstüne bir de bahşiş.', eb: -200 } },
      { tur: 'teknik', dc: 7, txt: 'Kuzgunların dronlarına sız, birbirlerine çevir.',
        ok: { metin: 'Dronlar kendi sahiplerine dalıyor. Kargaşada düşen bir çip de senin oluyor.', eb: 100 },
        no: { metin: 'Bir dron seni fark etti. Kurşun omzunu sıyırdı, koşarak geçtin.', hp: -8 } },
    ] },

  { yer: 'YEDİKULE KREMATORYUMU · ANA KAPI · 09:50', baslik: 'Siyah Takımlılar',
    metin: [
      'Kapıda <b>Takata ailesinin</b> güvenliği var: siyah takım, göz implantları, kulakta telsiz. Misafir listesi, retina tarayıcı ve her köşede bir kamera.',
      'Yas tutanlar yağmurda şemsiyelerle sıraya girmiş. Çan çalıyor.',
    ],
    secenek: [
      { tur: 'dovus', dc: 8, txt: 'Arka duvardaki iki nöbetçiyi sessizce indir.',
        ok: { metin: 'İki boğuk ses, iki baygın beden. Birinin cebinden personel kartı çıkıyor. İçeridesin.', intel: true },
        no: { metin: 'İkincisi bıçağını çekti. Onu da susturdun ama böğrün yanıyor.', hp: -10 } },
      { tur: 'konusma', dc: 7, txt: 'Hanako\'nun uzak akrabası rolüne gir, ağlayarak içeri gir.',
        ok: { metin: 'Hanako\'nun annesi sana sarılıyor: "Seni hiç görmemiştim evladım." Kimse ikinci kez bakmıyor.', intel: true },
        no: { metin: 'Güvenlik şefi gözlerini kısıyor. Ancak 150 eb\'lik bir "taziye zarfı" fikrini değiştiriyor.', eb: -150 } },
      { tur: 'teknik', dc: 7, txt: 'Kamera ağına sız, koridorlara döngü kaydı yükle.',
        ok: { metin: 'Kameralar artık dünkü boş koridoru gösteriyor. Üstüne misafir listesini de kopyaladın. Biri bunu satın alır.', eb: 150 },
        no: { metin: 'Kısa devre. Parmak uçların yandı, sistem teknisyen çağırıyor. Kalabalığa karışıp içeri girdin.', hp: -6 } },
    ] },

  { yer: 'TÖREN SALONU · 10:20', baslik: 'Son Veda',
    metin: [
      'Salonda kırk kişi var. Ortada krom kaplamalı tabut duruyor. Kürsüde Takata sözcüsü <b>Yiğit Emre Ede</b> anlamsız bir konuşma yapıyor: "Hanako ailemizin kalbiydi…"',
      'Tabutun yanında iki Takata gorili var. Kalabalık dağılmadan tabuta yaklaşamazsın.',
    ],
    secenek: [
      { tur: 'dovus', dc: 8, txt: 'Gorillerden birine kafa at, salonda kavga çıkar.',
        ok: { metin: 'Sandalyeler uçuyor, yas tutanlar çığlık atarak kaçışıyor. Salon on saniyede boşaldı.', hp: -4 },
        no: { metin: 'İki goril seni duvara yapıştırdı. Kalabalık bunu yine de kavga sanıp kaçtı, ama sen de epey hırpalandın.', hp: -14 } },
      { tur: 'konusma', dc: 8, txt: 'Kürsüye çık, Hanako için herkesi dışarıda mum yakmaya çağır.',
        ok: { metin: 'Sesin titriyor, salon ağlıyor. Herkes mum yakmak için dışarı çıktı. Yiğit Emre Ede bile mendilini çıkardı.', intel: true },
        no: { metin: '"Sen kimsin?" Güvenlik seni dışarı attı. Yan kapıdan geri girerken dikenli tel kolunu kesti.', hp: -5 } },
      { tur: 'teknik', dc: 7, txt: 'Yangın alarmını ve sprinkler\'ları tetikle.',
        ok: { metin: 'Alarm çaldı, sular fışkırdı. Herkes dışarı koştu. Tabut yapayalnız.', },
        no: { metin: 'Sprinkler\'lar sadece senin üstüne açıldı. Siberwaren kıvılcımlar saçıyor. Herkes yine de kaçtı.', hp: -8 } },
    ] },

  { yer: 'TABUTUN BAŞINDA · 10:31', baslik: 'Kriyo Kilit',
    metin: [
      'Tabut <b>Takata biyometrik kilidiyle</b> mühürlenmiş. İçi kriyo jelle dolu, Hanako\'nun implantları donmuş halde korunuyor.',
      'Köşede cenaze görevlisi <b>Yenge Bruh</b> elinde paspasla seni izliyor. Güvenlik dönmeden önce doksan saniyen var.',
    ],
    secenek: [
      { tur: 'dovus', dc: 7, txt: 'Levyeyi kapağın altına sok, zorla aç.',
        ok: { metin: 'Metal çığlık atıyor, kapak açılıyor. Hanako\'nun yüzü buz gibi sakin.', },
        no: { metin: 'Kapak açıldı ama kriyo jel yüzüne fışkırdı. Donma yanığı.', hp: -10 } },
      { tur: 'konusma', dc: 7, txt: 'Yenge Bruh\'la konuş. O da bu şirketten hoşlanmıyor gibi.',
        ok: { metin: '"Hanako iyi kadındı. Bu kilitler onu ölünce bile hapsediyor." Yenge Bruh servis anahtarını veriyor, otoparktaki arka çıkışı da tarif ediyor.', intel: true },
        no: { metin: 'Yenge Bruh bağırmaya başladı. Onu susturmak için cüzdanını boşalttın.', eb: -200 } },
      { tur: 'teknik', dc: 8, txt: 'Biyometrik kilidi baypas et.',
        ok: { metin: 'Kilit tık diye açılıyor. İçinden bir de Takata şifreleme anahtarı söktün. Karaborsada iyi para eder.', eb: 200 },
        no: { metin: 'Kilidin savunma akımı kolundan yukarı vurdu. Kilit açıldı ama dişlerin hâlâ titriyor.', hp: -9 } },
    ] },

  { yer: 'KREMATORYUM OTOPARKI · 10:36', baslik: 'Takatalar Geliyor',
    metin: [
      'Hanako ceset torbasında, sırtında. Batu\'nun arabasına on adım var. Tam o anda tepede bir <b>Takata AV</b>\'sinin motorları uğulduyor. Kapıdan dört kişilik taktik tim çıkıyor.',
      '<span class="quote">"Cesedi bırak. Bu son uyarı."</span>',
    ],
    secenek: [
      { tur: 'dovus', dc: 9, txt: 'Arabanın arkasına siper al, ateşle yol aç.',
        ok: { metin: 'Timin aracının lastiklerini patlattın, ikisini yere serdin. Gaza bastın, AV peşinde ama geride.', hp: -5 },
        no: { metin: 'Kurşun yağmuru. Arabaya zar zor girdin. Kan kaybediyorsun.', hp: -16 } },
      { tur: 'konusma', dc: 8, txt: 'Yerdeki telsizi kap, komuta merkezini kandır: "Hedef doğu kapısında!"',
        ok: { metin: 'AV yavaşça doğuya dönüyor. Tim koşarak peşinden gidiyor. Sen batıdan, ıslık çalarak çıkıyorsun.', },
        no: { metin: '"Kimlik kodu?" Yok. Kaçarken arabanın arka camı ve tamponu kurşunlandı.', hp: -8, eb: -100 } },
      { tur: 'teknik', dc: 9, txt: 'AV\'nin navigasyonuna sız, timin tam önüne indir.',
        ok: { metin: 'AV timin önüne gömüldü, toz bulutu her şeyi yuttu. Kara kutusundan bir şeyler de söktün.', eb: 150 },
        no: { metin: 'Karşı saldırı! Takataların netrunner\'ı beynine iz sürme yolladı. Migren ve burun kanaması. Gaza basıp kaçtın.', hp: -10 } },
    ] },

  { yer: 'LİMAN · KONTEYNER 17 · 12:00', baslik: 'Teslimat',
    metin: [
      'Konteynerin içinde soğutucu bir masa. Fil bekliyor, ama yanında yüzü maskeli biri daha var. Fil\'in iki adamı silahlarını gevşekçe tutuyor.',
      '<span class="quote">"Değişiklik var, choom. Alıcı ceset biraz hırpalanmış diyor. 1000 eb. Al ya da bırak."</span>',
      'Hanako\'nun kafasındaki implant, torbanın içinden mavi mavi yanıp sönüyor.',
    ],
    secenek: [
      { tur: 'dovus', dc: 8, txt: 'Silahını Fil\'in kafasına daya. Tam para, şimdi.',
        ok: { metin: 'Adamları kıpırdayamadan namlu Fil\'in alnında. "Tamam, tamam! 2000, artı yaşattığın stres için 300." Fil terliyor.', eb: 2300 },
        no: { metin: 'Fil yaşına rağmen senden hızlıydı. Dipçik suratına indi. Yerdeyken 1000 eb\'lik çipi üstüne attılar.', hp: -12, eb: 1000 } },
      { tur: 'konusma', dc: 8, txt: 'Takataların da cesedi geri istediğini söyle, fiyatı yükselt.',
        ok: { metin: 'Maskeli alıcı öne çıkıyor: "Takatalar mı? O zaman 2500, şimdi." Fil\'in yüzü düşüyor, senin cüzdanın şişiyor.', eb: 2500 },
        no: { metin: 'Fil gülüyor: "Blöf yapma choom, Takatalar seni vururdu." 1000 eb, kapı orada.', eb: 1000 } },
      { tur: 'teknik', dc: 8, txt: 'Teslim etmeden implanttaki veriyi gizlice kopyala, kopyayı ayrıca sat.',
        ok: { metin: 'Fil tam parayı ödüyor, çünkü bilmiyor. Cebindeki kopya şimdiden 800 eb\'lik teklif aldı.', eb: 2800 },
        no: { metin: 'Kopyalama sırasında implant kıvılcım çıkardı. Fil fark etti. "Hırsızlık mı? 1000 eb ve defol."', hp: -5, eb: 1000 } },
    ] },
];

const ENDINGS = [
  { min: -Infinity, cls: 'end-bad', ad: 'BOŞ CEPLER',
    metin: 'Fil\'in parası masraflarını bile karşılamadı. Kiralık odanda kanayan kaburgalarını sayarken neon tabela yanıp sönüyor: <em>CONSTANT CITY HERKESİ ÇİĞNER.</em> Bu sefer sıra sendeydi.' },
  { min: 1000, cls: 'end-mid', ad: 'KIRIK PAY',
    metin: 'Para var ama beklediğin kadar değil. Fil seni bir daha arar mı, emin değilsin. Yine de nefes alıyorsun ve cebinde eb var. Bu şehirde buna "iyi gün" derler.' },
  { min: 2000, cls: 'end-good', ad: 'TEMİZ İŞ',
    metin: 'Ceset teslim edildi, para hesapta, kimse peşinde değil. Fil adını kendi listesinin en üstüne yazdı. Akşam Kırık Neon\'da içkiler senden ve bu sefer cebin kaldırıyor.' },
  { min: 3000, cls: 'end-legend', ad: 'CONSTANT CITY EFSANESİ',
    metin: 'Takataları soydun, Kuzgunları geçtin, Fil\'i bile alt ettin. Ertesi gün sokak ekranlarında yalnızca bir söylenti dolaşıyor: <em>"Cenazeden ölü çalan hayalet."</em> Barlarda senin adına kadeh kaldırıyorlar.' },
];
const FLATLINE = { cls: 'end-bad', ad: 'FLATLINE',
  metin: 'Görüşün beyaz parazitle doldu. Son duyduğun şey, bir başkasının cesedi için öldüğünü fark eden kendi kahkahan. Yarın sabah Yedikule\'de bir cenaze daha var. Bu sefer tabuttaki sensin.' };

/* ---------- DURUM ---------- */
const LS = 'cc-cenaze-v1';
let S = null;
const save = () => { try { S ? localStorage.setItem(LS, JSON.stringify(S)) : localStorage.removeItem(LS); } catch (e) {} };
const load = () => { try { return JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) { return null; } };

function newGame(key) {
  const c = CHARS[key];
  S = { char: key, hp: c.hp, maxHp: c.hp, eb: c.eb, startEb: c.eb, scene: 0, intel: false, hak: YETENEK_HAK, armed: false, pre: 0,
        phase: 'scene', pending: null, log: [] };
  save();
}

/* ---------- HUD ---------- */
function hud(flash) {
  const h = $('hud');
  if (!S) { h.hidden = true; $('tag').textContent = 'CENAZE_İŞİ'; return; }
  h.hidden = false;
  const c = CHARS[S.char];
  $('hud-name').textContent = c.ad;
  $('hud-role').textContent = c.rol;
  const hp = Math.max(0, S.hp), pct = hp / S.maxHp * 100;
  $('hud-hp-txt').textContent = hp + '/' + S.maxHp;
  const bar = $('hud-hp-bar');
  bar.style.width = pct + '%';
  bar.className = pct <= 30 ? 'low' : pct <= 60 ? 'mid' : '';
  $('hud-eb').textContent = S.eb.toLocaleString('tr-TR');
  $('tag').textContent = S.phase === 'end' ? 'BAĞLANTI_KAPANDI' : 'SAHNE ' + Math.min(S.scene + 1, SCENES.length) + '/' + SCENES.length;
  if (flash) {
    const el = flash === 'hp' ? h.querySelector('.hud-hp') : $('hud-eb');
    el.classList.remove('hit', 'gain'); void el.offsetWidth;
    el.classList.add(flash === 'hp' ? 'hit' : 'gain');
  }
}

/* ---------- EKRAN ---------- */
function show(html) {
  const m = $('screen');
  m.innerHTML = html;
  m.classList.remove('enter'); void m.offsetWidth; m.classList.add('enter');
  window.scrollTo(0, 0);
}

function titleScreen() {
  S = null; hud();
  const old = load();
  show(`
    <div class="title-art">
      <div class="big glitchy">CENAZE<br>İŞİ</div>
      <div class="sub">CONSTANT CITY</div>
    </div>
    <div class="panel">
      <div class="kicker">// GELEN MESAJ · FİL</div>
      <p class="story">"Bir cesede ihtiyacım var, choom. Yeni ölmüş, hâlâ sıcak, hâlâ cenazesinde. <b>2000 eb.</b> İlgileniyorsan Kırık Neon'a gel."</p>
    </div>
    <div class="stack">
      ${old && old.phase !== 'end' ? `<button class="btn" id="cont">DEVAM ET</button>` : ''}
      <button class="btn ${old && old.phase !== 'end' ? 'ghost' : ''}" id="start">YENİ OYUN</button>
    </div>`);
  if ($('cont')) $('cont').onclick = () => { S = old; if (S.hak === undefined) { S.hak = YETENEK_HAK; S.armed = false; S.pre = 0; } route(); };
  $('start').onclick = charScreen;
}

function charScreen() {
  S = null; hud();
  const cards = Object.entries(CHARS).map(([k, c]) => `
    <button class="char c-${c.uzman}" data-k="${k}">
      <span class="glyph">${c.glyph}</span>
      <span class="name">${c.ad}</span>
      <span class="role">${c.rol} · ${KIND[c.uzman].ad} +${UZMAN}</span>
      <span class="desc">${c.desc}</span>
      <span class="abil-mini">★ ${c.yetenek.ad}: ${c.yetenek.kisa} <i>(${YETENEK_HAK} hak)</i></span>
      <span class="stats">
        ${Object.keys(KIND).map(t => `<span class="pill ${t === c.uzman ? 'hi' : ''}">${KIND[t].ad} +${t === c.uzman ? UZMAN : 0}</span>`).join('')}
        <span class="pill">CAN ${c.hp}</span><span class="pill">${c.eb} eb</span>
      </span>
    </button>`).join('');
  show(`
    <div class="panel"><div class="kicker">// KARAKTER SEÇ</div>
      <p class="story">Fil'in işini kim alacak? Her karakter iyi olduğu işte zara <b>+${UZMAN}</b> ekler.</p></div>
    <div class="chars">${cards}</div>`);
  document.querySelectorAll('.char').forEach(b => b.onclick = () => {
    b.classList.add('on'); vibrate(20);
    newGame(b.dataset.k); setTimeout(route, 180);
  });
}

function progress() {
  return `<div class="progress">${SCENES.map((_, i) =>
    `<i class="${i < S.scene ? 'done' : i === S.scene ? 'now' : ''}"></i>`).join('')}</div>`;
}

function bonusOf(tur) { return CHARS[S.char].uzman === tur ? UZMAN : 0; }

function chance(dc, mod, mode, pre) {   // P(toplam >= dc), patlama ve felaket dahil
  const dist = [];
  if (mode === 'pre') dist.push([pre, 1]);
  else for (let k = 1; k <= 10; k++) dist.push([k, mode === 'adv' ? (2 * k - 1) / 100 : .1]);
  let p = 0;
  for (const [r, pr] of dist) {
    if (r === 10 || r === 1) for (let e = 1; e <= 10; e++) { if (r + (r === 10 ? e : -e) + mod >= dc) p += pr / 10; }
    else if (r + mod >= dc) p += pr;
  }
  return Math.round(p * 100);
}

function abilMode() {
  if (!S.armed) return null;
  return S.char === 'aldaci' ? 'isik' : S.char === 'mehmet' ? 'adv' : 'pre';
}

function abilPanel() {
  const y = CHARS[S.char].yetenek;
  if (S.armed) {
    const extra = S.char === 'akbaba'
      ? `<div class="pre-die"><div class="d10 small"><span>${S.pre}</span></div><span>Zar <b>${S.pre}</b> geldi. Ona göre seç.</span></div>` : '';
    return `<div class="abil on"><div class="abil-top"><b>★ ${y.ad}</b><span>AKTİF</span></div><p>${y.uzun}</p>${extra}
      ${S.char !== 'akbaba' ? '<button class="abil-btn ghost" id="abil-off">VAZGEÇ</button>' : ''}</div>`;
  }
  return `<div class="abil ${S.hak ? '' : 'used'}"><div class="abil-top"><b>★ ${y.ad}</b><span>${S.hak}/${YETENEK_HAK} HAK</span></div>
    <p>${y.kisa}</p>${S.hak ? `<button class="abil-btn" id="abil-on">KULLAN</button>` : ''}</div>`;
}

function sceneScreen() {
  const sc = SCENES[S.scene];
  hud();
  const ch = sc.secenek.map((o, i) => {
    const b = bonusOf(o.tur), mode = abilMode();
    const tot = b + (S.intel ? INTEL : 0) + (mode === 'isik' ? 5 : 0);
    const spec = b > 0;
    const pc = chance(o.dc, tot, mode, S.pre);
    return `
    <button class="choice c-${o.tur} ${spec ? 'spec' : ''}" data-i="${i}">
      <div class="ch-top"><span class="ch-kind">${KIND[o.tur].ikon} ${KIND[o.tur].ad}</span><span class="ch-dc">ZOR <b>${o.dc}</b></span></div>
      <div class="ch-txt">${o.txt}</div>
      <div class="ch-odds">d10 ${tot ? '+ ' + tot : ''}${spec ? ' <span class="star">★ UZMANLIK</span>' : ''} · şans ${mode === 'pre' && S.pre > 1 && S.pre < 10 ? (pc ? '<b class="sure ok">KESİN ✔</b>' : '<b class="sure no">İMKÂNSIZ ✖</b>') : '~%' + pc}</div>
    </button>`;
  }).join('');
  show(`
    ${progress()}
    <div class="panel">
      <div class="kicker">// ${sc.yer}</div>
      <h2 class="scene-title">${sc.baslik}</h2>
      <div class="story">${sc.metin.map(p => `<p>${p}</p>`).join('')}</div>
    </div>
    ${S.intel ? `<div class="intel">▲ BİLGİ AKTİF · SIRADAKİ ATIŞA +${INTEL}</div>` : ''}
    ${abilPanel()}
    <div class="choices">${ch}</div>`);
  const on = $('abil-on'), off = $('abil-off');
  if (on) on.onclick = () => {
    S.armed = true; vibrate(30);
    if (S.char === 'akbaba') { S.pre = d10(); S.hak--; }
    save(); sceneScreen();
    const a = document.querySelector('.abil'); if (a) a.scrollIntoView({ block: 'center' });
  };
  if (off) off.onclick = () => { S.armed = false; save(); sceneScreen(); };
  document.querySelectorAll('.choice').forEach(b => b.onclick = () => choose(+b.dataset.i));
}

let busy = false;
function choose(i) {
  if (busy) return; busy = true;
  const o = SCENES[S.scene].secenek[i];
  const bonus = bonusOf(o.tur), intel = S.intel ? INTEL : 0;
  const mode = abilMode(), y = CHARS[S.char].yetenek;
  let r, alt = 0, ab = 0;
  if (mode === 'pre') r = S.pre;
  else if (mode === 'adv') { const a = d10(), b = d10(); r = Math.max(a, b); alt = Math.min(a, b); }
  else r = d10();
  if (mode === 'isik') ab = 5;
  if (mode && mode !== 'pre') S.hak--;
  S.armed = false; S.pre = 0;
  let extra = 0;
  if (r === 10) extra = d10();
  else if (r === 1) extra = -d10();
  const total = r + extra + bonus + intel + ab;
  const ok = total >= o.dc;
  const res = ok ? o.ok : o.no;
  let hp = res.hp || 0, saved = 0;
  if (mode === 'isik' && hp < 0) { saved = -hp; hp = 0; }
  const cost = mode === 'adv' ? -y.bedel : 0;
  const ebD = Math.max(-S.eb, res.eb || 0);
  S.pending = { i, r, extra, bonus, intel, total, ok, mode, alt, ab, hp, cost, saved, eb: ebD };
  // etkileri hemen uygula ve kaydet (yenilemede tekrar atılamaz)
  S.intel = !!(ok && res.intel);
  S.hp += hp + cost;
  S.eb += ebD;
  S.log.push({ s: S.scene, tur: o.tur, ok, total, dc: o.dc, ab: !!mode });
  S.phase = 'result';
  save();
  rollAnim(o, S.pending, res);
}

function rollAnim(o, p, res) {
  hud();
  show(`
    ${progress()}
    <div class="panel roll-box c-${o.tur} spin" id="rb">
      <div class="kicker">// ${KIND[o.tur].ad} ATIŞI · ZOR ${o.dc}</div>
      <div class="dice-row" id="dr"><div class="d10"><span id="d1">?</span></div></div>
      <div class="math" id="math">zar dönüyor…</div>
      <div class="total" id="tot">--</div>
      <div class="vs" id="vs"></div>
    </div>`);
  const d1 = $('d1');
  if (reduced) return finish(o, p, res);
  vibrate([15, 40, 15, 40, 15]);
  let n = 0;
  const t = setInterval(() => {
    d1.textContent = d10();
    if (++n > 14) { clearInterval(t); finish(o, p, res); }
  }, 55);
}

function finish(o, p, res) {
  const rb = $('rb');
  rb.classList.remove('spin');
  const crit = p.r === 10, fum = p.r === 1;
  let dice = `<div class="d10 ${crit ? 'crit' : fum ? 'fumble' : ''}"><span>${p.r}</span></div>`;
  if (p.mode === 'adv') dice = `<div class="d10 small ghost-die"><span>${p.alt}</span></div>` + dice;
  if (p.extra) dice += `<span class="op">${p.extra > 0 ? '+' : '−'}</span><div class="d10 small ${crit ? 'crit' : 'fumble'}"><span>${Math.abs(p.extra)}</span></div>`;
  $('dr').innerHTML = dice;
  const parts = [`zar <b>${p.r}</b>`];
  if (p.extra) parts.push(`${p.extra > 0 ? 'kritik +' : 'felaket −'}<b>${Math.abs(p.extra)}</b>`);
  if (p.bonus) parts.push(`uzmanlık +<b>${p.bonus}</b>`);
  if (p.intel) parts.push(`bilgi +<b>${p.intel}</b>`);
  if (p.mode === 'isik') parts.push(`ışıklar gitti +<b>5</b>`);
  if (p.mode === 'adv') parts.push(`konser: <b>${p.alt}</b> ve <b>${p.r}</b>, iyisi`);
  if (p.mode === 'pre') parts.push(`nişan: zar önceden görüldü`);
  $('math').innerHTML = parts.join(' · ');
  $('tot').textContent = p.total;
  $('vs').textContent = 'HEDEF ' + o.dc;
  rb.classList.add(p.ok ? 'pass' : 'fail');
  vibrate(p.ok ? 40 : [80, 40, 120]);

  const fx = [];
  if (p.mode) fx.push(`<span class="fx abil-fx">★ ${CHARS[S.char].yetenek.ad}</span>`);
  if (p.cost) fx.push(`<span class="fx hp-">COŞTURUCU ${p.cost} CAN</span>`);
  if (p.hp) fx.push(`<span class="fx hp-">CAN ${p.hp}</span>`);
  if (p.saved) fx.push(`<span class="fx intel">KARANLIK KORUDU: ${p.saved} CAN KURTULDU</span>`);
  if (p.eb) fx.push(`<span class="fx ${p.eb > 0 ? 'eb+' : 'eb-'}">${p.eb > 0 ? '+' : ''}${p.eb} eb</span>`);
  if (p.ok && res.intel) fx.push(`<span class="fx intel">+${INTEL} BİLGİ</span>`);

  const box = document.createElement('div');
  box.innerHTML = `
    <div class="verdict ${p.ok ? 'pass' : 'fail'}">${p.ok ? 'BAŞARILI' : 'BAŞARISIZ'}</div>
    ${crit ? '<div class="crit-tag good">KRİTİK BAŞARI</div>' : fum ? '<div class="crit-tag bad">KRİTİK FELAKET</div>' : ''}`;
  rb.appendChild(box);

  const after = document.createElement('div');
  after.innerHTML = `
    <div class="panel"><div class="story"><p>${res.metin}</p></div>
      ${fx.length ? `<div class="effects">${fx.join('')}</div>` : ''}</div>
    <button class="btn" id="next" style="margin-top:14px">${S.hp <= 0 ? 'SİNYAL KOPUYOR…' : S.scene + 1 >= SCENES.length ? 'SONU GÖR ►' : 'DEVAM ►'}</button>`;
  $('screen').appendChild(after);
  hud(p.hp || p.cost ? 'hp' : p.eb ? 'eb' : null);
  $('next').onclick = advance;
  busy = false;
}

function advance() {
  S.pending = null;
  if (S.hp <= 0 || S.scene + 1 >= SCENES.length) S.phase = 'end';
  else { S.scene++; S.phase = 'scene'; }
  save(); route();
}

function endScreen() {
  hud();
  const dead = S.hp <= 0;
  const e = dead ? FLATLINE : ENDINGS.filter(x => S.eb >= x.min).pop();
  const wins = S.log.filter(l => l.ok).length;
  const log = S.log.map(l => `
    <li class="c-${l.tur}"><span>${SCENES[l.s].baslik} · ${KIND[l.tur].ad}${l.ab ? ' ★' : ''}</span>
      <span class="${l.ok ? 'ok' : 'no'}">${l.total}/${l.dc} ${l.ok ? '✔' : '✖'}</span></li>`).join('');
  const others = ENDINGS.map(x => x.ad).concat(FLATLINE.ad).filter(a => a !== e.ad);
  show(`
    <div class="panel ${e.cls}">
      <div class="kicker">// SON · ${CHARS[S.char].ad.toUpperCase()}</div>
      <div class="end-title">${e.ad}</div>
      <div class="story"><p>${e.metin}</p></div>
    </div>
    <div class="stats-grid">
      <div class="stat"><b>${S.eb.toLocaleString('tr-TR')}</b><small>EB</small></div>
      <div class="stat"><b>${Math.max(0, S.hp)}</b><small>CAN</small></div>
      <div class="stat"><b>${wins}/${S.log.length}</b><small>BAŞARI</small></div>
    </div>
    <div class="panel"><div class="kicker">// İŞ KAYDI</div><ul class="log">${log}</ul></div>
    <div class="panel"><div class="kicker">// DİĞER SONLAR</div>
      <p class="story" style="font-size:13px;color:var(--dim)">${others.join(' · ')}</p></div>
    <div class="stack">
      <button class="btn" id="again">TEKRAR OYNA</button>
      <button class="btn ghost" id="home">ANA EKRAN</button>
    </div>`);
  $('again').onclick = () => { S = null; save(); charScreen(); };
  $('home').onclick = () => { S = null; save(); titleScreen(); };
}

/* sonuç ekranında yenilenirse: aynı sonucu tekrar göster, zar yeniden atılmaz */
function resultScreen() {
  const p = S.pending, o = SCENES[S.scene].secenek[p.i];
  rollAnim(o, p, p.ok ? o.ok : o.no);
}

function route() {
  if (!S) return titleScreen();
  if (S.phase === 'end') return endScreen();
  if (S.phase === 'result' && S.pending) return resultScreen();
  return sceneScreen();
}

titleScreen();
