// Klassik (9×9) va olti burchak (61 katak) rejimlari qoidalari. Ekran bilan bog'liq hech narsa yo'q.
// Katak (q, r) ko'rinishida yoziladi: klassikda ustun va qator, olti burchakda qiya o'qlar.
import { quest, progress, won, special, tint, rng } from './levels.js';
export const BOMB = 1, COIN = 2, ZAP = 3, RAIN = 4;
const S = (since, w, ...c) => ({ since, w, cells: c });
const sq = (since, w, ...rows) => S(since, w, ...rows.flatMap((l, r) => [...l].flatMap((c, q) => c === '#' ? [[q, r]] : [])));
const Q3 = Math.sqrt(3) / 2;

export const KINDS = {
  kv: {
    turns: 4, step: 90, inside: (q, r) => q >= 0 && q < 9 && r >= 0 && r < 9, from: 0, to: 8,
    rot: ([q, r]) => [-r, q], world: (q, r) => [q - 4, 4 - r], vec: (q, r) => [q, -r], cell: (x, y) => [Math.round(x + 4), Math.round(4 - y)],
    dirs: [[1, 0], [0, 1], [-1, 0], [0, -1]], blast: [-1, 0, 1].flatMap(a => [-1, 0, 1].map(b => [a, b])),
    shapes: [sq(1, 1, '#'), sq(1, 2, '##'), sq(1, 3, '###'), sq(1, 4, '#.', '##'), sq(1, 3, '####'), sq(1, 3, '##', '##'), sq(1, 3, '###', '.#.'), sq(1, 3, '###', '#..'), sq(1, 3, '###', '..#'), sq(1, 2, '.##', '##.'), sq(1, 2, '##.', '.##'),
      sq(2, 2, '#####'), sq(2, 3, '###', '#..', '#..'), sq(3, 2, '##', '##', '#.'), sq(3, 2, '##', '##', '.#'), sq(3, 2, '###', '###'), sq(4, 1, '#.#', '###'), sq(4, 1, '###', '.#.', '.#.'), sq(5, 1, '.#.', '###', '.#.'), sq(5, 2, '###', '###', '###')]
  },
  hex: {
    turns: 6, step: 60, inside: (q, r) => Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) <= 4, from: -4, to: 4,
    rot: ([q, r]) => [-r, q + r], world: (q, r) => [q + r / 2, -r * Q3], vec: (q, r) => [q + r / 2, -r * Q3],
    cell: (x, y) => { const r = -y / Q3, q = x - r / 2, s = -q - r; let a = Math.round(q), b = Math.round(r); const c = Math.round(s), da = Math.abs(a - q), db = Math.abs(b - r), dc = Math.abs(c - s); if (da > db && da > dc) a = -b - c; else if (db > dc) b = -a - c; return [a, b]; },
    dirs: [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]], blast: [[0, 0], [1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]],
    shapes: [S(1, .5, [0, 0]), S(1, 1, [0, 0], [1, 0]), S(1, 2, [0, 0], [1, 0], [2, 0]), S(1, 2, [0, 0], [1, 0], [0, 1]), S(1, 2, [0, 0], [1, 0], [1, 1]), S(1, 3, [0, 0], [1, 0], [0, 1], [1, 1]),
      S(1, 2, [0, 0], [1, 0], [2, 0], [3, 0]), S(1, 2, [0, 0], [1, 0], [-1, 1], [0, -1]), S(1, 2, [1, 0], [0, 1], [-1, 1], [-1, 0]), S(2, 2, [0, 0], [1, 0], [1, 1], [2, 1]), S(2, 2, [0, 0], [1, 0], [2, -1], [3, -1]),
      S(2, 2, [0, 0], [1, 0], [2, 0], [2, 1]), S(2, 2, [0, 0], [1, 0], [2, 0], [3, -1]), S(2, 3, [0, 0], [1, 0], [2, 0], [3, 0], [4, 0]), S(2, 3, [0, 0], [1, 0], [2, 0], [0, 1], [1, 1]), S(3, 3, [0, 0], [1, 0], [2, 0], [2, 1], [2, 2]), S(3, 3, [1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1]), S(3, 3, [0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [0, 2]), S(4, 2, [0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]), S(4, 2, [0, 0], [1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1])]
  }
};
for (const K of Object.values(KINDS)) {
  K.cells = []; for (let r = K.from; r <= K.to; r++) for (let q = K.from; q <= K.to; q++) if (K.inside(q, r)) K.cells.push([q, r]);
  const by = f => { const m = new Map(); K.cells.forEach(c => { const k = f(c); m.has(k) || m.set(k, []); m.get(k).push(c + ''); }); return [...m.values()]; };
  K.lines = [...by(c => c[1]), ...by(c => c[0]), ...(K.turns === 6 ? by(c => c[0] + c[1]) : [])];
}
const MULT = [1, 1, 2, 3, 4, 5];

