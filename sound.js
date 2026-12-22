// Barcha ovozlar shu yerda sintez qilinadi, audio fayl yo'q.
let ac, out, wet, noise;
export const sound = { on: true };

export function wake() { // iPhone ovozni faqat barmoq tekkanda ochadi
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  if (!ac) {
    ac = new AC();
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -14;
    out = ac.createGain(); out.gain.value = .85;
    out.connect(comp).connect(ac.destination);
    const n = ac.sampleRate, ir = ac.createBuffer(2, n * 1.6, n);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.2;
    }
    const rev = ac.createConvolver(); rev.buffer = ir;
    wet = ac.createGain(); wet.gain.value = .22;
    wet.connect(rev).connect(out);
    noise = ac.createBuffer(1, n, n);
    const d = noise.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
const ready = () => sound.on && ac && ac.state === 'running';

function tone(f, t, dur, vol, type = 'sine', slide = 1) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (slide !== 1) o.frequency.exponentialRampToValueAtTime(f * slide, t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + .003);
  g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g); g.connect(out); g.connect(wet);
  o.start(t); o.stop(t + dur + .02);
}
function hiss(t, dur, vol, f0, f1, q = 1) {
  const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noise; b.type = 'bandpass'; b.Q.value = q;
  b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + dur * .3);
  g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(b).connect(g); g.connect(out); g.connect(wet);
  s.start(t, Math.random() * .5); s.stop(t + dur + .02);
}
// Billur jarangi: garmonik bo'lmagan obertonlar
function metal(f, t, vol, dur) {
  [[1, 1], [2.76, .5], [5.4, .28], [8.93, .13]].forEach(([k, v], i) => f * k < 15000 && tone(f * k, t, dur / (1 + i * .8), vol * v));
}
const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.7, 1318.5];

const N = (base, ...st) => st.map(k => base * 2 ** (k / 12));
const on = f => (...a) => { if (ready()) f(ac.currentTime, ...a); };

