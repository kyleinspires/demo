// A real Specks dish, small enough to live inside this page.
//
// The simulation is an unchanged copy of the one in the Specks app, kept in a
// folder named after the version it came from. Here it only decides where the
// specks are. grains.js draws them.

import { Sim } from './specks-9bde826/sim.js';
import { decodeGenes, genesColors, mutateGenes } from './specks-9bde826/genes.js';
import { describeKind, describeChange } from './specks-9bde826/creatures.js';
import { speciesName } from './specks-9bde826/names.js';

// Founder dishes, as share links.
export const SPECIES = [
  { id: 'chromocella', name: 'Chromocella marina', note: 'Brittle stars and eels, stalked by hairy rollers', code: 'AgUePAPeuhcHNvjo-LoGAgAk_gUO0fvu7OEKr_bXzqpfbnW9YB-WBUylbaYEY3HQPIYuiGK9IeAZExYKAbaYur-M6m5soSfSGaZu8rZhHLDz3G1HP7LleY2jKpe199B-qkgGL8PpxwizySSd_VTOaBN0qQvZzQsb2MAM0QgQGrPT8nRp2mZeZoCozhLV7cXhJVGVwaaP6D0uyp1bpCWLI8YGntA_80cdGW_8hMnfAbPguQaugJ_9bTPTvGKOyIVowNXodJ-gHA3BNqTKAAC1' },
  { id: 'coelodinium', name: 'Coelodinium dividens', note: 'Eels and long jellies that share the light', code: 'AgUfNsC_17sPz-066sgYK_Az1RMbFtwB3-Y8nMecp4tQxGB16gWEBBmmbvTokCYnwKbSDu80phm9gABohNSRfojJYU5G142QgPWeO9JawnDQ6Uvl4vznN5DabnolvKVeg4M4rYQsisIZ2a-B6JA9D8Zsd0d4lepd5LRmQtE-Zy-IyWGtm5rLxub7t2Wim-p0CbEbdoU2yJ11aYI7zOdtbjciefBBjd9Kk6Np2QAA5Q' },
  { id: 'orbicella', name: 'Orbicella radiata', note: 'Eels and jellies with no hunters around', code: 'AgUzMQcguvc7BxAA_jImsOYo-N838sweJQ0ak4H8gqYewYjLHQqyBRmmbv5JgCcnwmxtRz-V6raixB9oHn1DfqrJ3O7wTbzWgC2vTRdjJDUajFKk-dvvW9aJwllVPesx4oZRKoc-6HBMX2uaYz4flssaPXnTx9jndTXgEhDUacEDerlYSTB3gxmrSOuy3zOz4LkGrkOTOg5i-lY4K9UA5cDV6KhUYhwN5uSQ6QPweJoApZPL_vJLMC4523SuoHOD27PAEbOvvp7blEuUAABi' },
  { id: 'lumidinium', name: 'Lumidinium lunaris', note: 'Corals and crawlers, wary of hairy rollers', code: 'AgYIFh38KDIlF7w3tArH3goMuBUXwtALsgLO7OQuGB0y6wPVCxeok6mlgNtFR0Ke7rMohQXm5JASB_B4Hiy6ColCuJowLiPbdAmgc4O2nsDQZArF-BmrO-uyxs_iQ9mCmD-V6mpi-h9oOfeRfqo-UgJ7cY8vs_TKabRilO7lBlGVl9B1Tbg_R_e_a0GEpeS-Yj4XzbEZpjTn6JAmJ4tsgkc_lepd5CILhD3ij7Sc5WHpylO8CIC4aMSbE6lfIfhSpHjb5x0FicJZA6BwFW0Fk5wkVy-SvbVw4QAA3g' },
  { id: 'coelophora', name: 'Coelophora marina', note: 'Flatworms and corals, stalked by hairy rollers', code: 'AgQwzeIB8BTmBPIrMr3-3-4Z0rp-zlxccIoi0ASzqM5px1yQSEOk0n-x1UQpOuD80ihrDYTvqGyNJGivWxmsf-u6JQReVCrWmFb51V0XIsMx1uKVtJzlOKE0Vz0I5vRASVmkG5rO7BFDR920Y-HU22f337WUf_jAkzwFMCqAu4bZwQ-LdBArl6gU-apqD2rQdz6_N_DgK3MlnFZzvTythOcAAEs' },
  { id: 'cyanospira', name: 'Cyanospira gracilis', note: 'Sea stars and fish grazing side by side', code: 'AgQxyejw8SMXNiniLjH4Of0ScPl_xxhJP5jtBwRM3nJ1MuRS_57Ajbta1hcVBiuUScCmipwPDJy2-ITMFhk_hx9miA4Ui3vWmFb5vhokIguEn-KVtJzNOAfkND0IgPWeTtJXR0vQ7Evlta1yPVB95EOvPy1xg4OhbE2Qijnm7LdlonHqdAmvT1OndrZLwYONKMtb_Bxm9NbZy67rUF2B6XgAABA' },
];
for (const s of SPECIES) s.colors = genesColors(decodeGenes(s.code));

