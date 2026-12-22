// O'yin boshqaruvi: holat, barmoq va tugmalar, animatsiya tartibi, oynalar.
import { Core, SHAPES, W, H, R, TOP, turn } from './rules.js';
import * as S from './scene.js';
import { sound, wake, play } from './sound.js';
import { Place } from './place.js';
import { KINDS } from './board.js';
import { LAND, TONE, BAR } from './land.js';
import { D, ALL, write, setup, note, chip, show, closePages, openPage, daily, dailyDone, starsOf, edit, SKINS } from './club.js';
import { level, task, tip, stars, LABEL, WORLDS, COUNT } from './levels.js';
import { PAR } from './par.js';
import { face } from './boss.js';

const $ = i => document.getElementById(i), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let place = null;                                // klassik yoki olti burchak o'yini ochiq bo'lsa
const store = k => k === 'fall' ? D : D[k];       // rejimning rekordi va chala o'yinlari: run cheksiz, lrun daraja
const keep = () => {
  if (place) { if (mode !== 'won') store(place.kind)[place.b.q ? 'lrun' : 'run'] = place.save(); }
  else if (core && !core.over && core.p && mode === 'play') D[core.q ? 'lrun' : 'run'] = core.save(); write(); };
sound.on = ALL.sound;

let core = null, mode = 'home', t = 0;          // mode: home, play, clear, over
let paused = false, fall = 0, rest = 0, resets = 0, hold = null, quake = 0, beat = 0, shown = 0, wait = 0, sawBest = false;
let vis = null;                                  // tushayotgan shaklning silliq holati
let offs = new Map(), kills = [], streaks = [];  // toshlarning ko'rinishdagi siljishi, yorilish navbati, iz
let nextIn = 0;
const wx = x => x - (W - 1) / 2, wy = y => (H - 1) / 2 - (y - TOP);
const num = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ' ');
const buzz = v => { try { navigator.vibrate && navigator.vibrate(v); } catch (e) {} };

// --- Joylashuv
let roof = 9, px = 40, box = { l: 0, t: 0 }, dpr = Math.min(devicePixelRatio || 1, 2.5), nxAt = [0, 0];
S.field(W, H);
function fit() {
  const w = innerWidth, h = innerHeight, play_ = !$('hud').hidden;
  let a = 0, b = h;
  if (play_) { a = $('hud').getBoundingClientRect().bottom + 9; b = $(place ? 'keys2' : 'keys').getBoundingClientRect().top - 11; }
  if (place) return fitPlace(w, h, a, b);
  const bar = 15;                                // olov chizig'i uchun joy
  px = play_ ? Math.min((Math.min(w, 620) - 13) / (W + .36), (b - a - bar) / (H + .36)) : Math.min(w / 9.4, h / 17);
  const cx = w / 2, cy = play_ ? (a + bar + b) / 2 : h / 2;
  box = { l: cx - px * W / 2, t: cy - px * H / 2 };
  roof = H / 2 + (box.t - a) / px - .35;         // shakl tepadagi yozuvlarni to'smasin
  S.place(w, h, cx, cy, px, dpr);
  if (!core) { const r = $('ttl').getBoundingClientRect(); S.placeTitle((r.left + r.width / 2 - cx) / px, (cy - r.top - r.height / 2) / px, Math.min(w * .83, 540) / px); }
  if (play_) {
    const r = $('nx').getBoundingClientRect(); nxAt = [(r.left + r.width / 2 - cx) / px, (cy - (r.top + 42)) / px];
    Object.assign($('heat').style, { left: box.l + 'px', width: px * W + 'px', top: box.t - px * .18 - 13 + 'px' });
    $('ko').style.top = box.t + px * 3.4 + 'px'; bossAt(box.l + px * W, box.t);
  }
}
function fitPlace(w, h, a, b) {
  const th = clamp((b - a) * .235, 84, 158), W1 = 9 + (place.kind === 'hex' ? .5 : .36), H1 = place.kind === 'hex' ? 8.2 : 9.36, room = b - a - 15 - th - 22;
  px = Math.min((Math.min(w, 620) - 13) / W1, room / H1); const cx = w / 2, cy = a + 15 + room / 2;
  Object.assign($('tray').style, { height: th + 'px', top: b - 10 - th + 'px' });
  const top = place.kind === 'hex' ? a + 1 : cy - px * H1 / 2 - 13; Object.assign($('heat').style, { left: cx - px * 4.5 + 'px', width: px * 9 + 'px', top: top + 'px' });
  $('ko').style.top = cy - px * 2 + 'px'; bossAt(cx + px * 4.5, cy - px * H1 / 2 + (place.kind === 'hex' ? px * .8 : 0)); S.place(w, h, cx, cy, px, dpr); place.fit({ px, cx, cy });
}
addEventListener('resize', fit);

