'use strict';
const $ = id => document.getElementById(id);

function rnd(n) {
  const a = new Uint32Array(1), lim = Math.floor(0x100000000 / n) * n;
  do crypto.getRandomValues(a); while (a[0] >= lim);
  return (a[0] % n) + 1;
}
const vibrate = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };

const SIDES = [4, 6, 8, 10, 12, 20, 100];
const MAX_PER = 30, MAX_TOTAL = 60;
const LS = 'zar-net-state';
let saved = {};
try { saved = JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) {}
const state = { pool: saved.pool || (saved.sides ? { [saved.sides]: saved.count || 1 } : { 20: 1 }),
  mod: saved.mod || 0, history: saved.history || [] };
const save = () => { try { localStorage.setItem(LS, JSON.stringify(state)); } catch (e) {} };
const MOD_LIM = [-50, 99];

const fmtMod = m => (m > 0 ? ' + ' + m : m < 0 ? ' − ' + Math.abs(m) : '');
const groups = () => SIDES.filter(s => state.pool[s] > 0).sort((a, b) => b - a).map(s => [s, state.pool[s]]);
const diceCount = () => groups().reduce((a, [, c]) => a + c, 0);
const notation = () => groups().map(([s, c]) => c + 'd' + s).join(' + ') + fmtMod(state.mod);

function renderControls() {
  $('mod-val').textContent = (state.mod > 0 ? '+' : '') + state.mod;
  const g = groups();
  $('roll-label').textContent = g.length ? notation() : 'ZAR SEÇ';
  $('roll').disabled = !g.length;
  document.querySelectorAll('#types button').forEach(b => {
    const c = state.pool[b.dataset.s] || 0;
    b.classList.toggle('on', c > 0);
    b.dataset.count = c ? '×' + c : '';
  });
  $('pool').innerHTML = g.length
    ? g.map(([s, c]) => `<button data-s="${s}" aria-label="Bir d${s} çıkar">${c}d${s} <b>−</b></button>`).join('')
    : '<span class="pool-empty">Set boş</span>';
}

$('types').addEventListener('click', e => {
  const s = e.target.closest('button')?.dataset.s; if (!s) return;
  if ((state.pool[s] || 0) >= MAX_PER || diceCount() >= MAX_TOTAL) { vibrate([20, 30, 20]); return; }
  state.pool[s] = (state.pool[s] || 0) + 1; renderControls(); save(); vibrate(8);
});
$('pool').addEventListener('click', e => {
  const s = e.target.closest('button')?.dataset.s; if (!s) return;
  state.pool[s] = Math.max(0, (state.pool[s] || 0) - 1); renderControls(); save(); vibrate(8);
});
$('reset').addEventListener('click', () => { state.pool = {}; state.mod = 0; renderControls(); save(); vibrate(15); });

// Bonus stepper: tap or hold
document.querySelectorAll('.step').forEach(btn => {
  let t1, t2;
  const d = +btn.dataset.delta;
  const bump = () => { state.mod = Math.max(MOD_LIM[0], Math.min(MOD_LIM[1], state.mod + d)); renderControls(); vibrate(5); };
  const stop = () => { clearTimeout(t1); clearInterval(t2); save(); };
  btn.addEventListener('pointerdown', e => {
    e.preventDefault(); bump();
    t1 = setTimeout(() => { t2 = setInterval(bump, 80); }, 400);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, stop));
});

// Tabs
document.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('active', x === b));
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.id === b.dataset.tab));
  if (b.dataset.tab === 'tab-hist') renderHistory();
}));

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const dieHtml = (v, s, cls = '') => `<div class="die d${s} ${cls}"><span>${v}</span></div>`;
const dieCls = (v, s) => (v === s ? 'max' : v === 1 ? 'min' : '');

