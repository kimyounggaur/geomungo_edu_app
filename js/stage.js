// 무대: 왼손 창과 오른손 창. 3D 파일을 받는 동안과 3D를 열 수 없는 기기에서는 그림(img/)을, 준비되면 3D를 보여 준다.
// 그림과 3D는 같은 카메라로 만들어서 바뀌는 순간에도 자리가 어긋나지 않는다.
// 자리는 악기 좌표로 적는다(mm). 원점은 현침, x 좌단 쪽, y 앞판에서 위, z 연주자 쪽
import { STRING } from "./notes.js";

const RAD = Math.PI / 180, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const n = Math.hypot(...a); return a.map((v) => v / n); };
const spin = (v, k, a) => { const c = Math.cos(a), s = Math.sin(a), d = dot(k, v) * (1 - c), q = cross(k, v); return v.map((x, i) => x * c + q[i] * s + k[i] * d); }, face = (a, e) => [Math.sin(a * RAD) * Math.cos(e * RAD), Math.sin(e * RAD), -Math.cos(a * RAD) * Math.cos(e * RAD)];

// 괘에서 현침까지, 줄을 짚는 자리 [기준 손가락, 짚는 손가락]
const FRET = { 2: 683.5, 3: 615, 4: 556.5, 5: 502.8, 6: 454.5, 7: 413.7, 8: 374.8, 9: 339.1, 10: 305.7, 11: 276, 12: 248.4 }, MOVE = { 0: [0, 0], 2: [-127, 7.8], 4: [0, 0], 7: [142.8, -8.8] };
const SPOT = {
  p2_yu02: [[-702.5, 48.1, 6.9]], p2_yu03: [[-702.5, 48.1, 10.9], [-624, 45.3, 12.9]], p2_yu04: [[-699.5, 48.6, 11], [-563.9, 41.6, 14.4]], p2_yu05: [[-693.6, 49.5, 11], [-512.3, 38.4, 15.6]],
  p2_dae02: [[-693.5, 50.2, -2.5]], p2_dae03: [[-693.5, 50.2, -2.5], [-627, 46.1, -2.3]], p2_dae04: [[-692.9, 49.3, -17.5], [-563.9, 42.2, -14.2]], p2_dae05: [[-692, 49.5, -17.5], [-512.3, 39, -12.9]],
  p4_yu04: [[-575.5, 40.3, 12.3]], p4_yu05: [[-575.5, 40.3, 12.3], [-511.8, 38.4, 14.1]], p4_yu06: [[-575.5, 40.3, 12.3], [-461, 35.3, 15.5]], p4_yu07: [[-570.5, 41.1, 12.3], [-421.7, 32.9, 16.6]], p4_yu08: [[-566.5, 41.7, 12.4], [-384.3, 30.5, 17.6]],
  p4_dae04: [[-566.5, 41.4, -17]], p4_dae05: [[-566.5, 41.4, -17], [-514.8, 39.2, -15.5]], p4_dae06: [[-566.5, 41.4, -17], [-461, 35.9, -13.9]], p4_dae07: [[-565.5, 41.6, -17], [-421.7, 33.5, -12.7]],
  p7_yu07: [[-432.7, 31.5, 13.8]], p7_yu08: [[-432.7, 31.5, 13.8], [-383.8, 30.5, 15.5]], p7_yu09: [[-432.7, 31.5, 13.8], [-345.6, 28.2, 16.8]], p7_yu10: [[-432, 33.6, 23.8], [-312.4, 26.1, 25.1]], p7_yu11: [[-428.3, 33.7, 23.9], [-283.8, 24.4, 25.4]], p7_yu12: [[-425.4, 33.8, 23.9], [-257.3, 22.7, 25.7]],
  p7_dae07: [[-423.7, 32.6, -16.5]], p7_dae08: [[-423.7, 32.6, -16.5], [-386.8, 31.3, -15.1]], p7_dae09: [[-423.7, 32.6, -16.5], [-345.6, 28.8, -13.5]], p7_dae10: [[-423.5, 32.6, -16.5], [-312.4, 26.7, -12.2]],
};
/** 엄지를 멀리 뻗는 자리에서 그림을 찍은 카메라가 옮겨 간 거리(mm) */
const reach = (id) => { const m = /^p(\d)_[a-z]+(\d\d)/.exec(id || ""); if (!m || Number(m[2]) < Number(m[1]) + 2) return 0; const d = FRET[m[1]] - FRET[Number(m[2])]; return d <= 102 ? 0 : d <= 142.8 ? ((d - 102) / 40.8) * 18 : 18 + Math.min(1, (d - 142.8) / 38.9) * 16; };
const PICK = { mun: [-90, 12, 48], yu: [-90, 12, 27], dae: [-90, 12, 0], sang: [-90, 12, -29], ha: [-90, 12, -59], mu: [-90, 12, -92] }; // 술대가 줄을 뜯는 자리
const DZ = { mun: 16, yu: 0, dae: -22, sang: -48, ha: -76, mu: -106 }, FOLLOW = { mun: 10, yu: -6, dae: -14, sang: -40, ha: -62, mu: -84 }; // 오른손: 그림을 찍은 자리, 화면이 따라가는 자리

