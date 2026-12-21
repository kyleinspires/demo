import { Grains } from './grains.js';
import { SPECIES, SOLIDS, figureFor, cutoffAt, Q } from './rules.js';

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

// ---------- background color and current section ----------

const links = [...document.querySelectorAll('.bar nav a')];
const watch = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    root.style.setProperty('--ground', e.target.dataset.ground);
    for (const a of links) {
      if (a.hash === '#' + e.target.id) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    }
  }
}, { rootMargin: '-50% 0px -50% 0px' });
document.querySelectorAll('[data-ground]').forEach((el) => watch.observe(el));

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

// ---------- Specks: species and the rule ----------

const LETTERS = 'ABCDEF';
let species = SPECIES[0];
let rule = [...species.A];
const css = (c) => `rgb(${c.map((v) => Math.round(v * 255)).join(' ')})`;

for (const s of SPECIES) {
  const b = document.createElement('button');
  b.type = 'button';
  b.innerHTML = `<img src="img/specks-${s.id}-sm.webp" width="800" height="500" alt="" loading="lazy"><i>${s.name}</i>`;
  b.addEventListener('click', () => chooseSpecies(s));
  s.button = b;
  $('species').append(b);
}

function chooseSpecies(s) {
  species = s;
  for (const o of SPECIES) o.button.setAttribute('aria-pressed', String(o === s));
  swapShot($('specks-img'), `img/specks-${s.id}`, 800, `Specks running the species ${s.name}. ${s.note}.`);
  $('specks-shot').href = $('specks-run').href = 'https://kyleinspires.github.io/specks/#d=' + s.code;
  $('dish-name').textContent = s.name;
  setRule([...s.A]);
}

function setRule(A) {
  rule = A;
  drawGrid();
  grains?.setSpecies({ ...species, A: rule });
}

function drawGrid() {
  const n = species.n, table = $('grid');
  const dot = (i) => `<span class="dot" style="--c:${css(species.colors[i])}"></span><span class="vh">Species ${LETTERS[i]}</span>`;
  table.querySelectorAll('thead, tbody').forEach((e) => e.remove());
  const head = table.createTHead().insertRow();
  head.insertCell();
  for (let i = 0; i < n; i++) head.insertAdjacentHTML('beforeend', `<th scope="col">${dot(i)}</th>`);
  const body = table.createTBody();
  for (let r = 0; r < n; r++) {
    const row = body.insertRow();
    row.insertAdjacentHTML('beforeend', `<th scope="row">${dot(r)}</th>`);
    for (let c = 0; c < n; c++) {
      const b = document.createElement('button');
      b.type = 'button';
      paintCell(b, r, c);
      b.addEventListener('click', () => {
        const k = r * n + c;
        rule[k] = Math.abs(rule[k]) < 0.25 ? 0.8 : -rule[k];
        paintCell(b, r, c);
        if (grains) { grains.life.A[k] = rule[k]; grains.dirty = true; }
      });
      row.insertCell().append(b);
    }
  }
}

function paintCell(b, r, c) {
  const v = rule[r * species.n + c];
  b.style.setProperty('--tone', v >= 0 ? '#1f78c4' : '#b4541a');
  b.style.setProperty('--amt', Math.round(15 + Math.abs(v) * 85) + '%');
  b.textContent = (v > 0 ? '+' : v < 0 ? '\u2212' : '') + Math.abs(v).toFixed(1);
  b.setAttribute('aria-label', `${LETTERS[r]} toward ${LETTERS[c]}: ${v >= 0 ? 'pulls closer' : 'pushes away'}, ${Math.abs(v).toFixed(1)}`);
}

$('shuffle').addEventListener('click', () => {
  setRule(rule.map((_, i) => {
    const same = i % (species.n + 1) === 0; // like tends to seek like, which helps bodies form
    return Math.round((same ? Math.random() * 0.9 : Math.random() * 2 - 1) * 100) / 100;
  }));
});
$('reset').addEventListener('click', () => setRule([...species.A]));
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
  ['helm', 'Interplanetary trajectory', '#ffc247'], ['core', 'Antimatter reactor', '#4c9dff'], ['tremor', 'Planetary seismic net', '#ff5226'],
  ['astro', 'Stellar cartography', '#a99bff'], ['aegis', 'Tactical intercept', '#c2ff2e'], ['vitals', 'Diagnostic biobed', '#3dffc8'],
  ['cortex', 'Synthetic mind', '#ff4df0'], ['psi', 'Quantum wave chamber', '#f4f6ff'], ['grid', 'Metropolitan control', '#22e6ff'],
  ['vortex', 'Atmospheric dynamics', '#ff9a3d'], ['babel', 'Signal translator', '#4dff88'], ['hyper', 'Four-dimensional geometry', '#ffffff'],
].map(([id, about, color]) => ({ id, about, color, name: id[0].toUpperCase() + id.slice(1) }));
const hex = (c) => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16) / 255);
let shown = CONSOLES[8];

for (const c of CONSOLES) {
  const b = document.createElement('button');
  b.type = 'button';
  b.style.setProperty('--c', c.color);
  b.innerHTML = `<img src="img/future-${c.id}-sm.webp" width="640" height="360" alt="" loading="lazy">${c.name}`;
  b.addEventListener('click', () => chooseConsole(c));
  c.button = b;
  $('consoles').append(b);
}

function chooseConsole(c) {
  shown = c;
  for (const o of CONSOLES) o.button.setAttribute('aria-pressed', String(o === c));
  swapShot($('future-img'), `img/future-${c.id}`, 640, `The ${c.name} console from Future UI: ${c.about}`);
  $('futureui-shot').href = `https://kyleinspires.github.io/futureui/screens/${c.id}.html`;
  $('futureui-shot').setAttribute('aria-label', `Run the ${c.name} console`);
  // The whole section takes on a little of the console's color.
  const room = $('futureui'), rgb = hex(c.color).map((v, i) => Math.round(v * 13 + [5, 6, 8][i]));
  room.style.setProperty('--accent', c.color);
  room.dataset.ground = `rgb(${rgb.join(' ')})`;
  root.style.setProperty('--future', c.color);
  if (links.some((a) => a.hash === '#futureui' && a.hasAttribute('aria-current'))) root.style.setProperty('--ground', room.dataset.ground);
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

// Grow the screenshot into the full screen view, and back again.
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
  morph(() => stage.close(), poster, from);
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

wake().then(() => { play(NOTES[turn]); grains?.setTint(hex(shown.color)); });
