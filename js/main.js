import { Grains } from './grains.js';
import { SPECIES } from './dish.js';
import { SOLIDS, figureFor, cutoffAt, Q } from './rules.js';

const $ = (id) => document.getElementById(id);
const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let grains = null;

// ---------- the swarm ----------

async function wake() {
  // The words are drawn from the real font, so wait for it.
  try { await document.fonts.load('900 80px "Mona Sans"'); } catch { /* use what we have */ }
  try {
    grains = new Grains($('grains'));
  } catch (e) {
    console.warn('No grains here:', e.message);
    return; // the page reads fine without them
  }
  root.classList.add('grains-on');
  grains.add($('title'), 'text');
  grains.add($('specks-shot'), 'frame', 'species');
  grains.add($('dish'), 'dish');
  grains.add($('sandsong-shot'), 'frame', 'gold');
  grains.add($('plate'), 'plate', 'gold');
  grains.add($('futureui-shot'), 'frame', 'tint');
  grains.add($('solid'), 'solid');
  grains.add($('supergemini-shot'), 'frame', 'amber');
  grains.add($('scope'), 'scope', 'amber');
  grains.add($('hello'), 'text');
  $('motion').hidden = false;
  grains.asleep = stage.open;
  setMotion(!calm.matches);
  calm.addEventListener('change', () => setMotion(!calm.matches));
  grains.start();
}

function setMotion(on) {
  grains.setMoving(on);
  root.classList.toggle('still', !on);
  $('motion').textContent = on ? 'Pause' : 'Play';
  $('motion').setAttribute('aria-label', on ? 'Pause motion' : 'Play motion');
}
$('motion').addEventListener('click', () => setMotion(!grains.moving));

// ---------- current section ----------

const links = [...document.querySelectorAll('.bar nav a')];
const watch = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    for (const a of links) {
      if (a.hash === '#' + e.target.id) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    }
  }
}, { rootMargin: '-50% 0px -50% 0px' });
document.querySelectorAll('main > section, footer').forEach((el) => watch.observe(el));

// Change a big screenshot, fading the old one out once the new one is ready.
function swapShot(img, path, small, alt) {
  const src = `${path}.webp`;
  if (img.src.endsWith(src)) return;
  const old = img.cloneNode();
  img.srcset = `${path}-sm.webp ${small}w, ${src} 1800w`;
  img.src = src;
  img.alt = alt;
  if (calm.matches) return;
  old.removeAttribute('id');
  old.alt = '';
  old.style.cssText = 'position:absolute;inset:0';
  img.after(old);
  img.decode().catch(() => {}).then(() => {
    old.animate({ opacity: [1, 0] }, { duration: 500, easing: 'ease' }).onfinish = () => old.remove();
  });
}

// ---------- Specks: dishes and their creatures ----------

// A button with a small picture and a name, for choosing a dish or a console.
function tile(src, width, height, name, color, pick) {
  const b = document.createElement('button');
  b.type = 'button';
  if (color) b.style.setProperty('--c', color);
  b.innerHTML = `<img src="${src}" width="${width}" height="${height}" alt="" loading="lazy">${name}`;
  b.addEventListener('click', pick);
  return b;
}

let species = SPECIES[0];
const css = (c) => `rgb(${c.map((v) => Math.round(v * 255)).join(' ')})`;

for (const s of SPECIES) {
  s.button = tile(`img/specks-${s.id}-sm.webp`, 800, 500, `<i>${s.name}</i>`, '', () => chooseSpecies(s));
  $('species').append(s.button);
}

function chooseSpecies(s) {
  species = s;
  for (const o of SPECIES) o.button.setAttribute('aria-pressed', String(o === s));
  swapShot($('specks-img'), `img/specks-${s.id}`, 800, `Specks running the dish ${s.name}. ${s.note}.`);
  $('specks-shot').href = $('specks-run').href = 'https://kyleinspires.github.io/specks/#d=' + s.code;
  $('specks-name').textContent = s.name;
  $('specks-about').textContent = s.note + '.';
  if (!grains) return;
  grains.dish.open(s);
  dishChanged('', true);
}

// Say who is in the live dish, and what just happened to them.
function dishChanged(news, launch) {
  grains.dishChanged(launch);
  $('dish-news').textContent = news;
  $('dish-name').textContent = grains.dish.name;
  count();
}

