import { dozy, flower, WOOLS } from './sheep.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = s => document.querySelector(s);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// One sheep as SVG. Lying and standing sheep share a frame, so switching pose doesn't make it jump.
function sheepSVG(o) {
  const standing = o.e === 'cheer' || o.walk || o.fill != null;
  let s = dozy({ s: 200, edge: true, ...o })
    .replace(/ width="[^"]*" height="[^"]*"/, '')
    .replace(/viewBox="[^"]*"/, 'viewBox="0 14 200 192"');
  if (!standing) s = s.replace(/(<svg[^>]*>)/, '$1<g transform="translate(0 18)">').replace(/<\/svg>$/, '</g></svg>');
  return s;
}
function paint(slot, o) {
  const key = JSON.stringify(o);
  if (slot.dataset.key === key) return;
  slot.dataset.key = key;
  slot.querySelector('svg, img')?.remove();
  slot.insertAdjacentHTML('afterbegin', sheepSVG(o));
}

// Colours along the morning: [progress, hex].
const mix = (stops, p) => {
  const i = stops.findIndex(([t]) => t >= p);
  if (i < 0) return stops.at(-1)[1];
  if (i === 0) return stops[0][1];
  const [t0, a] = stops[i - 1], [t1, b] = stops[i], k = (p - t0) / (t1 - t0);
  const ch = (h, n) => parseInt(h.slice(1 + n * 2, 3 + n * 2), 16);
  return '#' + [0, 1, 2].map(n => Math.round(ch(a, n) + (ch(b, n) - ch(a, n)) * k).toString(16).padStart(2, '0')).join('');
};
const lerp = (stops, p) => {
  const i = stops.findIndex(([t]) => t >= p);
  if (i < 0) return stops.at(-1)[1];
  if (i === 0) return stops[0][1];
  const [t0, a] = stops[i - 1], [t1, b] = stops[i];
  return a + (b - a) * (p - t0) / (t1 - t0);
};
const SKY = [[0, '#2A2362'], [.28, '#2A2362'], [.33, '#6A4FA8'], [.37, '#FF9E8A'], [.42, '#FFD79A'], [.55, '#FFF3DC'], [.64, '#FFFFFF'], [.8, '#FFFFFF'], [.87, '#FFB72B'], [1, '#FFB72B']];
const HILL = [[0, '#3B3382'], [.3, '#3B3382'], [.42, '#0B7F73'], [1, '#0B7F73']];
const CLOCK = [[0, 358], [.15, 359], [.18, 360], [.31, 361], [.56, 372], [.81, 378], [1, 380]]; // minutes after midnight
const STEPS = [.6, .67, .74];

const story = $('.story'), stage = $('.stage'), slot = $('#storySheep');
const chapters = [...document.querySelectorAll('.chapter')];
const checks = [...document.querySelectorAll('#checklist li')];
let confettiDone = false;

// Flowers on the hill: one per ticked step, the rest at Amen (My Walk's flower per morning).
const BLOOMS = [[14, 46, '#FF7F9E', .6], [30, 30, '#FFFFFF', .67], [48, 52, '#FFC83D', .74], [62, 24, '#FF7F9E', .81], [78, 44, '#FFFFFF', .81], [90, 28, '#FFC83D', .81]];
$('.hill').insertAdjacentHTML('beforeend', `<div class="blooms">${BLOOMS.map(([x, y, c]) =>
  `<svg viewBox="-14 -40 28 44" style="left:${x}%;top:${y}%"><path d="M0 4V-14" stroke="#2F8F62" stroke-width="3" stroke-linecap="round"/><g transform="translate(0 -20)">${flower(0, 0, c, 1.3)}</g></svg>`).join('')}</div>`);
const blooms = [...document.querySelectorAll('.blooms svg')];

