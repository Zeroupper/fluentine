// Draws the animations of the streak screen: `node tool/flame.mjs`.
// charge.json gathers energy into a ball, ignite.json is the blast that follows
// and flame.json burns in a loop. Their colours are for on top of orange.
import { writeFileSync } from "node:fs";

const size = 600;
const middle = 300;
const ground = 480;
const loop = 180;
const burst = 66;

const round = (x) => Math.round(x * 100) / 100;
const mix = (a, b, t) => a + (b - a) * t;
const wave = (turns, phase = 0) => Math.sin(2 * Math.PI * (turns + phase));

// The same every time, so a rebuild changes nothing.
let seed = 7;
const random = (low, high) => {
  seed = (seed * 16807) % 2147483647;
  return mix(low, high, seed / 2147483647);
};

const rgb = (hex) => [1, 3, 5].map((i) => round(parseInt(hex.slice(i, i + 2), 16) / 255));
const fixed = (k) => ({ a: 0, k });
const ease = { i: { x: [0.4], y: [1] }, o: { x: [0.2], y: [0] } };
const even = { i: { x: [1], y: [1] }, o: { x: [0], y: [0] } };
/** `keys` are [frame, value]. */
const moving = (keys, how = even) => ({
  a: 1,
  k: keys.map(([t, s]) => ({ t: round(t), s: [s].flat().map(round), ...how })),
});

const transform = ({ p = [0, 0], s = [100, 100], o = 100, r = 0 }) => {
  const property = (v) => (v?.k ? v : fixed(v));
  return { o: property(o), r: property(r), p: property(p), a: fixed([0, 0]), s: property(s) };
};
const layer = (ind, shapes, ks, ip, op) => ({
  ddd: 0,
  ind,
  ty: 4,
  sr: 1,
  ks: transform(ks),
  ao: 0,
  shapes: [{ ty: "gr", it: [...shapes, { ty: "tr", ...transform({}), sk: fixed(0), sa: fixed(0) }] }],
  ip: round(ip),
  op: round(op),
  st: 0,
  bm: 0,
});
const fill = (hex) => ({ ty: "fl", c: fixed([...rgb(hex), 1]), o: fixed(100), r: 1 });
/** `stops` are [offset, colour, opacity], from `s` to `e`. */
const gradient = (stops, s, e, radial = false) => ({
  ty: "gf",
  o: fixed(100),
  r: 1,
  t: radial ? 2 : 1,
  s: fixed(s),
  e: fixed(e),
  g: {
    p: stops.length,
    k: fixed([
      ...stops.flatMap(([at, hex]) => [at, ...rgb(hex)]),
      ...stops.flatMap(([at, , opacity = 1]) => [at, opacity]),
    ]),
  },
});
const circle = (d) => ({ ty: "el", p: fixed([0, 0]), s: fixed([d, d]) });
const glow = (r, stops) => [circle(2 * r), gradient(stops, [0, 0], [r, 0], true)];

const file = (name, op, layers) =>
  writeFileSync(
    new URL(`../assets/animations/${name}.json`, import.meta.url),
    JSON.stringify({
      v: "5.7.0", fr: 60, ip: 0, op, w: size, h: size, nm: name, ddd: 0, assets: [], layers,
    }),
  );

// ---- The flame ----

/** Around the flame from the bottom, one wide and one high. A sharp one is the
 * tip of a tongue. */
const tongues = [
  [0, 0],
  [-0.62, 0.05],
  [-0.98, 0.3],
  [-0.9, 0.52],
  [-0.86, 0.76, "sharp"],
  [-0.56, 0.55],
  [-0.36, 0.76],
  [0.1, 1.16, "sharp"],
  [0.26, 0.84],
  [0.46, 0.6],
  [0.8, 0.9, "sharp"],
  [0.92, 0.56],
  [0.98, 0.3],
  [0.62, 0.05],
];
const drop = [
  [0, 0],
  [-0.7, 0.08],
  [-0.95, 0.36],
  [-0.5, 0.7],
  [0.05, 1.12, "sharp"],
  [0.55, 0.68],
  [0.95, 0.36],
  [0.7, 0.08],
];

/** The outline at `t`, from 0 to 1. Waves run up it, wilder near the top, and
 * fit the loop a whole number of times. */
function outline(points, { width, height, y, phase, sway }, t) {
  const at = points.map(([px, py, sharp], i) => {
    const wild = py ** 1.5 * sway;
    const reach = sharp ? 1 + 0.1 * wave(5 * t, phase + i * 0.37) + 0.05 * wave(8 * t, i) : 1;
    const dx = wild * (wave(4 * t - 0.8 * py, phase) + 0.45 * wave(7 * t - 1.5 * py, phase * 2));
    const breath = 1 + 0.025 * wave(3 * t, phase);
    return [middle + px * width * breath + dx, y - py * height * reach];
  });
  const n = at.length;
  const tangents = at.map((_, i) => {
    const [before, after] = [at[(i + n - 1) % n], at[(i + 1) % n]];
    return points[i][2] ? [0, 0] : [0, 1].map((k) => (after[k] - before[k]) * 0.19);
  });
  return {
    c: true,
    v: at.map((p) => p.map(round)),
    i: tangents.map((d) => d.map((x) => round(-x))),
    o: tangents.map((d) => d.map(round)),
  };
}