function count() {
  $('census').innerHTML = grains.dish.census().slice(0, 8)
    .map((k) => `<li><span class="dot" style="--c:${css(k.color)}"></span>${k.kind[0].toUpperCase() + k.kind.slice(1)}<b>${k.count}</b></li>`).join('');
}
setInterval(() => { if (grains?.moving && !grains.asleep && !document.hidden && grains.active?.type === 'dish') count(); }, 1500);

$('mutate').addEventListener('click', () => {
  if (!grains) return;
  const news = grains.dish.mutate();
  dishChanged(news.length ? news.join('. ') + '.' : 'A small change this time.', false);
});
$('feed').addEventListener('click', () => feed(0.2 + Math.random() * 0.6, 0.25 + Math.random() * 0.5));
$('reset').addEventListener('click', () => { if (grains) { grains.dish.reset(); dishChanged('', true); } });

function feed(u, v) {
  if (!grains) return;
  grains.dish.feed(u, v);
  grains.dirty = true;
}
const inDish = (e) => { const r = $('dish').getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
$('dish').addEventListener('click', (e) => feed(...inDish(e)));
$('dish').addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') grains?.dish.beckon(...inDish(e)); });
chooseSpecies(species);

// ---------- Sandsong: the keys ----------

const NOTES = [['C3', 130.81], ['E3', 164.81], ['G3', 196], ['B3', 246.94], ['D4', 293.66], ['F4', 349.23], ['A4', 440], ['C5', 523.25]]
  .map(([name, hz]) => ({ name, hz }));
let touched = false, audio = null, turn = 4;

for (const note of NOTES) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = note.name;
  b.addEventListener('click', () => { touched = true; play(note); sound(note.hz); });
  note.button = b;
  $('keys').append(b);
}

function play(note) {
  for (const o of NOTES) o.button.setAttribute('aria-pressed', String(o === note));
  const f = figureFor(note.hz);
  const cos = (k, axis) => (k === 0 ? '' : `cos(<b>${k === 1 ? '' : k}</b>π${axis}) `);
  $('formula').innerHTML = `${cos(f.n, 'x')}${cos(f.m, 'y')}${f.sign > 0 ? '+' : '\u2212'} ${cos(f.m, 'x')}${cos(f.n, 'y')}= 0`;
  grains?.setFigure(f);
}

function wakeAudio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (AC) { audio ||= new AC(); audio.resume(); }
  return audio;
}

function sound(hz) {
  if (!wakeAudio()) return;
  const t = audio.currentTime, gain = audio.createGain();
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(0.16, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0005, t + 1.5);
  gain.connect(audio.destination);
  for (const [k, v] of [[1, 1], [2, 0.25], [3, 0.08]]) {
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = hz * k;
    g.gain.value = v;
    o.connect(g).connect(gain);
    o.start(t);
    o.stop(t + 1.6);
  }
}

// Until someone presses a key, the plate silently walks through the notes.
setInterval(() => {
  if (touched || !grains?.moving || grains.asleep || grains.active?.type !== 'plate') return;
  turn = (turn + 3) % NOTES.length;
  play(NOTES[turn]);
}, 4200);

// ---------- Future UI: consoles and the solid ----------

const CONSOLES = [
  ['helm', 'Interplanetary trajectory', '#ffc247', 'Real planetary orbits and a live Lambert solver. Choose a launch window and fly it.'],
  ['core', 'Antimatter reactor', '#4c9dff', 'A plasma model that you can balance, overdrive, scram or lose altogether.'],
  ['tremor', 'Planetary seismic net', '#ff5226', 'Today’s actual earthquakes from the USGS, with wavefronts crossing the globe to real stations.'],
  ['astro', 'Stellar cartography', '#a99bff', '2,685 real stars in three dimensions. Leave Sol and watch the constellations fall apart.'],
  ['aegis', 'Tactical intercept', '#c2ff2e', 'Inbound raiders, live firing solutions and a shield grid that wants more power than you have.'],
  ['vitals', 'Diagnostic biobed', '#3dffc8', 'A body scanned layer by layer, with a heart that answers to exertion and medication.'],
  ['cortex', 'Synthetic mind', '#ff4df0', 'A neural network that is really learning, right now. Paint it a new problem.'],
  ['psi', 'Quantum wave chamber', '#f4f6ff', 'The Schrödinger equation solved live. Launch a particle, draw walls, then collapse it.'],
  ['grid', 'Metropolitan control', '#22e6ff', 'A night city with thousands of routed vehicles and a power grid that you can take down.'],
  ['vortex', 'Atmospheric dynamics', '#ff9a3d', 'A spinning planet’s jet streams from the vorticity equation. Drag to seed a cyclone.'],
  ['babel', 'Signal translator', '#4dff88', 'Tune through the static, lock a carrier and watch an alien script crack letter by letter.'],
  ['hyper', 'Four-dimensional geometry', '#ffffff', 'Regular solids that only exist in four dimensions, turned through six planes at once.'],
].map(([id, about, color, more]) => ({ id, about, color, more, name: id[0].toUpperCase() + id.slice(1) }));
const hex = (c) => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16) / 255);
let shown = CONSOLES[8];

