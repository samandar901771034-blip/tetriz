// Boss qiyofalari: toshdan yasalgan kulgili maxluqlar (SVG). Maydon tepasidan mo'ralab turadi.
const LOOK = [['#b9a48c', '#7d6750', '#4d3d2e'], ['#c9f3ff', '#58c4f2', '#1f6fa8'], ['#ffc04a', '#ff6a1a', '#a32a00'], ['#fff07a', '#f5b400', '#8f5f00'], ['#8d7fd0', '#43357e', '#1f1645']];
const HAT = [
  '<path d="M22 34l-8-18 20 10zM78 34l8-18-20 10z" fill="var(--b)" stroke="var(--c)" stroke-width="3"/><path d="M40 18l8-9 9 8" fill="none" stroke="var(--c)" stroke-width="4"/>',
  '<path d="M24 32L20 6l14 13L42 1l8 16 8-16 8 18L80 6l-4 26z" fill="#eafaff" stroke="#1f6fa8" stroke-width="3" stroke-linejoin="round"/><circle cx="50" cy="22" r="4" fill="#2a8cff"/>',
  '<path d="M26 32C16 20 28 14 26 3c10 4 12 10 12 14C40 10 46 6 48-3c10 8 8 14 9 19 3-3 5-6 5-10 9 7 12 16 12 26z" fill="#ff8a1a" stroke="#a32a00" stroke-width="3" stroke-linejoin="round"/><path d="M38 32c-3-7 4-9 5-15 7 5 6 8 7 11 2-2 4-4 4-6 5 4 5 8 4 10z" fill="#ffe14a"/>',
  '<path d="M30 30L20 12l12 3-6-14 18 22zM70 30l10-18-12 3 6-14-18 22z" fill="#fff3a0" stroke="#8f5f00" stroke-width="3" stroke-linejoin="round"/>',
  '<path d="M26 30c-4-12 2-22 10-26-2 10 2 14 8 18M74 30c4-12-2-22-10-26 2 10-2 14-8 18" fill="#43357e" stroke="#1f1645" stroke-width="3"/><circle cx="50" cy="19" r="7" fill="#f4f0ff" stroke="#1f1645" stroke-width="3"/>'
];
let uid = 0;
export const face = who => { const [a, b, c] = LOOK[who], u = ++uid; return `<svg viewBox="0 -6 100 106" style="--b:${b};--c:${c}"><defs><linearGradient id="bs${u}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>${HAT[who]}
<path d="M28 28H72L92 48V74L74 94H26L8 74V48Z" fill="url(#bs${u})" stroke="${c}" stroke-width="4" stroke-linejoin="round"/><path d="M28 28L36 42H64L72 28M36 42L8 48M64 42L92 48" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2.500"/><path d="M30 31H69L62 39H38Z" fill="#fff" opacity=".4"/>
<g class="ey"><ellipse cx="34" cy="58" rx="11" ry="12" fill="#fff" stroke="${c}" stroke-width="2.500"/><ellipse cx="66" cy="58" rx="11" ry="12" fill="#fff" stroke="${c}" stroke-width="2.500"/><g class="pu"><circle cx="36" cy="61" r="5.500" fill="#1b1430"/><circle cx="64" cy="61" r="5.500" fill="#1b1430"/><circle cx="38" cy="59" r="2" fill="#fff"/><circle cx="66" cy="59" r="2" fill="#fff"/></g></g>
<path d="M20 43L45 52M80 43L55 52" stroke="${c}" stroke-width="6" stroke-linecap="round"/><path d="M32 77Q50 88 68 77L66 84Q50 94 34 84Z" fill="#5a0f22" stroke="${c}" stroke-width="2.500"/><path d="M37 79l4 6 4-4 5 5 5-5 4 4 4-6" fill="#fff"/></svg>`; };