function frame() {
  const total = story.offsetHeight - innerHeight;
  const p = clamp(-story.getBoundingClientRect().top / total);
  const st = stage.style;
  st.setProperty('--sky', mix(SKY, p));
  st.setProperty('--hill', mix(HILL, p));
  st.setProperty('--night', clamp(1 - (p - .26) / .1));
  st.setProperty('--sunrise', clamp((p - .3) / .3));
  stage.dataset.tone = p < .34 ? 'night' : 'day';

  const at = chapters.findLastIndex(c => p >= +c.dataset.at);
  chapters.forEach((c, i) => { c.classList.toggle('on', i === at); c.inert = i !== at; });

  const m = Math.round(lerp(CLOCK, p));
  $('#clock').textContent = `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;

  const read = clamp((p - .31) / .25);
  $('#readingBar').style.width = `${read * 100}%`;
  $('#readingText').style.transform = `translateY(${-read * 40}%)`;
  // The sheep walks the hill while you read, then stands still in the middle.
  st.setProperty('--sx', `${p < .31 ? 0 : p < .56 ? (read - .5) * 30 : 0}%`);

  checks.forEach((li, i) => li.classList.toggle('done', p >= STEPS[i]));
  blooms.forEach((b, i) => b.classList.toggle('up', p >= BLOOMS[i][3]));
  const cut = STEPS.map((t, i) => Math.round((i + clamp((p - t) / .05)) / 3 * 50) / 50);

  const o = p < .17 ? { e: 'sleepy' } : p < .31 ? { e: 'surprised' } : p < .56 ? { e: 'normal', walk: 1 }
    : p < .81 ? { e: 'normal', fill: 1, cut } : { e: 'cheer' };
  paint(slot, o);
  slot.classList.toggle('asleep', p < .17);

  if (p >= .81 && !confettiDone && !reduce) { confettiDone = true; confetti($('#confetti')); }
}
if (document.documentElement.classList.contains('motion')) {
  let ticking = false;
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; frame(); }); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  frame();
} else {
  // Still version: every chapter shown, the morning already done.
  chapters.forEach(c => c.classList.add('on'));
  checks.forEach(li => li.classList.add('done'));
  blooms.forEach(b => b.classList.add('up'));
  $('#readingBar').style.width = '100%';
  $('#clock').textContent = '6:20';
  paint(slot, { e: 'cheer' });
}

function confetti(box) {
  const colours = ['#FF6B5E', '#FFB72B', '#22B8A6', '#5B7CFA', '#C86BE8', '#fff'];
  box.innerHTML = Array.from({ length: 48 }, (_, i) =>
    `<i style="left:${Math.random() * 100}%;background:${colours[i % 6]};animation-delay:${-Math.random() * 3.4}s;animation-duration:${2.8 + Math.random() * 1.6}s"></i>`).join('');
  setTimeout(() => { box.innerHTML = ''; confettiDone = false; }, 9000);
}

// Tap any sheep: it hops, hearts float up and it says something.
const LINES = ['Baa!', 'Good morning!', 'Amen!', 'Pray first!', 'Baa-lessed day!', 'Scroll later!'];
function poke(el) {
  el.classList.remove('poked'); void el.offsetWidth; el.classList.add('poked');
  el.querySelector('.bubble')?.remove();
  el.insertAdjacentHTML('beforeend', `<span class="bubble" role="status">${LINES[Math.floor(Math.random() * LINES.length)]}</span>`);
  if (!reduce) for (let i = 0; i < 5; i++) {
    const h = document.createElement('span');
    h.className = 'heart'; h.textContent = '♥';
    h.style.cssText = `left:${35 + Math.random() * 30}%;animation-delay:${i * 70}ms;--dx:${(Math.random() - .5) * 80}px`;
    el.append(h); setTimeout(() => h.remove(), 1400);
  }
  clearTimeout(el._t); el._t = setTimeout(() => el.querySelector('.bubble')?.remove(), 1800);
}
for (const el of document.querySelectorAll('.live-sheep')) {
  el.addEventListener('click', () => poke(el));
  el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); poke(el); } });
}

// The sheep's eyes follow the pointer.
addEventListener('pointermove', e => {
  for (const el of document.querySelectorAll('.live-sheep')) {
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) continue;
    const dx = clamp((e.clientX - (r.left + r.width / 2)) / 120, -1, 1), dy = clamp((e.clientY - (r.top + r.height * .45)) / 120, -1, 1);
    el.classList.add('tracking');
    el.querySelectorAll('.look').forEach(g => g.style.transform = `translate(${dx * 2.6}px,${dy * 1.8}px)`);
  }
}, { passive: true });

// Wardrobe: try on what the app's sheep earns.
const ward = $('#wardSheep'), outfit = { head: 'nightcap', neck: 'scarf', wool: 'Cream' };
const OPTIONS = {
  head: [['', 'Nothing'], ['nightcap', 'Nightcap'], ['flowers', 'Flower crown'], ['hat', 'Sun hat'], ['beanie', 'Beanie'], ['crown', 'Crown'], ['cap', 'Grad cap'], ['ball', 'Ball cap']],
  neck: [['', 'Nothing'], ['scarf', 'Scarf'], ['tie', 'Bow tie'], ['bell', 'Bell']],
  wool: Object.keys(WOOLS).filter(w => w !== 'Golden').map(w => [w, w])
};
const dressed = e => ({ e, w: [outfit.head, outfit.neck].filter(Boolean), wool: outfit.wool });
for (const box of document.querySelectorAll('.chips')) {
  const slotName = box.dataset.slot;
  box.innerHTML = OPTIONS[slotName].map(([id, label]) =>
    `<button type="button" class="chip" data-id="${id}" aria-pressed="${outfit[slotName] === id}"${slotName === 'wool' ? ` style="--w:${WOOLS[id]}"` : ''}>${label}</button>`).join('');
  box.addEventListener('click', e => {
    const b = e.target.closest('.chip'); if (!b) return;
    outfit[slotName] = b.dataset.id;
    box.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', c === b));
    paint(ward, dressed('cheer'));
    clearTimeout(ward._d); ward._d = setTimeout(() => paint(ward, dressed('normal')), 1500);
  });
}
paint(ward, dressed('normal'));
paint($('#footSheep'), { e: 'normal' });

// Each section's parts rise in once as they come into view (checked on scroll, so a fast jump still reveals them).
let pending = [...document.querySelectorAll('.reveal')];
pending.forEach((el, i) => { el.style.transitionDelay = `${(i % 4) * 80}ms`; });
const reveal = () => {
  pending = pending.filter(el => {
    if (el.getBoundingClientRect().top > innerHeight * .94) return true;
    el.classList.add('in'); return false;
  });
  if (!pending.length) { removeEventListener('scroll', reveal); removeEventListener('resize', reveal); }
};
addEventListener('scroll', reveal, { passive: true });
addEventListener('resize', reveal);
reveal();