// --- Yozuvlar
const api = { get D() { return D; }, note, num, buzz, keep: () => keep(), current: () => place, goal: q => goal(q), won: () => victory(), boss: c => bossFx(c), shout: (...a) => shout(...a), over: s => finish(s), ask: (...a) => ask(...a) };
const TINT = ['#c2001e', '#0f4fe0', '#00802a', '#c27a00', '#6a00cc', '#e65f00', '#1f86c4'];
function shout(a, b, c) { const k = $('ko'); k.firstChild.textContent = a; k.lastChild.textContent = b; k.style.setProperty('--q', TINT[c]); k.classList.remove('go'); void k.offsetWidth; k.classList.add('go'); }
const DOT = ['#d00020', '#0f56ff', '#00992a', '#f5c400', '#7a14d8', '#ff7200'];
function goal(q) { // tepadagi qatorda daraja vazifasi va boss
  const g = q.goals.find(g => g.got < g.need) || q.goals[q.goals.length - 1];
  $('hN').innerHTML = LABEL[g.t] + (g.t === 'color' ? ` <i class="dot" style="background:${DOT[g.c]}"></i>` : ''); $('hR').textContent = g.t === 'boss' ? `♥ ${g.need - g.got}` : `${g.got}/${g.need}`;
  $('hD').textContent = q.day ? 'KUNLIK' : 'DARAJA'; if (q.day) $('hL').textContent = +q.day.slice(-2);
  if (q.boss) { $('boss').lastElementChild.textContent = q.boss.left; if (goal.hp !== undefined && g.got > goal.hp && g.got < g.need) { bossFx('hit'); play.hurt(); } goal.hp = g.got; }
}
function bossShow(q) { const b = $('boss'); b.hidden = !(q && q.boss); b.className = ''; goal.hp = undefined; if (q && q.boss) b.firstElementChild.innerHTML = face(q.boss.who); }
function bossFx(c) { const b = $('boss'); b.className = ''; void b.offsetWidth; b.className = c; if (c !== 'dead') setTimeout(() => { if (b.className === c) b.className = ''; }, 900); }
function bossAt(x, y) { Object.assign($('boss').style, { left: x - 62 + 'px', top: Math.max(y - 58, $('hud').getBoundingClientRect().bottom - 4) + 'px' }); }
function hud() {
  $('hL').textContent = core.level; core.q ? goal(core.q) : ($('hR').textContent = `${core.rows}/${core.goal}`);
  $('heat').firstChild.style.width = (core.fire > 0 ? core.fire / 10 : core.heat / 5) * 100 + '%';
}

