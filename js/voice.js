// 거문고 연습음. 녹음이 아니라 계산으로 만든 소리다.
// 줄의 떨림을 부분음마다 따로 셈한다. 부분음의 처음 크기는 술대가 줄을 뜯는 자리와 울림통이 정하고, 줄어드는 빠르기는 높을수록 빠르다.
//  - 줄어드는 빠르기: 괘상청을 소점으로 친 소리를 잰 값(기음 12, 둘째 17, 셋째 26, 넷째 52dB/초)에 맞춤. 두세전·성굉모, 「거문고의 음향특성에 관하여」(1987)
//  - 울림통: 490~505Hz의 강한 첫 울림, 용구 공진 420Hz, 바닥에 앉을 때 커지는 125~250Hz. 윤종욱, 「거문고의 구조적 특징과 개방현이 주는 음향적 특성의 분석」(2018)
//  - 줄마다의 음색(괘상청은 부드럽고 탁하게, 괘하청은 날카롭고 맑게, 문현은 세게): 국립국악원 『창작을 위한 국악기 이해와 활용』 3장
export const RATE = 32000;
const LEN = { 1: 780, 2: 683.5, 3: 615, 4: 556.5, 5: 502.8, 6: 454.5, 7: 413.7, 8: 374.8, 9: 339.1, 10: 305.7, 11: 276, 12: 248.4, 13: 224.1, 14: 200.6, 15: 176.3, 16: 155 }; // 괘에서 현침까지(mm)
// len 개방현의 길이, a와 b 1초에 줄어드는 정도(아래 decay), lp 술대가 내는 높은 소리의 끝(Hz), stiff 줄의 뻣뻣함, tok 대모를 때리는 소리, tick 줄을 긁는 소리, gain 크기, bend 처음에 높은 정도(센트)
const LINE = {
  mun: { len: 1176, a: 8.5, b: 1.6e-4, lp: 3700, stiff: 2.2e-5, tok: 1.5, tick: 1.25, gain: 1.12, bend: 15 },
  yu: { len: 0, a: 12, b: 1.4e-4, lp: 4400, stiff: 1.2e-5, tok: 0.8, tick: 0.9, gain: 1, bend: 7 },
  dae: { len: 0, a: 11, b: 1.9e-4, lp: 3400, stiff: 3.4e-5, tok: 1, tick: 0.8, gain: 1.06, bend: 8 },
  sang: { len: 780, a: 9.5, b: 2.4e-4, lp: 1800, stiff: 1.6e-5, tok: 0.6, tick: 0.4, gain: 0.88, bend: 8 },
  ha: { len: 1100, a: 8.5, b: 1e-4, lp: 5600, stiff: 1e-5, tok: 1.1, tick: 1.3, gain: 1.04, bend: 13 },
  mu: { len: 1207, a: 8, b: 2.1e-4, lp: 2100, stiff: 2.4e-5, tok: 0.7, tick: 0.5, gain: 1.04, bend: 10 },
};
const decay = (p, f) => p.a + (p.b * f * f) / (1 + f / 700); // 낮은 배음에서는 f²으로, 높은 배음에서는 f에 비례해 빨라진다(dB/초)
const SYMPATHY = { mun: 77.78, sang: 116.54, ha: 116.54, mu: 58.27 }; // 치지 않아도 따라 울리는 개방현
const MODES = [[128, 0.9, 0.05], [186, 1, 0.055], [243, 0.8, 0.05], [331, 0.62, 0.042], [420, 0.85, 0.05], [497, 1, 0.045], [655, 0.5, 0.03], [905, 0.4, 0.022], [1240, 0.3, 0.015], [1780, 0.2, 0.009]]; // 울림통: 높이, 크기, 줄어드는 때
const PEAKS = [[186, 40, 3.5], [243, 45, 3], [420, 38, 5], [497, 36, 7], [655, 60, 3], [830, 90, 2], [1100, 160, 2]];
/** 울림통이 그 높이를 얼마나 크게 내는가 */
export function body(f) {
  let db = -7 * Math.log2(1 + (112 / f) ** 2.2) - 4 * Math.log2(1 + (f / 2400) ** 2) + 2.5 * Math.exp(-(((f - 185) / 80) ** 2));
  for (const [c, w, g] of PEAKS) db += g / (1 + ((f - c) / w) ** 2);
  return 10 ** (db / 20);
}
const SIZE = 4096, SIN = new Float32Array(SIZE + 1); for (let i = 0; i <= SIZE; i++) SIN[i] = Math.sin((2 * Math.PI * i) / SIZE);
const rand = (seed) => { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

/** 한 음을 계산한다. n: notes.js의 음, kind: so 소점, tteul 뜰 */
export function render(n, kind = "so", rate = RATE) {
  const p = LINE[n.s], up = kind === "tteul", f0 = n.freq, len = p.len || LEN[n.fret], beta = (up ? 72 : 85) / len, // 거슬러 뜯을 때는 현침에 조금 더 가깝다
    R = rand(n.midi * 97 + (up ? 5 : 0) + n.s.charCodeAt(0)), lp = p.lp * (up ? 1.7 : 1), parts = [];
  const add = (f, amp, d, ph, rise = 0) => { if (Math.abs(amp) > 2e-5 && f < 7000) parts.push([f, amp, d, ph, rise]); };
  for (let k = 1; k < 120; k++) {
    const f = f0 * k * Math.sqrt(1 + p.stiff * k * k); if (f > 6800) break;
    const comb = Math.sin(Math.PI * k * beta), a = ((Math.sign(comb) || 1) * Math.sqrt(comb * comb + 0.02)) / k / (1 + (f / lp) ** 2.2), amp = a * body(f), d = decay(p, f) + (n.pos ? 1.5 : 0), ph = 0.25 + 0.16 * Math.sin(k * 2.4) + f / 9000;
    add(f, amp * 0.8, d * 1.22, ph); add(f * (1 + 0.00022 * (R() - 0.3)) + 0.12, amp * 0.26, d * 0.72, ph + 0.05); // 위아래로 떠는 것과 옆으로 떠는 것은 줄어드는 빠르기가 달라 끝이 길게 남는다
    for (const s in SYMPATHY) { if (s === n.s) continue; const m = Math.round(f / SYMPATHY[s]), g = m && Math.abs(f - m * SYMPATHY[s]); if (m && m < 13 && g < 2.2) add(m * SYMPATHY[s], Math.abs(amp) * 0.05 * (1 - g / 2.2), decay(LINE[s], f), R(), 0.18); }
  }
  const secs = Math.min(5.2, 62 / (p.a + 1.5)), N = Math.ceil(secs * rate), y = new Float32Array(N), warp = new Float32Array(N), bend = (2 ** (p.bend / 1200) - 1) * 0.085, soft = up ? 0.0011 : 0.0019;
  for (let i = 0; i < N; i++) { const t = i / rate; warp[i] = t + bend * (1 - Math.exp(-t / 0.085)); } // 세게 당겼던 줄은 처음에 조금 높다가 제 높이로 내려온다
  for (const [f, amp, d, ph, rise] of parts) {
    const end = Math.min(N, Math.ceil(((20 * Math.log10(Math.abs(amp) / 1.6e-5)) / d) * rate)), fall = 10 ** (-d / 20 / rate), step = f * SIZE, off = (ph - Math.floor(ph)) * SIZE; let g = amp;
    for (let i = 0; i < end; i++) { const x = warp[i] * step + off, j = x | 0, u = x - j, m = j & (SIZE - 1); y[i] += (SIN[m] + (SIN[m + 1] - SIN[m]) * u) * (rise ? g * (1 - Math.exp(-i / rate / rise)) : g); g *= fall; }
  }
  for (let i = 0, e = Math.ceil(soft * 4 * rate); i < e; i++) { const u = i / e; y[i] *= u * u * (3 - 2 * u); }
  let top = 0; for (let i = 0; i < N; i++) top = Math.max(top, Math.abs(y[i]));
  // 술대가 줄을 긁고 대모에 내려앉는 소리
  const land = up ? 0 : n.s === "mun" ? 0.010 : 0.014, tok = top * p.tok * (up ? 0.1 : 0.2), tick = top * p.tick * (up ? 0.3 : 0.17); let l1 = 0, l2 = 0, h = 0;
  for (let i = 0, e = Math.ceil(0.02 * rate); i < e && i < N; i++) { const t = i / rate, w = R() * 2 - 1; l1 += 0.42 * (w - l1); l2 += 0.42 * (l1 - l2); h += 0.16 * (l2 - h); y[i] += (l2 - h) * tick * Math.exp(-t / 0.0032) * Math.min(1, t / 0.0004); }
  for (const [f, a, d] of MODES) { const o = Math.ceil(land * rate), g = tok * a * (0.75 + 0.5 * R()) * 0.36, e = Math.min(N - o, Math.ceil(d * 7 * rate)), w = (2 * Math.PI * f * (0.985 + 0.03 * R())) / rate; for (let i = 0; i < e; i++) y[o + i] += g * Math.sin(w * i) * Math.exp(-i / rate / d) * Math.min(1, i / (0.0009 * rate)); }
  const k = (0.34 * p.gain * (up ? 0.9 : 1)) / loud(y, rate), tail = Math.ceil(0.25 * rate); for (let i = 0; i < N; i++) y[i] *= k * Math.min(1, (N - i) / tail);
  return y;
}
/** 귀에 들리는 크기(A 가중에 가까운 거름 뒤, 처음 0.5초). 음마다 크기를 맞추는 데 쓴다 */
export function loud(y, rate) {
  let a = 0, b = 0, c = 0, px = 0, s = 0; const n = Math.min(y.length, Math.ceil(rate * 0.5)), hp = Math.exp((-2 * Math.PI * 230) / rate), lp = 1 - Math.exp((-2 * Math.PI * 5200) / rate);
  for (let i = 0; i < n; i++) { a = hp * (a + y[i] - px); px = y[i]; c += lp * (a - c); b = y[i] * 0.16 + c; s += b * b; } return Math.sqrt(s / n) * 6;
}

const idOf = (n, kind) => n.id.replace(/^p\d/, "") + kind; // 같은 자리의 음은 괘법이 달라도 소리가 같다

export class Voice {
  muted = false; #c = null; #out = null; #wave = new Map(); #bank = new Map(); #on = new Map(); #all = new Set(); // #on: 줄마다 지금 울리는 소리, #all: 아직 끝나지 않은 소리 모두(미리 맡긴 것까지)
  get live() { return this.#c?.state === "running"; }
  /** 소리판을 연다. 누른 때에만 불러야 한다 */
  wake() {
    if (!this.#c) {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; const c = this.#c = new C({ latencyHint: "interactive" }), k = c.createDynamicsCompressor(), wet = c.createGain(), room = c.createConvolver();
      k.threshold.value = -9; k.ratio.value = 5; k.attack.value = 0.002; k.release.value = 0.12; this.#out = c.createGain(); this.#out.gain.value = 0.95; wet.gain.value = 0.2; room.buffer = hall(c);
      this.#out.connect(k); this.#out.connect(room).connect(wet).connect(k); k.connect(c.destination);
    }
    if (this.#c.state !== "running") this.#c.resume().catch(() => {}); return this.#c;
  }
  /** 미리 계산해 둔다. list: [음, 치기]의 목록. 따로 도는 일꾼이 맡고, 일꾼을 쓸 수 없으면 화면이 한가할 때 하나씩 계산한다 */
  warm(list) {
    const todo = new Map(list.map(([n, kind]) => [idOf(n, kind), [idOf(n, kind), { id: n.id, s: n.s, fret: n.fret, pos: n.pos, midi: n.midi, freq: n.freq }, kind]])), done = (id) => this.#wave.has(id) || this.#bank.has(id);
    const idle = (f) => ("requestIdleCallback" in window ? requestIdleCallback(f, { timeout: 2500 }) : setTimeout(f, 80)), here = () => { const job = [...todo.values()].find(([id]) => !done(id)); if (!job) return; this.#wave.set(job[0], render(job[1], job[2])); idle(here); };
    try { const w = new Worker(new URL("./voice-worker.js", import.meta.url), { type: "module" }); let left = todo.size; w.onmessage = ({ data }) => { if (!done(data.id)) this.#wave.set(data.id, data.y); if (!--left) w.terminate(); }; w.onerror = (e) => { e.preventDefault?.(); w.terminate(); idle(here); }; w.postMessage([...todo.values()]); } catch { idle(here); }
  }
  #sound(n, kind) { const id = idOf(n, kind); let b = this.#bank.get(id); if (!b) { const y = this.#wave.get(id) || render(n, kind); b = this.#c.createBuffer(1, y.length, RATE); b.getChannelData(0).set(y); this.#bank.set(id, b); this.#wave.delete(id); } return b; }
  /** 소리판의 지금 시각(초) */
  get time() { return this.#c?.currentTime ?? 0; }
  /** 맡긴 소리가 귀에 닿기까지 늦는 때(초). 기기가 알려 주지 않으면 앱이 쓰던 0.05초 */
  get late() { return Math.min(0.25, this.#c?.outputLatency || 0.05); }
  /** 노래에 쓸 음을 소리판에 올려 둔다. 재생하는 동안 계산하느라 멈칫하지 않게 한다 */
  ready(list) { if (this.#c) for (const n of list) this.#sound(n, "so"); }
  /** 예비 박의 딱 소리. at: 소리판의 시각(초), first: 첫 박이면 조금 높게 */
  click(at, first) {
    if (this.muted || !this.#c) return; const c = this.#c, s = c.createOscillator(), g = c.createGain(), t = Math.max(at, c.currentTime + 0.004), v = { s, g };
    s.type = "triangle"; s.frequency.value = first ? 1800 : 1300; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.3, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.07); s.connect(g).connect(this.#out); s.start(t); s.stop(t + 0.08); this.#all.add(v); s.onended = () => { g.disconnect(); this.#all.delete(v); };
  }
  /** 한 번 친다. at: 소리판의 시각(초). 없으면 바로. level: 크기(1이 보통) */
  hit(n, kind = "so", at = 0, level = 1) {
    if (this.muted) return; const c = this.wake(); if (!c) return; const t = Math.max(at, c.currentTime + 0.004), s = c.createBufferSource(), g = c.createGain(); s.buffer = this.#sound(n, kind); g.gain.value = level; s.connect(g).connect(this.#out);
    for (const [k, v] of this.#on) { const same = k === n.s; if (same || (n.pos && (k === "yu" || k === "dae"))) { const w = Math.max(c.currentTime, t - (same ? 0.012 : 0.05)); v.g.gain.setTargetAtTime(0, w, same ? 0.008 : 0.07); v.s.stop(w + 0.5); this.#on.delete(k); } } // 같은 줄은 다시 닿는 순간 멎고, 짚었던 줄은 손을 떼면 멎는다
    const v = { s, g }; s.start(t); this.#on.set(n.s, v); this.#all.add(v); s.onended = () => { g.disconnect(); this.#all.delete(v); if (this.#on.get(n.s) === v) this.#on.delete(n.s); };
  }
  /** 모두 멈춘다 */
  hush() { if (!this.#c) return; const t = this.#c.currentTime; for (const v of this.#all) { v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, 0.03); v.s.stop(t + 0.25); } this.#on.clear(); this.#all.clear(); }
}
/** 작은 방의 울림 */
function hall(c) {
  const n = Math.ceil(c.sampleRate * 0.9), b = c.createBuffer(2, n, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch), R = rand(11 + ch * 7); let l = 0, e = 0; for (let i = 0; i < n; i++) { const t = i / c.sampleRate, k = 0.5 * Math.exp(-t * 4) + 0.1; l += k * (R() * 2 - 1 - l); d[i] = t < 0.006 ? 0 : l * Math.exp(-t * 7.2); e += d[i] * d[i]; } e = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) d[i] *= e; } return b;
}