function tongue(ind, points, shape, colors) {
  const step = 3;
  const keys = Array.from({ length: loop / step + 1 }, (_, i) => ({
    t: i * step,
    s: [outline(points, shape, (i * step) / loop)],
    i: { x: 1, y: 1 },
    o: { x: 0, y: 0 },
  }));
  const path = { ty: "sh", ks: { a: 1, k: keys } };
  const paint = gradient(
    colors.map((c, i) => [i / (colors.length - 1), c]),
    [middle, shape.y - shape.height],
    [middle, shape.y],
  );
  return layer(ind, [path, paint], {}, 0, loop);
}

/** Lives from `start` for `life` frames, over the end of the loop if need be. */
function again(start, life, make) {
  return start + life > loop ? [make(start), make(start - loop)] : [make(start)];
}

let ind = 1;

const embers = Array.from({ length: 22 }, () => {
  const [life, x, high, wide] = [random(70, 130), random(-85, 85), random(260, 430), random(8, 26)];
  const [d, phase, color] = [random(6, 13), random(0, 1), ["#ffffff", "#fff3b0", "#ffe14a"]];
  const hue = color[Math.floor(random(0, 3))];
  return again(random(0, loop), life, (start) => {
    const at = Array.from({ length: 9 }, (_, i) => i / 8);
    return layer(
      ind++,
      [circle(d), fill(hue)],
      {
        p: moving(
          at.map((t) => [
            start + life * t,
            [middle + x * (1 + 0.5 * t) + wide * wave(1.5 * t, phase), ground - 60 - high * t],
          ]),
        ),
        s: moving([[start, [100, 100]], [start + life, [25, 25]]]),
        o: moving([[start, 0], [start + life * 0.2, 100], [start + life * 0.6, 90], [start + life, 0]]),
      },
      Math.max(0, start),
      Math.min(loop, start + life),
    );
  });
}).flat();

/** Bits of flame that let go of the tips. */
const licks = [
  [10, 20, 330, 1], [52, -150, 215, 0.6], [80, 34, 335, 0.8], [112, 140, 250, 0.65], [140, 8, 325, 0.9],
].flatMap(([start, x, y, scale]) =>
  again(start, 42, (from) => {
    const shape = { c: true, v: [[0, 20], [-14, 2], [3, -34], [14, 2]], i: [[8, 0], [0, 10], [-3, 12], [0, -10]], o: [[-8, 0], [0, -10], [3, 12], [0, 10]] };
    return layer(
      ind++,
      [{ ty: "sh", ks: fixed(shape) }, fill("#ffdc2e")],
      {
        p: moving([[from, [middle + x, ground - y]], [from + 42, [middle + x * 1.15 + 14, ground - y - 105]]]),
        s: moving([[from, [0, 0]], [from + 10, [100 * scale, 120 * scale]], [from + 42, [0, 0]]]),
        r: moving([[from, [-10]], [from + 42, [16]]]),
      },
      Math.max(0, from),
      Math.min(loop, from + 42),
    );
  }),
);

const body = [
  tongue(ind++, drop, { width: 50, height: 120, y: ground - 10, phase: 0.6, sway: 13 }, ["#ffffff", "#ffffff"]),
  tongue(ind++, tongues, { width: 84, height: 205, y: ground - 5, phase: 0.3, sway: 20 }, ["#ffee85", "#fff6bd"]),
  tongue(ind++, tongues, { width: 134, height: 310, y: ground, phase: 0, sway: 26 }, ["#ffd21a", "#ffe14a"]),
];

const halo = layer(
  ind++,
  glow(290, [[0, "#fff3b0", 0.8], [0.4, "#ffe14a", 0.4], [0.7, "#ffd21a", 0.12], [1, "#ffd21a", 0]]),
  {
    p: [middle, ground - 170],
    s: moving(
      Array.from({ length: 25 }, (_, i) => {
        const s = 96 + 3 * wave((3 * i) / 24) + 1.5 * wave((8 * i) / 24);
        return [(loop * i) / 24, [s, s]];
      }),
    ),
  },
  0,
  loop,
);

file("flame", loop, [...embers, ...licks, ...body, halo]);

// ---- The burst ----

ind = 1;
const heart = [middle, middle];

