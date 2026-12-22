// One swarm of grains, drawn on a canvas behind the whole page.
//
// Grains live in page coordinates, so they scroll with the page. Each part of
// the page that wants them is an "anchor". When a new anchor reaches the middle
// of the screen, every grain flies there and takes on that anchor's behavior:
//   text   spell the words in the element
//   frame  stream around the edge of a screenshot
//   dish   become the creatures of a Specks dish
//   plate  settle by the Sandsong rule
//   solid  draw the edges of a four-dimensional shape
//   scope  trace the wave of a Super Gemini oscillator

import { Plate, Scope, Solid, SCOPE_STEPS } from './rules.js';
import { Dish, SPECIES } from './dish.js';

const VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 aPos;
layout(location=1) in float aKind;
layout(location=2) in float aSeed;
uniform vec2 uView;
uniform float uSize;
uniform float uScroll;
uniform vec3 uColors[8];
out vec3 vColor;
void main() {
  vec2 p = vec2(aPos.x, aPos.y - uScroll) / uView * 2.0 - 1.0;
  gl_Position = vec4(p.x, -p.y, 0.0, 1.0);
  gl_PointSize = uSize * (0.7 + 0.6 * aSeed);
  if (aKind > 7.5) { gl_Position = vec4(2.0, 2.0, 0.0, 1.0); vColor = vec3(0.0); return; } // out of sight
  vColor = uColors[int(aKind + 0.5)] * (0.6 + 0.4 * aSeed);
}`;
const FS = `#version 300 es
precision mediump float;
in vec3 vColor;
uniform float uGain;
uniform float uSoft;
uniform float uCover; // 0 = pure light, 1 = solid grain
out vec4 o;
void main() {
  float r = length(gl_PointCoord * 2.0 - 1.0);
  float a = (1.0 - smoothstep(1.0 - uSoft, 1.0, r)) * uGain;
  o = vec4(vColor * a, min(a, 1.0) * uCover);
}`;

// Words run from cool to warm, left to right.
const WORDS = [[0.36, 0.78, 1], [0.5, 0.84, 1], [0.7, 0.91, 1], [0.93, 0.97, 1], [1, 0.95, 0.87], [1, 0.86, 0.66], [1, 0.76, 0.48], [1, 0.66, 0.36]];
const AMBER = [[1, 0.62, 0.3], [1, 0.76, 0.46], [0.42, 0.66, 1], [1, 0.62, 0.3], [1, 0.76, 0.46], [0.42, 0.66, 1], [1, 0.62, 0.3], [0.42, 0.66, 1]];
const DEPTH = [[1, 0.3, 0.66], [1, 0.45, 0.76], [1, 0.66, 0.88], [1, 0.9, 0.98], [0.9, 0.96, 1], [0.62, 0.86, 1], [0.4, 0.76, 1], [0.26, 0.66, 1]];
const GOLD = WORDS.map((_, i) => (i % 3 ? [1, 0.8, 0.42] : [1, 0.89, 0.62]));
const HIDDEN = 8;

export class Grains {
  constructor(canvas) {
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, premultipliedAlpha: true });
    if (!gl) throw new Error('WebGL2 is not available');
    this.canvas = canvas;
    this.gl = gl;
    const small = Math.min(innerWidth, innerHeight) < 600;
    this.max = small ? 9000 : 18000;
    this.count = this.max;

    const f32 = () => new Float32Array(this.max);
    this.pos = new Float32Array(this.max * 2);
    this.sx = f32(); this.sy = f32();       // where the current flight began
    this.delay = f32(); this.dur = f32(); this.bend = f32();
    this.ox = f32(); this.oy = f32();       // push from the pointer
    this.ovx = f32(); this.ovy = f32();
    this.kind = f32(); this.seed = f32(); this.gauss = f32();
    for (let i = 0; i < this.max; i++) {
      this.seed[i] = Math.random();
      this.gauss[i] = Math.abs(Math.random() + Math.random() + Math.random() - 1.5) / 0.75;
      this.pos[2 * i] = Math.random() * innerWidth;
      this.pos[2 * i + 1] = scrollY + Math.random() * innerHeight * 1.2;
    }

    this.dish = new Dish();
    this.plate = new Plate(this.max);
    this.scope = new Scope();
    this.solid = new Solid();
    this.tint = [0.13, 0.9, 1];
    this.shake = 0;
    this.dishColors = SPECIES[0].colors;
    this.colors = new Float32Array(24);
    this.goal = new Float32Array(24);
    this.gain = 0; this.gainGoal = 1;

    this.anchors = [];
    this.active = null;
    this.moving = true;      // false = hold still (reduced motion, or paused)
    this.asleep = false;     // true while a project is open on top
    this.dirty = true;
    this.pointer = { x: -1e4, y: -1e4, on: false };
    this.clock = 0;
    this.last = 0;
    this.slow = 0;
    this.fade = 1;

    this.setup();
    this.resize();
    addEventListener('resize', () => this.resize());
    addEventListener('pointermove', (e) => { this.pointer.x = e.clientX; this.pointer.y = e.clientY; this.pointer.on = true; }, { passive: true });
    document.addEventListener('pointerleave', () => { this.pointer.on = false; });
    addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') this.pointer.on = false; });
    addEventListener('pointercancel', () => { this.pointer.on = false; });
  }

  setup() {
    const gl = this.gl;
    const make = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const p = gl.createProgram();
    gl.attachShader(p, make(gl.VERTEX_SHADER, VS));
    gl.attachShader(p, make(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    gl.useProgram(p);
    this.u = {};
    for (const n of ['uView', 'uSize', 'uScroll', 'uColors', 'uGain', 'uSoft', 'uCover']) this.u[n] = gl.getUniformLocation(p, n);
    const attr = (loc, size, data, usage) => {
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, data, usage);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
      return b;
    };
    this.posBuf = attr(0, 2, this.pos, gl.STREAM_DRAW);
    this.kindBuf = attr(1, 1, this.kind, gl.DYNAMIC_DRAW);
    attr(2, 1, this.seed, gl.STATIC_DRAW);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  resize() {
    this.dpr = Math.min(2, devicePixelRatio || 1);
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (w !== this.w || h !== this.h) {
      this.w = w; this.h = h;
      this.canvas.width = Math.round(w * this.dpr);
      this.canvas.height = Math.round(h * this.dpr);
      this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    }
    for (const a of this.anchors) a.points = null;
    this.dirty = true;
  }

  add(el, type, look = 'sand') { this.anchors.push({ el, type, look, points: null }); }

  start() { requestAnimationFrame((t) => this.frame(t)); }

  setMoving(on) { this.moving = on; this.dirty = true; }

  // Call after the dish has changed. launch = fly to the new places.
  dishChanged(launch) {
    this.dishColors = this.dish.colors;
    this.paint();
    if (launch) this.launch(0.7);
    this.dirty = true;
  }

  setTint(rgb) { this.tint = rgb; this.paint(); this.dirty = true; }

  setSolid(id) { this.solid.set(id); this.launch(0.7); this.dirty = true; }

  turnSolid(dx, dy) {
    this.solid.turn(0, 2, dx * 0.007);
    this.solid.turn(1, 3, dy * 0.007);
    this.solid.project();
    this.dirty = true;
  }

  setWave(...how) { this.scope.set(...how); this.dirty = true; }

  setFigure(f) { this.plate.setFigure(f); this.shake = 1; this.dirty = true; }

  // Pick the anchor closest to the middle of the screen. Anything but a frame is
  // blank without its grains, so it comes first once most of it is in view.
  choose() {
    const mid = innerHeight / 2;
    let best = null, bestD = Infinity;
    for (const a of this.anchors) {
      const r = a.el.getBoundingClientRect();
      if (!r.width) continue;
      let d = Math.max(r.top - mid, mid - r.bottom, 0) + Math.abs((r.top + r.bottom) / 2 - mid) * 0.15;
      const seen = Math.min(r.bottom, innerHeight) - Math.max(r.top, 60);
      if (a.type !== 'frame' && seen > r.height * 0.6) d -= innerHeight;
      if (a === this.active) d -= 60; // stay put unless another is clearly closer
      if (d < bestD) { bestD = d; best = a; }
    }
    if (best && best !== this.active) {
      const first = !this.active;
      this.active = best;
      this.paint();
      this.launch(first ? 1.25 : 1);
      if (best.type === 'plate') this.shake = 1;
      this.dirty = true;
    }
  }

  paint() {
    const a = this.active;
    if (!a) return;
    const living = a.type === 'dish' || a.look === 'species';
    const n = living ? this.dishColors.length : 8;
    const tinted = [0, 0.35, 0, 0.7, 0, 0.15, 0.5, 0].map((k) => this.tint.map((v) => v + (1 - v) * k));
    const set = a.type === 'solid' ? DEPTH : a.look === 'tint' ? tinted : living ? this.dishColors : a.look === 'gold' ? GOLD : a.look === 'amber' ? AMBER : WORDS;
    const across = a.type === 'text' && a.points && a.width;
    for (let i = 0; i < this.max; i++) this.kind[i] = across ? Math.max(0, Math.min(7, Math.floor((a.points[2 * i] / across) * 8 + this.seed[i] * 1.6 - 0.8))) : i % n;
    for (let c = 0; c < 8; c++) this.goal.set(set[c % set.length], c * 3);
    this.gainGoal = { text: 1.35, frame: 0.55, dish: 1.5, plate: 1.15, scope: 1, solid: 0.95 }[a.type];
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.kindBuf);
    this.gl.bufferData(this.gl.ARRAY_BUFFER, this.kind, this.gl.DYNAMIC_DRAW);
  }

  launch(slowness) {
    this.clock = 0;
    this.flying = true;
    for (let i = 0; i < this.max; i++) {
      this.sx[i] = this.pos[2 * i] - this.ox[i];
      this.sy[i] = this.pos[2 * i + 1] - this.oy[i];
      this.delay[i] = Math.random() * 0.55 * slowness;
      this.dur[i] = (0.75 + Math.random() * 0.75) * slowness;
      this.bend[i] = (Math.random() - 0.5) * 0.5;
    }
  }

  // Pick points inside and along the edges of the real text in the element.
  sampleText(a) {
    const box = a.el.getBoundingClientRect();
    const c = document.createElement('canvas');
    c.width = Math.ceil(box.width); c.height = Math.ceil(box.height);
    const x = c.getContext('2d', { willReadFrequently: true });
    const lines = a.el.querySelectorAll('[data-line]');
    for (const line of lines.length ? lines : [a.el]) {
      const r = line.getBoundingClientRect(), s = getComputedStyle(line);
      x.font = `${s.fontWeight} expanded ${s.fontSize} ${s.fontFamily}`;
      const m = x.measureText(line.textContent);
      const up = m.fontBoundingBoxAscent, down = m.fontBoundingBoxDescent;
      // Fit to the real width, in case this browser ignores the wide style.
      x.save();
      x.translate(r.left - box.left, r.top - box.top + (r.height - up - down) / 2 + up);
      x.scale(r.width / m.width, 1);
      x.fillText(line.textContent, 0, 0);
      x.restore();
    }
    const px = x.getImageData(0, 0, c.width, c.height).data, W = c.width, H = c.height;
    const fill = [], edge = [];
    for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) {
      const k = (j * W + i) * 4 + 3;
      if (px[k] < 128) continue;
      fill.push(i, j);
      if (px[k - 4] < 128 || px[k + 4] < 128 || px[k - 4 * W] < 128 || px[k + 4 * W] < 128) edge.push(i, j);
    }
    a.scale = Math.min(1.5, parseFloat(getComputedStyle(a.el).fontSize) / 170);
    const pts = new Float32Array(this.max * 2);
    a.width = W;
    if (!fill.length) return pts;
    // An evenly spread sequence, keeping the points that land inside a letter.
    let k = Math.random() * 1000 | 0;
    for (let i = 0; i < this.max; i++) {
      if (i % 6 === 0) {
        const e = ((Math.random() * edge.length) / 2 | 0) * 2;
        pts[2 * i] = edge[e] + Math.random();
        pts[2 * i + 1] = edge[e + 1] + Math.random();
        continue;
      }
      let x, y;
      do { k++; x = ((k * 0.7548776662) % 1) * W; y = ((k * 0.5698402910) % 1) * H; } while (px[((y | 0) * W + (x | 0)) * 4 + 3] < 128);
      // A little wobble hides the pattern.
      pts[2 * i] = x + (Math.random() - 0.5) * 2.6;
      pts[2 * i + 1] = y + (Math.random() - 0.5) * 2.6;
    }
    return pts;
  }

  frame(now) {
    requestAnimationFrame((t) => this.frame(t));
    const raw = (now - this.last) / 1000;
    this.last = now;
    if (this.asleep || document.hidden) return;
    const dt = Math.min(0.05, Math.max(0.001, raw));
    this.choose();
    const a = this.active;
    if (!a) return;
    if (!this.moving) {
      if (!this.dirty && this.drawnScroll === scrollY) return;
      if (this.dirty) this.settle();
    } else {
      this.clock += dt;
      this.pace(raw);
      if (a.type === 'dish') this.dish.step(dt);
      if (a.type === 'plate') {
        this.shake += (0.32 - this.shake) * (1 - Math.exp(-dt / 1.1));
        this.plate.step(this.shake, dt);
      }
      if (a.type === 'scope') this.scope.step(dt);
      if (a.type === 'solid') this.solid.step(dt);
    }
    this.place(dt, now / 1000);
    const k = this.moving ? 1 - Math.exp(-dt * 4) : 1;
    for (let i = 0; i < 24; i++) this.colors[i] += (this.goal[i] - this.colors[i]) * k;
    this.gain += (this.gainGoal - this.gain) * k;
    this.draw();
    this.dirty = false;
  }

  // Standing still: run the rules ahead out of sight, then show the result.
  settle() {
    this.clock = 99;
    this.ox.fill(0); this.oy.fill(0); this.ovx.fill(0); this.ovy.fill(0);
    if (this.active.type === 'dish') for (let i = 0; i < 30; i++) this.dish.step(1 / 60);
    if (this.active.type === 'plate') for (let i = 0; i < 110; i++) this.plate.step(i < 70 ? 0.9 : 0.35, 1 / 60);
    if (this.active.type === 'scope') { this.scope.settled = false; this.scope.step(3); }
  }

  // Use fewer grains if this device cannot keep up.
  pace(raw) {
    if (raw > 0.2) return;
    this.slow = this.slow * 0.97 + raw * 0.03;
    if (this.slow > 0.024 && this.clock > 1.5 && this.count > 4500) {
      this.count = Math.max(4500, Math.round(this.count * 0.85));
      this.slow = 0.017;
    }
  }

  place(dt, time) {
    const { active: a, pos, sx, sy, ox, oy, ovx, ovy, seed, gauss, clock, dish, count, kind } = this;
    const r = a.el.getBoundingClientRect();
    const left = r.left + scrollX, top = r.top + scrollY, w = r.width, h = r.height;
    const type = a.type, move = this.moving;
    if (type === 'text' && !a.points) { a.points = this.sampleText(a); this.paint(); }
    if (type === 'dish') { dish.fit(w, h); dish.wake(); }
    const crowd = type === 'dish' ? dish.sim.n : 1, layers = Math.max(1, Math.floor(count / crowd));
    const pts = a.points, plate = this.plate.p;
    const ringX = left + w / 2, ringY = top + h / 2;
    const wave = ((time * 0.16) % 1.6) * w - 0.3 * w, size = a.scale || 1;
    const corner = 14, side = w - 2 * corner, rise = h - 2 * corner, arc = 34;
    const spread = Math.min(15, 5 + w * 0.009);
    const solid = this.solid, edges = solid.edges, span = Math.min(w, h) * 0.6;
    const loop = 2 * (side + rise) + 4 * arc;
    const mx = this.pointer.x + scrollX, my = this.pointer.y + scrollY;
    const push = move && this.pointer.on && (type === 'text' || type === 'plate' || type === 'scope');
    const { atX, atY, drift, phase, spread: apart } = this.scope, cycles = w < 600 ? 2 : 3;
    if (type === 'scope') this.scope.stretch = (h * 0.39) / (w / cycles);
    const reach = type === 'text' ? 45 + 50 * size : 60, reach2 = reach * reach;
    const damp = Math.exp(-dt * 5);

    for (let i = 0; i < count; i++) {
      let tx, ty;
      const q = seed[i];
      if (type === 'text') {
        const px = pts[2 * i], py = pts[2 * i + 1];
        let amp = 0;
        if (move) { const d = (px - wave) / (80 * size); amp = size * (0.4 + 3 * Math.exp(-d * d)); }
        tx = left + px + Math.sin(time * (2 + 5 * q) + q * 90) * amp;
        ty = top + py + Math.cos(time * (2 + 6 * q) + q * 50) * amp;
      } else if (type === 'dish') {
        // One grain for a loose speck. For a body, several, along the way to the next speck.
        const id = i % crowd, layer = (i / crowd) | 0, thick = dish.size[id];
        const t = layer / layers, dx = dish.dx[id] * w, dy = dish.dy[id] * h, long = Math.sqrt(dx * dx + dy * dy) || 1;
        const side = (q - 0.5) * thick * 3.4;
        tx = left + dish.x[id] * w + dx * t - (dy / long) * side;
        ty = top + dish.y[id] * h + dy * t + (dx / long) * side;
        kind[i] = layer >= layers || (layer && !thick) || tx < left || ty < top || tx > left + w || ty > top + h ? HIDDEN : dish.color[id];
      } else if (type === 'plate') {
        tx = left + plate[2 * i] * w;
        ty = top + plate[2 * i + 1] * h;
      } else if (type === 'solid') {
        const e = edges[i % edges.length], t = (((i / edges.length) | 0) * 0.61803399 + q * 0.04) % 1, a0 = e[0], b0 = e[1];
        tx = ringX + (solid.x[a0] + (solid.x[b0] - solid.x[a0]) * t) * span + (q - 0.5) * 1.4;
        ty = ringY + (solid.y[a0] + (solid.y[b0] - solid.y[a0]) * t) * span + (gauss[i] - 0.5) * 1.4;
        const deep = (solid.w[a0] + (solid.w[b0] - solid.w[a0]) * t + 1) * 4;
        kind[i] = deep < 0 ? 0 : deep > 7 ? 7 : deep | 0;
      } else if (type === 'scope') {
        const strand = kind[i] % 7, along = ((i * 0.75487766) % 1) * cycles, cyc = along | 0;
        const j = ((along - cyc) * SCOPE_STEPS) | 0;
        let u = (cyc + atX[j] + phase + drift[strand] * apart) / cycles;
        u -= Math.floor(u);
        const fuzz = (gauss[i] * gauss[i]) * (q > 0.5 ? 2.6 : -2.6);
        tx = left + u * w;
        ty = top + h / 2 - atY[j] * h * 0.39 + fuzz;
      } else {
        // around the frame, clockwise
        let s = ((i * 0.61803399 + (move ? time * (0.006 + 0.022 * q) : 0)) % 1) * loop;
        const out = 1 + gauss[i] * gauss[i] * spread;
        // Four sides, each followed by a rounded corner. (nx, ny) points outward.
        let nx = 0, ny = -1, bx = left + corner, by = top + corner;
        for (let k = 0; k < 4; k++) {
          const len = k % 2 ? rise : side;
          const run = Math.min(s, len);
          bx -= ny * run; by += nx * run;
          if (s < len) break;
          s -= len;
          const turn = Math.min(s / arc, 1) * Math.PI / 2, c = Math.cos(turn), z = Math.sin(turn);
          const ox2 = nx * c - ny * z, oy2 = ny * c + nx * z;
          nx = ox2; ny = oy2;
          if (s < arc) break;
          s -= arc;
          nx = Math.round(nx); ny = Math.round(ny);
        }
        tx = bx + nx * (corner + out);
        ty = by + ny * (corner + out);
      }

      const t = (clock - this.delay[i]) / this.dur[i];
      if (t < 1) {
        const e = t <= 0 ? 0 : t < 0.5 ? 4 * t * t * t : 1 - Math.pow(2 - 2 * t, 3) / 2;
        const dx = tx - sx[i], dy = ty - sy[i];
        const b = Math.sin(Math.PI * e) * this.bend[i];
        tx = sx[i] + dx * e - dy * b;
        ty = sy[i] + dy * e + dx * b;
      }

      if (push) {
        const dx = tx + ox[i] - mx, dy = ty + oy[i] - my, d2 = dx * dx + dy * dy;
        if (d2 < reach2 && d2 > 0.01) {
          const d = Math.sqrt(d2), f = (1 - d / reach) * 2600 * dt / d;
          ovx[i] += dx * f; ovy[i] += dy * f;
        }
      }
      if (ox[i] || oy[i] || ovx[i] || ovy[i]) {
        ovx[i] = (ovx[i] - ox[i] * 38 * dt) * damp;
        ovy[i] = (ovy[i] - oy[i] * 38 * dt) * damp;
        ox[i] += ovx[i] * dt; oy[i] += ovy[i] * dt;
        if (Math.abs(ox[i]) + Math.abs(oy[i]) + Math.abs(ovx[i]) + Math.abs(ovy[i]) < 0.02) ox[i] = oy[i] = ovx[i] = ovy[i] = 0;
        tx += ox[i]; ty += oy[i];
      }
      pos[2 * i] = tx; pos[2 * i + 1] = ty;
    }
  }

  draw() {
    const share = this.active.type === 'text' && this.clock > 2 ? Math.min(1, 0.65 + 0.35 * this.active.scale) : 1;
    this.fade = this.moving ? this.fade + (share - this.fade) * 0.05 : share;
    this.shown = Math.round(this.count * this.fade);
    const gl = this.gl, u = this.u, d = this.dpr;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, this.pos.subarray(0, this.count * 2), gl.STREAM_DRAW);
    if (this.active.type === 'solid' || this.active.type === 'dish') { // colors change every frame
      gl.bindBuffer(gl.ARRAY_BUFFER, this.kindBuf);
      gl.bufferData(gl.ARRAY_BUFFER, this.kind, gl.DYNAMIC_DRAW);
    }
    gl.uniform2f(u.uView, this.w, this.h);
    gl.uniform1f(u.uScroll, scrollY);
    gl.uniform3fv(u.uColors, this.colors);
    const size = this.active.type === 'text' ? 0.66 + 0.5 * (this.active.scale || 1) : this.active.type === 'dish' ? 1.3 : 1;
    gl.uniform1f(u.uSize, 8 * d * size);
    gl.uniform1f(u.uSoft, 1);
    gl.uniform1f(u.uCover, 0.2);
    gl.uniform1f(u.uGain, 0.07 * this.gain);
    gl.drawArrays(gl.POINTS, 0, this.shown);
    gl.uniform1f(u.uSize, 1.9 * d * size);
    gl.uniform1f(u.uSoft, 0.6);
    gl.uniform1f(u.uCover, 0.35);
    gl.uniform1f(u.uGain, 0.85 * this.gain);
    gl.drawArrays(gl.POINTS, 0, this.shown);
    this.drawnScroll = scrollY;
  }
}
