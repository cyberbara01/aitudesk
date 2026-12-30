// Rooms, doors, desks and stairs of the storey as shapes (the same as in ../live/map.js).
const WALL = 9;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k;
function shape(s) { // points without doubles, a little inside the walls, corners round
  let p = []; for (let i = 0; i < s.length; i += 2) p.push([s[i], s[i + 1]]);
  for (let ch = true; ch && p.length > 3;) { ch = false; for (let i = 0; i < p.length; i++) { const q = p[(i + p.length - 1) % p.length], r = p[i], n = p[(i + 1) % p.length], a = [r[0] - q[0], r[1] - q[1]], b = [n[0] - r[0], n[1] - r[1]], l = Math.hypot(...a), m = Math.hypot(...b); if (l < .8 || m < .01 || (a[0] * b[0] + a[1] * b[1]) / (l * m) < -.985) { p.splice(i, 1); ch = true; break; } } }
  return p;
}
const area = (p) => p.reduce((s, [x, y], i) => { const n = p[(i + 1) % p.length]; return s + x * n[1] - n[0] * y; }, 0);
const inset = (p, g) => { const by = g * Math.sign(area(p)); return p.map(([x, y], i) => { const a = p[(i + p.length - 1) % p.length], n = p[(i + 1) % p.length], l = Math.hypot(x - a[0], y - a[1]) || 1, m = Math.hypot(n[0] - x, n[1] - y) || 1, ax = -(y - a[1]) / l, ay = (x - a[0]) / l, bx = -(n[1] - y) / m, b2 = (n[0] - x) / m, k = by / Math.max(.4, 1 + ax * bx + ay * b2); return [x + (ax + bx) * k, y + (ay + b2) * k]; }); };
const inside = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const along = (a, b, q) => { const x = b[0] - a[0], y = b[1] - a[1]; return clamp(((q[0] - a[0]) * x + (q[1] - a[1]) * y) / (x * x + y * y || 1)); };
// The walls of a room as strips between its doors: the outer line, the inner line and which way each bit looks.
function walls(out, inn, doors) {
  const n = out.length, sg = Math.sign(area(out)), cuts = [];
  for (const d of doors) { const m = [(d[0] + d[2]) / 2, (d[1] + d[3]) / 2]; let best = null; for (let i = 0; i < n; i++) { const a = out[i], b = out[(i + 1) % n], t = along(a, b, m), k = Math.hypot(a[0] + (b[0] - a[0]) * t - m[0], a[1] + (b[1] - a[1]) * t - m[1]); if (!best || k < best.k) best = { i, k }; }
    const a = out[best.i], b = out[(best.i + 1) % n], p = [along(a, b, [d[0], d[1]]), along(a, b, [d[2], d[3]])].sort((x, y) => x - y), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; if (best.k < 3 && (p[1] - p[0]) * l > 1) cuts.push({ i: best.i, a: p[0], b: p[1], nx: (b[1] - a[1]) / l * sg, ny: -(b[0] - a[0]) / l * sg, p: [mix(a[0], b[0], p[0]), mix(a[1], b[1], p[0])], q: [mix(a[0], b[0], p[1]), mix(a[1], b[1], p[1])] }); }
  cuts.sort((x, y) => x.i - y.i || x.a - y.a);
  const at = (L, i, t) => { const a = L[i % n], b = L[(i + 1) % n]; return [mix(a[0], b[0], t), mix(a[1], b[1], t)]; }, strips = [];
  const run = (i0, t0, i1, t1) => { const o = [at(out, i0, t0)], q = [at(inn, i0, t0)], nn = []; for (let i = i0; i <= i1; i++) { const a = out[i % n], b = out[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; nn.push([(b[1] - a[1]) / l * sg, -(b[0] - a[0]) / l * sg]); if (i < i1) { o.push(out[(i + 1) % n]); q.push(inn[(i + 1) % n]); } } o.push(at(out, i1, t1)); q.push(at(inn, i1, t1)); strips.push({ o, q, n: nn }); };
  if (!cuts.length) run(0, 0, n - 1, 1); else cuts.forEach((c, k) => { const d = cuts[(k + 1) % cuts.length]; let e = d.i; if (e < c.i || (e === c.i && d.a <= c.b)) e += n; run(c.i, c.b, e, d.a); });
  return { strips, doors: cuts };
}
// What stands in a room, in units of the plan: [x, y along, half width, half depth, bottom, top].
function fill(kind, inn, doors) {
  let best = [0, 0, 1]; inn.forEach((a, i) => { const b = inn[(i + 1) % inn.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > best[0]) best = [l, (b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
  let u = [best[1], best[2]], v = [-u[1], u[0]]; const box = () => { const a = inn.map((p) => p[0] * u[0] + p[1] * u[1]), b = inn.map((p) => p[0] * v[0] + p[1] * v[1]); return [Math.min(...a), Math.max(...a), Math.min(...b), Math.max(...b)]; };
  let b = box(); if (b[1] - b[0] > b[3] - b[2]) { u = [v[0], v[1]]; v = [-u[1], u[0]]; b = box(); }
  const w = b[1] - b[0], d = b[3] - b[2]; let flip = false; if (doors[0]) { const m = doors[0], y = (m.p[0] + m.q[0]) / 2 * v[0] + (m.p[1] + m.q[1]) / 2 * v[1]; flip = y > (b[2] + b[3]) / 2; }
  const put = [], add = (x, y, hw, hd, z0, z1, chair) => { for (const f of hw > 4 ? [1, .86, .7, .5] : [1]) if (one(x, y, hw * f, hd, z0, z1, chair)) return; }, one = (x, y, hw, hd, z0, z1, chair) => { const U = b[0] + x, V = flip ? b[3] - y : b[2] + y, c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [(U + i * hw) * u[0] + (V + j * hd) * v[0], (U + i * hw) * u[1] + (V + j * hd) * v[1]]); if (c.every((p) => inside(inn, p[0], p[1])) && !doors.some((o) => Math.hypot((o.p[0] + o.q[0]) / 2 - (U * u[0] + V * v[0]), (o.p[1] + o.q[1]) / 2 - (U * u[1] + V * v[1])) < 3)) return put.push({ c, z0, z1, chair }); };
  if (w < 8 || d < 9) return { put, u, v };
  if (kind === "wc") { for (let x = 3; x < w - 2; x += 5) { add(x, 2.6, .25, 2.4, 0, 5.4); add(x + 2.5, 1.6, .9, .9, 0, 1.9, 1); } return { put, u, v }; }
  if (kind === "exit" || kind === "gym") return { put, u, v };
  const table = (x, y, r) => { const U = b[0] + x, V = flip ? b[3] - y : b[2] + y, c = Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5; return [(U + Math.cos(a) * r) * u[0] + (V + Math.sin(a) * r) * v[0], (U + Math.cos(a) * r) * u[1] + (V + Math.sin(a) * r) * v[1]]; }); if (!c.every((p) => inside(inn, p[0], p[1]))) return; put.push({ c, z0: 0, z1: 2.8 }); for (const [q, e] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) add(x + q * (r + 1.5), y + e * (r + 1.5), .8, .8, 0, 1.7, 1); };
  // Books, computers back to back, small rooms for work, round tables, stools by the glass.
  if (kind === "lib") { for (let y = 8; y < d * .2; y += 7) for (let x = 8; x < w - 6; x += 15) add(x, y, 6, 1, 0, 6); for (let y = d * .2 + 8; y < d * .52; y += 13) for (let x = 9; x < w - 7; x += 8) for (const e of [-1, 1]) { add(x, y + e * 1.5, 3.4, 1.4, 0, 2.8); add(x, y + e * .5, 1.5, .2, 2.8, 4.9); add(x, y + e * 4.4, .9, .8, 0, 1.7, 1); } for (let y = d * .52 + 10; y < d - 8; y += 17) for (let x = 12; x < w - 9; x += 18) table(x, y, 3.2); return { put, u, v }; }
  // The counter, then long tables for four.
  if (kind === "din") { add(w * .5, 5, w * .3, 1.8, 0, 3.4); for (let y = 18; y < d - 6; y += 12) for (let x = 11; x < w - 8; x += 17) { add(x, y, 4.6, 1.7, 0, 2.8); for (const q of [-2.3, 2.3]) for (const e of [-3.1, 3.1]) add(x + q, y + e, .85, .8, 0, 1.7, 1); } return { put, u, v }; }
  if (kind === "hall") { add(w / 2, 5, w * .34, 3.4, 0, 1.6); for (let y = 15; y < d - 4; y += 4.6) for (let x = 5; x < w - 4; x += 2.5) if (Math.abs(x - w / 2) > 2.6) add(x, y, .95, .8, 0, 2.2, 1); return { put, u, v }; }
  if (kind) { add(w / 2, 1, w * .3, .22, 3, 7.2); add(w * .3, 4.4, 2.6, 1.05, 0, 3); } // the board and the teacher's table
  const rows = (y0, step, f) => { for (let y = y0; y < d - 1.6; y += step) f(y); }, cols = (step) => { const n = Math.max(1, Math.floor((w - 1.6) / step)); return Array.from({ length: n }, (_, i) => w / 2 + (i - (n - 1) / 2) * ((w - 1.6) / n)); };
  if (kind === "K") rows(10.5, 6.6, (y) => cols(6.8).forEach((x) => { add(x, y, 2.6, 1.05, 0, 2.8); add(x, y - .5, 1.3, .18, 2.8, 4.9); add(x, y + 2.5, .75, .62, 0, 1.7, 1); }));
  else if (kind === "P") rows(10.5, 6.4, (y) => cols(6.8).forEach((x) => { add(x, y, 2.5, .95, 0, 2.8); add(x - 1.25, y + 2.3, .68, .6, 0, 1.7, 1); add(x + 1.25, y + 2.3, .68, .6, 0, 1.7, 1); }));
  else if (kind === "L") rows(9.5, 4.4, (y) => { const g = 1.5, k = (w - 2.4 - g) / 4; if (w > 18) { add(1.2 + k, y, k, .85, 0, 2.7); add(w - 1.2 - k, y, k, .85, 0, 2.7); } else add(w / 2, y, w / 2 - 1.8, .85, 0, 2.7); });
  else { add(w * .5, d - 1.4, w * .34, .8, 0, 6); for (let y = 4.4; y < d - 5; y += 9) { add(w * .5, y, Math.min(3, w * .3), 1.3, 0, 2.9); add(w * .5, y + 2.6, .8, .7, 0, 1.7, 1); } }
  return { put, u, v };
}

const pairs = (p) => { const o = []; for (let i = 0; i < p.length; i += 2) o.push([p[i], p[i + 1]]); return o; }, EDGE = pairs(PLAN.edge);
// The middle of a shape: the point inside that is farthest from its walls.
function middle(p, free) { const x = p.map((q) => q[0]), y = p.map((q) => q[1]), a = Math.min(...x), b = Math.max(...x), c = Math.min(...y), d = Math.max(...y), t = Math.max(2, Math.min(b - a, d - c) / 14); let m = [-1, (a + b) / 2, (c + d) / 2]; const cx = m[1], cy = m[2]; for (let X = a + t / 2; X < b; X += t) for (let Y = c + t / 2; Y < d; Y += t) { if (!inside(p, X, Y)) continue; let k = 1e9; for (const P of free ? [p, ...free] : [p]) for (let i = 0; i < P.length && k > m[0]; i++) { const q = P[i], r = P[(i + 1) % P.length], s = along(q, r, [X, Y]); k = Math.min(k, Math.hypot(q[0] + (r[0] - q[0]) * s - X, q[1] + (r[1] - q[1]) * s - Y)); } k -= Math.hypot(X - cx, Y - cy) * .04; if (k > m[0]) m = [k, X, Y]; } return m; }
// The stairs: steps that go up, across the long way of each flight.
const STEPS = PLAN.stairs.map((s) => { const p = shape(s), f = fill("", p, []), u = f.u, v = f.v, a = p.map((q) => q[0] * u[0] + q[1] * u[1]), b = p.map((q) => q[0] * v[0] + q[1] * v[1]), x0 = Math.min(...a), x1 = Math.max(...a), y0 = Math.min(...b), y1 = Math.max(...b), n = Math.round((y1 - y0) / 3), put = [], half = (x1 - x0) / 2;
  for (let i = 0; i < n; i++) { const y = y0 + (i + .5) * (y1 - y0) / n; for (const k of [0, 1]) { const x = x0 + half * (k + .5), h = 1 + (WALL - 2) * (k ? i / n : 1 - i / n), hw = half / 2 - .5, hd = (y1 - y0) / n / 2 - .12, c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([m, o]) => [(x + m * hw) * u[0] + (y + o * hd) * v[0], (x + m * hw) * u[1] + (y + o * hd) * v[1]]); if (inside(p, x * u[0] + y * v[0], x * u[1] + y * v[1])) put.push({ c, z0: 0, z1: h }); } }
  return { stairs: true, in: { put, u, v }, m: [p.reduce((q, r) => q + r[0], 0) / p.length, p.reduce((q, r) => q + r[1], 0) / p.length] }; });

const PLACES = ["LIBRARY", "DININGHALL", "ASSEMBLYHALL", "GYM", "ATAMEKEN", "MEDIKER", "SHEKER", "LAKE", "ATRIUM"];
const made = {};
function storey(f) { if (made[f]) return made[f]; const F = PLAN.floors[f], rooms = [];
  for (const [code, kind, shapes, doors] of F.rooms) for (const s of shapes) { const c = shape(s); if (c.length < 3) continue; const out = inset(c, .3), inn = inset(c, 1.2), w = walls(out, inn, doors), first = code.split("|")[0], [k, x, y] = middle(c); rooms.push({ codes: code.split("|"), code: first, kind, name: first.split(".").pop(), num: /(\d{3})[A-Z]?$/.exec(first)?.[1], place: PLACES.includes(first) ? first : "", out, inn, ...w, in: fill(kind, inn, w.doors), m: [x, y], big: k * 2, floor: f, staff: !!F.staff && first.startsWith(F.staff + ".") }); }
  const thin = (l, t) => l.flatMap((p) => { p = pairs(p); return p.slice(1).map((b, i) => { const a = p[i], n = Math.hypot(b[0] - a[0], b[1] - a[1]); if (n < .6) return null; const x = -(b[1] - a[1]) / n * t, y = (b[0] - a[0]) / n * t; return [[a[0] + x, a[1] + y], [b[0] + x, b[1] + y], [b[0] - x, b[1] - y], [a[0] - x, a[1] - y]]; }).filter(Boolean); });
  return made[f] = { f, rooms, solid: F.solid.map((p) => inset(shape(p), .3)), hole: F.hole.map((p) => shape(p)), walls: thin(F.walls, .45), low: thin(F.low, .4), paint: thin(F.paint, .32), exits: F.exits, spots: (F.spots ?? []).map(([c, x, y]) => ({ codes: c.split("|"), code: c.split("|")[0], place: c.split("|")[0], name: "", kind: "", m: [x, y], big: 60, out: [], doors: [], spot: true, floor: f })) }; }
