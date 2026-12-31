// 박자(js/beat.js)와 소리(js/voice.js)를 화면 없이 돌려, 다섯 곡의 소리가 박에 정확히 맡겨지고 두 손이 먼저 움직이는지 본다.
// 실행: node tests/play.mjs (저장소의 맨 위 폴더에서, Node 22 이상). 설치할 것은 없다. 소리를 듣거나 화면을 보는 검사는 아니다
import assert from "node:assert/strict";
import { Beat } from "../js/beat.js";
import { Voice } from "../js/voice.js";
import { SONGS, SONG_SETUP } from "../js/songs.js";
import { GUIDE, SPEEDS, hardSpots, leadOf, playPlan, readSong, secondsPerBeat, strokeAt } from "../js/score.js";

/* 흉내 시계: 시간을 손으로 흘린다. busy(몇째)는 화면을 그리느라 타이머가 늦는 때(ms) */
let T = 0, ids = 0, jobs = [], busy = () => 0, turns = 0;
Object.defineProperty(performance, "now", { value: () => T, configurable: true });
const add = (f, ms, every = 0) => (jobs.push({ id: ++ids, at: T + ms, f, every }), ids), del = (id) => { jobs = jobs.filter((j) => j.id !== id); };
globalThis.setTimeout = add; globalThis.setInterval = (f, ms) => add(f, ms, ms); globalThis.clearTimeout = globalThis.clearInterval = del;
function flow(ms) { const end = T + ms; for (;;) { const j = jobs.sort((a, b) => a.at - b.at)[0]; if (!j || j.at > end) break; T = Math.max(T, j.at) + busy(turns++); if (j.every) j.at = T + j.every; else del(j.id); j.f(); } T = Math.max(T, end); }

