// O'yinchilar, do'kon, kunlik o'yin, yutuqlar va reyting. Hamma natija shu telefonda saqlanadi.
import { COUNT, level, task, WORLDS } from './levels.js';
import { face } from './boss.js';

const $ = i => document.getElementById(i), KEY = 'tetriz3d.v2', OLD = 'tetriz3d.v1';
export const NAME = { fall: 'Tetris', kv: 'Klassik-Tetris', hex: 'Olti burchak-Tetris' }, KIND = ['fall', 'kv', 'hex'];
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const base = () => ({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: '', face: 0, best: 0, coins: 50, seen: false, run: null, lrun: null, kv: { best: 0, run: null, lrun: null, seen: false }, hex: { best: 0, run: null, lrun: null, seen: false }, lv: {}, own: [], skin: 'asl', bg: { fall: 'osmon', kv: 'bog', hex: 'lavanda' }, items: { bomb: 0, undo: 0, life: 0 }, day: { last: '', run: 0, best: 0 }, medals: [], stat: {} });
const fill = p => { // eski yoki chala yozuvni to'ldiradi
  const b = base(), o = Object.assign({}, b, p); for (const k of ['kv', 'hex', 'bg', 'items', 'day', 'stat']) o[k] = Object.assign({}, b[k], p[k]);
  o.lv = {}; for (const k of KIND) o.lv[k] = Object.assign({ open: 1, st: {} }, p.lv && p.lv[k]); return o;
};
const read = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
export const ALL = (() => { const v = read(KEY); if (v && Array.isArray(v.list) && v.list.length) return { sound: v.sound !== false, cur: Math.min(v.cur || 0, v.list.length - 1), list: v.list.map(fill) }; const o = read(OLD); return { sound: !o || o.sound !== false, cur: 0, list: [fill(o || {})] }; })();
export let D = ALL.list[ALL.cur];
export const write = () => { try { localStorage.setItem(KEY, JSON.stringify(ALL)); } catch (e) {} };
export const starsOf = (p, k) => (k ? [k] : KIND).reduce((a, x) => a + Object.values(p.lv[x].st).reduce((s, v) => s + v, 0), 0);
const bestOf = (p, k) => k === 'fall' ? p.best : p[k].best;

// --- Qiyofalar: kulib turgan toshlar
const LOOK = [['#ff8a9a', '#d00020', '#7d0013'], ['#7fb0ff', '#0f56ff', '#062f9c'], ['#7fe8a0', '#00992a', '#005a18'], ['#ffe88a', '#f5b400', '#8f5f00'], ['#c79bff', '#7a14d8', '#43007f'], ['#ffc08a', '#ff7200', '#a34300'], ['#a5f0ff', '#12b0d8', '#0a5f78'], ['#ffb3dc', '#f0429c', '#8f1650']];
const WEAR = ['<path d="M30 24L26 6l12 8 12-12 12 12 12-8-4 18z" fill="#ffd21a" stroke="#a36a00" stroke-width="3" stroke-linejoin="round"/>', '<path d="M24 28C24 8 76 8 76 28L96 32H24z" fill="#e0261a" stroke="#7d0013" stroke-width="3" stroke-linejoin="round"/>', '<path d="M50 24C46 14 48 8 54 2M50 12c-8-8-16-6-18-2 4 6 12 6 18 2z" fill="#5fd35f" stroke="#1f7a2a" stroke-width="3"/>', '<path d="M18 52C14 14 86 14 82 52" fill="none" stroke="#2b3340" stroke-width="7"/><rect x="8" y="46" width="14" height="24" rx="6" fill="#ff4f6a" stroke="#2b3340" stroke-width="3"/><rect x="78" y="46" width="14" height="24" rx="6" fill="#ff4f6a" stroke="#2b3340" stroke-width="3"/>',
  '<path d="M50 20L26 6v24zM50 20L74 6v24z" fill="#ff6fb5" stroke="#8f1650" stroke-width="3" stroke-linejoin="round"/><circle cx="50" cy="19" r="6" fill="#fff" stroke="#8f1650" stroke-width="3"/>', '<path d="M20 30L50 -4l30 34z" fill="#3f9cff" stroke="#083f9e" stroke-width="3" stroke-linejoin="round"/><circle cx="50" cy="-2" r="6" fill="#ffe14a" stroke="#a36a00" stroke-width="2.500"/>', '<path d="M22 28h56l-6-20H28z" fill="#2b3340" stroke="#0d1420" stroke-width="3"/><path d="M12 29h76" stroke="#0d1420" stroke-width="6" stroke-linecap="round"/><path d="M27 21h46" stroke="#e0261a" stroke-width="5"/>', '<path d="M34 26l-6-18 14 10L50 2l8 16 14-10-6 18z" fill="#fff" stroke="#f0429c" stroke-width="3" stroke-linejoin="round"/>'];
