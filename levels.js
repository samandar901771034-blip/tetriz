// 200 ta daraja: vazifa, boshlang'ich toshlar, maxsus toshlar va bosslar. Har rejim uchun alohida, lekin har safar bir xil chiqadi.
export const COUNT = 200;
const rng = s => () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const BOSSES = ['Tosh dev', 'Muz qiroli', 'Olovbosh', 'Chaqmoqbek', 'Qora marvarid'];
export const COLOR = ['qizil', 'ko‘k', 'yashil', 'sariq', 'binafsha', 'sabzirang'];
export const WORLDS = ['Boshlanish', 'Tangalar yo‘li', 'Muzli tog‘', 'Chaqmoq dashti', 'Bo‘ronli dengiz', 'Notinch yer', 'Kamalak ko‘prigi', 'Olovli qal’a', 'Billur saroy', 'Afsonalar'];

const SALT = { fall: 1, kv: 2, hex: 3 };
// Vazifa turlari ketma-ketligi: yonma-yon ikki daraja hech qachon bir xil turda bo'lmaydi
const pool = n => { const a = ['rows', 'color']; if (n > 7) a.push('multi'); if (n > 20) a.push('coins'); if (n > 50) a.push('ice'); return a; };
const FIRST = { 1: 'rows', 2: 'color', 8: 'multi', 21: 'coins', 51: 'ice' };
const PLAN = {};
for (const kind in SALT) {
  const R = rng(SALT[kind] * 7717), list = PLAN[kind] = [null]; let a = '', b = '', c = -1;
  for (let n = 1; n <= COUNT; n++) {
    if (n % 10 === 0) { list.push(['boss', 0]); continue; }
    const next = FIRST[n + 1], all = pool(n); let o = all.filter(t => t !== a && t !== next); if (o.length > 2) o = o.filter(t => t !== b); if (!o.length) o = all.filter(t => t !== a);
    const t = FIRST[n] || o[Math.floor(R() * o.length)]; let k = Math.floor(R() * 6); if (k === c) k = (k + 1) % 6; if (t === 'color') c = k; list.push([t, k]); b = a; a = t;
  }
}
// Robot qiynalgan darajalar shu yerda biroz yengillashtiriladi
const EASY = { fall: [85, 90, 113, 133, 150, 155, 160, 178, 180, 187, 195, 200], kv: [], hex: [] };
export function level(kind, n, salt = 0) { // salt: kunlik o'yin uchun boshqa joylashuv
  const R = rng(n * 7919 + SALT[kind] * 104729 + salt * 6007), k = ((n - 1) % 20) / 19, d = (n - 1) / 199, fall = kind === 'fall', ez = EASY[kind].includes(n), mid = (a, b, w = .25) => Math.round(a + (b - a) * (d * (1 - w) + k * w));
  const L = { n, kind, salt, boss: null, goals: [], pre: 0, ice: 0, rise: 0, freeze: 0, bomb: n >= 5, coin: true, zap: n >= 61, rain: n >= 111, tier: n < 11 ? 1 : n < 26 ? 2 : n < 46 ? 3 : n < 81 ? 5 : 7 };
  if (n % 10 === 0) {
    const b = n / 10, hp = Math.round((fall ? 6 + b * .4 : 7 + b * .6) * (ez ? .8 : 1)); L.boss = { hp, every: (fall ? 10 : 8) - Math.floor(b / 7) + (ez ? 3 : 0), who: (b - 1) % 5, name: BOSSES[(b - 1) % 5], cold: n > 50 && b % 2 === 0 };
    L.goals = [{ t: 'boss', need: hp }]; L.pre = ez ? 0 : fall ? Math.floor(n / 90) : Math.floor(n / 25); return L;
  }
  const make = (t, c) => t === 'rows' ? { t, need: fall ? mid(4, 9) : mid(5, 12) } : t === 'color' ? { t, c, need: fall ? mid(7, 14) : mid(8, 18) } : t === 'multi' ? { t, need: fall ? mid(1, 2.4) : mid(1, 3.4) } : t === 'coins' ? { t, need: mid(2, 4) } : { t, need: fall ? mid(3, 6) : mid(4, 10) };
  const [t, c] = PLAN[kind][n]; L.goals.push(make(t, c));
  if (fall && t === 'ice') L.goals.push({ t: 'rows', need: mid(3, 6) });
  else if (n > 160 ? n % 2 : n > 120 && n % 3 === 0) { const rest = pool(n).filter(x => x !== t), g = make(rest[Math.floor(R() * rest.length)], (c + 2) % 6); g.need = Math.max(1, Math.round(g.need * .5)); if (!ez) L.goals.push(g); }
  L.pre = fall ? (n < 25 ? 0 : mid(.6, 2.4, .5)) : (n < 8 ? 0 : mid(2, 14, .4)); if (ez) L.pre = Math.floor(L.pre / 2);
  const ice = L.goals.find(g => g.t === 'ice'); if (ice) { L.ice = ice.need; L.pre = fall ? 2 : Math.max(L.pre, ice.need + 2); } else if (n > 55 && R() < .25) { L.ice = 1 + Math.floor(R() * 2); L.pre = Math.max(L.pre, fall ? 1 : 4); }
  if (n === 101 || (n > 101 && !ez && R() < .4)) fall ? L.rise = Math.round(15 - d * 3) : L.freeze = Math.round(11 - d * 3);
  return L;
}
export const TIP = { 5: 'Yangi: 💣 bomba. Qatori yo‘qolsa, atrofini portlatadi.', 8: 'Yangi vazifa: 2 ta qatorni birdan yo‘qoting.', 10: 'Birinchi boss! Qator yo‘qotsangiz, u zarar ko‘radi. Birdan 2 qator 4 barobar kuchli.', 21: 'Yangi vazifa: tangali toshlarni yig‘ing.', 51: 'Yangi: muzli tosh. Birinchi zarba muzni, ikkinchisi toshni yoradi.', 61: 'Yangi: ⚡ chaqmoq. Qatori yo‘qolsa, butun chiziqni uradi.', 101: { fall: 'Diqqat: vaqti-vaqti bilan pastdan yangi qator ko‘tariladi.', kv: 'Diqqat: vaqti-vaqti bilan toshlar muzlaydi.', hex: 'Diqqat: vaqti-vaqti bilan toshlar muzlaydi.' }, 111: 'Yangi: 🌈 kamalak. Yo‘qolsa, eng ko‘p rangdagi toshlarni yoradi.' };
export const tip = (kind, n) => { const t = TIP[n]; return t ? t[kind] || t : ''; };
const say = { rows: g => `${g.need} ta qatorni yo‘qoting`, color: g => `${g.need} ta ${COLOR[g.c]} toshni yoring`, multi: g => g.need > 1 ? `${g.need} marta 2 qatorni birdan yo‘qoting` : '2 ta qatorni birdan yo‘qoting', coins: g => `${g.need} ta tangali toshni yig‘ing`, ice: g => `${g.need} ta muzni sindiring` };
export const task = L => L.boss ? `${L.boss.name} bilan jang: uni ${L.boss.hp} zarbada yenging` : L.goals.map(g => say[g.t](g)).join(' va ');
export const LABEL = { rows: 'QATOR', color: 'TOSH', multi: 'JUFT', coins: 'TANGA', ice: 'MUZ', boss: 'BOSS' };