/* 흉내 소리판: 맡긴 때와 크기만 적는다 */
let log = [], stuck = false, frozen = 0, dead = false;
class Context {
  state = "suspended"; sampleRate = 8000; destination = {}; outputLatency = 0.03; t0 = 0;
  get currentTime() { return stuck ? frozen : this.state === "running" ? (T - this.t0) / 1000 : 0; }
  resume() { if (!dead && this.state !== "running") { this.state = "running"; this.t0 = T; } return Promise.resolve(); }
  #node(x = {}) { return { connect: (d) => d, disconnect() {}, ...x }; }
  createGain() { const g = { value: 1, fades: [], setTargetAtTime: (v, t) => g.fades.push(t), cancelScheduledValues() {}, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }; return this.#node({ gain: g }); }
  createDynamicsCompressor() { return this.#node({ threshold: {}, ratio: {}, attack: {}, release: {} }); } createConvolver() { return this.#node(); }
  createBuffer(c, n) { const d = Array.from({ length: c }, () => new Float32Array(n)); return { getChannelData: (i) => d[i] }; }
  #source(kind) { const s = this.#node({ kind, frequency: {}, stops: [], connect: (g) => { s.out = g; return g; }, start: (t) => { s.t = t; s.booked = this.currentTime; log.push(s); }, stop: (t) => s.stops.push(t) }); return s; }
  createBufferSource() { return this.#source("hit"); } createOscillator() { return this.#source("click"); }
}
globalThis.window = { AudioContext: Context };

const songs = SONGS.map((s) => ({ ...s, read: readSong(s, SONG_SETUP[s.id]) })), voice = new Voice(), stage = { three: true, calm: false, plays: [], play(n, kind, o) { this.plays.push({ n, kind, at: T / 1000, ...o }); } }, beat = new Beat(voice, stage); let groups = 0, count = 0;
const group = (title, run) => { log = []; stage.plays = []; busy = () => 0; try { run(); beat.stop(); groups++; } catch (e) { console.error("맞지 않습니다: " + title + "\n  " + e.message); process.exit(1); } };
/** 계획을 돌려 음이 난 순간, 예비 박, 끝을 적는다 */
function play(plan, sec, count = 0, level = 1, ms = 1e9) {
  const got = { notes: [], counts: [], lits: [], end: false, stuck: false }; log = []; stage.plays = [];
  beat.start(plan, { beat: sec, count, level, onNote: (q, n) => got.notes.push([q, n, T / 1000]), onCount: (n) => got.counts.push(n), onLit: (n) => got.lits.push(n), onEnd: () => (got.end = true), onStuck: () => (got.stuck = true) });
  for (let t = 0; t < ms && beat.on; t += 50) flow(50); return { ...got, hits: log.filter((s) => s.kind === "hit"), clicks: log.filter((s) => s.kind === "click") };
}
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;

group("노래: 모든 음이 박에 정확히 맡겨지고, 화면이 바빠도 밀리지 않는다", () => {
  for (const s of songs) for (const v of SPEEDS) for (const [how, f] of [["한가함", () => 0], ["바쁨", (k) => [20, 90, 140, 30, 160][k % 5]]]) {
    busy = f; const sec = secondsPerBeat(s.bpm, v), plan = playPlan(s.read), r = play(plan, sec, s.beats, GUIDE), where = `${s.title} ${v * 100}% ${how}`; assert.ok(r.end, where + ": 끝나지 않음"); assert.equal(r.hits.length, plan.list.length, where + ": 음의 수");
    const t0 = r.hits[0].t; r.hits.forEach((h, k) => { assert.ok(near(h.t, t0 + plan.list[k].at * sec), `${where}: ${k + 1}째 음이 박에서 어긋남`); assert.ok(h.t > h.booked, `${where}: ${k + 1}째 음을 늦게 맡김`); assert.equal(h.out.gain.value, GUIDE); count++; });
    assert.equal(r.clicks.length, s.beats); r.clicks.forEach((c, k) => assert.ok(near(c.t, t0 - (s.beats - k) * sec), where + ": 딱 소리")); assert.deepEqual(r.counts, [...Array(s.beats).keys()].map((k) => k + 1).concat(0), where + ": 예비 박의 수");
    assert.deepEqual(r.notes.map(([q]) => q.index), plan.list.map((q) => q.index), where + ": 알리는 차례"); assert.equal(r.notes.at(-1)[1], null);
  }
});

group("두 손: 술대가 소리가 귀에 닿는 때에 줄을 놓고, 왼손은 그 전에 닿는다", () => {
  const c = voice.wake();
  for (const s of songs) for (const v of SPEEDS) {
    const sec = secondsPerBeat(s.bpm, v), plan = playPlan(s.read), r = play(plan, sec), where = `${s.title} ${v * 100}%`; assert.equal(stage.plays.length, plan.list.length, where);
    stage.plays.forEach((p, k) => {
      const q = strokeAt(plan, k), heard = c.t0 / 1000 + r.hits[k].t + c.outputLatency; assert.equal(p.n, q.note); assert.ok(near(p.at + p.lead, heard), `${where}: ${k + 1}째 음의 손이 소리와 어긋남`);
      assert.ok(p.hand < p.lead, `${where}: ${k + 1}째 음에서 왼손이 늦음`); assert.ok(p.lead <= leadOf(q.gap === null ? null : q.gap * sec) + 1e-9); assert.ok(r.notes[k][2] >= heard - 1e-6 && r.notes[k][2] < heard + 0.026, `${where}: ${k + 1}째 음의 글이 어긋남`);
    });
  }
});

group("앞 음: 같은 줄이면 다음 음 0.012초 앞에서, 짚은 다른 줄이면 0.05초 앞에서 멎는다(앱의 규칙 그대로)", () => {
  const s = songs.find((q) => q.id === "ode"), r = play(playPlan(s.read), secondsPerBeat(s.bpm, 1)), l = r.notes.map(([q]) => q.note);
  r.hits.forEach((h, k) => { if (k === l.length - 1) assert.equal(h.stops.length, 0); else assert.ok(near(h.out.gain.fades[0], r.hits[k + 1].t - (l[k].s === l[k + 1].s ? 0.012 : 0.05)), `${k + 1}째 음`); });
});

group("되풀이: 줄 되풀이와 어려운 곳이 스무 바퀴를 돌아도 박이 같다", () => {
  const s = songs.find((q) => q.id === "arirang"), sec = secondsPerBeat(s.bpm, 1), line = playPlan(s.read, { index: 9, loop: true }), [spot] = hardSpots(s.read), two = playPlan(s.read, { spot }); busy = (k) => (k % 7 ? 5 : 90);
  for (const plan of [line, two]) { const r = play(plan, sec, 0, 1, plan.beats * sec * 20000); assert.ok(beat.on && !r.end); assert.ok(r.hits.length >= plan.list.length * 19); r.hits.forEach((h, k) => assert.ok(near(h.t, r.hits[0].t + strokeAt(plan, k).at * sec, 1e-5))); beat.stop(); }
});

group("긴 음: 지나간 박을 하나씩 알린다", () => { const s = songs[0], r = play(playPlan(s.read, { index: 23 }), 0.6); assert.deepEqual(r.lits, [1, 1, 2, 3, 4]); });

group("화면이 0.6초 멎었다 풀려도 그 뒤의 음은 제 박에 난다", () => {
  const s = songs[1], sec = secondsPerBeat(s.bpm, 1), plan = playPlan(s.read); let k = 0; busy = () => (++k === 200 ? 600 : 0); const r = play(plan, sec); assert.ok(r.end); assert.ok(r.hits.length >= plan.list.length - 2, "건너뛴 음이 둘보다 많음");
  const t0 = r.hits[0].t, grid = plan.list.map((q) => t0 + q.at * sec), off = r.hits.filter((h) => !grid.some((g) => near(h.t, g, 1e-6))); assert.ok(off.length <= 1 && off.every((h) => grid.some((g) => h.t - g > 0 && h.t - g < 0.11)));
});

group("멈춤: 미리 맡긴 소리까지 0.25초 안에 멎고, 더 맡기지 않는다", () => {
  const s = songs[1], plan = playPlan(s.read), sec = secondsPerBeat(s.bpm, 1);
  for (let ms = 100; ms < 3000; ms += 85) { play(plan, sec, 0, 1, ms); const n = log.length, now = voice.time; beat.stop(); flow(2000); assert.equal(log.length, n); for (const h of log) assert.ok(h.stops.at(-1) <= now + 0.5 + 1e-9 && (h.t < now - 1 || h.stops.length), "멎지 않은 소리"); }
});

group("소리를 끄면 소리 없이, 켜면 다시 소리와 함께 이어진다", () => { const s = songs[0], plan = playPlan(s.read); voice.muted = true; const r = play(plan, 0.6); assert.equal(r.hits.length, 0); assert.ok(r.end && r.notes.length === 25); voice.muted = false; });

group("소리판이 도중에 멎으면 1초 뒤에 알리고 멈춘다", () => { const s = songs[0]; play(playPlan(s.read), 0.6, 0, 1, 2000); frozen = voice.time; stuck = true; let told = false; const r = play(playPlan(s.read), 0.6, 0, 1, 3000); told = r.stuck; stuck = false; assert.ok(told && !beat.on); });

group("소리판을 열 수 없으면 화면의 시계로 끝까지 간다", () => {
  dead = true; const quiet = new Beat(new Voice(), stage), s = songs[0], got = []; let end = false; log = []; quiet.start(playPlan(s.read), { beat: 0.6, onNote: (q) => got.push([q.index, T]), onCount() {}, onLit() {}, onEnd: () => (end = true), onStuck: () => assert.fail("멎음") });
  flow(22000); dead = false; assert.ok(end && got.length === 25 && log.length === 0); got.forEach(([, t], k) => assert.ok(Math.abs((t - got[0][1]) / 1000 - s.read.notes[k].beat * 0.6) < 0.03));
});

console.log(`모두 맞습니다: 노래 ${songs.length}곡 × 빠르기 ${SPEEDS.length}가지 × 화면 두 가지, ${count}음, 검사 ${groups}묶음`);