let uid = 0;
export const avatar = i => { const [a, b, c] = LOOK[i % 8], u = ++uid; return `<svg class="av" viewBox="0 -10 100 108"><defs><linearGradient id="av${u}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><path d="M28 24H72L92 44V72L72 94H28L8 72V44Z" fill="url(#av${u})" stroke="${c}" stroke-width="4" stroke-linejoin="round"/><path d="M28 24L36 38H64L72 24M36 38L8 44M64 38L92 44" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2.500"/><circle cx="35" cy="56" r="9" fill="#fff"/><circle cx="65" cy="56" r="9" fill="#fff"/><circle cx="36" cy="57" r="5" fill="#1b1430"/><circle cx="64" cy="57" r="5" fill="#1b1430"/><circle cx="38" cy="55" r="1.800" fill="#fff"/><circle cx="66" cy="55" r="1.800" fill="#fff"/><path d="M34 72Q50 90 66 72Q50 78 34 72Z" fill="#7a1028" stroke="${c}" stroke-width="2.500" stroke-linejoin="round"/>${WEAR[i % 8]}</svg>`; };
export const COIN = '<svg class="co" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.500" fill="#ffc21a" stroke="#a86200" stroke-width="2"/><circle cx="12" cy="12" r="6.500" fill="none" stroke="#fff3b0" stroke-width="2"/></svg>';
const STAR = '<svg class="co" viewBox="0 0 24 24"><path d="M12 2l3 6.700 7.300.7-5.500 4.900 1.600 7.200L12 17.700 5.600 21.500l1.600-7.200L1.700 9.400 9 8.700z" fill="#ffd21a" stroke="#a86200" stroke-width="1.500"/></svg>';

// --- Do'kon
export const SKINS = [['asl', 'Asl javohir', 0], ['konfet', 'Konfet', 150], ['marmar', 'Marmar', 250], ['neon', 'Neon', 400], ['yulduz', 'Yulduzli', 600], ['kamalak', 'Kamalak', 900]];
export const SCENES = [['osmon', 'Ko‘k osmon', 0], ['bog', 'Bahor bog‘i', 0], ['lavanda', 'Lavanda dalasi', 0], ['dengiz', 'Dengiz bo‘yi', 200], ['tong', 'Tong shafag‘i', 300], ['gul', 'Asalari gulzori', 400], ['muz', 'Muz saroyi', 500]];
const ITEMS = [['bomb', '3 ta bomba', 'Klassik va Olti burchakda', 45, 3, '<svg viewBox="0 0 24 24"><circle cx="10.500" cy="14" r="7.500" fill="#20242c"/><path d="M15.500 9l3-3" stroke="#c88a00" stroke-width="2.500"/><path d="M19 2.500v3M21.500 6h-2" stroke="#ff8a00" stroke-width="2"/></svg>'], ['undo', '3 ta qaytarish', 'Klassik va Olti burchakda', 45, 3, '<svg viewBox="0 0 24 24"><path d="M4 9h10a5.500 5.500 0 0 1 0 11h-4M8.500 4.500L4 9l4.500 4.500" stroke="#0f62b8" stroke-width="3.200" fill="none"/></svg>'], ['life', '1 ta yurak', 'Yutqazganda bepul davom etasiz', 40, 1, '<svg viewBox="0 0 24 24"><path d="M12 21C3 15 2 10 3 7c1.500-4 7-4 9 0 2-4 7.500-4 9 0 1 3 0 8-9 14z" fill="#ff2f55" stroke="#8c0f2a" stroke-width="1.500"/></svg>']];
const has = id => D.own.includes(id) || [...SKINS, ...SCENES].some(x => x[0] === id && !x[2]);

