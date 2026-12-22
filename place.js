// Klassik va olti burchak rejimlarining ekrani: shaklni olib qo'yish, zaxira, bomba, qaytarish.
import { Board, BOMB } from './board.js';
import * as S from './scene.js';
import { play } from './sound.js';

const $ = i => document.getElementById(i), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Place {
  constructor(kind, saved, api, L) {
    this.api = api; this.kind = kind; this.b = new Board(kind, Math.random, saved, L); this.t = 0; this.sel = 0; this.drag = null; this.arm = false; this.aim = null;
    this.kills = []; this.wait = 0; this.sq = new Map(); this.shown = this.b.score; this.back = null; this.rot = [0, 0, 0, 0]; this.born = [0, .08, .16, 0]; this.tw = 0; this.stars = []; this.ended = false;
    this.pick(); this.hud();
    $('deg').textContent = this.b.K.step + '°';
  }
  get busy() { return this.kills.length > 0; }
  save() { return this.b.over ? null : this.b.save(); }
  pick() { if (!this.b.get(this.sel)) this.sel = [0, 1, 2, 3].find(i => this.b.get(i)) ?? 0; this.mark(); }
  mark() { document.querySelectorAll('.slot').forEach((e, i) => { e.classList.toggle('on', this.sel === i && !!this.b.tray[i]); e.classList.toggle('no', !this.b.tray[i]); }); $('nx').classList.toggle('on', this.over3 || (this.sel === 3 && !!this.b.hold)); }
  hud() {
    const b = this.b; $('hL').textContent = b.level; b.q ? this.api.goal(b.q) : ($('hR').textContent = `${Math.min(b.got, b.goal)}/${b.goal}`); $('heat').firstChild.style.width = (b.fire > 0 ? b.fire / 10 : b.heat / 5) * 100 + '%';
    for (const [id, n] of [['kU', b.undos + this.api.D.items.undo], ['kB', b.bombs + this.api.D.items.bomb]]) { const u = $(id).querySelector('u'); u.textContent = n || '+'; u.classList.toggle('buy', !n); }
    $('kB').classList.toggle('arm', this.arm);
  }
  fit(c) { // c: {px, cx, cy}: maydon markazi va katak o'lchami, pikselda
    this.c = c; const at = e => { const r = e.getBoundingClientRect(); return { x: (r.left + r.width / 2 - c.cx) / c.px, y: (c.cy - r.top - r.height / 2) / c.px, w: r.width / c.px, h: r.height / c.px, r }; };
    this.slots = [...document.querySelectorAll('.slot')].map(at); const h = at($('nx')); h.y -= 9 / c.px; h.w = 76 / c.px; h.h = 34 / c.px; this.slots.push(h);
  }
  // shakl o'lchovlari: markazga nisbatan katak o'rinlari
  shape(p) { const v = this.b.cells(p).map(([q, r]) => this.b.K.vec(q, r)), X = v.map(a => a[0]), Y = v.map(a => a[1]), mx = (Math.min(...X) + Math.max(...X)) / 2, my = (Math.min(...Y) + Math.max(...Y)) / 2; return { v, mx, my, w: Math.max(...X) - Math.min(...X) + 1, h: Math.max(...Y) - Math.min(...Y) + 1 }; }
  size(i, s) { const l = this.slots[i]; return Math.min(i === 3 ? 16 / this.c.px : 36 / this.c.px, l.w * .84 / s.w, l.h * (i === 3 ? 1 : .82) / s.h); }
  world(e) { return [(e.clientX - this.c.cx) / this.c.px, (this.c.cy - e.clientY) / this.c.px]; }

  down(e) {
    if (this.busy || this.ended || this.drag) return; const [x, y] = this.world(e);
    if (this.arm) { this.aim = this.b.K.cell(x, y + (e.pointerType === 'mouse' ? 0 : .9)); this.aiming = e.pointerId; return; }
    const i = this.slots.findIndex(s => e.clientX >= s.r.left - 4 && e.clientX <= s.r.right + 4 && e.clientY >= s.r.top - 4 && e.clientY <= s.r.bottom + 4), p = i < 0 ? null : this.b.get(i);
    if (!p) { this.tapAt = i < 0 ? [e.clientX, e.clientY] : null; return; }
    this.drag = { i, id: e.pointerId, x0: e.clientX, y0: e.clientY, x, y, moved: false, t: 0, was: this.sel === i, lift: e.pointerType === 'mouse' ? .6 : Math.min(2.6, 92 / this.c.px), px: this.slots[i].x, py: this.slots[i].y, k: 0, spot: null };
    this.sel = i; this.mark(); play.pick();
  }
  move(e) {
    if (this.arm && this.aiming === e.pointerId) { const [x, y] = this.world(e); this.aim = this.b.K.cell(x, y + (e.pointerType === 'mouse' ? 0 : .9)); return; }
    const d = this.drag; if (!d || d.id !== e.pointerId) return;
    [d.x, d.y] = this.world(e); if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 9) d.moved = true;
    if (d.moved) { const h = this.slots[3].r, o = d.i !== 3 && e.clientY < h.bottom + 26 && e.clientX > h.left - 24; if (o !== !!this.over3) { this.over3 = o; this.mark(); } this.seek(); }
  }
  seek() { // barmoq turgan joyga eng yaqin mos katak
    const d = this.drag, p = this.b.get(d.i), s = this.shape(p), K = this.b.K, tx = d.x - s.mx, ty = d.y + d.lift + s.h / 2 - s.my, base = this.b.K.cell(tx, ty); let best = null, bd = .95;
    const old = d.spot; d.spot = null; if (this.over3) return;
    for (const [q, r] of [base, ...K.dirs.map(([a, b]) => [base[0] + a, base[1] + b])]) { if (!this.b.can(p, q, r)) continue; const w = K.world(q, r), l = Math.hypot(w[0] - tx, w[1] - ty) - (old && old[0] === q && old[1] === r ? .12 : 0); if (l < bd) { bd = l; best = [q, r]; } }
    d.spot = best;
    if (best) { if (!old || best + '' !== old + '') { const g = { ...this.b.grid }; this.b.cells(p).forEach(([a, b]) => { g[(a + best[0]) + ',' + (b + best[1])] = 1; }); d.lit = new Set(this.b.full(g).flat()); if (d.lit.size) this.api.buzz(8); } } else d.lit = null;
  }
  up(e) {
    if (this.arm && this.aiming === e.pointerId) { this.aiming = null; if (e.type === 'pointerup' && this.aim && this.b.K.inside(...this.aim)) this.boom(...this.aim); this.aim = null; return; }
    if (this.tapAt && e.type === 'pointerup' && !this.drag) { this.tapAt = null; return; }
    const d = this.drag; if (!d || d.id !== e.pointerId) return; this.drag = null; const hold = this.over3; this.over3 = false; $('nx').classList.remove('on');
    if (e.type !== 'pointerup') return this.home(d);
    if (!d.moved) { if (d.was) this.spin(); this.mark(); return; }
    if (hold) { const r = this.b.stash(d.i); if (r) { play.put(); this.api.buzz(8); this.born[3] = this.t; if (r.dealt) this.fresh(); this.sel = this.b.tray[d.i] ? d.i : this.sel; this.pick(); this.after(); } return; }
    if (d.spot) return this.put(d.i, ...d.spot); this.home(d);
  }
  home(d) { this.back = { i: d.i, x: d.px, y: d.py, k: d.k, t: 0 }; play.back(); this.mark(); }
  spin() { if (this.busy || this.ended) return; if (!this.b.get(this.sel)) this.pick(); if (this.b.turn(this.sel)) { this.rot[this.sel] += Math.PI * 2 / this.b.K.turns; play.turn(); this.api.buzz(6); const s = $('kG').firstElementChild; this.n = (this.n || 0) + 360; s.style.transform = `rotate(${this.n}deg)`; if (this.drag && this.drag.moved) this.seek(); } else play.no(); }
  fresh() { [0, 1, 2].forEach(i => { this.born[i] = this.t + .12 + i * .1; this.rot[i] = 0; }); }
  put(i, q, r) {
    const res = this.b.place(i, q, r); if (!res) return;
    play.put(); this.api.buzz(12); res.put.forEach(c => { this.sq.set(c + '', 1); const [x, y] = this.b.K.world(...c); S.dust(x, y - .4, res.c, 3); });
    if (res.dealt) this.fresh(); this.pick(); this.effects(res, res.put, res.c); this.turned(res); this.after();
  }
  boom(q, r) {
    const res = this.b.bomb(q, r); if (!res) return play.no(); this.arm = false;
    play.bomb(.02); S.kick(.4); this.api.buzz([20, 40, 60]); this.effects(res, [[q, r]], null); this.turned(res); this.after();
  }
  effects(res, from, c) {
    const W = K => this.b.K.world(...(typeof K === 'string' ? K.split(',').map(Number) : K));
    res.thaw.forEach((k, i) => setTimeout(() => S.shatter(...W(k), 6, 7, .7), 150 + i * 40)); if (res.thaw.length) { play.thaw(.15); if (!res.kill.length) this.api.shout('MUZ SINDI', '', 6); }
    if (res.zaps.length) { play.zap(.18); setTimeout(() => res.zaps.forEach(z => this.b.K.lines.filter(l => l.includes(z + '')).forEach(l => { const a = W(l[0]), b = W(l[l.length - 1]), dx = b[0] - a[0], dy = b[1] - a[1]; S.beam(a[0] + dx / 2, a[1] + dy / 2, Math.atan2(dy, dx) - Math.PI / 2, Math.hypot(dx, dy) + 1); })), 180); }
    if (res.rains.length) { play.rain(.18); setTimeout(() => res.rains.forEach(([q, r]) => { const o = W([q, r]); res.kill.forEach(k => { const e = W([k.q, k.r]), dx = e[0] - o[0], dy = e[1] - o[1], l = Math.hypot(dx, dy); if (l > .5) S.beam(o[0] + dx / 2, o[1] + dy / 2, Math.atan2(dy, dx) - Math.PI / 2, l, [0xff5a6a, 0x5a9aff, 0x5aff7a, 0xffe25a, 0xc07aff, 0xffa04a][k.c]); }); }), 160); }
    if (res.kill.length || res.thaw.length) this.api.note({ gems: res.kill.length, line: res.lines || 0, combo: this.b.combo, bombs: res.bombs.length, zaps: res.zaps.length, rains: res.rains.length, fire: res.fire ? 1 : 0 });
    if (res.kill.length) {
      const f = from.map(a => this.b.K.world(...a)), mx = f.reduce((a, v) => a + v[0], 0) / f.length, my = f.reduce((a, v) => a + v[1], 0) / f.length; let last = 0;
      this.kills = res.kill.map(k => { const [x, y] = this.b.K.world(k.q, k.r), at = (c === null ? .02 : .12) + Math.hypot(x - mx, y - my) * .045 + (k.by && c !== null ? .16 : 0); last = Math.max(last, at); return { ...k, x, y, at, to: k.by || c === null ? k.c : c }; }); this.wait = last + .05;
      if (c !== null) { [...this.kills].sort((a, b) => a.at - b.at).filter((_, i, a) => a.length < 14 || i % 2 === 0).slice(0, 18).forEach((k, i) => play.crack(i, k.at, this.b.combo)); play.chord(res.lines); if (this.b.combo > 1) play.combo(this.b.combo); S.kick(.04 + res.lines * .035); if (res.bombs.length) { play.bomb(.24); S.kick(.3); } }
      if (res.coins) { play.coin(.35); this.api.D.coins += res.coins; }
      this.api.shout(res.name || `+${this.api.num(res.gain)}`, (res.name ? `+${this.api.num(res.gain)}` : '') + (res.coins ? `\n+${res.coins} tanga` : ''), c ?? 5);
      const me = this, live = f => () => { if (me.api.current() === me && !me.ended) f(); };
      if (res.fire) setTimeout(live(() => { play.fire(); this.api.shout('OLOV!', 'ochko ×2', 5); }), 900);
      if (res.levelUp) setTimeout(live(() => { play.level(); this.api.shout(`DARAJA ${this.b.level}`, '+1 bomba, +1 qaytarish', this.kind === 'kv' ? 2 : 4); S.party(9, 14); }), res.fire ? 1900 : 850);
    }
  }
  turned(res) { // vazifa bajarildimi, boss hujumi, muzlash
    const a = res.turn, K = this.b.K; if (!a) return; const late = (ms, f) => setTimeout(() => { if (this.api.current() === this && (!this.ended || a.won)) f(); }, ms), wait = res.kill.length ? 650 : 60;
    if (a.won) { this.ended = this.done = true; late(wait, () => this.api.won()); return; }
    const pos = k => K.world(...k.split(',').map(Number));
    if (a.hit) late(wait, () => { this.api.boss('atk'); play.roar(); S.kick(.25); this.api.shout('HUJUM!', a.cold.length ? 'toshlar muzladi' : 'yangi toshlar tushdi', 0); });
    if (a.cold.length) late(wait, () => { play.frost(); a.cold.forEach(k => S.dust(...pos(k), 6, 8)); });
    if (a.add && a.add.length) a.add.forEach(k => { this.sq.set(k, 1); });
  }
  after() {
    this.hud(); this.api.keep();
    if (this.done) return;
    if (this.b.over && this.api.D.items.bomb > 0) { this.api.D.items.bomb--; this.b.bombs++; this.b.check(); this.hud(); }
    if (this.b.over) { this.ended = true; this.api.over(this.b.score); }
    else if (!this.b.hold && this.b.tray.filter(Boolean).length === 1 && !this.b.fits(this.b.tray.find(Boolean))) setTimeout(() => { if (this.api.current() === this && !this.ended) this.api.shout('ZAXIRA', 'shaklni tepaga qo‘ying', 1); }, 1300);
    else if (this.b.stuck) setTimeout(() => { if (this.api.current() === this && this.b.stuck && !this.busy && !this.ended) { this.api.shout('Joy qolmadi!', 'bombani ishlating', 0); play.no(); } }, 1300);
  }
  undo() {
    if (this.busy || this.ended) return; if (!this.b.back.length) return play.no(); if (!this.b.undos && !this.stock('undo', 'undos')) return this.shop('undos');
    const r = this.b.undo(); this.api.D.coins = Math.max(0, this.api.D.coins - r.coins); this.arm = false; this.shown = this.b.score; $('hS').textContent = this.api.num(this.shown); play.back(); this.pick(); this.after();
  }
  bombKey() { if (this.busy || this.ended) return; if (!this.b.bombs && !this.stock('bomb', 'bombs')) return this.shop('bombs'); this.arm = !this.arm; play.arm(); this.hud(); if (this.arm) this.api.shout('BOMBA', 'joyni bosing', 5); }
  stock(item, k) { const i = this.api.D.items; if (!i[item]) return false; i[item]--; this.b[k]++; return true; }   // do'kondan olingan zaxira
  shop(k) { this.api.ask(k === 'bombs' ? 'Bomba tugadi' : 'Qaytarish tugadi', `Sizda ${this.api.D.coins} tanga bor`, '1 ta olish: 20 tanga', this.api.D.coins >= 20, () => { this.api.D.coins -= 20; this.b[k]++; this.b.check(); play.coin(0); this.hud(); this.api.keep(); }); }
  revive() { const k = this.b.revive(); this.ended = this.done = false; this.arm = false; this.kills = []; play.bomb(0); S.kick(.4); this.fresh(); this.pick(); this.kills = k.map(c => { const [x, y] = this.b.K.world(c.q, c.r); return { ...c, x, y, to: c.c, at: .03 + Math.hypot(x, y) * .07 }; }); this.wait = .3; this.api.shout('OXIRGI IMKON', 'o‘rta joy ochildi', 5); this.hud(); this.api.keep(); }

  step(dt) {
    this.t += dt; const b = this.b, K = b.K, t = this.t;
    for (const k of this.kills) { k.at -= dt; if (!k.done && k.at <= 0) { k.done = true; S.shatter(k.x, k.y, k.to, this.kills.length > 24 ? 7 : 11, k.by ? 1.5 : 1); } }
    if (this.kills.length && (this.wait -= dt) <= 0) { this.kills = []; }
    if (this.shown !== b.score) { this.shown = Math.abs(b.score - this.shown) < 1 ? b.score : this.shown + (b.score - this.shown) * Math.min(1, dt * 9); $('hS').textContent = this.api.num(this.shown); }
    if (b.fire > 0 && Math.random() < dt * 26) S.ember((Math.random() - .5) * 10, -6);
    const cls = b.fire > 0 && !this.ended ? 'fire' : ''; if ($('edge').className !== cls) $('edge').className = cls;
    const d = this.drag, lit = d && d.spot && d.lit, dp = d && b.get(d.i), solid = [], area = this.arm && this.aim ? new Set(K.blast.map(([x, y]) => (x + this.aim[0]) + ',' + (y + this.aim[1]))) : null;
    const dead = new Set(this.kills.map(k => k.q + ',' + k.r));
    for (const [key, g] of Object.entries(b.grid)) {
      if (dead.has(key)) continue; const [q, r] = key.split(',').map(Number), [x, y] = K.world(q, r); let o = this.sq.get(key) || 0, s = 1, w = 0, c = g.c;
      if (o) { o -= dt * 5; o > 0 ? this.sq.set(key, o) : this.sq.delete(key); s = 1 + Math.sin(clamp(o, 0, 1) * Math.PI) * .13; w = clamp(o, 0, 1) * .4; }
      if (lit && lit.has(key)) { c = dp.c; w = .06 + .07 * Math.sin(t * 12); } if (area && area.has(key)) { w = .3 + .2 * Math.sin(t * 16); s = .95 + .05 * Math.sin(t * 40); }
      S.gem(c, x, y, { s, white: w, sp: g.s, ice: g.i, t, shadow: 1, z: this.kind === 'hex' ? -.2 : 0 }); solid.push([x, y]);
    }
    for (const k of this.kills) if (!k.done) { const q = clamp(1 - k.at / .1, 0, 1); S.gem(q > 0 ? k.to : k.c, k.x, k.y, { s: 1 + q * .14, white: q * .4, sp: k.s, t, shadow: 1, z: this.kind === 'hex' ? -.2 : 0 }); }
    if (area) for (const k of area) { const [q, r] = k.split(',').map(Number); if (K.inside(q, r)) { const [x, y] = K.world(q, r); S.ghost(0, x, y, .5 + .5 * Math.sin(t * 10)); } }
    if ((this.tw -= dt) < 0 && solid.length && !this.ended) { this.tw = .35; const [x, y] = solid[Math.floor(Math.random() * solid.length)]; this.stars.push({ x: x - .22, y: y + .24, t: 0 }); }
    this.stars = this.stars.filter(s => (s.t += dt) < .8); for (const s of this.stars) { const q = Math.sin(s.t / .8 * Math.PI); S.spark(s.x, s.y, q * .95, 0xffffff, q, s.t); }
    // pastdagi shakllar va zaxira
    for (let i = 0; i < 4; i++) {
      const p = b.get(i); if (!p || !this.slots) continue; const s = this.shape(p), l = this.slots[i], sz = this.size(i, s); this.rot[i] *= Math.exp(-dt * 16);
      let x = l.x, y = l.y, k = 1, z = 0, tilt = 0; const bn = clamp((t - this.born[i]) * 4.5, 0, 1); k = bn < 1 ? 1 + 2.7 * (bn - 1) ** 3 + 1.7 * (bn - 1) ** 2 : 1; if (k <= .01) continue;
      let scale = sz * k;
      if (d && d.i === i) {
        d.t += dt; const e = 1 - Math.exp(-dt * 26); let gx = l.x, gy = l.y; if (d.moved) { gx = d.x; gy = d.y + d.lift + s.h / 2; if (this.over3) { gx = this.slots[3].x; gy = this.slots[3].y - 1.2; } }
        tilt = clamp((gx - d.px) * .3, -.4, .4); d.px += (gx - d.px) * (d.moved ? Math.max(e, .55 * Math.min(1, dt * 60)) : e); d.py += (gy - d.py) * (d.moved ? Math.max(e, .55 * Math.min(1, dt * 60)) : e); d.k += ((d.moved ? 1 : .15) - d.k) * e; x = d.px; y = d.py; scale = sz + ((this.over3 ? .5 : 1.03) - sz) * d.k; z = .9 * d.k;
        if (d.spot) for (const [q, r] of b.cells(p)) { const w = K.world(q + d.spot[0], r + d.spot[1]); S.ghost(p.c, w[0], w[1], .5 + .5 * Math.sin(t * 7)); }
      } else if (this.back && this.back.i === i) { const f = this.back; f.t += dt * 6; const q = clamp(f.t, 0, 1), e = q * q * (3 - 2 * q); x = f.x + (l.x - f.x) * e; y = f.y + (l.y - f.y) * e; scale = sz + (1 - sz) * f.k * (1 - e); z = .6 * (1 - e); if (q >= 1) this.back = null; }
      else if (i === this.sel && i < 3 && !this.ended) y += Math.sin(t * 3.4) * .06;
      const a = this.rot[i], co = Math.cos(a), si = Math.sin(a), can = this.ended ? .0 : 0;
      s.v.forEach(([vx, vy], n) => { const ax = (vx - s.mx) * scale, ay = (vy - s.my) * scale; S.gem(p.c, x + ax * co - ay * si, y + ax * si + ay * co, { s: scale, r: a, z, tilt, sp: n === p.at ? p.sp : 0, t, shadow: d && d.i === i ? 1 : 0, white: can }); });
    }
  }
}