export class Board {
  constructor(kind, rnd = Math.random, saved, L) {
    this.kind = kind; this.K = KINDS[kind]; this.rnd = rnd;
    Object.assign(this, { level: 1, got: 0, total: 0, score: 0, combo: 0, miss: 0, heat: 0, fire: 0, earned: 0, revived: 0, undos: 3, bombs: 3, bombIn: 3, coinIn: 2, gapB: 4, gapC: 1, q: null, last: -1, over: false, id: 0, grid: {}, tray: [null, null, null], hold: null, back: [] });
    if (saved) Object.assign(this, JSON.parse(JSON.stringify(saved))); else { if (L) { this.q = quest(L); this.level = L.n; this.fill(L); } this.deal(); }
  }
  fill(L) { // daraja boshidagi toshlar, hech bir chiziq to'lmaydi
    const f = rng(L.n * 57 + 11 + (L.salt || 0) * 991), a = [...this.K.cells]; let n = L.pre, ice = L.ice;
    while (n > 0 && a.length) { const k = a.splice(Math.floor(f() * a.length), 1)[0] + ''; this.grid[k] = { c: Math.floor(f() * 6), s: 0 }; if (this.K.lines.some(l => l.includes(k) && l.filter(x => this.grid[x]).length > l.length * .6)) { delete this.grid[k]; continue; } if (ice > 0) { this.grid[k].i = 1; ice--; } n--; }
    this.q.goals.forEach(g => { if (g.t === 'ice') g.need -= ice; });
  }
  turnEnd() { // yurish oxiri: boss hujumi, muzlash
    const q = this.q, out = { won: false, cold: [], add: [], hit: false }; if (!q) return out; q.used++;
    if (won(q)) { out.won = true; return out; }
    const chill = n => { const a = Object.keys(this.grid).filter(k => !this.grid[k].i && !this.grid[k].s); while (n-- > 0 && a.length) { const k = a.splice(Math.floor(this.rnd() * a.length), 1)[0]; this.grid[k].i = 1; out.cold.push(k); } };
    if (q.boss && --q.boss.left <= 0) { q.boss.left = q.boss.every; out.hit = true; if (q.boss.cold && this.rnd() < .5) chill(3); else { const a = this.K.cells.map(String).filter(k => !this.grid[k]); for (let i = 0; i < 2 && a.length > 12; i++) { const k = a.splice(Math.floor(this.rnd() * a.length), 1)[0]; this.grid[k] = { c: Math.floor(this.rnd() * 6), s: 0 }; if (this.full(this.grid).length) { delete this.grid[k]; continue; } out.add.push(k); } } }
    if (q.freeze && --q.freezeIn <= 0) { q.freezeIn = q.freeze; chill(2); }
    return out;
  }
  save(light) { const { K, rnd, back, ...d } = this; return JSON.parse(JSON.stringify(light ? d : { ...d, back: back.slice(-3) })); }
  get goal() { return 20 + Math.min(this.level, 20) * 4; }
  get mult() { return MULT[Math.min(this.combo, 5)]; }
  cells(p) { let c = this.K.shapes[p.k].cells; for (let i = 0; i < p.r; i++) c = c.map(this.K.rot); return c; }
  can(p, q, r, g = this.grid) { return this.cells(p).every(([a, b]) => this.K.inside(a + q, b + r) && !g[(a + q) + ',' + (b + r)]); }
  spots(p, g = this.grid) { const out = []; for (let t = 0; t < this.K.turns; t++) { const x = { ...p, r: t }; for (let q = -8; q <= 12; q++) for (let r = -8; r <= 12; r++) if (this.can(x, q, r, g)) out.push([t, q, r]); } return out; }
  fits(p) { for (let t = 0; t < this.K.turns; t++) { const x = { ...p, r: t }; for (let q = -8; q <= 12; q++) for (let r = -8; r <= 12; r++) if (this.can(x, q, r)) return true; } return false; }
  full(g) { return this.K.lines.filter(l => l.every(k => g[k])); }
  // Eng qulay joy: ko'p qator yo'qotadigan, bo'sh joyni parchalamaydigan
  good(p, g = this.grid) {
    let best = null, bs = -1e9;
    for (const [t, q, r] of this.spots(p, g)) {
      const c = this.cells({ ...p, r: t }).map(([a, b]) => [a + q, b + r]), n = { ...g }; c.forEach(k => { n[k + ''] = 1; });
      const f = this.full(n); let s = f.length * 40; f.flat().forEach(k => delete n[k]);
      for (const [a, b] of c) for (const [i, j] of this.K.dirs) { const k = (a + i) + ',' + (b + j); s += !this.K.inside(a + i, b + j) ? 1 : g[k] ? 1.2 : 0; }
      if (f.length < 1) for (const [a, b] of c) for (const [i, j] of this.K.dirs) { const x = a + i, y = b + j; if (this.K.inside(x, y) && !n[x + ',' + y] && this.K.dirs.every(([u, v]) => !this.K.inside(x + u, y + v) || n[(x + u) + ',' + (y + v)])) s -= 5; }
      if (s > bs) { bs = s; best = { r: t, q, y: r, next: n }; }
    }
    return best;
  }
  get deg() { return this.q ? this.q.tier : this.level; }
  make(easy) {
    const L = this.K.shapes.filter(s => s.since <= this.deg && (!easy || s.cells.length < 4)); const wt = s => s.w * (s.cells.length < 3 ? Math.max(.3, 1 - this.deg * .07) : s.cells.length > 4 ? 1 + Math.min(this.deg, 15) * .1 : 1);
    let w = this.rnd() * L.reduce((a, s) => a + wt(s), 0), s = L[0];
    for (const x of L) { w -= wt(x); if (w <= 0) { s = x; break; } }
    let c = tint(this.q, this.rnd); if (c < 0) do c = Math.floor(this.rnd() * 6); while (c === this.last); this.last = c;
    return { k: this.K.shapes.indexOf(s), c, r: Math.floor(this.rnd() * this.K.turns), sp: 0, at: Math.floor(this.rnd() * s.cells.length), id: ++this.id };
  }
  deal(easy) { // uchta yangi shakl: imkon boricha uchalasi ham joylashadigan qilib tanlanadi
    const last = this.last; let t;
    const tries = easy || this.deg < 3 ? 14 : this.level % 20 < 8 ? 3 : 2;   // yuqori darajada omad kamroq yordam beradi
    for (let n = 0; n < tries; n++) {
      this.last = last; t = [this.make(easy || n > 9), this.make(easy || n > 6), this.make(easy || n > 11)];
      let g = this.grid, ok = true; for (const p of t) { const b = this.good(p, g); if (!b) { ok = false; break; } g = b.next; }
      if (ok) break;
    }
    const p = t[Math.floor(this.rnd() * 3)];
    p.sp = special(this.q, this.rnd, this);
    this.tray = t;
  }
  snap() { this.back.push(this.save(true)); if (this.back.length > 12) this.back.shift(); }
  undo() { // oxirgi yurishni qaytaradi; qaytarilgan tanga soni natijada
    if (!this.back.length || this.undos < 1) return null;
    const { back, undos, earned } = this, d = back.pop(); Object.assign(this, d, { back, undos: undos - 1 }); return { coins: earned - d.earned };
  }
  get(i) { return i === 3 ? this.hold : this.tray[i]; }             // 0..2 pastdagilar, 3 zaxira
  set(i, p) { if (i === 3) this.hold = p; else this.tray[i] = p; }
  turn(i) { const p = this.get(i); if (p) p.r = (p.r + 1) % this.K.turns; return !!p; }
  stash(i) { // zaxiraga qo'yish yoki almashtirish
    if (i === 3 || !this.tray[i]) return false; this.snap(); const p = this.tray[i]; this.tray[i] = this.hold; this.hold = p;
    const dealt = this.tray.every(x => !x); if (dealt) this.deal(); this.check(); return { dealt };
  }
  // Yo'qoladigan toshlar: start chiziqlar yoki bomba joyi; maxsus toshlar zanjir bo'lib ishlaydi, muz faqat eriydi
  chain(start, blast) {
    const o = { dead: new Map(), thaw: [], bombs: [], zaps: [], rains: [] }, cold = new Set(), go = [];
    const add = (k, by) => { const g = this.grid[k]; if (!g || o.dead.has(k) || cold.has(k)) return; if (g.i) { cold.add(k); delete g.i; o.thaw.push(k); return; } o.dead.set(k, by); if (g.s && g.s !== COIN) go.push([k, g.s]); };
    const boom = (q, r) => { o.bombs.push([q, r]); for (const [i, j] of this.K.blast) add((q + i) + ',' + (r + j), 1); };
    start.forEach(k => add(k, 0)); if (blast) boom(...blast);
    while (go.length) {
      const [k, s] = go.shift(), [q, r] = k.split(',').map(Number);
      if (s === BOMB) boom(q, r); else if (s === ZAP) { o.zaps.push([q, r]); this.K.lines.filter(l => l.includes(k)).flat().forEach(x => add(x, 1)); }
      else { const n = Array(6).fill(0); for (const x in this.grid) if (!o.dead.has(x)) n[this.grid[x].c]++; const c = n.indexOf(Math.max(...n)); o.rains.push([q, r, c]); for (const x in this.grid) if (this.grid[x].c === c) add(x, 1); }
    }
    return o;
  }
  place(i, q, r) {
    const p = this.get(i); if (!p || !this.can(p, q, r)) return null;
    this.snap(); const put = this.cells(p).map(([a, b]) => [a + q, b + r]);
    put.forEach((c, n) => { this.grid[c + ''] = { c: p.c, s: n === p.at ? p.sp : 0 }; }); this.set(i, null); this.score += put.length * 10;
    const lines = this.full(this.grid), res = this.wipe(this.chain(new Set(lines.flat())), lines.length); res.put = put; res.c = p.c; res.lines = lines.length; res.turn = this.turnEnd();
    res.dealt = this.tray.every(x => !x); if (res.dealt) this.deal();
    this.check(); return res;
  }
  bomb(q, r) {
    if (this.bombs < 1 || !this.K.blast.some(([i, j]) => this.grid[(q + i) + ',' + (r + j)])) return null;
    this.snap(); this.bombs--; const res = this.wipe(this.chain([], [q, r]), 0, true); res.turn = { won: !!this.q && won(this.q), cold: [], add: [] }; this.check(); return res;
  }
  wipe({ dead, thaw, bombs, zaps, rains }, n, tool) {
    const res = { kill: [], thaw, bombs, zaps, rains, coins: 0, gain: 0, name: '', levelUp: false, fire: false }; let blast = 0;
    for (const [k, by] of dead) { const g = this.grid[k], [q, r] = k.split(',').map(Number); if (g.s === COIN) res.coins += 5; blast += by; res.kill.push({ q, r, c: g.c, s: g.s, by }); delete this.grid[k]; }
    if (!tool) {
      if (n) { this.combo++; this.miss = 0; if (n > 1 || this.combo > 1) this.heat++; }
      else if (++this.miss >= 3) { this.combo = 0; this.miss = 0; }
      if (this.fire > 0) { this.fire = Math.max(0, this.fire - 2); this.heat = 0; }
    }
    res.gain = Math.round(([0, 100, 300, 600, 1000, 1500, 2100][Math.min(n, 6)] + blast * 20) * (n ? this.mult : 1) * (this.fire > 0 || (n && this.wasHot) ? 2 : 1) / 10) * 10;
    this.score += res.gain; this.earned += res.coins; this.got += dead.size; this.total += dead.size;
    res.name = !dead.size && !thaw.length ? '' : n && this.combo > 1 ? `KOMBO ×${this.mult}` : n > 3 ? 'DAHSHAT!' : n > 2 ? 'AJOYIB!' : n > 1 ? 'ZO‘R!' : bombs.length ? 'PORTLADI!' : zaps.length ? 'CHAQMOQ!' : rains.length ? 'KAMALAK!' : '';
    if (this.heat >= 5 && this.fire <= 0) { this.heat = 0; this.fire = 10; res.fire = true; }
    this.wasHot = this.fire > 0;
    if (this.q) progress(this.q, { lines: n, kill: res.kill, thaw });
    else if (this.got >= this.goal) { this.got = 0; this.level++; res.levelUp = true; res.coins += 5; this.earned += 5; this.undos = Math.min(3, this.undos + 1); this.bombs = Math.min(3, this.bombs + 1); }
    return res;
  }
  get stuck() { // birorta shaklga joy yo'q (zaxira bo'sh va bitta shakl qolgan bo'lsa, uni olib qo'yib yangisini olish mumkin)
    const t = this.tray.filter(Boolean); if (!this.hold && t.length === 1) return false;
    return ![...t, this.hold].some(p => p && this.fits(p));
  }
  check() { this.over = this.stuck && this.bombs < 1; }
  get price() { return 30 * 2 ** this.revived; }
  revive() { // oxirgi imkon: o'rtadagi toshlar tozalanadi va 3 ta kichik shakl beriladi
    const kill = []; const mid = this.kind === 'kv' ? 4 : 0;
    for (const [q, r] of this.K.cells) { const [x, y] = this.K.world(q, r), k = q + ',' + r; if (Math.hypot(x, y) < 2.9 && this.grid[k]) { kill.push({ q, r, ...this.grid[k], by: 1 }); delete this.grid[k]; } }
    if (this.q) progress(this.q, { lines: 0, kill: [], thaw: kill.filter(k => k.i) });
    this.revived++; this.over = false; this.back = []; this.deal(true); return kill;
  }
}