const sparks = Array.from({ length: 34 }, (_, i) => {
  const angle = -Math.PI * random(-0.12, 1.12);
  const [speed, life, d] = [random(170, 330), random(34, 62), random(7, 17)];
  const at = Array.from({ length: 11 }, (_, k) => k / 10);
  return layer(
    ind++,
    [circle(d), fill(["#ffffff", "#ffe14a", "#fff3b0", "#ff4b1f"][i % 4])],
    {
      p: moving(
        at.map((t) => {
          const far = speed * (1 - (1 - t) ** 2.6);
          return [
            4 + life * t,
            [heart[0] + Math.cos(angle) * far, heart[1] + Math.sin(angle) * far + 120 * t * t],
          ];
        }),
      ),
      s: moving([[4, [100, 100]], [4 + life * 0.5, [90, 90]], [4 + life, [0, 0]]]),
    },
    4,
    4 + life,
  );
});

const streaks = Array.from({ length: 14 }, (_, i) => {
  const angle = (360 * i) / 14 + random(-8, 8);
  const [near, far] = [random(80, 100), random(210, 280)];
  const line = { c: false, v: [[near, 0], [far, 0]], i: [[0, 0], [0, 0]], o: [[0, 0], [0, 0]] };
  return layer(
    ind++,
    [
      { ty: "sh", ks: fixed(line) },
      { ty: "tm", s: moving([[8, 0], [26, 100]], ease), e: moving([[4, 0], [18, 100]], ease), o: fixed(0), m: 1 },
      { ty: "st", c: fixed([...rgb(i % 2 ? "#ffd84a" : "#ffffff"), 1]), o: fixed(100), w: fixed(6), lc: 2, lj: 2 },
    ],
    { p: heart, r: angle },
    4,
    27,
  );
});

const ring = (from, to, width, hex) =>
  layer(
    ind++,
    [
      { ty: "el", p: fixed([0, 0]), s: moving([[from, [40, 40]], [from + 34, [to, to]]], ease) },
      { ty: "st", c: fixed([...rgb(hex), 1]), o: fixed(100), w: moving([[from, width], [from + 34, 0]]), lc: 2, lj: 2 },
    ],
    { p: heart, o: moving([[from, 90], [from + 34, 0]]) },
    from,
    from + 34,
  );

const flash = layer(
  ind++,
  glow(280, [[0, "#ffffff", 1], [0.3, "#fff1b8", 0.85], [0.65, "#ffb347", 0.3], [1, "#ff7a2b", 0]]),
  {
    p: heart,
    s: moving([[1, [40, 40]], [9, [110, 110]], [30, [95, 95]]], ease),
    o: moving([[1, 100], [12, 95], [30, 0]]),
  },
  1, // The first frame shows while it waits, so it stays empty.
  30,
);

file("ignite", burst, [...sparks, ...streaks, ring(4, 560, 26, "#ffd84a"), ring(11, 420, 12, "#ffffff"), flash]);

// ---- The charge ----

ind = 1;
const center = [middle, middle];
const full = 41;

const gathered = Array.from({ length: 26 }, () => {
  const [angle, start, d] = [random(0, 2 * Math.PI), random(0, 20), random(8, 18)];
  const at = (far) => [center[0] + Math.cos(angle) * far, center[1] + Math.sin(angle) * far];
  const end = start + random(14, 20);
  return layer(
    ind++,
    [circle(d), fill(random(0, 1) > 0.5 ? "#ffffff" : "#ffe14a")],
    {
      p: moving([0, 0.4, 0.7, 0.9, 1].map((t) => [mix(start, end, t), at(280 - 250 * t ** 2.2)])),
      s: moving([[start, [0, 0]], [mix(start, end, 0.4), [100, 100]], [end, [60, 60]]]),
    },
    start,
    end,
  );
});

/** Grows in shivers and pulls itself together just before the blast. */
const ball = (d, hex, wobble) =>
  layer(
    ind++,
    [circle(d), fill(hex)],
    {
      p: center,
      s: moving(
        Array.from({ length: full }, (_, i) => {
          const t = i / (full - 1);
          const grown = t < 0.85 ? 100 * (t / 0.85) ** 0.7 : mix(100, 62, (t - 0.85) / 0.15);
          const shiver = wobble * t * wave(i / 5);
          return [i, [grown + shiver, grown - shiver]];
        }),
      ),
    },
    0,
    full,
  );

const shine = layer(
  ind++,
  glow(250, [[0, "#fff3b0", 0.9], [0.5, "#ffe14a", 0.4], [1, "#ffb347", 0]]),
  { p: center, s: moving([[0, [0, 0]], [34, [100, 100]], [full, [60, 60]]]) },
  0,
  full,
);

file("charge", full + 10, [...gathered, ball(130, "#ffffff", 9), ball(190, "#ffe14a", 7), shine]);