// 보는 방향. d 눈의 방향, at 바라보는 곳, span 그림 한 장이 담은 너비(mm), asp 그림의 가로/세로, near 꼭 보여야 하는 자리 [왼쪽, 오른쪽, 아래, 위](mm)
const VIEW = {
  me: { L: { d: [0.05, 0.7, 0.71], up: [0, 0.25, -1], at: [-508, 30, 40], span: 330, asp: 4 / 3, dist: 900, near: [-116, 140, -76, 100], pic: "me/" }, R: { d: [-0.16, 0.74, 0.66], up: [0, 0.25, -1], at: [-18, 34, 40], span: 300, asp: 4 / 3, dist: 900, near: [-108, 58, -92, 78], pic: "me/r_" } },
  face: { L: { d: face(1, 54), up: [0, 1, 0], at: [-512, 42, 52], span: 262, asp: 1, dist: 1500, near: [-140, 92, -78, 100], pic: "face/" }, R: { d: face(-8, 50), up: [0, 1, 0], at: [-28, 34, 40], span: 270, asp: 1, dist: 1500, near: [-96, 104, -76, 104], pic: "face/r_" } },
};
export const VIEWS = { me: "내 눈", face: "마주 보기" };

export class Stage {
  constructor(box, { calm = false } = {}) {
    Object.assign(this, { box, calm, view: "me", three: null, note: null, left: null, slow: 1, mute: false, onView() {}, onPick() {} });
    this.pane = Object.fromEntries(["L", "R"].map((k) => [k, { k, el: box.querySelector(`[data-p=${k}]`), over: box.querySelector(`[data-o=${k}]`), yaw: 0, pitch: 0, zoom: 1, mx: 0, my: 0, pic: null, key: "" }]));
    this.go = { t0: -9, from: null, to: null, dl: 0.3, dr: 0.1, at: -9, lead: 0.07, r0: "yu", r1: "yu" }; this.cam = { L: [0, 0, 0], R: 0 }; this.camFrom = { L: [0, 0, 0], R: 0, t: 1 };
    this.big("L"); new ResizeObserver(() => this.redraw()).observe(box); this.#drag();
  }