// Daraja holati: o'yin yadrosi ichida oddiy ma'lumot bo'lib saqlanadi
export const quest = L => ({ n: L.n, day: L.day || '', goals: L.goals.map(g => ({ ...g, got: 0 })), boss: L.boss && { ...L.boss, left: L.boss.every }, rise: L.rise, riseIn: L.rise, freeze: L.freeze, freezeIn: L.freeze, used: 0, bomb: L.bomb, zap: L.zap, rain: L.rain, tier: L.tier });
export function progress(q, r) { // r: {lines, kill, thaw}
  for (const g of q.goals) g.got = Math.min(g.need, g.got + (g.t === 'rows' ? r.lines : g.t === 'color' ? r.kill.filter(k => k.c === g.c).length : g.t === 'multi' ? +(r.lines > 1) : g.t === 'coins' ? r.kill.filter(k => k.s === 2).length : g.t === 'ice' ? r.thaw.length : r.lines ** 2 + (r.kill.length > 14 && r.lines < 2 ? 1 : 0)));
}
export const won = q => q.goals.every(g => g.got >= g.need);
export const stars = (q, par) => q.used <= Math.ceil(par * 1.5) + 2 ? 3 : q.used <= Math.ceil(par * 2.4) + 3 ? 2 : 1;
export const special = (q, rnd, o) => { // navbatdagi shaklga maxsus tosh: 1 bomba, 2 tanga, 3 chaqmoq, 4 kamalak
  const coins = q && q.goals.some(g => g.t === 'coins' && g.got < g.need);
  if (--o.bombIn <= 0 && (!q || q.bomb)) { const a = [1]; if (q && q.zap) a.push(3, 3); if (q && q.rain) a.push(4, 4); o.bombIn = o.gapB + Math.floor(rnd() * 5); return a[Math.floor(rnd() * a.length)]; }
  if (--o.coinIn <= 0) { o.coinIn = coins ? 1 + Math.floor(rnd() * 2) : o.gapC + Math.floor(rnd() * 3); return 2; }
  return 0;
};
export const tint = (q, rnd) => { const g = q && q.goals.find(g => g.t === 'color' && g.got < g.need); return g && rnd() < .22 ? g.c : -1; };
export { rng };