// --- Yutuqlar
const lvMax = () => Math.max(...KIND.map(k => D.lv[k].open)) - 1, ST = (k, n) => () => (D.stat[k] || 0) >= n, FC = k => () => face(k);
const IC = { star: STAR, bomb: ITEMS[0][5], fire: '<svg viewBox="0 0 24 28"><path d="M12 26C5 26 2 21.500 2 17 2 11 7 9 8 2c5 2 6 6 6 9 1-1 2-2 2-4 4 3 6 7 6 11 0 5-4 8-10 8z" fill="#ff6a00"/><path d="M12 24c-3 0-5-2-5-5s3-4 4-7c3 2 6 4 6 7s-2 5-5 5z" fill="#ffd84a"/></svg>', zap: '<svg viewBox="0 0 24 24"><path d="M13.500 1.500L4 13.500h6L8 22.500l11-13h-6.500z" fill="#ffd21a" stroke="#a86200" stroke-width="1.500" stroke-linejoin="round"/></svg>', rain: '<svg viewBox="0 0 24 24" fill="none" stroke-width="2.600"><path d="M2 19a10 10 0 0 1 20 0" stroke="#ff2a3a"/><path d="M4.600 19a7.400 7.400 0 0 1 14.800 0" stroke="#ffb01a"/><path d="M7.200 19a4.800 4.800 0 0 1 9.600 0" stroke="#2ed04a"/><path d="M9.800 19a2.200 2.200 0 0 1 4.400 0" stroke="#2a8cff"/></svg>', gem: '<svg viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 13L2 9z" fill="#3f9cff" stroke="#083f9e" stroke-width="1.500" stroke-linejoin="round"/><path d="M2 9h20M9 9l3 13 3-13-3-6z" fill="#9fd0ff" stroke="#083f9e" stroke-width="1"/></svg>', day: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="3" fill="#fff" stroke="#0f62b8" stroke-width="2"/><path d="M3 10h18" stroke="#ff4a3a" stroke-width="4"/><path d="M8 2.500v4M16 2.500v4" stroke="#0f62b8" stroke-width="2.500"/><path d="M8.500 15.500l2.500 2.500 4.500-4.500" stroke="#12a04a" stroke-width="2.500" fill="none"/></svg>', cup: '<svg viewBox="0 0 24 24"><path d="M7 3h10v7a5 5 0 0 1-10 0zM7 5H3c0 4 1.500 6 4 6M17 5h4c0 4-1.500 6-4 6M12 15v4M7.500 21h9" fill="#ffd21a" stroke="#a86200" stroke-width="1.800" stroke-linejoin="round"/></svg>' };
export const MEDALS = [
  ['win1', 'Birinchi g‘alaba', '1 ta darajani o‘ting', 20, IC.star, ST('wins', 1)], ['boss1', 'Boss yenguvchi', 'Birinchi bossni yenging', 40, 0, ST('bosses', 1)], ['boss10', 'Bosslar ustasi', '10 ta bossni yenging', 150, 1, ST('bosses', 10)],
  ['combo3', 'Kombo ×3', 'Ketma-ket 3 marta qator yo‘qoting', 20, IC.fire, ST('combo', 3)], ['combo5', 'Kombo ×5', 'Ketma-ket 5 marta qator yo‘qoting', 60, IC.fire, ST('combo', 5)], ['fire10', 'Olov yurak', '10 marta olov yoqing', 80, IC.fire, ST('fire', 10)],
  ['line3', 'Uch birdan', '3 ta qatorni birdan yo‘qoting', 50, IC.gem, ST('line', 3)], ['bomb25', 'Portlovchi', '25 ta bomba portlating', 60, IC.bomb, ST('bombs', 25)], ['zap10', 'Chaqmoqchi', '10 ta chaqmoq uring', 60, IC.zap, ST('zaps', 10)], ['rain5', 'Kamalak ovchisi', '5 ta kamalak yoring', 80, IC.rain, ST('rains', 5)],
  ['gem1k', 'Zargar', '1 000 ta tosh yoring', 50, IC.gem, ST('gems', 1000)], ['gem10k', 'Bosh zargar', '10 000 ta tosh yoring', 200, IC.gem, ST('gems', 10000)],
  ['st50', '50 yulduz', '50 ta yulduz to‘plang', 50, IC.star, () => starsOf(D) >= 50], ['st100', '100 yulduz', '100 ta yulduz to‘plang', 100, IC.star, () => starsOf(D) >= 100], ['st500', '500 yulduz', '500 ta yulduz to‘plang', 300, IC.star, () => starsOf(D) >= 500],
  ['lv50', 'Yarim yo‘l', 'Bir rejimda 50-darajani o‘ting', 100, IC.cup, () => lvMax() >= 50], ['lv200', 'Afsona', 'Bir rejimda 200-darajani o‘ting', 500, IC.cup, () => KIND.some(k => D.lv[k].st[COUNT])],
  ['day3', 'Uch kunlik', '3 kun ketma-ket kunlik o‘yin', 50, IC.day, () => D.day.best >= 3], ['day7', 'Bir hafta', '7 kun ketma-ket kunlik o‘yin', 150, IC.day, () => D.day.best >= 7], ['all3', 'Uch olam', 'Uchala rejimda 5 tadan daraja o‘ting', 60, IC.cup, () => KIND.every(k => D.lv[k].open > 5)]
];

// --- Kunlik o'yin
const GIFT = [40, 50, 60, 80, 100, 130, 200];
const stamp = (t = new Date()) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
const dayNo = (t = new Date()) => Math.round(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / 864e5);
const yesterday = () => { const t = new Date(); t.setDate(t.getDate() - 1); return stamp(t); };
export function daily(no = dayNo()) { const kind = KIND[no % 3], n = 22 + no * 17 % 59, L = level(kind, n, 1 + no % 997); L.day = stamp(); L.dayNo = no; return L; }
const streak = () => D.day.last === stamp() || D.day.last === yesterday() ? D.day.run : 0;
export function dailyDone() { if (D.day.last === stamp()) return 0; D.day.run = streak() + 1; D.day.last = stamp(); D.day.best = Math.max(D.day.best, D.day.run); const g = GIFT[(D.day.run - 1) % 7]; D.coins += g; return g; }

// --- Oynalar
let api, dress = 'fall', tab = 'skin', rankBy = 'star', editing = null, look = 0;
const pages = ['players', 'shop', 'daily', 'medals', 'rank'], num = n => api.num(n), purse = () => `${COIN}<b>${num(D.coins)}</b>`;
export const openPage = () => pages.find(p => !$(p).hidden) || '';
export function closePages() { pages.forEach(p => { $(p).hidden = true; }); $('edit').hidden = true; }
export function show(id) { closePages(); $('home').hidden = true; $(id).hidden = false; api.page(id); document.querySelectorAll('.purse').forEach(e => { e.innerHTML = purse(); }); draw[id](); $(id).querySelector('.body').scrollTop = 0; }
const draw = {
  players() {
    $('plist').innerHTML = ALL.list.map((p, i) => `<div class="row${i === ALL.cur ? ' me' : ''}"><button class="pick" data-i="${i}">${avatar(p.face)}<span><b>${esc(p.name || 'Ismsiz')}</b><small>${STAR}${starsOf(p)} ${COIN}${num(p.coins)}</small></span></button><button class="ed" data-e="${i}" aria-label="Tahrirlash"><svg viewBox="0 0 24 24"><path d="M4 20l1-4.500L16 4.500l3.500 3.500-11 11zM13.500 7l3.500 3.500"/></svg></button></div>`).join('') + (ALL.list.length < 8 ? '<button class="w m" id="pAdd">+ Yangi o‘yinchi</button>' : '') + (canIcon() ? '<button class="w o" id="pIcon">Ekranga ikonka qo‘yish</button>' : '');
  },
  shop() {
    document.querySelectorAll('#stabs button').forEach(b => b.classList.toggle('on', b.dataset.t === tab)); $('smode').hidden = tab !== 'scene'; $('sview').hidden = tab === 'help';
    document.querySelectorAll('#smode button').forEach(b => b.classList.toggle('on', b.dataset.k === dress));
    const card = (id, name, price, on) => `<button class="it${on ? ' on' : ''}" data-id="${id}">${tab === 'scene' ? `<span class="sc sc-${id}"></span>` : ''}<b>${name}</b><small>${on ? 'Tanlangan' : has(id) ? 'Tanlash' : COIN + price}</small></button>`;
    $('slist').className = tab === 'help' ? '' : 'two';
    $('slist').innerHTML = tab === 'skin' ? SKINS.map(([a, b, c]) => card(a, b, c, D.skin === a)).join('') : tab === 'scene' ? SCENES.map(([a, b, c]) => card(a, b, c, D.bg[dress] === a)).join('') : ITEMS.map(([a, b, c, d, , ic]) => `<button class="row hp" data-h="${a}">${ic}<span><b>${b}</b><small>${c}</small><small>Sizda bor: ${D.items[a]}</small></span><em>${COIN}${d}</em></button>`).join('');
    api.preview(tab === 'help' ? null : dress);
  },
  daily() {
    const done = D.day.last === stamp(), r = streak(), at = done ? (r - 1) % 7 : r % 7, L = daily();
    $('dweek').innerHTML = GIFT.map((g, i) => `<div class="${i < at || (done && i === at) ? 'ok' : ''}${i === at && !done ? ' now' : ''}"><small>${i + 1}-kun</small>${i < at || (done && i === at) ? '<svg viewBox="0 0 24 24"><path d="M4 13l5 5L20 6"/></svg>' : COIN}<b>${g}</b></div>`).join('');
    $('dtask').innerHTML = done ? `<h3>Bugungi o‘yin bajarildi!</h3><p>Ketma-ket: ${r} kun. Ertaga keling, sovg‘a ${GIFT[r % 7]} tanga.</p>` : `<h3>${NAME[L.kind]}</h3><p>${task(L)}.</p><p>Ketma-ket: ${r} kun</p>`; $('dGo').hidden = done;
  },
  medals() { const n = D.medals.length; $('mcount').textContent = `${n} / ${MEDALS.length}`; $('mlist').innerHTML = MEDALS.map(([id, a, b, c, ic]) => { const ok = D.medals.includes(id); return `<div class="row md2${ok ? ' me' : ' off'}">${typeof ic === 'number' ? face(ic) : ic}<span><b>${a}</b><small>${b}</small></span><em>${ok ? '<svg viewBox="0 0 24 24"><path d="M4 13l5 5L20 6"/></svg>' : COIN + c}</em></div>`; }).join(''); },
  rank() {
    document.querySelectorAll('#rtabs button').forEach(b => b.classList.toggle('on', b.dataset.r === rankBy)); const v = p => rankBy === 'star' ? starsOf(p) : bestOf(p, rankBy);
    $('rlist').innerHTML = ALL.list.map((p, i) => [p, i]).sort((a, b) => v(b[0]) - v(a[0])).map(([p, i], n) => `<div class="row${i === ALL.cur ? ' me' : ''}"><i class="pl p${n + 1}">${n + 1}</i>${avatar(p.face)}<span><b>${esc(p.name || 'Ismsiz')}</b><small>${Math.max(...KIND.map(k => p.lv[k].open))}-daraja</small></span><em>${rankBy === 'star' ? STAR : ''}${num(v(p))}</em></div>`).join('') + (ALL.list.length < 2 ? '<p class="nt">Yana o‘yinchi qo‘shsangiz, kim birinchiligi shu yerda ko‘rinadi.</p>' : '');
  }
};
// Ekranga ikonka: Android o'zi so'raydi, iPhone'da Safari orqali qo'shiladi
let prompt = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; });
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), canIcon = () => /github\.io$/.test(location.hostname) && !navigator.standalone && !matchMedia('(display-mode: standalone)').matches && (ios || !!prompt || /Android/.test(navigator.userAgent));
function icon() {
  if (prompt) { prompt.prompt(); prompt = null; return; }
  api.ask('Ekranga ikonka', ios ? '1. Havolani Safari’da oching.\n2. Pastdagi «Ulashish» belgisini bosing (kvadrat va tepaga strelka).\n3. «На экран “Домой”» ni tanlang.\n4. «Добавить» ni bosing.' : '1. Havolani Chrome’da oching.\n2. Tepadagi ⋮ belgisini bosing.\n3. «Добавить на главный экран» ni tanlang.', 'Tushunarli', true, () => {});
}
export function chip() { $('chip').innerHTML = `${avatar(D.face)}<span><b>${esc(D.name || 'Ismingiz?')}</b><small>${STAR}${starsOf(D)} ${COIN}${num(D.coins)}</small></span>`; $('bDay').classList.toggle('new', D.day.last !== stamp()); }
function use(i) { ALL.cur = i; D = ALL.list[i]; api.keep(); api.changed(); }
export function edit(i) { // null: yangi o'yinchi
  editing = i; const p = i === null ? null : ALL.list[i]; look = p ? p.face : ALL.list.length % 8; $('eH').textContent = p && p.name ? 'O‘yinchi' : p ? 'Ismingiz nima?' : 'Yangi o‘yinchi'; $('eN').value = p ? p.name : ''; $('eD').hidden = !p || ALL.list.length < 2; faces(); $('edit').hidden = false;
}
const faces = () => { $('eF').innerHTML = LOOK.map((_, i) => `<button data-f="${i}" class="${i === look ? 'on' : ''}" aria-label="Qiyofa ${i + 1}">${avatar(i)}</button>`).join(''); };