for (const c of CONSOLES) {
  c.button = tile(`img/future-${c.id}-sm.webp`, 640, 360, c.name, c.color, () => chooseConsole(c));
  $('consoles').append(c.button);
}

function chooseConsole(c) {
  shown = c;
  for (const o of CONSOLES) o.button.setAttribute('aria-pressed', String(o === c));
  swapShot($('future-img'), `img/future-${c.id}`, 640, `The ${c.name} console from Future UI: ${c.about}`);
  $('futureui-shot').href = `https://kyleinspires.github.io/futureui/screens/${c.id}.html`;
  $('futureui-shot').setAttribute('aria-label', `Run the ${c.name} console`);
  $('future-name').textContent = `${c.name}, ${c.about.toLowerCase()}`;
  $('future-about').textContent = c.more;
  grains?.setTint(hex(c.color));
}
chooseConsole(shown);

for (const [id, { name }] of Object.entries(SOLIDS)) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'btn quiet';
  b.textContent = name;
  b.setAttribute('aria-pressed', String(id === 'cell-24'));
  b.addEventListener('click', () => {
    for (const o of $('solids').children) o.setAttribute('aria-pressed', String(o === b));
    grains?.setSolid(id);
  });
  $('solids').append(b);
}

let grip = null;
$('solid').addEventListener('pointerdown', (e) => { grip = [e.clientX, e.clientY]; $('solid').setPointerCapture(e.pointerId); });
$('solid').addEventListener('pointermove', (e) => {
  if (!grip) return;
  grains?.turnSolid(e.clientX - grip[0], e.clientY - grip[1]);
  grip = [e.clientX, e.clientY];
});
for (const end of ['pointerup', 'pointercancel']) $('solid').addEventListener(end, () => { grip = null; });

// ---------- Super Gemini: shape a wave ----------

const SHAPES = {
  sine: 'M2 11C9 -3 15 -3 22 11S35 25 42 11',
  saw: 'M2 19 22 3V19L42 3V19',
  square: 'M2 19V3H16V19H30V3H42V19',
  triangle: 'M2 19 12 3 22 19 32 3 42 19',
};
const NOTE = 110;
let wave = 'saw', isSuper = false, held = null;

for (const id of Object.keys(SHAPES)) {
  const b = document.createElement('button');
  b.type = 'button';
  b.dataset.wave = id;
  b.innerHTML = `<svg viewBox="0 0 44 22" aria-hidden="true"><path d="${SHAPES[id]}"/></svg>${id[0].toUpperCase() + id.slice(1)}`;
  b.addEventListener('click', () => { wave = id; reshape(); });
  $('waves').append(b);
}

const cut = () => $('cutoff').value / 100;
function reshape() {
  for (const b of $('waves').children) b.setAttribute('aria-pressed', String(b.dataset.wave === wave));
  $('super').setAttribute('aria-pressed', String(isSuper));
  $('cutoff').setAttribute('aria-valuetext', `${Math.round(NOTE * cutoffAt(cut()))} hertz`);
  grains?.setWave(wave, cut(), isSuper);
  if (held) tune();
}
$('cutoff').addEventListener('input', reshape);
$('super').addEventListener('click', () => { isSuper = !isSuper; reshape(); });
$('hear').addEventListener('click', () => (held ? hush() : hear()));

