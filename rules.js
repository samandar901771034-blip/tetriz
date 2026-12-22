// O'yin qoidalari: maydon, shakllar, qator yo'qotish, bomba, ochko. Bu yerda ekran bilan bog'liq hech narsa yo'q.
import { quest, progress, won, special, tint, rng } from './levels.js';
export const W = 9, H = 14, TOP = 3, R = H + TOP;   // TOP: tepada ko'rinmaydigan qatorlar
export const COLORS = 6, BOMB = 1, COIN = 2, ZAP = 3, RAIN = 4;

// Har shakl o'z qutisi ichida yozilgan (# katak). since: nechanchi darajadan chiqadi
const S = (since, weight, ...rows) => ({ since, weight, n: rows.length, cells: rows.flatMap((r, y) => [...r].flatMap((c, x) => c === '#' ? [[x, y]] : [])) });
export const SHAPES = [
  S(1, 1, '...', '###', '...'),
  S(1, 1, '#.', '##'),
  S(1, 2, '....', '####', '....', '....'),
  S(1, 2, '##', '##'),
  S(1, 2, '.#.', '###', '...'),
  S(1, 2, '#..', '###', '...'),
  S(1, 2, '..#', '###', '...'),
  S(1, 2, '.##', '##.', '...'),
  S(1, 2, '##.', '.##', '...'),
  S(3, 1, '##.', '###', '...'),
  S(3, 1, '.##', '###', '...'),
  S(5, 1, '#.#', '###', '...'),
  S(7, 1, '###', '.#.', '.#.')
];
export const turn = (cells, n, r) => { let c = cells; for (let i = 0; i < (r & 3); i++) c = c.map(([x, y]) => [n - 1 - y, x]); return c; };
const KICKS = [[0, 0], [1, 0], [-1, 0], [0, -1], [1, -1], [-1, -1], [2, 0], [-2, 0], [0, -2]];
const LINE = [0, 100, 300, 700, 1500, 2500], MULT = [1, 1, 2, 3, 5];

export class Core {
  constructor(rnd = Math.random, saved, L) {
    this.rnd = rnd;
    Object.assign(this, { level: 1, rows: 0, total: 0, score: 0, combo: 0, heat: 0, fire: 0, earned: 0, revived: 0, bombIn: 6, coinIn: 3, gapB: 9, gapC: 3, q: null, bag: [], last: -1, over: false, id: 0 });
    this.grid = Array.from({ length: R }, () => Array(W).fill(null));
    this.p = this.next = null;
    if (saved) Object.assign(this, JSON.parse(JSON.stringify(saved)));
    else {
      if (L) { this.q = quest(L); this.level = L.n; this.bombIn = 4; this.gapB = 6; this.fill(L); }
      this.next = this.make(); this.spawn();
    }
  }
  fill(L) { // daraja boshidagi toshlar: har qatorda 2 ta bo'sh joy, muzlar tepadagi qatorlarda
    const f = rng(L.n * 31 + 7 + (L.salt || 0) * 997); let gap = Math.floor(f() * 8);
    for (let y = R - 1, i = 0; i < L.pre; i++, y--) { this.grid[y] = this.junk(gap, f); if (L.goals.some(g => g.t === 'ice')) gap = (gap + 3) % 8; else if (f() < .35) gap = Math.max(0, Math.min(7, gap + (f() < .5 ? -1 : 1))); }
    const c = []; for (let y = R - L.pre; y < R; y++) for (let x = 0; x < W; x++) if (this.grid[y][x]) { this.grid[y][x].y = y; c.push([this.grid[y][x], f()]); }
    const per = {}; let ice = L.ice; c.sort((a, b) => a[1] - b[1]).forEach(([g]) => { if (ice > 0 && (per[g.y] = (per[g.y] || 0) + 1) <= Math.ceil(L.ice / L.pre)) { g.i = 1; ice--; } delete g.y; });
  }
  junk(gap, f = this.rnd) { let c = Math.floor(f() * 6); return Array.from({ length: W }, (_, x) => { if (f() < .6) c = Math.floor(f() * 6); return x === gap || x === gap + 1 ? null : { c, s: 0 }; }); }
  // Yurish oxiri: boss hujumi yoki pastdan qator ko'tarilishi. Shakl tushishidan oldin chaqiriladi
  after() {
    const q = this.q, out = { won: false, rise: false, cold: [], hit: false }; if (this.skip) { this.skip = false; out.won = !!q && won(q); return out; } if (!q) return out; q.used++;
    if (won(q)) { out.won = true; return out; }
    const up = () => { let gap = this.grid[R - 1].findIndex(g => !g); if (gap < 0 || this.rnd() < .4) gap = Math.floor(this.rnd() * 8); if (this.grid.shift().some(Boolean)) this.over = true; this.grid.push(this.junk(Math.min(7, gap))); if (this.grid.slice(0, TOP).some(r => r.some(Boolean))) this.over = true; out.rise = true; };
    if (q.boss && --q.boss.left <= 0) { q.boss.left = q.boss.every; out.hit = true; if (q.boss.cold && this.rnd() < .5) { const a = []; this.grid.forEach((r, y) => r.forEach((g, x) => g && !g.i && a.push([x, y]))); for (let i = 0; i < 3 && a.length; i++) { const [x, y] = a.splice(Math.floor(this.rnd() * a.length), 1)[0]; this.grid[y][x].i = 1; out.cold.push([x, y]); } } else up(); }
    if (q.rise && --q.riseIn <= 0) { q.riseIn = q.rise; up(); }
    return out;
  }
  save() { const { rnd, ...d } = this; return JSON.parse(JSON.stringify(d)); }
  get goal() { return Math.min(5 + this.level, 15); }
  get speed() { return .9 / (1 + .25 * ((this.level - 1) % 20) / 19); }  // bir katak tushish vaqti: 20 darajada 25% tezlashadi, 21-darajada yana yengil
  get mult() { return MULT[Math.min(this.combo, 4)]; }

