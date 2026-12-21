// The rules behind the projects, in small form.
// Life  = the attraction rule from Specks.
// Plate = the vibrating plate rule from Sandsong.
// Solid = a shape turning in four dimensions, from the Hyper console in Future UI.
// Scope = an oscillator and a low-pass filter, the heart of Super Gemini.

// ---------- Specks ----------

// Real species, decoded from their share links. A[row * n + col] is how strongly
// species "row" is drawn to species "col". R is how far each species can feel.
export const SPECIES = [
  {
    id: 'vitrovora', name: 'Vitrovora undulata', note: 'Curious whirls that spin in place',
    code: 'AQVGSA330kEXS0YO2ChRYSEW11cSJxthxjwh5L_0nuUucGJw8R2DOj7R-gAAug', n: 5,
    A: [0.7, 0.72, 0.13, -0.09, -0.46, 0.65, 0.23, 0.75, 0.7, 0.14, -0.4, 0.4, 0.81, 0.97, 0.33, 0.22, -0.41, 0.87, 0.18, 0.39, 0.27, 0.97, -0.58, 0.6, 0.33],
    R: [0.0699, 0.0662, 0.0715, 0.063, 0.07], halfLife: 0.0478,
    colors: [[0.28, 0.92, 0.47], [0.28, 0.92, 0.68], [0.92, 0.28, 0.5], [0.92, 0.72, 0.28], [0.28, 0.88, 0.92]],
  },
  {
    id: 'erythrolina', name: 'Erythrolina fulgens', note: 'Curious drifters that wander and regroup',
    code: 'AQZdWbTIPuf0ObcAE0_3VRStxx9YrQhIVfLJ1KrYURrOy_q9oTKMwLz1idgqfeuZXipvyDjAftoAABw', n: 6,
    A: [0.93, 0.89, -0.76, -0.56, 0.62, -0.25, -0.12, 0.57, -0.73, 0, 0.19, 0.79, -0.09, 0.85, 0.2, -0.83, -0.57, 0.31, 0.88, -0.83, 0.08, 0.72, 0.85, -0.14, -0.55, -0.44, -0.86, -0.4, 0.81, 0.26, -0.5, -0.53, -0.06, -0.67, -0.95, 0.5],
    R: [0.0602, 0.0653, 0.065, 0.0705, 0.0599, 0.0677], halfLife: 0.0434,
    colors: [[0.92, 0.28, 0.59], [0.28, 0.54, 0.92], [0.28, 0.92, 0.41], [0.92, 0.91, 0.28], [0.28, 0.92, 0.67], [0.72, 0.28, 0.92]],
  },
  {
    id: 'rhodovora', name: 'Rhodovora nebulosa', note: 'Fast tribes that never sit still',
    code: 'AQVW-ChaIexPFqQ4tL83wl_aXFw7phLZ5MYcivu0u4g9S-vID353vdc0hwAAuQ', n: 5,
    A: [0.86, -0.08, 0.4, 0.9, 0.33, -0.2, 0.79, 0.22, -0.92, 0.56, -0.76, -0.65, 0.55, -0.62, 0.95, -0.38, 0.92, 0.92, 0.59, -0.9, 0.18, -0.39, -0.28, -0.58, 0.28],
    R: [0.0644, 0.0763, 0.0688, 0.0696, 0.0642], halfLife: 0.063,
    colors: [[0.92, 0.28, 0.59], [0.72, 0.28, 0.92], [0.92, 0.5, 0.28], [0.28, 0.92, 0.89], [0.28, 0.92, 0.79]],
  },
  {
    id: 'myxodinium', name: 'Myxodinium vagans', note: 'Restless schools that chase each other',
    code: 'AQM7T8voJzbMpxX8ePtpw3ElfDLNh0gAAEk', n: 3,
    A: [0.59, 0.79, -0.53, -0.24, 0.39, 0.54, -0.52, -0.89, 0.21],
    R: [0.0885, 0.0724, 0.0883], halfLife: 0.0258,
    colors: [[0.28, 0.92, 0.7], [0.92, 0.84, 0.28], [0.28, 0.92, 0.86]],
  },
];