$('roll').addEventListener('click', () => {
  const g = groups(); if (!g.length) return;
  const mod = state.mod, n = notation();
  const rolls = g.map(([s, c]) => ({ s, v: Array.from({ length: c }, () => rnd(s)) }));
  const total = rolls.reduce((a, r) => a + r.v.reduce((x, y) => x + y, 0), 0) + mod;
  const maxTotal = g.reduce((a, [s, c]) => a + s * c, 0) + mod;
  const minTotal = diceCount() + mod;

  // Doğal 20/1: sette tek bir d20 varsa
  let tag = null;
  const d20 = rolls.find(r => r.s === 20);
  if (d20 && d20.v.length === 1) {
    if (d20.v[0] === 20) tag = ['★ DOĞAL 20 ★', 'good'];
    else if (d20.v[0] === 1) tag = ['✖ DOĞAL 1 ✖', 'bad'];
  }

  const panel = $('result'), big = $('total'), btn = $('roll');
  btn.disabled = true;
  panel.classList.remove('landed', 'crit-good', 'crit-bad');
  panel.classList.add('rolling');
  $('banner').hidden = true;
  $('breakdown').textContent = '...';
  $('res-label').textContent = n;
  vibrate([25, 40, 25, 40, 25]);
  const all = rolls.flatMap(r => r.v.map(() => r.s));
  const iv = setInterval(() => {
    big.textContent = minTotal + rnd(maxTotal - minTotal + 1) - 1;
    $('dice').innerHTML = all.map(s => dieHtml(rnd(s), s, 'spin')).join('');
  }, 60);

  setTimeout(() => {
    clearInterval(iv);
    panel.classList.remove('rolling'); void panel.offsetWidth; panel.classList.add('landed');
    btn.disabled = false;
    big.textContent = total;
    $('dice').innerHTML = rolls.map(r => r.v.map(v => dieHtml(v, r.s, dieCls(v, r.s))).join('')).join('<i class="sep"></i>');
    const parts = rolls.map(r => r.v.length > 1 ? '(' + r.v.join('+') + ')' : String(r.v[0]));
    const single = rolls.length === 1 && rolls[0].v.length === 1 && !mod;
    $('breakdown').textContent = single ? '' : parts.join(' + ') + fmtMod(mod) + ' = ' + total;
    if (tag) {
      const b = $('banner'); b.hidden = false; b.textContent = tag[0]; b.className = 'banner ' + tag[1];
      panel.classList.add(tag[1] === 'good' ? 'crit-good' : 'crit-bad');
      vibrate(tag[1] === 'good' ? [80, 50, 160] : [300]);
    } else vibrate(40);

    state.history.unshift({ n, total, rolls, mod, tag, time: Date.now() });
    state.history = state.history.slice(0, 10);
    save();
  }, reduced ? 150 : 650);
});

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function renderHistory() {
  const h = state.history.map(e => e.rolls ? e : e.dice ? { ...e, rolls: [{ s: e.sides, v: e.dice }] } : null).filter(Boolean);
  $('hist-empty').hidden = h.length > 0;
  $('history').innerHTML = h.map(e => {
    const t = new Date(e.time).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const tag = e.tag ? `<span class="h-tags"><span class="h-tag ${e.tag[1]}">${esc(e.tag[0])}</span></span>` : '';
    const detail = e.rolls.map(r => `<span class="h-grp">d${r.s}: ${r.v.join(' · ')}</span>`).join('');
    return `<li class="${e.tag ? 'crit-' + e.tag[1] : ''}">
      <span class="h-type">${esc(e.n)} · ${t}</span>
      <span class="h-total">${e.total}</span>
      <span class="h-detail">${detail}</span>${tag}</li>`;
  }).join('');
}
// İki dokunuşla onay (tarayıcı confirm() yerine)
let clearArmed = null;
$('clear-hist').addEventListener('click', () => {
  const b = $('clear-hist');
  if (!state.history.length) return;
  if (!clearArmed) {
    b.textContent = 'EMİN MİSİN?'; b.classList.add('armed'); vibrate(20);
    clearArmed = setTimeout(() => { b.textContent = 'TEMİZLE'; b.classList.remove('armed'); clearArmed = null; }, 2500);
    return;
  }
  clearTimeout(clearArmed); clearArmed = null;
  b.textContent = 'TEMİZLE'; b.classList.remove('armed');
  state.history = []; save(); renderHistory();
});

renderControls();
renderHistory();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  addEventListener('load', () => { try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {} });
}