// --- O'yin oqimi
const NAMES = { kv: 'Klassik-Tetris', hex: 'Olti burchak-Tetris' };
function scenery(id) { const m = id === 'osmon' ? '' : id; if (m) document.body.dataset.m = m; else delete document.body.dataset.m; if ($('bg').dataset.k !== m) { $('bg').dataset.k = m; $('bg').innerHTML = m ? LAND[m]() : ''; } document.querySelector('meta[name=theme-color]').content = BAR[id]; }
function rulesFor(k) { $('howL').innerHTML = $('t-' + k).innerHTML; $('how').hidden = false; }
function beginPlace(k, saved, L) {
  core = null; mode = 'play'; paused = false; kills = []; D[k][L || (saved && saved.q) ? 'lrun' : 'run'] = null; $('win').hidden = $('map').hidden = true; scenery(D.bg[k]); S.setSix(k === 'hex'); S.field(9, 9, k === 'hex' ? KINDS.hex.cells.map(c => KINDS.hex.world(...c)) : null, TONE[D.bg[k]]); closePages();
  for (const p of ['home', 'pause', 'over', 'how', 'ask', 'keys']) $(p).hidden = true; for (const p of ['hud', 'heat', 'keys2', 'tray']) $(p).hidden = false;
  $('hD').textContent = 'DARAJA'; $('hN').textContent = 'VAZIFA'; $('hX').textContent = 'ZAXIRA'; S.showBoard(true); S.showTitle(false, t);
  place = new Place(k, saved, api, L); bossShow(place.b.q); place.hud(); $('hS').textContent = num(place.b.score); fit();
  if (!D[k].seen) { D[k].seen = true; paused = true; rulesFor(k); } keep();
}
function finish(score) { // klassik va olti burchakda o'yin tugadi
  mode = 'over'; const me = place, d = D[me.kind], q = me.b.q, rec = !q && score > d.best; if (rec) d.best = score; d[q ? 'lrun' : 'run'] = null; keep(); buzz([40, 60, 90]);
  setTimeout(() => { if (place !== me || mode !== 'over') return; play.over(); result(rec, score, d.best, me.b.level, me.b.total, 'Tosh', me.b.price, q); }, 1300);
}
function result(rec, score, best, level, total, what, price, q) {
  $('oH').textContent = q ? 'Yana urinib ko‘ring!' : rec ? 'Yangi rekord!' : 'O‘yin tugadi'; $('oS').textContent = num(score); $('oB').textContent = rec ? '' : q ? `${q.goals.map(g => `${LABEL[g.t]}: ${g.got}/${g.need}`).join(', ')}` : `Rekord: ${num(best)}`; $('oB').hidden = rec;
  $('oL').textContent = level; $('oR').textContent = num(total); $('oR').nextSibling.textContent = what; $('oC').textContent = num(D.coins);
  const b = $('bRev'), h = D.items.life; b.textContent = h ? `Davom etish: 1 yurak (${h} ta bor)` : `Davom etish: ${price} tanga`; b.disabled = !h && D.coins < price; $('bH2').textContent = q && !q.day ? 'Darajalar' : 'Bosh sahifa'; $('over').hidden = false; if (rec) { play.best(); S.party(W, H); }
}
let askYes = null, askNo = null, askThird = null;
function ask(h, text, yes, ok, fn, no, fno, third, fthird) { askThird = fthird; $('aM').hidden = !third; $('aM').textContent = third || ''; $('aP').hidden = true; $('aH').textContent = h; $('aT').textContent = text; $('aT').hidden = !text; $('aY').textContent = yes; $('aY').disabled = !ok; $('aN').hidden = !no; $('aN').textContent = no || ''; askYes = fn; askNo = fno; $('ask').hidden = false; if (place) paused = true; }
function start(k) { // bosh sahifadan rejim tanlandi
  const s = store(k), lv = D.lv[k], n = Math.min(lv.open, COUNT), got = Object.values(lv.st).reduce((a, b) => a + b, 0);
  $('aP').hidden = true; ask(k === 'fall' ? 'Tetris' : NAMES[k], `Yulduzlar: ${got} / ${COUNT * 3}`, s.lrun ? s.lrun.q.day ? 'Davom etish: kunlik o‘yin' : `Davom etish: ${s.lrun.q.n}-daraja` : `Darajalar: ${n} / ${COUNT}`, true, () => s.lrun ? play1(k, s.lrun) : openMap(k), s.run ? 'Cheksiz: davom etish' : 'Cheksiz o‘yin', () => s.run ? endless(k) : play1(k), s.lrun ? 'Darajalar' : '', () => openMap(k));
}
const play1 = (k, run, L) => k === 'fall' ? begin(run, L) : beginPlace(k, run, L);
function endless(k) { const run = store(k).run, go = r => play1(k, r);
  run ? ask(k === 'fall' ? 'Tetris' : NAMES[k], `Chala o‘yin: ${num(run.score)} ochko`, 'Davom etish', true, () => go(run), 'Yangi o‘yin', () => go()) : go();
}
// --- Darajalar
const STAR = y => `<svg viewBox="0 0 24 24"${y ? ' class="y"' : ''}><path d="M12 2l3 6.700 7.300.7-5.500 4.900 1.600 7.200L12 17.700 5.600 21.500l1.600-7.200L1.700 9.400 9 8.700z"/></svg>`;
let mapK = 'fall', mapP = 0;
function openMap(k, p) {
  if (core || place) { home(); } mapK = k; const lv = D.lv[k]; mapP = clamp(p ?? Math.floor((Math.min(lv.open, COUNT) - 1) / 20), 0, 9); $('home').hidden = true; S.showTitle(false, t); $('map').hidden = false; $('map').dataset.k = k;
  $('mH').innerHTML = `${k === 'fall' ? 'Tetris' : NAMES[k]}<small>★ ${Object.values(lv.st).reduce((a, b) => a + b, 0)} / ${COUNT * 3}</small>`; $('mW').innerHTML = `${WORLDS[mapP]}<small>${mapP * 20 + 1}–${mapP * 20 + 20}</small>`;
  $('mP').style.visibility = mapP ? '' : 'hidden'; $('mN').style.visibility = mapP < 9 ? '' : 'hidden';
  $('grid').innerHTML = Array.from({ length: 20 }, (_, i) => { const n = mapP * 20 + i + 1, s = lv.st[n] || 0, no = n > lv.open, boss = n % 10 === 0; return `<button class="lv${boss ? ' b' : ''}${no ? ' no' : ''}${n === lv.open ? ' now' : ''}" data-n="${n}" aria-label="${n}-daraja${no ? ', yopiq' : ''}">${n}${boss ? `<span class="bm">${face((n / 10 - 1) % 5)}</span>` : ''}${no ? '' : `<i>${[1, 2, 3].map(x => STAR(x <= s)).join('')}</i>`}</button>`; }).join('');
}
function intro(k, n) { // daraja oldidan vazifa oynasi
  const L = level(k, n), x = tip(k, n); ask(L.boss ? `Boss: ${n}-daraja` : `${n}-daraja`, task(L) + '.' + (x ? `\n\n${x}` : ''), 'Boshlash', true, () => play1(k, null, L));
  if (L.boss) { $('aP').innerHTML = face(L.boss.who); $('aP').hidden = false; play.roar(); }
}
function victory() { // daraja o'tildi
  const b = place ? place.b : core, k = place ? place.kind : 'fall', q = b.q, n = q.n; if (q.day) return dayWon(b, q, k); const lv = D.lv[k], s = stars(q, PAR[k][n - 1]), old = lv.st[n] || 0, coins = (old ? 0 : q.boss ? 30 : 10) + Math.max(0, s - old) * 5, who = b;
  mode = 'won'; vis = null; const before = D.coins; lv.st[n] = Math.max(old, s); lv.open = Math.max(lv.open, Math.min(COUNT, n + 1)); D.coins += coins; store(k).lrun = null; note({ wins: 1, bosses: q.boss ? 1 : 0 }); keep();
  play.level(); S.party(W, H); buzz([30, 40, 30, 40, 80]); if (q.boss) { bossFx('dead'); play.bomb(.1); S.kick(.5); } shout(q.boss ? 'G‘ALABA!' : 'BARAKALLA!', q.boss ? `${q.boss.name} yengildi` : `${n}-daraja o‘tildi`, 2);
  setTimeout(() => {
    if ((place ? place.b : core) !== who || mode !== 'won') return;
    $('wH').textContent = q.boss ? 'Boss yengildi!' : `${n}-daraja o‘tildi!`; $('wS').innerHTML = [1, 2, 3].map(x => STAR(x <= s)).join(''); [...$('wS').children].forEach((e, i) => { e.style.animationDelay = .15 + i * .28 + 's'; if (i < s) play.star(i, .15 + i * .28); });
    $('wO').textContent = num(b.score); $('wC').textContent = coins ? `+${coins} tanga (jami ${num(D.coins)})` : `Jami ${num(D.coins)} tanga`; $('wN').hidden = n >= COUNT; $('wA').hidden = false; $('wM').textContent = 'Darajalar'; $('win').hidden = false; S.party(W, H);
  }, 1500);
}
function dayWon(b, q, k) { // kunlik o'yin yutildi
  mode = 'won'; vis = null; const g = dailyDone(); store(k).lrun = null; note({ wins: 1, bosses: q.boss ? 1 : 0 }); keep(); play.level(); S.party(W, H); if (q.boss) bossFx('dead'); shout('BARAKALLA!', 'kunlik o‘yin bajarildi', 2);
  setTimeout(() => { if ((place ? place.b : core) !== b || mode !== 'won') return; $('wH').textContent = 'Kunlik o‘yin bajarildi!'; $('wS').innerHTML = [1, 2, 3].map(() => STAR(true)).join(''); $('wO').textContent = num(b.score); $('wC').textContent = g ? `+${g} tanga, ketma-ket ${D.day.run} kun` : 'Bugungi sovg‘a olingan'; $('wN').hidden = true; $('wA').hidden = true; $('wM').textContent = 'Kunlik o‘yin'; $('win').hidden = false; play.best(); S.party(W, H); }, 1500);
}
const startDaily = L => { const s = store(L.kind); s.lrun && s.lrun.q.day === L.day ? play1(L.kind, s.lrun) : play1(L.kind, null, L); };
function begin(saved, L) {
  place = null; closePages(); scenery(D.bg.fall); $('hD').textContent = 'DARAJA'; S.setSix(false); S.field(W, H); $('hN').textContent = 'QATOR'; $('hX').textContent = 'KEYINGI'; $('nx').className = ''; $('hS').textContent = num(saved ? saved.score : 0); $('keys2').hidden = $('tray').hidden = $('ask').hidden = true;
  core = new Core(Math.random, saved, L); D[core.q ? 'lrun' : 'run'] = null; $('win').hidden = $('map').hidden = true; bossShow(core.q); if (!core.q) $('hN').textContent = 'QATOR'; mode = 'play'; paused = false; offs.clear(); kills = []; streaks = []; shown = core.score; sawBest = !!core.q || !D.best || core.score > D.best;
  for (const p of ['home', 'pause', 'over', 'how']) $(p).hidden = true;
  $('hud').hidden = $('heat').hidden = $('keys').hidden = false; S.showBoard(true); S.showTitle(false, t); fit(); hud(); arrive();
  if (!saved && !D.seen) { D.seen = true; paused = true; rulesFor('fall'); }
  keep();
}
function arrive() { // yangi shakl keldi
  fall = rest = resets = 0; nextIn = t;
  const p = core.p; if (!p) return end();
  vis = { id: p.id, x: p.x, y: p.y - 1.2, a: 0, tilt: 0 };
}
function touched() { if (core.landed && resets < 14) { rest = 0; resets++; } }
const live = () => core && mode === 'play' && !paused && core.p;
function go(dx) { if (!live()) return false; if (core.shift(dx, 0)) { play.move(); touched(); return true; } return false; }
function spin() {
  if (!live()) return;
  if (core.rotate(1)) { vis.a += Math.PI / 2; play.turn(); touched(); buzz(6); } else play.no();
  const s = $('kT').firstElementChild; spin.n = (spin.n || 0) + 360; s.style.transform = `rotate(${spin.n}deg)`;
}
function slam() {
  if (!live() || t < wait) return;
  const from = core.cells(), n = core.drop();
  const cols = new Map(); from.forEach(([x, y]) => cols.set(x, Math.min(y, cols.get(x) ?? 99)));
  cols.forEach((y, x) => streaks.push({ x, y0: y, y1: y + n, c: core.p.c, t: 0 }));
  vis.y = core.p.y; vis.x = core.p.x; vis.a = 0; S.kick(.05 + Math.min(n, 12) * .013); play.slam(n); buzz(14); settle(true);
}
function settle(hard) {
  const bottom = new Map(); core.cells().forEach(([x, y]) => bottom.set(x, Math.max(y, bottom.get(x) ?? -9)));
  const c = core.p.c, r = core.lock();
  if (!hard) play.soft();
  bottom.forEach((y, x) => S.dust(wx(x), wy(y) - .45, c, hard ? 5 : 2));
  r.put.forEach(([x, y]) => offs.set(y * W + x, { sq: 1 }));
  wait = t + .14; vis = null;
  if (core.over) return end();
  if (!r.full.length) { if (turnOver()) return; core.spawn(); arrive(); hud(); return keep(); }
  // qatorlar shakl tushgan joydan ikki chetga qarab yoriladi
  mode = 'clear';
  const mx = r.put.reduce((a, p) => a + p[0], 0) / r.put.length, my = r.full.reduce((a, b) => a + b, 0) / r.full.length;
  let last = 0;
  kills = r.kill.map(k => { const at = .1 + (k.by ? .2 + Math.hypot(k.x - mx, k.y - my) * .035 : Math.abs(k.x - mx) * .042 + Math.abs(k.y - my) * .02); last = Math.max(last, at); return { ...k, at, to: k.by ? k.c : c, done: false }; });
  [...kills].sort((a, b) => a.at - b.at).filter((_, i, a) => a.length < 14 || i % 2 === 0).slice(0, 18).forEach((k, i) => play.crack(i, k.at, core.combo));
  play.chord(r.full.length); if (core.combo > 1) play.combo(core.combo);
  r.thaw.forEach(([x, y], i) => setTimeout(() => S.shatter(wx(x), wy(y), 6, 7, .7), 160 + i * 40)); if (r.thaw.length) play.thaw(.16);
  if (r.zaps.length) { play.zap(.2); setTimeout(() => r.zaps.forEach(([x]) => S.beam(wx(x), 0, 0, H)), 200); }
  if (r.rains.length) { play.rain(.2); setTimeout(() => r.rains.forEach(([x, y]) => r.kill.forEach(k => { const dx = k.x - x, dy = -(k.y - y), l = Math.hypot(dx, dy); if (l > .5) S.beam(wx(x) + dx / 2, wy(y) + dy / 2, Math.atan2(dy, dx) - Math.PI / 2, l, [0xff5a6a, 0x5a9aff, 0x5aff7a, 0xffe25a, 0xc07aff, 0xffa04a][k.c]); })), 180); }
  if (r.bombs.length) { play.bomb(.24); setTimeout(() => S.kick(.4), 240); buzz([20, 40, 60]); } else buzz(22);
  if (r.coins) { play.coin(.35); D.coins += r.coins; }
  note({ gems: r.kill.length, line: r.full.length, combo: core.combo, bombs: r.bombs.length, zaps: r.zaps.length, rains: r.rains.length, fire: r.fire ? 1 : 0 });
  S.kick(.04 + r.full.length * .035);
  shout(r.name || `+${num(r.gain)}`, (r.name ? `+${num(r.gain)}` : '') + (r.coins ? `\n+${r.coins} tanga` : ''), c);
  if (r.fire) setTimeout(() => { play.fire(); shout('OLOV!', 'ochko ×2', 5); }, 900);
  if (r.levelUp) setTimeout(() => { if (core && !core.over) { play.level(); shout(`DARAJA ${core.level}`, 'tezroq!', 1); S.party(W, H); } }, r.fire ? 1900 : 850);
  hud(); quake = last + .16;
}
function turnOver() { // boss hujumi, pastdan qator; true bo'lsa, o'yin shu yerda to'xtadi
  const a = core.after(); if (a.won) { hud(); victory(); return true; }
  if (a.hit) { bossFx('atk'); play.roar(); shout('HUJUM!', a.rise ? 'qator ko‘tarildi' : 'toshlar muzladi', 0); }
  if (a.rise) { play.rise(); S.kick(.22); offs.clear(); for (let y = 0; y < R; y++) for (let x = 0; x < W; x++) if (core.grid[y][x]) offs.set(y * W + x, { up: 1 }); if (!a.hit) shout('DIQQAT', 'qator ko‘tarildi', 5); }
  if (a.cold.length) { play.frost(); a.cold.forEach(([x, y]) => S.dust(wx(x), wy(y), 6, 8)); }
  if (core.over) { end(); return true; } return false;
}
function cleared() {
  offs.clear(); for (const [x, y, n] of core.collapse()) offs.set(y * W + x, { dy: n, v: 0 });
  kills = []; mode = 'play';
  if (core.over || turnOver()) return core.over && end();
  if (!core.spawn()) return end();
  arrive(); hud(); keep();
}
function end() {
  mode = 'over'; vis = null; play.over(); buzz([40, 60, 90]);
  const rec = !core.q && core.score > D.best; if (rec) D.best = core.score; D[core.q ? 'lrun' : 'run'] = null; keep();
  const id = core;
  setTimeout(() => {
    if (core !== id || mode !== 'over') return;
    result(rec, core.score, D.best, core.level, core.total, 'Qator', core.price, core.q);
  }, 1100);
}
function revive() {
  const pay = p => { if (D.items.life > 0) { D.items.life--; return true; } if (D.coins < p) return false; D.coins -= p; return true; };
  if (place) { if (mode !== 'over' || !pay(place.b.price)) return; $('over').hidden = true; mode = 'play'; place.revive(); return; }
  if (mode !== 'over' || !pay(core.price)) return;
  const k = core.revive(); $('over').hidden = true; mode = 'clear'; play.bomb(0); S.kick(.4);
  kills = k.map(c => ({ ...c, at: .05 + c.x * .03 + (R - 1 - c.y) * .05, to: c.c, done: false })); quake = .75; shout('OXIRGI IMKON', `pastki ${core.cut} qator`, 5); keep();
}
function home() {
  keep(); core = place = null; mode = 'home'; paused = false; shopK = null; scenery('osmon'); closePages(); S.setSix(false); vis = null; kills = []; streaks = [];
  for (const p of ['hud', 'heat', 'keys', 'keys2', 'tray', 'pause', 'over', 'ask', 'win', 'map', 'boss']) $(p).hidden = true;
  $('edge').className = ''; $('home').hidden = false; S.showBoard(false); S.showTitle(true, t); fit();
  chip(); document.querySelectorAll('.md').forEach(b => { const d = b.dataset.k === 'fall' ? D : D[b.dataset.k]; b.querySelector('small').textContent = `${Math.min(D.lv[b.dataset.k].open, COUNT)}-daraja` + (d.best ? `, rekord ${num(d.best)}` : ''); });
}
function pause(v) { if (!(core || place) || (mode !== 'play' && mode !== 'clear') || !$('ask').hidden) return; if (v && place && place.drag) { place.drag = null; place.over3 = false; place.mark(); } paused = v; hold = null; $('pause').hidden = !v; const q = (place ? place.b : core).q; $('pL').textContent = q ? 'Bajarildi' : 'Rekord'; $('pB').textContent = q ? q.goals.map(g => `${g.got}/${g.need}`).join(', ') : num(place ? Math.max(D[place.kind].best, place.b.score) : Math.max(D.best, core.score)); $('pT').hidden = !q; if (q) $('pT').textContent = `${q.day ? 'Kunlik o‘yin' : `${q.n}-daraja`}: ${task({ boss: q.boss, goals: q.goals })}.`; $('bMaps').hidden = !q || !!q.day; $('pC').textContent = num(D.coins); if (v) keep(); }