const BETA = 0.3;        // closer than this share of the reach, specks push apart
const FORCE = 9;
const JIGGLE = 0.045;
const MAX_SPEED = 0.9;
export const DISH = 0.42; // dish radius, in the same units Specks uses

export class Life {
  constructor(count) {
    this.n = count;
    this.x = new Float32Array(count);
    this.y = new Float32Array(count);
    this.vx = new Float32Array(count);
    this.vy = new Float32Array(count);
    this.ax = new Float32Array(count);
    this.ay = new Float32Array(count);
    this.next = new Int32Array(count);
    this.setSpecies(SPECIES[0]);
    this.scatter();
  }

  setSpecies(s) {
    this.S = s.n;
    this.A = Float32Array.from(s.A);
    this.R = Float32Array.from(s.R);
    this.maxR = Math.max(...s.R);
    this.halfLife = s.halfLife;
    this.g = Math.max(3, Math.floor((2 * DISH) / this.maxR));
    this.head = new Int32Array(this.g * this.g);
  }

  scatter() {
    for (let i = 0; i < this.n; i++) {
      const r = DISH * 0.96 * Math.sqrt(Math.random()), t = Math.random() * Math.PI * 2;
      this.x[i] = r * Math.cos(t);
      this.y[i] = r * Math.sin(t);
      this.vx[i] = this.vy[i] = 0;
    }
  }

  step(dt) {
    const { n, x, y, vx, vy, ax, ay, next, head, g } = this;
    head.fill(-1);
    const scale = g / (2 * DISH);
    const cell = (v) => { const c = ((v + DISH) * scale) | 0; return c < 0 ? 0 : c >= g ? g - 1 : c; };
    for (let i = 0; i < n; i++) {
      ax[i] = ay[i] = 0;
      const c = cell(y[i]) * g + cell(x[i]);
      next[i] = head[c];
      head[c] = i;
    }
    // Each pair of neighboring cells is visited once.
    for (let cy = 0; cy < g; cy++) {
      for (let cx = 0; cx < g; cx++) {
        for (let i = head[cy * g + cx]; i >= 0; i = next[i]) {
          this.pairs(i, next[i]);
          if (cx + 1 < g) this.pairs(i, head[cy * g + cx + 1]);
          if (cy + 1 < g) {
            this.pairs(i, head[(cy + 1) * g + cx]);
            if (cx > 0) this.pairs(i, head[(cy + 1) * g + cx - 1]);
            if (cx + 1 < g) this.pairs(i, head[(cy + 1) * g + cx + 1]);
          }
        }
      }
    }
    const fr = Math.pow(0.5, dt / this.halfLife);
    const k = FORCE * dt;
    const jig = JIGGLE * this.maxR * Math.sqrt(dt) * 10;
    for (let i = 0; i < n; i++) {
      let u = vx[i] * fr + ax[i] * k + (Math.random() - 0.5) * jig;
      let v = vy[i] * fr + ay[i] * k + (Math.random() - 0.5) * jig;
      // The glass edge: a soft push back toward the middle.
      const r = Math.sqrt(x[i] * x[i] + y[i] * y[i]);
      if (r > DISH * 0.93) {
        const push = ((r - DISH * 0.93) / DISH) * 60 * dt;
        u -= (x[i] / r) * push;
        v -= (y[i] / r) * push;
      }
      const s = Math.sqrt(u * u + v * v);
      if (s > MAX_SPEED) { u *= MAX_SPEED / s; v *= MAX_SPEED / s; }
      vx[i] = u; vy[i] = v;
      x[i] += u * dt; y[i] += v * dt;
    }
  }

