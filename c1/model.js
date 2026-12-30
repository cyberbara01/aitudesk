// The storey as triangles: floors first (their light lies in a picture), then walls and furniture (their light lies in the corners).
const GZ = -3.2, TOP = 7.4, AREA = [-50, -40, 1024, 512];
// What everything is made of. Under 8: floors, their light lies in the picture.
const M = { ground: 0, hall: 1, room: 2, office: 3, big: 4, wc: 5, exit: 6, paint: 7, wall: 8, cut: 9, desk: 10, chair: 11, monitor: 12, board: 13, shelf: 14, stair: 15, slab: 16, solid: 17 };
const FLOOR = (r) => r.staff ? M.wc : r.kind === "wc" ? M.wc : r.kind === "exit" ? M.exit : /^(lib|din|hall|gym)$/.test(r.kind) ? M.big : /^[PKL]$/.test(r.kind) ? M.room : M.office;
function tri(p) { // ears
  const n = p.length, V = [...Array(n).keys()], s = Math.sign(area(p)), out = []; let g = 0;
  const cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  while (V.length > 3 && g++ < 9999) { let ok = false; for (let i = 0; i < V.length; i++) { const A = p[V[(i + V.length - 1) % V.length]], B = p[V[i]], C = p[V[(i + 1) % V.length]]; if (cr(A, B, C) * s <= 1e-6) continue; if (V.some((k) => { const q = p[k]; return q !== A && q !== B && q !== C && cr(A, B, q) * s >= 0 && cr(B, C, q) * s >= 0 && cr(C, A, q) * s >= 0; })) continue; out.push(A, B, C); V.splice(i, 1); ok = true; break; } if (!ok) V.splice(0, 1); }
  if (V.length === 3) out.push(p[V[0]], p[V[1]], p[V[2]]); return out;
}
// v: x y z, the way it looks (3), what it is, whose room; c: where its light is measured (a little inside the face).
function build(st) {
  const ROOMS = st.rooms;
  const v = [], c = [], up = (a, z) => [a[0], a[1], z];
  const push = (p, n, m, r, o) => { v.push(p[0], p[1], p[2], n[0], n[1], n[2], m, r); const k = o ? .14 : 0; c.push(p[0] + ((o?.[0] ?? 0) - p[0]) * k, p[1] + ((o?.[1] ?? 0) - p[1]) * k, p[2] + ((o?.[2] ?? 0) - p[2]) * k); };
  const quad = (a, b, d, e, n, m, r) => { const o = [0, 1, 2].map((i) => (a[i] + d[i]) / 2); for (const p of [a, b, d, a, d, e]) push(p, n, m, r, o); };
  const lerp = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
  const long = (a, b, d, e, n, m, r, step) => { const k = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let i = 0; i < k; i++) quad(lerp(a, b, i / k), lerp(a, b, (i + 1) / k), lerp(e, d, (i + 1) / k), lerp(e, d, i / k), n, m, r); };
  const side = (a, b, zs, n, m, r) => { for (let i = 0; i + 1 < zs.length; i++) long(up(a, zs[i]), up(b, zs[i]), up(b, zs[i + 1]), up(a, zs[i + 1]), [n[0], n[1], 0], m, r, 4); };
  const flat = (p, z, m, r) => { for (const q of tri(p)) push([q[0], q[1], z], [0, 0, 1], m, r); };
  const box = (k, z0, z1, m, r) => { const h = k.length / 2, mx = (k[0][0] + k[h][0]) / 2, my = (k[0][1] + k[h][1]) / 2; for (let i = 0; i < k.length; i++) { const a = k[i], b = k[(i + 1) % k.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l, 0]; if (n[0] * ((a[0] + b[0]) / 2 - mx) + n[1] * ((a[1] + b[1]) / 2 - my) < 0) n = [-n[0], -n[1], 0]; quad(up(a, z0), up(b, z0), up(b, z1), up(a, z1), n, m, r); } if (k.length === 4) quad(up(k[0], z1), up(k[1], z1), up(k[2], z1), up(k[3], z1), [0, 0, 1], m, r); else for (const q of tri(k)) push([q[0], q[1], z1], [0, 0, 1], m, r); };
  const [X, Y, w, h] = AREA; for (const p of [[X, Y], [X + w, Y], [X + w, Y + h], [X, Y], [X + w, Y + h], [X, Y + h]]) push(up(p, GZ), [0, 0, 1], M.ground, 0);
  flat(EDGE, 0, M.hall, 0); ROOMS.forEach((r, i) => flat(r.inn, .12, FLOOR(r), i + 1)); for (const p of st.hole) flat(inset(p, .5), .06, M.exit, 254); for (const k of st.paint) flat(k, .16, M.paint, 255); const floors = v.length / 8;
  const sg = Math.sign(area(EDGE)), body = inset(EDGE, .4); EDGE.forEach((a, i) => { const j = (i + 1) % EDGE.length, b = EDGE[j], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; side(a, b, [GZ, .5], [(b[1] - a[1]) / l * sg, -(b[0] - a[0]) / l * sg], M.slab, 0); quad(up(a, .5), up(b, .5), up(body[j], .5), up(body[i], .5), [0, 0, 1], M.slab, 0); });
  ROOMS.forEach((r, id) => { id++; for (const w of r.strips) { w.n.forEach((n, i) => { side(w.o[i], w.o[i + 1], [0, 1.8, TOP], n, M.wall, 0); side(w.q[i], w.q[i + 1], [0, 1.8, TOP], [-n[0], -n[1]], M.wall, id); long(up(w.o[i], TOP), up(w.o[i + 1], TOP), up(w.q[i + 1], TOP), up(w.q[i], TOP), [0, 0, 1], M.cut, id, 6); });
      for (const e of [0, w.o.length - 1]) { const a = w.o[e], b = w.q[e], f = w.o[e ? e - 1 : 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; if (n[0] * (a[0] - f[0]) + n[1] * (a[1] - f[1]) < 0) n = [-n[0], -n[1]]; side(a, b, [0, 1.8, TOP], n, M.wall, id); } }
    for (const q of r.in.put) box(q.c, q.z0 + .12, Math.min(q.z1, 6.6), q.chair ? M.chair : q.z0 === 2.8 ? M.monitor : q.z0 === 3 ? M.board : q.z1 === 6 ? M.shelf : M.desk, id); });
  for (const p of st.solid) { const g = Math.sign(area(p)); p.forEach((a, i) => { const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; side(a, b, [0, 1.8, TOP - .6], [(b[1] - a[1]) / l * g, -(b[0] - a[0]) / l * g], M.solid, 0); }); for (const q of tri(p)) push([q[0], q[1], TOP - .6], [0, 0, 1], M.solid, 0); }
  for (const k of st.walls) box(k, 0, TOP, M.wall, 0); for (const k of st.low) box(k, 0, 2.6, M.desk, 0);
  for (const p of st.hole) { const q = inset(p, .8), g = Math.sign(area(p)); p.forEach((a, i) => { const j = (i + 1) % p.length, b = p[j], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [(b[1] - a[1]) / l * g, -(b[0] - a[0]) / l * g]; side(a, b, [0, 3], n, M.cut, 0); side(q[i], q[j], [0, 3], [-n[0], -n[1]], M.cut, 0); quad(up(a, 3), up(b, 3), up(q[j], 3), up(q[i], 3), [0, 0, 1], M.cut, 0); }); }
  for (const r of STEPS) for (const q of r.in.put) box(q.c, 0, q.z1 * .8, M.stair, 0);
  return { v: new Float32Array(v), c: new Float32Array(c), n: v.length / 8, floors };
}