function hear() {
  if (!wakeAudio()) return;
  const out = audio.createGain();
  out.gain.value = 0;
  const lows = [0, 1].map(() => {
    const f = audio.createBiquadFilter();
    f.type = 'lowpass';
    f.Q.value = 20 * Math.log10(Q);
    return f;
  });
  lows[0].connect(lows[1]).connect(out).connect(audio.destination);
  const voices = Array.from({ length: 7 }, () => {
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = NOTE;
    g.gain.value = 0;
    o.connect(g).connect(lows[0]);
    o.start();
    return { o, g };
  });
  held = { out, lows, voices };
  tune();
  out.gain.setTargetAtTime(0.16, audio.currentTime, 0.04);
  $('hear').textContent = 'Stop';
  $('hear').setAttribute('aria-pressed', 'true');
}

function tune() {
  const t = audio.currentTime, hz = Math.min(18000, NOTE * cutoffAt(cut()));
  for (const f of held.lows) f.frequency.setTargetAtTime(hz, t, 0.03);
  held.voices.forEach(({ o, g }, i) => {
    o.type = wave === 'saw' ? 'sawtooth' : wave;
    o.detune.setTargetAtTime(isSuper ? (i - 3) * 6 : 0, t, 0.05);
    g.gain.setTargetAtTime(isSuper ? 0.36 : i === 3 ? 1 : 0, t, 0.05);
  });
}

function hush() {
  if (!held) return;
  const { out, voices } = held;
  held = null;
  out.gain.setTargetAtTime(0, audio.currentTime, 0.05);
  for (const { o } of voices) o.stop(audio.currentTime + 0.4);
  $('hear').textContent = 'Hear it';
  $('hear').setAttribute('aria-pressed', 'false');
}
// Never leave a note ringing once its controls are out of sight.
new IntersectionObserver(([e]) => { if (!e.isIntersecting) hush(); }).observe($('scope').parentElement);
document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); });
reshape();

// ---------- run a project full screen ----------

const APPS = { specks: 'Specks', sandsong: 'Sandsong', futureui: 'Future UI', supergemini: 'Super Gemini' };
const stage = $('stage'), poster = $('stage-poster');
let from = null;

// Grow the screenshot into the full screen view.
function morph(change, a, b) {
  if (!document.startViewTransition || calm.matches) { change(); return Promise.resolve(); }
  a.style.viewTransitionName = 'shot';
  const t = document.startViewTransition(() => {
    a.style.viewTransitionName = '';
    change();
    b.style.viewTransitionName = 'shot';
  });
  return t.finished.catch(() => {}).then(() => { b.style.viewTransitionName = ''; });
}

async function openStage(app, url) {
  if (stage.open) return;
  hush();
  from = $(app + '-shot').querySelector('img');
  poster.src = from.currentSrc || from.src;
  $('stage-name').textContent = APPS[app];
  $('stage-out').href = url;
  if (grains) grains.asleep = true;
  history.pushState(null, '', '#run-' + app);
  await morph(() => stage.showModal(), from, poster);
  if (!stage.open) return;
  const f = document.createElement('iframe');
  f.title = APPS[app];
  f.allow = 'microphone; midi; autoplay; clipboard-write; web-share; fullscreen';
  f.addEventListener('load', () => f.classList.add('ready'));
  f.src = url;
  $('stage-body').append(f);
}

function closeStage() {
  if (!stage.open) return;
  $('stage-body').querySelector('iframe')?.remove(); // also stops its sound and microphone
  if (location.hash.startsWith('#run-')) history.replaceState(null, '', location.pathname + location.search);
  if (grains) { grains.asleep = false; grains.dirty = true; }
  stage.close(); // no animation here: shrinking back crashes WebKit
}

document.addEventListener('click', (e) => {
  const a = e.target.closest('a[data-run]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
  e.preventDefault();
  openStage(a.dataset.run, a.href);
});
$('stage-close').addEventListener('click', closeStage);
stage.addEventListener('cancel', (e) => { e.preventDefault(); closeStage(); });
addEventListener('popstate', () => { if (!location.hash.startsWith('#run-')) closeStage(); });

// A link like /demo/#run-specks opens straight into that project.
const wanted = location.hash.match(/^#run-(specks|sandsong|futureui|supergemini)$/)?.[1];
if (wanted) {
  history.replaceState(null, '', location.pathname);
  openStage(wanted, $(wanted + '-shot').href);
}

wake().then(() => {
  play(NOTES[turn]);
  if (!grains) return;
  grains.setTint(hex(shown.color));
  grains.dish.open(species);
  dishChanged('', false);
});