  pairs(i, j) {
    const { x, y, ax, ay, A, R, S, maxR } = this;
    const xi = x[i], yi = y[i], si = i % S, max2 = maxR * maxR;
    for (; j >= 0; j = this.next[j]) {
      const dx = x[j] - xi, dy = y[j] - yi, d2 = dx * dx + dy * dy;
      if (d2 >= max2 || d2 < 1e-12) continue;
      const d = Math.sqrt(d2), ux = dx / d, uy = dy / d, sj = j % S;
      if (d < R[si]) {
        const f = pull(d / R[si], A[si * S + sj]) * R[si];
        ax[i] += ux * f; ay[i] += uy * f;
      }
      if (d < R[sj]) {
        const f = pull(d / R[sj], A[sj * S + si]) * R[sj];
        ax[j] -= ux * f; ay[j] -= uy * f;
      }
    }
  }
}

// The whole Specks rule: too close, push away. In reach, follow the grid.
function pull(q, a) {
  if (q < BETA) return q / BETA - 1;
  return a * (1 - Math.abs(2 * q - 1 - BETA) / (1 - BETA));
}

// ---------- Sandsong ----------

// Shapes are pairs of whole numbers, both even or both odd, simplest first.
const MODES = (() => {
  const list = [];
  for (let m = 2; m <= 18; m++) for (let n = m % 2; n < m; n += 2) list.push([n, m]);
  list.sort((p, q) => (p[0] ** 2 + p[1] ** 2) - (q[0] ** 2 + q[1] ** 2) || p[0] - q[0]);
  return list.filter(([n, m]) => !(n === 0 && m >= 6)).slice(0, 36);
})();

// Higher notes pick more detailed shapes, spread over the range of a voice.
export function figureFor(hz) {
  const semi = (f) => 12 * Math.log2(f / 440);
  const t = (Math.round(semi(hz)) - semi(70)) / (semi(1100) - semi(70));
  const i = Math.max(0, Math.min(MODES.length - 1, Math.floor(t * MODES.length)));
  return { n: MODES[i][0], m: MODES[i][1], sign: i % 2 ? -1 : 1 };
}

const TAB = 1024;
const waves = new Map();
function wave(n) {
  if (!waves.has(n)) {
    const c = new Float32Array(TAB + 2), d = new Float32Array(TAB + 2);
    for (let i = 0; i < TAB + 2; i++) {
      c[i] = Math.cos((n * Math.PI * i) / TAB);
      d[i] = -n * Math.PI * Math.sin((n * Math.PI * i) / TAB);
    }
    waves.set(n, { c, d });
  }
  return waves.get(n);
}

export class Plate {
  constructor(count) {
    this.count = count;
    this.p = new Float32Array(count * 2);
    for (let i = 0; i < count * 2; i++) this.p[i] = 0.005 + Math.random() * 0.99;
    this.setFigure(figureFor(196));
  }

  setFigure(f) { this.f = f; this.a = wave(f.n); this.b = wave(f.m); }

  // Grains hop hardest where the plate moves most, so they end up on the lines
  // where cos(n pi x) cos(m pi y) +/- cos(m pi x) cos(n pi y) = 0.
  step(shake, dt) {
    const fr = Math.min(3, dt * 60), root = Math.sqrt(fr);
    const hop = 0.02 * shake * root, fine = 0.0019 * shake * root;
    const pullBase = 1 - Math.pow(1 - 0.07 * Math.min(1, shake * 1.4), fr);
    const { c: ca, d: da } = this.a, { c: cb, d: db } = this.b, s = this.f.sign, P = this.p;
    for (let k = 0; k < this.count; k++) {
      let x = P[2 * k], y = P[2 * k + 1];
      const i = (x * TAB + 0.5) | 0, j = (y * TAB + 0.5) | 0;
      const z = 0.5 * (ca[i] * cb[j] + s * cb[i] * ca[j]);
      const gx = 0.5 * (da[i] * cb[j] + s * db[i] * ca[j]);
      const gy = 0.5 * (ca[i] * db[j] + s * cb[i] * da[j]);
      const g2 = gx * gx + gy * gy + 1e-4;
      let sx = (-z * gx) / g2, sy = (-z * gy) / g2;
      const sl = Math.sqrt(sx * sx + sy * sy);
      if (sl > 0.03) { sx *= 0.03 / sl; sy *= 0.03 / sl; }
      const near = Math.exp(-(z * z) / g2 / 0.0009);
      const w = pullBase * (0.25 + 0.75 * near), amp = 2 * (fine + hop * Math.abs(z));
      x += sx * w + (Math.random() - 0.5) * amp;
      y += sy * w + (Math.random() - 0.5) * amp;
      P[2 * k] = x < 0.002 ? 0.004 - x : x > 0.998 ? 1.996 - x : x;
      P[2 * k + 1] = y < 0.002 ? 0.004 - y : y > 0.998 ? 1.996 - y : y;
    }
  }
}