export const play = {
  tap: on(t => tone(700, t, .06, .12, 'triangle', 1.4)),
  move: on(t => { tone(900, t, .03, .06, 'triangle', 1.2); hiss(t, .02, .05, 4200, 3000, 3); }),
  turn: on(t => { tone(620, t, .09, .1, 'sine', 1.7); hiss(t, .09, .08, 1600, 5200, 1.6); }),
  pick: on(t => { tone(520, t, .08, .12, 'sine', 1.6); hiss(t, .06, .07, 3000, 6000, 2); }),
  put: on(t => { tone(210, t, .11, .4, 'sine', .5); hiss(t, .03, .25, 2600, 1200, 2); metal(1174.7, t + .01, .06, .35); }),
  back: on(t => { tone(760, t, .16, .12, 'sine', .5); hiss(t, .16, .1, 5200, 1200, 1.4); }),
  arm: on(t => { tone(180, t, .1, .25, 'square', 1.4); tone(270, t + .1, .12, .2, 'square', 1.3); }),
  zap: on((t, d) => { t += d; hiss(t, .28, .6, 9000, 900, .8); tone(1400, t, .22, .2, 'sawtooth', .08); hiss(t + .12, .3, .35, 5000, 300, .7); tone(70, t + .05, .4, .4, 'sine', .5); }),
  rain: on((t, d) => { t += d; N(659.25, 0, 2, 4, 7, 9, 12, 14, 16).forEach((f, i) => metal(f, t + i * .045, .09, .6)); }),
  thaw: on((t, d) => { t += d; hiss(t, .07, .3, 8500, 5000, 1.5); metal(2093, t, .08, .3); metal(2637, t + .04, .06, .3); }),
  frost: on(t => { hiss(t, .5, .16, 2500, 9500, 1.6); N(1568, 7, 4, 0).forEach((f, i) => metal(f, t + i * .07, .05, .5)); }),
  roar: on(t => { tone(130, t, .5, .4, 'sawtooth', .45); tone(87, t, .6, .4, 'square', .5); hiss(t, .5, .25, 500, 120, .8); }),
  rise: on(t => { tone(80, t, .35, .4, 'triangle', 1.7); hiss(t, .3, .2, 200, 700, .8); }),
  hurt: on(t => { tone(420, t, .22, .25, 'square', .35); tone(210, t + .05, .25, .3, 'sawtooth', .4); }),
  star: on((t, i, d) => { t += d; metal([783.99, 987.77, 1318.5][i], t, .2, 1.1); hiss(t, .22, .08, 4000, 9000); }),
  no: on(t => tone(160, t, .08, .18, 'triangle', .75)),
  soft: on(t => { tone(150, t, .1, .3, 'sine', .5); metal(1567.98, t, .035, .22); }),
  slam: on((t, n) => { hiss(t, .1, .12, 4200, 700, 1); tone(120, t + .03, .2, Math.min(.65, .3 + n * .03), 'sine', .4); hiss(t + .03, .06, .35, 900, 300, 1); metal(1046.5, t + .04, .06, .35); }),
  // Shisha yorilishi: har tosh o'z notasida jaranglaydi, ketma-ketlik yuqorilab boradi
  crack: on((t, i, at, k) => {
    t += at; const f = SCALE[i % 8] * (i > 7 ? 2 : 1) * 2 ** (Math.min(k, 6) / 12);
    metal(f * 1.5, t, .085, .5);
    if (i % 2 === 0) { hiss(t, .05, .2, 7800, 3600, 1.2); hiss(t + .035, .16, .07, 9000, 5200, 2); }
  }),
  chord: on((t, n) => { N(261.63, 0, 7, 12, 16, 19).forEach(f => tone(f * 2 ** ((n - 1) / 6), t, .55, .07, 'triangle')); if (n > 1) tone(65, t, .45, .4, 'sine', .55); }),
  combo: on((t, n) => N(523.25, 0, 4, 7, 12, 16, 19, 24, 28).slice(0, 3 + n).forEach((f, i) => tone(f * 2 ** (Math.min(n, 6) / 12), t + .12 + i * .055, .28, .13, 'triangle'))),
  bomb: on((t, d) => { t += d; tone(95, t, .7, .85, 'sine', .3); tone(180, t, .16, .35, 'square', .3); hiss(t, .55, .7, 1400, 120, .7); hiss(t + .02, .3, .25, 6000, 900, .8); }),
  buy: on(t => { N(783.99, 0, 4, 7, 12, 16).forEach((f, i) => metal(f, t + i * .06, .15, .9)); hiss(t + .1, .4, .07, 5000, 9000); }),
  coin: on((t, d) => { t += d; metal(1318.5, t, .1, .4); metal(1975.5, t + .08, .12, .7); }),
  fire: on(t => { hiss(t, 1.1, .4, 300, 3200, .8); tone(110, t, .9, .25, 'sawtooth', 2.4); N(392, 0, 4, 7, 12).forEach((f, i) => tone(f, t + .35 + i * .08, .5, .12, 'triangle')); }),
  heart: on(t => { tone(62, t, .16, .55, 'sine', .7); tone(54, t + .2, .2, .42, 'sine', .7); }),
  level: on(t => { N(523.25, 0, 4, 7, 12, 7, 12, 16).forEach((f, i) => { metal(f, t + .25 + i * .09, .13, 1); tone(f / 2, t + .25 + i * .09, .25, .08, 'triangle'); }); }),
  over: on(t => { N(392, 0, -1, -3, -5, -8).forEach((f, i) => tone(f, t + i * .17, .4, .17, 'triangle')); tone(98, t + .85, 1.2, .3, 'sine', .7); }),
  best: on(t => { N(523.25, 0, 4, 7, 12, 16, 19, 24).forEach((f, i) => metal(f, t + i * .1, .15, 1.3)); N(261.63, 0, 4, 7, 12).forEach(f => tone(f, t + .75, 1.8, .09, 'triangle')); })
};