const DENSITY = 2500; // specks per unit of area, as in the app
const MARGIN = 0.06;  // the dish goes on a little past the glass, so nobody pops in or out

export class Dish {
  constructor() {
    this.wide = 1.5; this.tall = 0.75; // the part you can see, in dish units
    this.open(SPECIES[0]);
  }

  open(species) {
    this.home = decodeGenes(species.code);
    this.reset();
  }

  reset() {
    this.genes = this.home;
    this.fill();
  }

  get name() { return speciesName(this.genes); }
  get colors() { return genesColors(this.genes); }

  // Match the dish to the shape of its box on the page.
  fit(w, h) {
    const wide = w < 700 ? 0.72 : 1.5, tall = (wide * h) / w;
    if (Math.abs(wide - this.wide) < 0.01 && Math.abs(tall - this.tall) < 0.02) return;
    this.wide = wide; this.tall = tall;
    this.fill();
  }

  fill() { this.sim = null; } // filled when it is first needed

  wake() {
    if (this.sim) return;
    const width = this.wide + 2 * MARGIN, height = this.tall + 2 * MARGIN;
    this.sim = new Sim({ width, height, count: Math.round(width * height * DENSITY), genes: this.genes, seed: this.genes.seed });
    for (let i = 0; i < 24; i++) this.sim.step(1 / 60);
    const n = this.sim.n;
    // For every speck, by lasting number: where it is, the way to the speck it is
    // joined to, how thick it is, and its color. Loose specks have thickness 0.
    this.x = new Float32Array(n); this.y = new Float32Array(n);
    this.dx = new Float32Array(n); this.dy = new Float32Array(n);
    this.size = new Float32Array(n); this.color = new Uint8Array(n);
    this.read();
  }

  step(dt) {
    this.wake();
    this.sim.step(Math.min(dt, 1 / 30));
    this.read();
  }

  // Positions come out as shares of the visible box, 0 to 1.
  read() {
    const s = this.sim, { W, H, where, own, slot } = s, byNum = s.life.byNum;
    for (let id = 0; id < s.n; id++) {
      const i = where[id], c = byNum[own[i]];
      this.x[id] = (s.x[i] - MARGIN) / this.wide;
      this.y[id] = (s.y[i] - MARGIN) / this.tall;
      this.color[id] = s.sp[i];
      this.dx[id] = this.dy[id] = 0;
      this.size[id] = c ? s.size[id] : 0;
      if (!c || !slot[id]) continue;
      const j = where[c.slots[c.body.parent[slot[id]]]];
      let dx = s.x[j] - s.x[i], dy = s.y[j] - s.y[i];
      if (dx > W / 2) dx -= W; else if (dx < -W / 2) dx += W;
      if (dy > H / 2) dy -= H; else if (dy < -H / 2) dy += H;
      if (dx * dx + dy * dy > 0.004) continue; // a new piece, still on its way
      this.dx[id] = dx / this.wide;
      this.dy[id] = dy / this.tall;
    }
  }

  // Two or three kinds of creature change at once. Returns what happened, in words.
  mutate() {
    this.wake();
    const was = this.genes, now = (this.genes = mutateGenes(was));
    this.sim.setGenes(now, { bold: true });
    return now.c.map((d, k) => (d.join() === was.c[k].join() ? '' : describeChange(was.c[k], d, now.n))).filter(Boolean);
  }

  feed(u, v) { this.wake(); this.sim.burst(u * this.wide + MARGIN, v * this.tall + MARGIN); }

  beckon(u, v) {
    const life = this.sim?.life;
    if (!life || (life.lure && life.lure.until > this.sim.time && life.lure.strength > 0.5)) return; // busy with a meal
    life.call(u * this.wide + MARGIN, v * this.tall + MARGIN, 0.4, 1.5);
  }

  // Who is alive, by kind, biggest group first.
  census() {
    this.wake();
    const kinds = new Map();
    for (const c of this.sim.life.list) {
      const kind = describeKind(c.dna), k = kinds.get(kind) || { kind, count: 0, color: this.colors[c.body.color[Math.min(1, c.body.N - 1)]] };
      k.count++;
      kinds.set(kind, k);
    }
    return [...kinds.values()].sort((a, b) => b.count - a.count);
  }
}