  make() {
    if (!this.bag.length) {
      SHAPES.forEach((s, i) => { if (s.since <= (this.q ? this.q.tier : this.level)) for (let k = 0; k < s.weight; k++) this.bag.push(i); });
      for (let i = this.bag.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]]; }
    }
    const k = this.bag.pop(), s = SHAPES[k];
    let c = tint(this.q, this.rnd); if (c < 0) do c = Math.floor(this.rnd() * COLORS); while (c === this.last);
    this.last = c;
    const sp = special(this.q, this.rnd, this);
    return { k, c, r: 0, x: 0, y: 0, sp, at: Math.floor(this.rnd() * s.cells.length), id: ++this.id };
  }
  spawn() {
    const p = this.next, s = SHAPES[p.k];
    this.next = this.make();
    p.x = Math.floor((W - s.n) / 2);
    p.y = TOP - Math.max(...s.cells.map(c => c[1]));
    for (let i = 0; i < 2 && !this.ok(p); i++) p.y--;
    this.p = p;
    if (!this.ok(p)) { this.over = true; this.p = null; }
    return !this.over;
  }
  cells(p = this.p) { return turn(SHAPES[p.k].cells, SHAPES[p.k].n, p.r).map(([x, y]) => [x + p.x, y + p.y]); }
  ok(p) { return this.cells(p).every(([x, y]) => x >= 0 && x < W && y < R && (y < 0 || !this.grid[y][x])); }
  shift(dx, dy) { if (!this.p) return false; const q = { ...this.p, x: this.p.x + dx, y: this.p.y + dy }; if (!this.ok(q)) return false; this.p = q; return true; }
  rotate(d = 1) {
    if (!this.p) return false;
    for (const [dx, dy] of KICKS) { const q = { ...this.p, r: (this.p.r + d + 4) & 3, x: this.p.x + dx, y: this.p.y + dy }; if (this.ok(q)) { this.p = q; return true; } }
    return false;
  }
  get landed() { return !!this.p && !this.ok({ ...this.p, y: this.p.y + 1 }); }
  ghost() { const q = { ...this.p }; while (this.ok({ ...q, y: q.y + 1 })) q.y++; return q; }
  drop() { const g = this.ghost(), n = g.y - this.p.y; this.p = g; this.score += n * 2; return n; }

  // Shakl joyiga o'tiradi. Yo'qoladigan toshlar ro'yxati qaytadi, collapse() ularni olib tashlaydi.
  lock() {
    const p = this.p, put = this.cells();
    put.forEach(([x, y], i) => { if (y >= 0) this.grid[y][x] = { c: p.c, s: i === p.at ? p.sp : 0 }; });
    this.p = null;
    const full = []; for (let y = 0; y < R; y++) if (this.grid[y].every(Boolean)) full.push(y);
    const res = { put, c: p.c, full, kill: [], bombs: [], zaps: [], rains: [], thaw: [], coins: 0, gain: 0, levelUp: false, fire: false, name: '' };
    if (!full.length) { this.combo = 0; if (put.some(([, y]) => y < TOP)) this.over = true; return res; }
    const dead = new Map(), cold = new Set(), add = (x, y, by) => { const key = y * W + x, g = this.grid[y] && this.grid[y][x]; if (!g || dead.has(key) || cold.has(key)) return; if (g.i) { cold.add(key); delete g.i; res.thaw.push([x, y]); return; } dead.set(key, by); if (g.s && g.s !== COIN) q.push([x, y, g.s, g.c]); }, q = [];
    for (const y of full) for (let x = 0; x < W; x++) add(x, y, 0);
    for (const y of full) for (const j of [y + 1]) for (let x = 0; x < W; x++) if (this.grid[j] && this.grid[j][x] && this.grid[j][x].i) add(x, j, 1);   // tagidagi muz ham sinadi
    while (q.length) {                                  // bomba: atrofidagi 5×5 doira, zanjir bo'lib ham portlaydi
      const [bx, by, kind] = q.shift();
      if (kind === ZAP) { res.zaps.push([bx, by]); for (let y = 0; y < R; y++) add(bx, y, 1); continue; }
      if (kind === RAIN) { const n = Array(COLORS).fill(0); this.grid.forEach((r, y) => r.forEach((g, x) => { if (g && !dead.has(y * W + x)) n[g.c]++; })); const c = n.indexOf(Math.max(...n)); res.rains.push([bx, by, c]); this.grid.forEach((r, y) => r.forEach((g, x) => { if (g && g.c === c) add(x, y, 1); })); continue; }
      res.bombs.push([bx, by]);
      for (let y = by - 2; y <= by + 2; y++) for (let x = bx - 2; x <= bx + 2; x++)
        if (x >= 0 && x < W && y >= 0 && y < R && Math.abs(x - bx) + Math.abs(y - by) < 4) add(x, y, 1);
    }
    let blast = 0;
    for (const [k, by] of dead) { const x = k % W, y = (k - x) / W, g = this.grid[y][x]; if (g.s === COIN) res.coins += 5; blast += by; res.kill.push({ x, y, c: g.c, s: g.s, by }); }
    this.combo++;
    const n = full.length;
    if (n > 1 || this.combo > 1) this.heat++;
    res.gain = Math.round((LINE[Math.min(n, 5)] + blast * 20) * this.mult * (this.fire > 0 ? 2 : 1) * (1 + (this.level - 1) * .1) / 10) * 10;
    this.score += res.gain; this.earned += res.coins; this.rows += n; this.total += n;
    res.name = this.combo > 1 ? `KOMBO ×${this.mult}` : n > 3 ? 'DAHSHAT!' : n > 2 ? 'AJOYIB!' : n > 1 ? 'ZO‘R!' : res.bombs.length ? 'PORTLADI!' : res.zaps.length ? 'CHAQMOQ!' : res.rains.length ? 'KAMALAK!' : '';
    if (this.heat >= 5 && this.fire <= 0) { this.heat = 0; this.fire = 10; res.fire = true; }
    if (this.fire > 0) this.heat = 0;
    if (this.q) progress(this.q, { lines: n, kill: res.kill, thaw: res.thaw });
    else if (this.rows >= this.goal) { this.rows = 0; this.level++; res.levelUp = true; }
    this.dead = [...dead.keys()]; this.full = full.filter(y => this.grid[y].every((g, x) => dead.has(y * W + x)));
    return res;
  }
  // Bo'shagan qatorlar olinadi. Qaytadi: [x, yangi y, necha katak tushdi]
  collapse() {
    for (const k of this.dead) this.grid[(k - k % W) / W][k % W] = null;
    const out = [], keep = []; let gap = 0;
    for (let y = R - 1; y >= 0; y--) {
      if (this.full.includes(y)) { gap++; continue; }
      if (gap) for (let x = 0; x < W; x++) if (this.grid[y][x]) out.push([x, y + gap, gap]);
      keep.unshift(this.grid[y]);
    }
    while (keep.length < R) keep.unshift(Array(W).fill(null));
    this.grid = keep; this.dead = this.full = null;
    if (this.grid.slice(0, TOP).some(r => r.some(Boolean))) this.over = true;
    return out;
  }
  get height() { const y = this.grid.findIndex(r => r.some(Boolean)); return y < 0 ? 0 : R - y; }
  get price() { return 30 * 2 ** this.revived; }
  revive() { // oxirgi imkon: pastki qatorlar tozalanadi (kamida 4 ta, tepada 6 qator bo'sh joy qolguncha)
    const kill = [], n = Math.max(4, this.height - 8); this.skip = true; this.cut = n;
    for (let y = R - n; y < R; y++) for (let x = 0; x < W; x++) if (this.grid[y][x]) kill.push({ x, y, ...this.grid[y][x], by: 1 });
    if (this.q) progress(this.q, { lines: 0, kill: [], thaw: kill.filter(k => k.i) });
    this.dead = kill.map(k => k.y * W + k.x); this.full = Array.from({ length: n }, (_, i) => R - 1 - i);
    this.over = false; this.revived++; this.combo = 0;
    return kill;
  }
}