// --- Yutuqni tekshirish: o'yin har voqeada xabar beradi
export function note(e = {}) {
  const s = D.stat; for (const k of ['gems', 'bombs', 'zaps', 'rains', 'fire', 'wins', 'bosses']) if (e[k]) s[k] = (s[k] || 0) + e[k]; for (const k of ['combo', 'line']) if (e[k]) s[k] = Math.max(s[k] || 0, e[k]);
  for (const [id, name, , coins, ic, ok] of MEDALS) if (!D.medals.includes(id) && ok()) { D.medals.push(id); D.coins += coins; toasts.push([name, coins, ic]); }
  if (!busy) toast();
}
const toasts = []; let busy = false;
function toast() { const m = toasts.shift(); busy = !!m; if (!m) return; const e = $('toast'); e.innerHTML = `${typeof m[2] === 'number' ? face(m[2]) : m[2]}<span><small>Yangi yutuq!</small><b>${m[0]}</b></span><em>+${m[1]} ${COIN}</em>`; e.className = ''; void e.offsetWidth; e.className = 'go'; api.play.coin(.1); setTimeout(toast, 3200); }

export function setup(a) {
  api = a; const on = (id, f) => $(id).addEventListener('click', e => { api.tap(); f(e); }), pick = (id, sel, f) => $(id).addEventListener('click', e => { const b = e.target.closest(sel); if (b) { api.tap(); f(b); } });
  on('chip', () => D.name ? show('players') : edit(ALL.cur)); on('bShop', () => show('shop')); on('bDay', () => show('daily')); on('bMed', () => show('medals')); on('bRank', () => show('rank'));
  document.querySelectorAll('.pback').forEach(b => b.addEventListener('click', () => { api.tap(); closePages(); api.home(); }));
  pick('plist', 'button', b => { if (b.id === 'pAdd') return edit(null); if (b.id === 'pIcon') return icon(); if (b.dataset.e) return edit(+b.dataset.e); use(+b.dataset.i); draw.players(); document.querySelectorAll('.purse').forEach(e => { e.innerHTML = purse(); }); });
  pick('eF', 'button', b => { look = +b.dataset.f; faces(); });
  on('eY', () => { const v = $('eN').value.replace(/\s+/g, ' ').trim().slice(0, 14); if (!v) { $('eN').focus(); return api.play.no(); } if (editing === null) { const p = fill({ name: v, face: look }); ALL.list.push(p); use(ALL.list.length - 1); } else { Object.assign(ALL.list[editing], { name: v, face: look }); api.keep(); } $('eN').blur(); $('edit').hidden = true; if (!$('players').hidden) show('players'); chip(); });
  on('eX', () => { $('eN').blur(); $('edit').hidden = true; });
  on('eD', () => { const p = ALL.list[editing], i = editing; $('edit').hidden = true; api.ask('O‘chirilsinmi?', `${p.name || 'Ismsiz'} o‘yinchining hamma yulduzi va tangasi o‘chadi. Qaytarib bo‘lmaydi.`, 'Yo‘q, qolsin', true, () => {}, 'Ha, o‘chirilsin', () => { const me = D; ALL.list.splice(i, 1); const at = ALL.list.indexOf(me); use(at < 0 ? 0 : at); show('players'); }); });
  $('eN').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') $('eY').click(); });
  pick('stabs', 'button', b => { tab = b.dataset.t; draw.shop(); }); pick('smode', 'button', b => { dress = b.dataset.k; draw.shop(); }); pick('rtabs', 'button', b => { rankBy = b.dataset.r; draw.rank(); });
  pick('slist', 'button', b => {
    if (b.dataset.h) { const it = ITEMS.find(x => x[0] === b.dataset.h); if (D.coins < it[3]) return poor(it[3]); D.coins -= it[3]; D.items[it[0]] += it[4]; api.play.buy(); } else {
      const id = b.dataset.id, skin = tab === 'skin', it = (skin ? SKINS : SCENES).find(x => x[0] === id);
      if (!has(id)) { if (D.coins < it[2]) return poor(it[2]); return api.ask(it[1], `Narxi ${it[2]} tanga. Sizda ${num(D.coins)} tanga bor.`, 'Sotib olish', true, () => { D.coins -= it[2]; D.own.push(id); wear(skin, id); api.play.buy(); done(); }); }
      wear(skin, id);
    } done();
  });
  const wear = (skin, id) => { if (skin) D.skin = id; else D.bg[dress] = id; }, done = () => { api.keep(); draw.shop(); document.querySelectorAll('.purse').forEach(e => { e.innerHTML = purse(); }); }, poor = p => { api.play.no(); api.ask('Tanga yetmaydi', `Yana ${num(p - D.coins)} tanga kerak. Daraja o‘ting, kunlik o‘yinni o‘ynang yoki yutuqlarni oching.`, 'Tushunarli', true, () => {}); };
  on('dGo', () => api.startDaily(daily()));
}