// ---------- Future UI ----------

const signs = (v) => v.reduce((all, x) => (x ? all.flatMap((p) => [[...p, x], [...p, -x]]) : all.map((p) => [...p, 0])), [[]]);
const PHI = (1 + Math.sqrt(5)) / 2;
// The twelve even ways to reorder four things.
const EVEN = [[0, 1, 2, 3], [0, 2, 3, 1], [0, 3, 1, 2], [1, 0, 3, 2], [1, 2, 0, 3], [1, 3, 2, 0], [2, 0, 1, 3], [2, 1, 3, 0], [2, 3, 0, 1], [3, 0, 2, 1], [3, 1, 0, 2], [3, 2, 1, 0]];

export const SOLIDS = {
  tesseract: { name: 'Tesseract', points: () => signs([0.5, 0.5, 0.5, 0.5]) },
  'cell-24': {
    name: '24-cell',
    points: () => [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]]
      .flatMap(([a, b]) => signs([0, 1, 2, 3].map((k) => (k === a || k === b ? Math.SQRT1_2 : 0)))),
  },
  'cell-600': {
    name: '600-cell',
    points: () => [
      ...[0, 1, 2, 3].flatMap((k) => signs([0, 1, 2, 3].map((j) => (j === k ? 1 : 0)))),
      ...signs([0.5, 0.5, 0.5, 0.5]),
      ...signs([PHI / 2, 0.5, 0.5 / PHI, 0]).flatMap((p) => EVEN.map((e) => e.map((k) => p[k]))),
    ],
  },
};

export class Solid {
  constructor() {
    this.m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    this.turn(1, 2, 0.5); this.turn(0, 3, 0.6); this.turn(0, 2, 0.4);
    this.set('cell-24');
  }

  set(id) {
    const p = this.points = SOLIDS[id].points();
    const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2], a[3] - b[3]);
    // Edges join each corner to its nearest neighbors.
    let near = Infinity;
    for (let j = 1; j < p.length; j++) near = Math.min(near, gap(p[0], p[j]));
    this.edges = [];
    for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) if (gap(p[i], p[j]) < near * 1.01) this.edges.push([i, j]);
    this.x = new Float32Array(p.length);
    this.y = new Float32Array(p.length);
    this.w = new Float32Array(p.length);
    this.project();
  }

  // Rotate in the plane of axes a and b. In four dimensions there are six such planes.
  turn(a, b, angle) {
    const c = Math.cos(angle), s = Math.sin(angle), m = this.m;
    for (let k = 0; k < 4; k++) {
      const p = m[a * 4 + k], q = m[b * 4 + k];
      m[a * 4 + k] = c * p - s * q;
      m[b * 4 + k] = s * p + c * q;
    }
  }

  step(dt) {
    this.turn(0, 3, dt * 0.3);
    this.turn(1, 2, dt * 0.17);
    this.project();
  }

  // Four dimensions to three, then three to two, each with perspective.
  project() {
    const m = this.m;
    this.points.forEach((p, i) => {
      const at = (r) => m[r * 4] * p[0] + m[r * 4 + 1] * p[1] + m[r * 4 + 2] * p[2] + m[r * 4 + 3] * p[3];
      const w = at(3), k = 1.5 / (2.3 - w), z = at(2) * k, f = (2.6 / (3.2 - z)) * k;
      this.x[i] = at(0) * f;
      this.y[i] = at(1) * f;
      this.w[i] = w;
    });
  }
}