// --- Har kadr
function step(dt) {
  t += dt;
  if (core && !paused) {
    if (hold && t > hold.at) { if (go(hold.dx)) hold.at = t + .045; else hold.at = t + .03; }
    if (core.fire > 0 && mode === 'play') { core.fire = Math.max(0, core.fire - dt); $('heat').firstChild.style.width = core.fire * 10 + '%'; if (Math.random() < dt * 26) S.ember((Math.random() - .5) * (W + 1), -H / 2 - .5); }
    if (mode === 'play' && core.p) {
      if (core.landed) { rest += dt; fall = 0; if (rest > .5) settle(false); }
      else { fall += dt; while (core && core.p && fall > core.speed && !core.landed) { fall -= core.speed; core.shift(0, 1); } }
    } else if (mode === 'clear') {
      quake -= dt;
      for (const k of kills) { k.at -= dt; if (!k.done && k.at <= 0) { k.done = true; S.shatter(wx(k.x), wy(k.y), k.to, kills.length > 30 ? 6 : kills.length > 18 ? 8 : 11, k.by ? 1.5 : 1); } }
      if (quake <= 0) cleared();
    }
    const high = core.height, bad = mode !== 'over' && mode !== 'won' && high >= H - 3 && core.fire <= 0;
    const cls = core.fire > 0 && mode !== 'over' && mode !== 'won' ? 'fire' : bad ? 'bad' : ''; if ($('edge').className !== cls) $('edge').className = cls;
    if (bad && (beat -= dt) < 0) { beat = .95; play.heart(); }
    if (shown !== core.score) { shown = Math.abs(core.score - shown) < 1 ? core.score : shown + (core.score - shown) * Math.min(1, dt * 9); $('hS').textContent = num(shown); }
    if (!sawBest && core.score > D.best && mode === 'play') { sawBest = true; shout('REKORD!', num(core.score), 3); play.best(); }
  }
  const fire = core ? core.fire : place ? place.b.fire : 0;
  S.hot.value += ((fire > 0 ? .95 + .25 * Math.sin(t * 11) : .42) - S.hot.value) * Math.min(1, dt * 8);
  place ? place.step(paused ? 0 : dt) : core ? drawGame(paused ? 0 : dt) : shopK ? drawShop() : openPage() ? 0 : drawHome(dt); S.skin.value = place || core || shopK ? SKINS.findIndex(x => x[0] === D.skin) : 0;
  S.frame(paused ? 0 : dt, t);
}
let twinkle = [], tw = 0;
function drawGame(dt) {
  const k60 = 1 - Math.exp(-dt * 34), dead = new Map(kills.map(k => [k.y * W + k.x, k])), gray = mode === 'over', solid = [];
  for (let y = 0; y < R; y++) for (let x = 0; x < W; x++) {
    const g = core.grid[y][x]; if (!g) continue;
    const id = y * W + x, k = dead.get(id), o = offs.get(id); let sx = 1, sy = 1, dy = 0, white = 0, c = g.c, s = 1;
    if (k) { if (k.done) continue; const q = clamp(1 - k.at / .1, 0, 1); if (q > 0) { c = k.to; s = 1 + q * .14; white = q * .4; } }
    if (o) {
      if (o.up) { o.up -= dt * 5; if (o.up <= 0) offs.delete(id); else dy = -o.up; }
      if (o.dy) { o.v += dt * 60; o.dy -= o.v * dt; if (o.dy <= 0) { o.dy = 0; o.sq = .7; } dy = o.dy; }
      if (o.sq) { o.sq -= dt * 5.5; if (o.sq <= 0) offs.delete(id); else { const q = Math.sin(o.sq * Math.PI) * .13; sy = 1 - q; sx = 1 + q * .5; white = Math.max(white, o.sq * .4); } }
    }
    if (y >= TOP || dy === 0) S.gem(c, wx(x), wy(y) + dy - (1 - sy) * .45, { sx, sy, s, white, sp: g.s, ice: g.i, t, shadow: 1 });
    solid.push([wx(x), wy(y)]);
  }
  if ((tw -= dt) < 0 && solid.length && !gray) { tw = .35; const [x, y] = solid[Math.floor(Math.random() * solid.length)]; twinkle.push({ x: x - .22, y: y + .24, t: 0 }); }
  twinkle = twinkle.filter(s => (s.t += dt) < .8); for (const s of twinkle) { const q = Math.sin(s.t / .8 * Math.PI); S.spark(s.x, s.y, q * .95, 0xffffff, q, s.t); }
  streaks = streaks.filter(s => (s.t += dt) < .22); for (const s of streaks) S.trail(s.c, wx(s.x), wy(s.y1) + (s.y1 - s.y0) * s.t / .22, (s.y1 - s.y0) * (1 - s.t / .22) + .4);
  const p = core.p;
  if (p && vis) {
    vis.tilt += ((p.x - vis.x) * .35 - vis.tilt) * k60; vis.x += (p.x - vis.x) * k60; vis.y += (p.y - vis.y) * (1 - Math.exp(-dt * 20)); vis.a *= Math.exp(-dt * 20);
    const g = core.ghost(); if (g.y !== p.y) for (const [x, y] of core.cells(g)) if (y >= TOP) S.ghost(p.c, wx(x), wy(y), .5 + .5 * Math.sin(t * 6));
    const m = (SHAPES[p.k].n - 1) / 2, a = vis.a, co = Math.cos(a), si = Math.sin(a), glow = core.landed ? .12 + .12 * Math.sin(t * 22) : 0;
    turn(SHAPES[p.k].cells, SHAPES[p.k].n, p.r).forEach(([x, y], i) => { const dx = x - m, dy = -(y - m); if (wy(vis.y + m) + dx * si + dy * co > roof) return; S.gem(p.c, wx(vis.x + m) + dx * co - dy * si, wy(vis.y + m) + dx * si + dy * co, { z: .3, r: a, tilt: clamp(vis.tilt, -.4, .4), white: glow, sp: i === p.at ? p.sp : 0, t, shadow: 1 }); });
  }
  const n = core.next, sh = SHAPES[n.k], xs = sh.cells.map(c => c[0]), ys = sh.cells.map(c => c[1]), w = Math.max(...xs) - Math.min(...xs) + 1, h = Math.max(...ys) - Math.min(...ys) + 1;
  const q = clamp((t - nextIn) * 5, 0, 1), sz = Math.min(15.5, 74 / w, 31 / h) / px, pop = 1 + Math.sin(q * Math.PI) * .25;
  sh.cells.forEach(([x, y], i) => S.gem(n.c, nxAt[0] + (x - (Math.min(...xs) + Math.max(...xs)) / 2) * sz * pop, nxAt[1] - (y - (Math.min(...ys) + Math.max(...ys)) / 2) * sz * pop, { s: sz * pop, sp: i === n.at ? n.sp : 0, t }));
}
let shopK = null; // do'kondagi jonli ko'rgazma: qaysi rejim manzarasi
function drawShop() {
  const r = $('sview').getBoundingClientRect(), w = innerWidth, h = innerHeight, X = x => (x - w / 2) / px, Y = y => (h / 2 - y) / px, s = Math.min(r.width / 7, r.height / 2.5) / px, hex = shopK === 'hex';
  for (let i = 0; i < 12; i++) { const six = hex, row = Math.floor(i / 6), x = X(r.left + r.width / 2) + (i % 6 - 2.5 + (six ? (row - .5) * .5 : 0)) * s * 1.1, y = Y(r.top + r.height / 2) + (.5 - row) * s * (six ? .95 : 1.1) + Math.sin(t * 2 + i) * .03; S.setSix(six); S.gem((i * 5 + row) % 6, x, y, { s, tilt: Math.sin(t * 1.4 + i * .5) * .35, t }); }
  S.setSix(false);
}
const rain = Array.from({ length: 9 }, (_, i) => ({ k: i, c: i % 6, x: (i * 3.7 % 9) - 4.2, y: 10 - i * 2.4, v: .7 + (i * .37 % 1), a: i, w: (i % 2 ? 1 : -1) * (.3 + i * .05) }));
function drawHome(dt) { // bosh sahifada shakllar aylanib tushadi
  S.moveTitle(t);
  for (const r of rain) {
    r.y -= r.v * dt; r.a += r.w * dt; if (r.y < -11) { r.y = 11; r.x = Math.random() * 8.4 - 4.2; r.c = (r.c + 1) % 6; r.k = Math.floor(Math.random() * SHAPES.length); }
    const s = SHAPES[r.k], m = (s.n - 1) / 2, co = Math.cos(r.a), si = Math.sin(r.a);
    for (const [x, y] of s.cells) { const dx = (x - m) * .8, dy = (m - y) * .8; S.gem(r.c, r.x + dx * co - dy * si, r.y + dx * si + dy * co, { s: .8, r: r.a, z: -1.5 }); }
  }
}