  /** 음을 바꾸고 친다. lead: 소리가 날 때까지 남은 때(초). quiet: 치지 않고 자세만 바꾼다. left: 개방현을 칠 때 왼손이 미리 갈 자리. hand: 왼손이 옮기는 데 쓸 수 있는 때(초, 노래의 짧은 음) */
  play(n, kind = "so", { lead = 0.07, quiet = false, jump = false, left, hand } = {}) {
    const t = performance.now() / 1000, g = this.go, was = this.left, L = n.pos ? n.id : left || this.left || "p4_yu04_Eb3"; // 개방현을 칠 때 왼손은 짚던 자리에 둔다
    this.three?.keep(); const far = was && this.three ? this.three.gap("L", was, L) : 0.03, slow = this.slow;
    const moving = g.to && t - g.t0 < g.dl; if (!moving || g.to !== L) { g.from = moving ? this.#nearest(t) : was || L; g.to = L; g.t0 = t; }
    g.dl = this.calm || jump || g.from === g.to ? 0.001 : Math.max(0.12, Math.min(hand ?? (lead > 0.3 ? lead - 0.06 * slow : 9), clamp(0.22 + 1.1 * far, 0.22, 0.6) * slow));
    g.r0 = this.string || n.s; g.r1 = n.s; g.dr = this.calm || jump ? 0.001 : clamp(lead * 0.7, 0.06, 0.4 * slow); g.at = quiet || jump ? -9 : t + lead; g.lead = lead; g.kind = kind; g.slow = slow; g.lift = 0.006 + 0.15 * far; g.t1 = t;
    this.left = L; this.string = n.s; this.note = n; this.kind = kind; const c = this.#camNow(t); this.camFrom = { ...c, t0: t, d: this.calm || jump ? 0.001 : Math.max(0.3, g.dl) }; this.cam.L = [...MOVE[Number(L[1])], reach(L)]; this.cam.R = (this.three ? FOLLOW : DZ)[n.s];
    if (!this.three) this.#pictures(); this.box.dataset.moving = "1"; this.redraw();
  }
  #nearest(t) { const g = this.go; return (t - g.t0) / g.dl > 0.5 ? g.to : g.from; }
  #camNow(t) { const f = this.camFrom, k = f.d ? ease(clamp((t - f.t0) / f.d, 0, 1)) : 1; return { L: f.L.map((v, i) => mix(v, this.cam.L[i], k)), R: mix(f.R, this.cam.R, k) }; }

  /** 보는 방향을 바꾼다 */
  look(name) { this.view = name; this.box.dataset.view = name; for (const p of Object.values(this.pane)) Object.assign(p, { yaw: 0, pitch: 0, zoom: 1, mx: 0, my: 0 }); if (!this.three) this.#pictures(); this.onView(name); this.redraw(); }
  /** 좁은 화면: 큰 창에 놓을 손(L, R) */
  big(k) { this.box.dataset.big = k; for (const p of Object.values(this.pane)) for (const el of [p.el, p.over]) el.classList.toggle("small", p.k !== k); this.redraw(); }

  /** 3D를 연다. 받은 정도를 onProgress(0~1)로 알린다. 못 열면 오류를 던지고 그림을 그대로 쓴다 */
  async open(url, onProgress = () => {}) {
    const test = document.createElement("canvas").getContext("webgl2"); if (!test) throw new Error("webgl2"); test.getExtension("WEBGL_lose_context")?.loseContext();
    const [{ Scene3D }, data] = await Promise.all([import("./scene3d.js"), download(url, onProgress)]), three = await Scene3D.open(data);
    three.canvas.className = "three"; this.clip = ""; this.box.insertBefore(three.canvas, this.pane.L.over); this.three = three; this.string ??= "yu"; this.left ??= "p4_yu04_Eb3"; Object.assign(this.go, { from: this.left, to: this.left, r0: this.string, r1: this.string }); this.#paint(performance.now() / 1000);
    three.canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (this.three === three) this.close(); });
    requestAnimationFrame(() => { this.box.dataset.on = "3d"; setTimeout(() => { if (this.three) for (const p of Object.values(this.pane)) { p.pic?.remove(); p.pic = null; p.key = ""; } }, 450); }); return three;
  }
  /** 3D 대신 그림을 쓰는 중이면, 이 음들의 그림을 미리 받아 둔다 */
  fetch(list) { if (this.three) return; const v = VIEW[this.view]; this.got = [...new Set(list.flatMap((n) => [v.L.pic + n.id.replace(/_[A-G]b?\d$/, ""), v.R.pic + n.s]))].map((k) => { const im = new Image(); im.src = `img/${k}.webp`; return im; }); }
  /** 3D를 닫고 그림으로 돌아간다 */
  close() { if (!this.three) return; const t = this.three; this.three = null; this.box.dataset.on = "pic"; t.dispose(); this.look(this.view); }
  speed() { return this.three.speed(this.#panes(performance.now() / 1000)); }

  redraw() { this.need = true; if (this.run) return; this.run = true; requestAnimationFrame(() => this.#tick()); }
  #tick() {
    const t = performance.now() / 1000, g = this.go, f = this.camFrom, busy = t < Math.max(g.t0 + g.dl, g.at + 1.15 * (g.slow || 1), f.t0 + f.d || 0) + 0.05; this.#paint(t); this.need = false;
    if (busy) requestAnimationFrame(() => this.#tick()); else { this.run = false; if (this.need) this.redraw(); }
  }

  // 카메라의 세 축과 눈의 자리
  #basis(p, t) {
    const v = VIEW[this.view][p.k], c = this.#camNow(t), at = p.k === "L" ? [v.at[0] + c.L[0] + (this.view === "face" ? c.L[2] : 0), v.at[1] + c.L[1], v.at[2]] : [v.at[0], v.at[1], v.at[2] + c.R]; let z = unit(v.d), x = unit(cross(v.up, z));
    if (p.yaw || p.pitch) { z = spin(z, [0, 1, 0], p.yaw * RAD); x = spin(x, [0, 1, 0], p.yaw * RAD); z = spin(z, x, -p.pitch * RAD); }
    return { v, at, z, x, y: cross(z, x), eye: at.map((q, i) => q + z[i] * v.dist) };
  }
  // 창에 담을 자리: s는 1mm의 크기(px), (ox, oy)는 바라보는 곳이 놓이는 자리. --foot은 아래쪽 단추가 가리는 높이라서 그만큼 위로 올려 담는다
  #frame(p, t) {
    const b = this.#basis(p, t), { v } = b, W = p.el.offsetWidth, H = p.el.offsetHeight, foot = parseFloat(getComputedStyle(p.el).getPropertyValue("--foot")) || 0, [l, r, d, u] = v.near, ph = v.span / v.asp, s = Math.max(Math.min(W / (r - l), H / (u - d)), W / v.span, H / ph) * p.zoom;
    const cx = clamp((l + r) / 2, -Math.max(0, v.span / 2 - W / 2 / s), Math.max(0, v.span / 2 - W / 2 / s)), cy = clamp((d + u) / 2 - foot / 2 / s, -Math.max(0, ph / 2 - H / 2 / s), Math.max(0, ph / 2 - H / 2 / s));
    return { x: p.el.offsetLeft, y: p.el.offsetTop, W, H, s, ox: W / 2 - cx * s + p.mx, oy: H / 2 + cy * s + p.my, b, dist: v.dist };
  }
  /** 창 안의 (x, y) 자리를 붙든 채 k배로 키우고 (dx, dy)만큼 옮긴다 */
  #zoom(p, k, x, y, dx = 0, dy = 0) {
    const t = performance.now() / 1000, a = this.#frame(p, t), z = clamp(p.zoom * k, 0.7, 3.2), r = z / p.zoom; p.zoom = z; const b = this.#frame(p, t), far = (v, m) => clamp(v, -m * z, m * z);
    p.mx = far(p.mx + x + (a.ox - x) * r + dx - b.ox, a.W); p.my = far(p.my + y + (a.oy - y) * r + dy - b.oy, a.H); this.onView(""); this.redraw();
  }
  /** 악기의 한 점이 놓이는 창 안의 자리(px) */
  #spot(f, q) { const a = q.map((v, i) => v - f.b.eye[i]), w = -dot(a, f.b.z); return [f.ox + (dot(a, f.b.x) / w) * f.dist * f.s, f.oy - (dot(a, f.b.y) / w) * f.dist * f.s]; }
  #panes(t) {
    const css = (p, k) => getComputedStyle(p.el).getPropertyValue(k).trim(), list = Object.values(this.pane).filter((p) => p.el.offsetWidth).map((p) => ({ p, small: css(p, "--small") === "1", round: parseFloat(css(p, "--round")) || 0 }));
    return list.sort((a, b) => a.small - b.small).map(({ p, small, round }) => Object.assign(this.#frame(p, t), { p, round, fill: small ? ["#f4f7ff", "#cfdefd"] : null }));
  }

  #paint(t) {
    const w = this.box.clientWidth, h = this.box.clientHeight; if (!w || !h || !this.left) return; const list = this.#panes(t), g = this.go, kl = clamp((t - g.t0) / g.dl, 0, 1), kr = clamp((t - g.t1) / g.dr, 0, 1);
    if (this.three) {
      const s3 = this.three; s3.size(w, h, Math.min(devicePixelRatio || 1, s3.light ? 1.25 : 2)); s3.pose({ from: g.from, to: g.to, t: ease(kl), lift: g.lift || 0 }, { from: g.r0, to: g.r1, t: ease(kr), lift: g.r0 === g.r1 ? 0 : 0.012 });
      const h0 = s3.hit[`${g.kind || "so"}_${g.r1}`], v = (t - g.at) / (g.slow || 1); // v: 줄을 놓은 뒤 지난 때
      if (g.at > 0 && v < h0.len - h0.releaseSeconds) { const rel = h0.releaseSeconds, pre = Math.min(g.lead, rel * (g.slow || 1)), a = g.at - t; s3.strike(`${g.kind}_${g.r1}`, a > 0 ? (a > pre ? 0 : rel * (1 - a / pre)) : rel + v, v, this.note?.pos ? this.note.fret : 0, clamp((t - g.t1) / Math.min(0.09, g.lead), 0, 1)); } else s3.strike(null);
      const side = list.length > 1 && !list.some((f) => f.fill), clip = side ? `path("${list.map(corner).join("")}")` : "none"; if (this.clip !== clip) s3.canvas.style.clipPath = this.clip = clip; // 두 창이 나란하면 모서리를 CSS로 깎는다. 겹친 작은 창은 3D 안에서 깎는다
      if (side) for (const f of list) f.round = 0; s3.render(list);
    }
    for (const f of list) if (f.p.pic) this.#lay(f, f.p.pic);
    const still = kl >= 1; if (still && this.box.dataset.moving) delete this.box.dataset.moving; this.#tags(list, still, kr >= 1);
  }

  // 손가락 이름표: 짚는 자리 곁에 '엄지 6괘'처럼 적는다
  #tags(list, still, there) {
    const n = this.note; if (!n) return;
    for (const f of list) {
      const T = f.p.over.querySelectorAll(".tag"), put = (el, text, q, dx, dy) => { el.hidden = !text; if (!text) return; if (el.textContent !== text) el.textContent = text; const [x, y] = this.#spot(f, q), w = el.offsetWidth, h = el.offsetHeight; el.style.transform = `translate(${clamp(x + dx - (dx < 0 ? w : dx > 0 ? 0 : w / 2), 6, Math.max(6, f.W - w - 6))}px,${clamp(y + dy - (dy < 0 ? h : 0), 6, Math.max(6, f.H - h - 6))}px)`; };
      if (f.p.k === "R") { put(T[0], there || !this.three ? STRING[n.s] : "", PICK[n.s], this.view === "me" ? -6 : 6, 13); continue; } // 술대가 다른 줄로 가는 동안에는 줄 이름을 감춘다
      const S = n.pos ? SPOT[n.id.replace(/_[A-G]b?\d$/, "")] : null, me = this.view === "me", base = S && S.length > 1; if ((!still && this.three) || this.mute) { T[0].hidden = T[1].hidden = true; continue; }
      put(T[0], S ? `${n.finger} ${n.fret}괘` : "", S && S.at(-1), base && n.finger === "엄지" ? (me ? 12 : -12) : base ? 0 : me ? -14 : 14, base ? (n.finger === "엄지" ? 0 : -46) : 0); put(T[1], base ? `${n.base} ${n.pos}괘` : "", base && S[0], me ? -14 : 14, 0);
    }
  }

  // 그림 한 장을 3D와 같은 자리에 놓는다. 그림을 찍을 때 카메라가 옮겨 간 만큼 더한다
  #lay(f, im) { const { v, x, y } = f.b, o = JSON.parse(im.dataset.at), a = o.map((q, i) => q - f.b.at[i]), dx = dot(a, x), dy = dot(a, y), w = v.span * f.s; im.style.width = `${w}px`; im.style.transform = `translate(${f.ox + (dx - v.span / 2) * f.s}px,${f.oy - (dy + v.span / v.asp / 2) * f.s}px)`; }
  #pictures() {
    const n = this.note; if (!n) return;
    for (const p of Object.values(this.pane)) {
      const v = VIEW[this.view][p.k], left = (this.left || "").replace(/_[A-G]b?\d$/, ""), key = v.pic + (p.k === "L" ? left : n.s); if (key === p.key) continue; p.key = key;
      const go = MOVE[Number(left[1])], at = p.k === "L" ? [v.at[0] + go[0] + reach(left), v.at[1] + go[1], v.at[2]] : [v.at[0], v.at[1], v.at[2] + DZ[n.s]];
      const im = new Image(); im.alt = ""; im.className = "pic"; im.draggable = false; im.dataset.at = JSON.stringify(at); im.src = `img/${key}.webp`;
      im.decode().then(() => { if (p.key !== key || this.three) return; const old = p.pic; p.pic = im; p.el.append(im); this.redraw(); if (old) { if (this.calm) old.remove(); else im.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140 }).finished.finally(() => old.remove()); } }, () => {});
    }
  }

  // 한 손가락으로 끌면 돌아가고, 두 손가락이나 휠로 커지고 옮겨진다(3D일 때만). 작은 창은 누르면 큰 창과 바뀐다
  #drag() {
    for (const p of Object.values(this.pane)) {
      const at = new Map(), el = p.over, small = () => getComputedStyle(p.el).getPropertyValue("--small").trim() === "1", pair = () => { const [a, b] = [...at.values()]; return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, gap: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1 }; }, inside = (e) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }; let far = 0;
      el.addEventListener("pointerdown", (e) => { if (e.target.closest("button") || at.size > 1) return; at.set(e.pointerId, inside(e)); far = 0; el.setPointerCapture(e.pointerId); });
      el.addEventListener("pointermove", (e) => {
        const q = at.get(e.pointerId); if (!q) return; const n = inside(e), dx = n[0] - q[0], dy = n[1] - q[1]; far += Math.hypot(dx, dy); if (!this.three || small() || (at.size === 1 && far < 6)) return;
        if (at.size === 2) { const a = pair(); at.set(e.pointerId, n); const b = pair(); this.#zoom(p, b.gap / a.gap, a.x, a.y, b.x - a.x, b.y - a.y); return; }
        at.set(e.pointerId, n); p.yaw = clamp(p.yaw - dx * 0.4, -170, 170); p.pitch = clamp(p.pitch + dy * 0.35, -50, 60); this.onView(""); this.redraw();
      });
      const end = (e) => { if (at.delete(e.pointerId) && far < 8 && small() && e.type === "pointerup") this.big(p.k); }; el.addEventListener("pointerup", end); el.addEventListener("pointercancel", end);
      el.addEventListener("wheel", (e) => { if (!this.three || small()) return; e.preventDefault(); this.#zoom(p, Math.exp(-e.deltaY * 0.0014), ...inside(e)); }, { passive: false });
    }
  }
}

// 모서리가 둥근 창 하나의 테두리(clip-path)
const corner = ({ x, y, W, H, round: r }) => `M${x + r} ${y}h${W - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${H - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - W}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - H}a${r} ${r} 0 0 1 ${r} ${-r}z`;

// 3D 파일을 받는다. 확장자가 .txt면 base64로 적은 파일이다
async function download(url, onProgress) {
  const r = await fetch(url); if (!r.ok) throw new Error(`${url} ${r.status}`); const text = url.endsWith(".txt"), all = text ? 6.54e6 : 4.9e6, parts = [], rd = r.body.getReader(), td = new TextDecoder(); let n = 0, t = "";
  for (;;) { const { done, value } = await rd.read(); if (done) break; n += value.length; if (text) t += td.decode(value, { stream: true }); else parts.push(value); onProgress(Math.min(0.99, n / all)); }
  if (!text) return new Blob(parts).arrayBuffer(); const s = atob(t.trim()), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b.buffer;
}