// ---------- Super Gemini ----------

// Each wave is a stack of harmonics. k is the harmonic number.
const WAVES = {
  sine: { size: 0.95, at: (k) => (k === 1 ? 1 : 0) },
  saw: { size: 0.58, at: (k) => (k % 2 ? 1 : -1) / k },
  square: { size: 1.12, at: (k) => (k % 2 ? 1 / k : 0) },
  triangle: { size: 0.8, at: (k) => (k % 2 ? (k % 4 === 1 ? 1 : -1) / (k * k) : 0) },
};
export const Q = 1.35;
// Slider position (0..1) to filter cutoff, counted in harmonics of the note.
export const cutoffAt = (t) => Math.pow(2, 0.2 + t * 5.6);

const STEPS = 720;
export class Scope {
  constructor() {
    this.goal = new Float32Array(STEPS + 1);
    this.y = new Float32Array(STEPS + 1);
    this.atX = new Float32Array(STEPS + 1); // one cycle, walked at an even pace along the line
    this.atY = new Float32Array(STEPS + 1);
    this.drift = new Float32Array(8);
    this.phase = 0;
    this.spread = 0;
    this.stretch = 0.5;
    this.set('saw', 0.62, false);
    this.step(9);
  }

  set(wave, cut, isSuper) {
    this.isSuper = isSuper;
    const w = WAVES[wave], fc = cutoffAt(cut);
    this.goal.fill(0);
    for (let k = 1; k <= 48; k++) {
      const a = w.at(k) * w.size;
      if (!a) continue;
      // Two low-pass stages in a row, 24 dB per octave.
      const r = k / fc, re = 1 - r * r, im = r / Q;
      const gain = a / (re * re + im * im), shift = -2 * Math.atan2(im, re);
      for (let i = 0; i <= STEPS; i++) this.goal[i] += gain * Math.sin((2 * Math.PI * k * i) / STEPS + shift);
    }
    // Center the wave, and keep a ringing filter inside the frame.
    const top = Math.max(...this.goal), low = Math.min(...this.goal);
    const mid = (top + low) / 2, peak = Math.max(1, (top - low) / 2);
    for (let i = 0; i <= STEPS; i++) this.goal[i] = (this.goal[i] - mid) / peak;
    this.settled = false;
  }

  step(dt) {
    const e = 1 - Math.exp(-dt * 7);
    this.phase = (this.phase + dt * 0.06) % 1;
    this.spread += ((this.isSuper ? 1 : 0) - this.spread) * (1 - Math.exp(-dt * 3));
    // Super mode: seven copies, each very slightly out of tune, slide apart.
    for (let s = 0; s < 7; s++) this.drift[s] = (this.drift[s] + (s - 3) * 0.021 * dt + 1.5) % 1 - 0.5;
    if (this.settled) return;
    let far = 0;
    for (let i = 0; i <= STEPS; i++) {
      const d = this.goal[i] - this.y[i];
      this.y[i] += d * e;
      far = Math.max(far, Math.abs(d));
    }
    this.settled = far < 0.001;
    this.measure();
  }

  // Spread grains evenly along the line, so steep edges are as bright as flat parts.
  measure() {
    const { y, atX, atY, stretch } = this, len = new Float32Array(STEPS + 1);
    for (let i = 1; i <= STEPS; i++) len[i] = len[i - 1] + Math.hypot(1 / STEPS, (y[i] - y[i - 1]) * stretch);
    for (let j = 0, i = 1; j <= STEPS; j++) {
      const want = (len[STEPS] * j) / STEPS;
      while (i < STEPS && len[i] < want) i++;
      const f = (want - len[i - 1]) / (len[i] - len[i - 1] || 1);
      atX[j] = (i - 1 + f) / STEPS;
      atY[j] = y[i - 1] + (y[i] - y[i - 1]) * f;
    }
  }
}
export const SCOPE_STEPS = STEPS;