// --- Boshqaruv: tugmalar
const press = (id, down, up) => {
  const b = $(id), off = () => { b.classList.remove('on'); up && up(); };
  b.addEventListener('pointerdown', e => { e.preventDefault(); wake(); try { b.setPointerCapture(e.pointerId); } catch (x) {} b.classList.add('on'); down(); });
  b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
  b.addEventListener('click', e => { if (e.detail === 0) { down(); up && up(); } });        // klaviatura va yordamchi vositalar
};
const run = dx => { go(dx); hold = { dx, at: t + .19 }; }, stop = dx => () => { if (hold && hold.dx === dx) hold = null; };
press('kL', () => run(-1), stop(-1)); press('kR', () => run(1), stop(1)); press('kT', spin); press('kD', slam);
// maydonda barmoq: yonga surish, bosish = aylantirish, pastga surish / siltash
let f = null;
press('kG', () => place && !paused && place.spin()); press('kU', () => place && !paused && place.undo()); press('kB', () => place && !paused && place.bombKey());
for (const [ev, fn] of [['pointerdown', 'down'], ['pointermove', 'move'], ['pointerup', 'up'], ['pointercancel', 'up']]) addEventListener(ev, e => {
  if (!place || (paused && fn !== 'up')) return; if (fn === 'down') { if (e.target.closest('button,.page')) return; e.preventDefault(); wake(); } place[fn](e);
});
const pad = $('pad');
pad.addEventListener('pointerdown', e => { wake(); if (f || !live()) return; f = { p: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), id: core.p.id, moved: false, dn: false, trk: [[performance.now(), e.clientY]] }; try { pad.setPointerCapture(e.pointerId); } catch (x) {} });
pad.addEventListener('pointermove', e => {
  if (!f || e.pointerId !== f.p || !live()) return;
  const now = performance.now(), dx = e.clientX - f.x, dy = e.clientY - f.y, u = Math.max(24, px * .86);
  f.trk.push([now, e.clientY]); while (f.trk.length > 2 && now - f.trk[0][0] > 110) f.trk.shift();
  if (Math.hypot(e.clientX - f.x0, e.clientY - f.y0) > 11) f.moved = true;
  if (core.p.id !== f.id) { f.id = core.p.id; f.y = e.clientY; f.old = true; }
  if (!f.dn && Math.abs(dx) >= u * (f.side ? 1 : .6) && Math.abs(dx) > Math.abs(dy) * .8) { const s = Math.sign(dx); f.side = true; go(s); f.x += s * u; f.y = e.clientY; }
  else if (!f.old && dy >= u && dy > Math.abs(dx) * 1.2) { f.dn = true; if (core.shift(0, 1)) { fall = 0; core.score++; } f.y += u; f.x = e.clientX; }
});
const lift = e => {
  if (!f || e.pointerId !== f.p) return; const g = f; f = null; if (e.type !== 'pointerup' || !live()) return;
  const now = performance.now(), [t0, y0] = g.trk[0], v = (e.clientY - y0) / Math.max(16, now - t0);
  if (!g.moved && now - g.t < 350) spin();
  else if (!g.old && !g.side && v > .75 && e.clientY - g.y0 > 34) slam();
};
pad.addEventListener('pointerup', lift); pad.addEventListener('pointercancel', lift);
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key;
  if (live()) {
    if (k === 'ArrowLeft' || k === 'ArrowRight') { e.preventDefault(); if (!e.repeat) run(k === 'ArrowLeft' ? -1 : 1); return; }
    if (k === 'ArrowUp') { e.preventDefault(); if (!e.repeat) spin(); return; }
    if (k === 'ArrowDown') { e.preventDefault(); if (core.shift(0, 1)) { fall = 0; core.score++; } return; }
    if (k === ' ') { e.preventDefault(); if (!e.repeat) slam(); return; }
  }
  if (place && !paused && mode === 'play') { if (k === 'r' || k === 'ArrowUp' || k === ' ') { e.preventDefault(); place.spin(); return; } if (k === 'z') return place.undo(); if (k === 'b') return place.bombKey(); }
  if ((k === 'p' || k === 'P' || k === 'Escape') && $('how').hidden) pause(!paused);
});
addEventListener('keyup', e => { if (e.key === 'ArrowLeft') stop(-1)(); if (e.key === 'ArrowRight') stop(1)(); });
for (const ev of ['touchmove', 'gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(ev, e => { if (!e.target.closest || !e.target.closest('.card,.body')) e.preventDefault(); }, { passive: false });

const tap = (id, fn) => $(id).addEventListener('click', () => { wake(); play.tap(); fn(); });
document.querySelectorAll('.md').forEach(b => b.addEventListener('click', () => { wake(); play.tap(); start(b.dataset.k); }));
const now = () => { const k = place ? place.kind : 'fall', q = (place ? place.b : core).q; return [k, q && q.n]; }, again = () => { const [k, n] = now(), q = (place ? place.b : core).q; play1(k, null, q && q.day ? daily() : n ? level(k, n) : null); };
tap('aM', () => { $('ask').hidden = true; paused = false; askThird && askThird(); }); tap('mX', () => { $('map').hidden = true; home(); }); tap('mP', () => openMap(mapK, mapP - 1)); tap('mN', () => openMap(mapK, mapP + 1));
$('grid').addEventListener('click', e => { const b = e.target.closest('.lv'); if (!b) return; wake(); if (b.classList.contains('no')) return play.no(); play.tap(); intro(mapK, +b.dataset.n); });
tap('wN', () => { const [k, n] = now(); openMap(k); intro(k, n + 1); }); const dayQ = () => ((place ? place.b : core).q || {}).day, toMap = () => { const [k, n] = now(), d = dayQ(); if (d) { home(); show('daily'); } else openMap(k, Math.floor((n - 1) / 20)); };
tap('wM', toMap); tap('bMaps', toMap); tap('wA', again);
tap('aY', () => { $('ask').hidden = true; paused = false; askYes && askYes(); }); tap('aN', () => { $('ask').hidden = true; paused = false; askNo && askNo(); }); tap('aX', () => { $('ask').hidden = true; paused = false; });
tap('bPause', () => pause(true)); tap('bBack', () => pause(false)); tap('bAgain', again); tap('bHome', home); tap('bRule', () => { $('pause').hidden = true; rulesFor(place ? place.kind : 'fall'); });
tap('bRe', again); tap('bH2', () => { now()[1] && !dayQ() ? toMap() : home(); }); tap('bRev', revive);
tap('bOk', () => { $('how').hidden = true; if (core || place) paused = false; });
const SPK = ['<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4.500v-15L8 9zM16.500 9l5 6M21.500 9l-5 6"/></svg>', '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4.500v-15L8 9zM16.500 8.500a5 5 0 0 1 0 7M19 5.500a9 9 0 0 1 0 13"/></svg>'];
const snd = () => { document.querySelectorAll('.snd').forEach(b => { b.textContent = `Ovoz: ${sound.on ? 'yoqilgan' : 'o‘chirilgan'}`; }); $('bSnd').innerHTML = SPK[+sound.on]; };
document.querySelectorAll('.snd,#bSnd').forEach(b => b.addEventListener('click', () => { sound.on = ALL.sound = !sound.on; wake(); play.tap(); snd(); keep(); })); snd();
setup({ num, play, keep: () => keep(), ask: (...a) => ask(...a), home: () => home(), startDaily, tap: () => { wake(); play.tap(); }, changed: () => {}, page: id => { S.showTitle(false, t); if (id !== 'shop') { shopK = null; scenery('osmon'); } }, preview: k => { shopK = k; scenery(k ? D.bg[k] : 'osmon'); fit(); } });
addEventListener('keydown', e => { if (e.key === 'Tab') document.body.classList.add('kb'); }); addEventListener('pointerdown', () => document.body.classList.remove('kb'), true);
document.addEventListener('visibilitychange', () => { if (document.hidden && (core || place) && !paused) pause(true); keep(); });
addEventListener('pagehide', keep);
window.tetrizBack = () => { if (!$('how').hidden) { $('bOk').click(); return true; } if (!$('ask').hidden) { $('aX').click(); return true; } if (!$('edit').hidden) { $('eX').click(); return true; } if (openPage()) { document.querySelector(`#${openPage()} .pback`).click(); return true; } if (!$('map').hidden) { $('mX').click(); return true; } if (core || place) { paused || mode === 'over' ? home() : pause(true); return true; } return false; };

// --- Boshlash
$('ray').innerHTML = Array.from({ length: 14 }, (_, i) => `<i style="transform:rotate(${i * 360 / 14}deg)"></i>`).join('');
home(); $('load').remove(); if (!D.name) edit(ALL.cur);
document.fonts && document.fonts.ready.then(fit);
window.tz = { get core() { return core; }, get place() { return place; }, beginPlace, home, openMap, intro, play1, level, victory, get mode() { return mode; }, get px() { return px; }, get D() { return D; }, ALL, show, daily, startDaily, note, step, begin, slam, spin, go, end, revive, S, set paused(v) { paused = v; }, hud };
let last = performance.now(), slow = 0, cnt = 0;
function loop(now) {
  requestAnimationFrame(loop); if (window.__stop) { last = now; return; }
  const raw = (now - last) / 1000; last = now; step(Math.min(raw, .05));
  if (raw < .2 && (core || place) && !paused) { cnt++; if (raw > .024) slow++; if (cnt >= 90) { if (slow > 45 && dpr > 1.25) { dpr = Math.max(1.25, dpr * .8); fit(); } cnt = slow = 0; } } // sekin telefonda aniqlikni biroz kamaytiradi
}
requestAnimationFrame(loop);
