// 거문고 운지법 배우기: 지판, 지금 배울 음, 단축키, 안내. 손은 stage.js, 소리는 voice.js, 음과 글은 notes.js, 따라 하기는 drill.js에 있다.
import { NOTES, IN, OPEN, POS, STRING, OCT, nameOf, placeOf, leftHow, rightHow } from "./notes.js";
import { Stage, VIEWS } from "./stage.js";
import { Voice } from "./voice.js";
import { Drill } from "./drill.js";
import { Song } from "./song.js";

const $ = (id) => document.getElementById(id), all = (q) => document.querySelectorAll(q), press = (el, on) => el.setAttribute("aria-pressed", String(on)), icon = (id) => `<svg aria-hidden="true"><use href="#${id}"/></svg>`;
const calm = matchMedia("(prefers-reduced-motion:reduce)").matches, KEY = "geomungo";
const store = { get: () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; } }, set(v) { try { localStorage.setItem(KEY, JSON.stringify({ ...store.get(), ...v })); } catch { /* 저장할 수 없으면 이번에만 쓴다 */ } } };
const old = store.get(), HOW = { sol: "계이름", yul: "율명", gu: "구음" };

const st = { note: IN[4][0], pos: 4, kind: "so", hide: false, how: HOW[old.how] ? old.how : "sol", doh: ["jung", "mu", "c"].includes(old.doh) ? old.doh : "jung" };
const voice = new Voice(); voice.muted = old.muted === true;
const stage = new Stage($("scene"), { calm });
/** 음의 이름. how를 주지 않으면 고른 이름 방식 */
const name = (n, how = st.how) => nameOf(n, how, st.tune || st.doh), say = (n, how) => { const q = name(n, how); return OCT[q.oct] + q.text.replace("♭", " 플랫").replace("♯", " 샤프"); };
const mark = (n, how) => { const q = name(n, how); return `<b class="${q.oct > 0 ? "hi" : q.oct < 0 ? "lo" : ""}">${q.text}</b>`; };

/* 지판: 괘 11개(2~12괘) × 대현과 유현 */
const FRETS = Array.from({ length: 11 }, (_, i) => i + 2), at = (pos, s, f) => IN[pos].find((n) => n.s === s && n.fret === f);
$("track").innerHTML = `<i class="band"></i>${FRETS.map((f, i) => `<span class="gw" style="grid-column:${i + 1}">${f}괘</span>`).join("")}<i class="st dae" style="grid-row:2"></i><i class="st yu" style="grid-row:3"></i>${["dae", "yu"].map((s, r) => FRETS.map((f, i) => (NOTES.some((n) => n.s === s && n.fret === f) ? `<button class="c" data-s="${s}" data-f="${f}" style="grid-area:${r + 2}/${i + 1}"></button>` : "")).join("")).join("")}`;
$("open").innerHTML = OPEN.map((n) => `<button data-s="${n.s}"></button>`).join("");
$("poses").innerHTML = Object.entries(POS).map(([k, v]) => `<button data-p="${k}"><b>${v.name}</b><span>${v.sub.replace(" 자리", "<i> 자리</i>")}</span><kbd>${{ 2: "Ctrl", 4: "", 7: "Shift" }[k]}${k === "4" ? "↑ ↓" : " + 숫자"}</kbd></button>`).join("");
all(".names").forEach((el) => { el.innerHTML = Object.entries(HOW).map(([k, v]) => `<button data-h="${k}">${v}</button>`).join(""); });
$("views").innerHTML = Object.entries(VIEWS).map(([k, v]) => `<button data-v="${k}" aria-pressed="${k === "me"}">${v}</button>`).join("");
const cells = [...all(".c")], opens = [...all("#open button")];
/** 칸에서 날 음. 지금 괘법에서 닿지 않으면 가장 가까운 괘법으로 옮긴다 */
const noteAt = (s, f) => at(st.pos, s, f) || [2, 4, 7].filter((p) => at(p, s, f)).sort((a, b) => Math.abs(a - st.pos) - Math.abs(b - st.pos)).map((p) => at(p, s, f))[0];

function board() {
  const list = IN[st.pos], track = $("track").style, base = st.pos, last = Math.max(...list.map((n) => n.fret)), wide = Number(getComputedStyle(document.documentElement).getPropertyValue("--show")) > 6;
  track.setProperty("--from", base - 2); track.setProperty("--a", base - 2); track.setProperty("--b", last - base + 1);
  for (const c of cells) {
    const f = Number(c.dataset.f), here = at(st.pos, c.dataset.s, f), n = here || noteAt(c.dataset.s, f), i = list.indexOf(here);
    c.classList.toggle("out", !here); c.innerHTML = `${here ? `<small>${(i + 1) % 10}</small>` : ""}${mark(n)}<span>${n.finger}</span>`; press(c, st.note === n && !st.hide);
    c.setAttribute("aria-label", `${placeOf(n)}, ${say(n)}, ${n.finger}${here ? "" : `, ${n.pos}괘법으로 옮김`}`); c.tabIndex = here || wide || (f >= base && f <= base + 5) ? 0 : -1; // 창 밖으로 밀려난 칸은 Tab으로 건너뛴다
  }
  opens.forEach((b, i) => { const n = OPEN[i]; b.innerHTML = `<small>${i + 1}</small><b>${STRING[n.s]}</b><span class="${name(n).oct < 0 ? "lo" : ""}">${name(n).text}</span>`; press(b, st.note === n && !st.hide); b.setAttribute("aria-label", `${STRING[n.s]} 개방현, ${say(n)}`); });
  all("#poses button").forEach((b) => press(b, Number(b.dataset.p) === st.pos)); all(".names button").forEach((b) => press(b, b.dataset.h === st.how));
}

/* 오선: 낮은음자리표. 맨 아랫줄(솔 G2)이 y = 0이고 한 칸이 10이다 */
function staff(n) {
  const [, L, acc, oct] = /^([A-G])(♭?)(\d)$/.exec(n.pitch), k = "CDEFGAB".indexOf(L) + Number(oct) * 7 - 18, y = -k * 5, x = 104, down = k >= 4, over = []; for (let l = 10; l <= k; l += 2) over.push(-l * 5); for (let l = -2; l >= k; l -= 2) over.push(-l * 5);
  $("staff").setAttribute("aria-label", `낮은음자리표의 ${n.pitch.replace("♭", " 플랫 ")}`);
  $("staff").innerHTML = `<g transform="translate(0 70)">${[0, 1, 2, 3, 4].map((l) => `<line x1="3" x2="147" y1="${-l * 10}" y2="${-l * 10}"/>`).join("")}${over.map((v) => `<line x1="${x - 12}" x2="${x + 12}" y1="${v}" y2="${v}"/>`).join("")}<use class="g" href="#i-bass" x="9" y="-40.5" width="27.6" height="35.9"/>${acc ? `<use class="n" href="#i-flat" x="${x - 21}" y="${y - 17.6}" width="9" height="24.6"/>` : ""}<use class="n" href="#i-head" x="${x - 6}" y="${y - 5}" width="11.8" height="10"/><line class="n" x1="${down ? x - 5 : x + 4.9}" x2="${down ? x - 5 : x + 4.9}" y1="${y}" y2="${y + (down ? 33 : -33)}"/></g>`;
}

/* 지금 배울 음 */
function card(side = "l") {
  const n = st.note, q = name(n), el = $("name"); el.className = q.text.length > 1 ? "long" : ""; el.innerHTML = `${q.oct ? `<small>${OCT[q.oct].trim()}</small>` : ""}<span>${q.text}</span>`; el.setAttribute("aria-label", say(n));
  $("alias").innerHTML = Object.keys(HOW).filter((k) => k !== st.how).map((k) => `<i>${HOW[k]}</i><b>${name(n, k).text}</b>`).join("") + `<i>음높이</i><b>${n.pitch}</b>`;
  staff(n); const how = $("how"); how.dataset.now = n.pos ? side : "r"; how.querySelector(".l").textContent = leftHow(n); how.querySelector(".r").textContent = rightHow(n, st.kind); all("#hits button").forEach((b) => press(b, b.dataset.k === st.kind));
}
const draw = (side) => { board(); card(side); stage.mute = st.hide; stage.redraw(); };

/* 치기: 소리판의 시계와 화면의 시계를 함께 써서, 술대가 줄을 놓는 순간에 소리가 난다 */
const LEAD = 0.065;
function strike(n, { kind = st.kind, lead, side = "l", quiet = false, left } = {}) {
  const slow = stage.slow > 1; lead ??= slow ? (n === st.note || !n.pos ? 0.95 : 1.55) : LEAD; if (n.pos) st.pos = n.pos; st.note = n; st.kind = kind; draw(side);
  if (!quiet) { const c = voice.wake(); if (c) voice.hit(n, kind, c.currentTime + Math.max(0.004, lead - (slow ? 0 : 0.05))); }
  stage.play(n, kind, { lead, quiet, left }); clearTimeout(hum.t); hum.t = setTimeout(() => hum(n.s), lead * 1000);
}
/** 노래: 음이 나는 순간에 지판과 글을 그 음으로 바꾼다. 손과 소리는 song.js가 때를 맞춰 따로 움직인다 */
function light(n) { st.pos = n.pos; st.note = n; st.kind = "so"; draw(); hum(n.s); }
function hum(s) { const el = document.querySelector(`.st.${s}`); if (!el || calm) return; el.classList.remove("hum"); void el.offsetWidth; el.classList.add("hum"); }

/* 누르기: 손가락을 밀면 옆 칸으로 넘어간다. 아이폰은 손을 뗄 때 비로소 소리를 허락한다 */
const fingers = new Map(), keyOf = (e) => document.elementFromPoint(e.clientX, e.clientY)?.closest(".c,#open button"), noteOf = (b) => (b.classList.contains("c") ? noteAt(b.dataset.s, Number(b.dataset.f)) : OPEN.find((n) => n.s === b.dataset.s));
const part = () => (song.shown ? song : drill), put = (n, b) => { const p = part(); if (p.on) p.answer(n, b); else { p.pause(); strike(n); } }, tap = (b) => put(noteOf(b), b); // part: 지금 열려 있는 연습
$("play").addEventListener("pointerdown", (e) => { const b = e.target.closest(".c,#open button"); if (!b || e.button > 0) return; fingers.set(e.pointerId, { b, live: voice.live }); b.hasPointerCapture?.(e.pointerId) && b.releasePointerCapture(e.pointerId); tap(b); });
$("play").addEventListener("pointermove", (e) => { const f = fingers.get(e.pointerId); if (!f || part().on) return; const b = keyOf(e); if (b && b !== f.b) { f.b = b; tap(b); } });
const lift = (e) => { const f = fingers.get(e.pointerId); if (!f) return; fingers.delete(e.pointerId); if (!f.live && !voice.live && !voice.muted && e.type === "pointerup") { voice.wake(); voice.hit(st.note, st.kind); } }; addEventListener("pointerup", lift); addEventListener("pointercancel", lift); $("play").addEventListener("contextmenu", (e) => e.preventDefault());

document.addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return; const d = b.dataset; if (e.detail) b.blur(); // 마우스로 누른 단추에 초점이 남으면 Space가 그 단추를 또 누른다
  if (b.matches(".c,#open button")) { if (e.detail === 0) tap(b); } // 키보드로 눌렀을 때만. 손가락은 위에서 다룬다
  else if (d.v) stage.look(d.v);
  else if (d.p) move(Number(d.p));
  else if (d.k) { if (!drill.on) strike(st.note, { kind: d.k, side: "r" }); }
  else if (d.h) { st.how = d.h; store.set({ how: d.h }); draw(); drill.names(); song.names(); }
  else if (d.m) { store.set({ mode: d.m }); if (d.m === "3d") open3D(true); else { stage.close(); mode("pic"); } }
  else if (b.id === "slow") { const on = stage.slow === 1; stage.slow = on ? 3 : 1; press(b, on); if (on && !drill.on) strike(st.note); }
  else if (b.id === "sound") { voice.muted = !voice.muted; if (voice.muted) voice.hush(); store.set({ muted: voice.muted }); mute(); }
  else if (b.id === "help") { song.pause(); $("guide").showModal(); } else if (b.id === "chart") { song.pause(); openChart(); }
  else if (b.classList.contains("shut")) b.closest("dialog").close();
});
for (const d of all("dialog")) d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
/** 왼손을 다른 괘법으로 옮긴다. 기준 손가락으로 짚는 첫 음을 친다 */
function move(p) { const same = st.note.pos ? at(p, st.note.s, p) : at(p, "yu", p); drill.pause(); strike(p === st.pos && st.note.pos ? st.note : same, { quiet: drill.on }); }
function mute() { press($("sound"), !voice.muted); $("sound").querySelector("use").setAttribute("href", voice.muted ? "#i-mute" : "#i-sound"); $("sound").querySelector("span").textContent = voice.muted ? "소리 꺼짐" : "소리 켜짐"; }
$("doh").value = st.doh; $("doh").addEventListener("change", (e) => { st.doh = e.target.value; store.set({ doh: st.doh }); draw(); drill.names(); });
$("glass").addEventListener("change", (e) => { stage.three?.glass(e.target.checked); stage.redraw(); }); $("golmu").addEventListener("change", (e) => { stage.three?.golmu(e.target.checked); stage.redraw(); });

$("lic").addEventListener("toggle", async (e) => { const el = e.currentTarget, box = el.querySelector("pre"); if (el.open && !box.textContent) { try { box.textContent = await (await fetch("LICENSES.txt")).text(); } catch { box.textContent = "LICENSES.txt 파일을 읽지 못했어요."; } } });

/* 단축키: 숫자는 자리(code)로 읽는다. Shift나 맥의 Option과 함께 누르면 다른 글자가 들어오기 때문이다 */
addEventListener("keydown", (e) => {
  if (document.querySelector("dialog[open]") || e.isComposing || e.metaKey || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return; if (e.key === "Alt") { e.preventDefault(); return; }
  const m = /^(?:Digit|Numpad)(\d)$/.exec(e.code), go = (n) => put(n, cellOf(n));
  if (m) { e.preventDefault(); if (e.repeat) return; const i = (Number(m[1]) + 9) % 10, n = e.altKey ? OPEN[i] : IN[e.ctrlKey ? 2 : e.shiftKey ? 7 : st.pos][i]; if (n) go(n); return; }
  if (e.ctrlKey || e.altKey || e.shiftKey) return;
  if (e.key === "Escape" && drill.shown) { drill.quit(); return; }
  if (e.target.closest?.("button,a,summary") && (e.key === "Enter" || e.code === "Space")) return;
  if (song.shown) { if (song.key(e)) e.preventDefault(); return; }
  if (e.code === "Space") { e.preventDefault(); if (!e.repeat && !drill.on) strike(st.note, { side: "r" }); }
  else if (e.code === "KeyV") { if (!e.repeat && !drill.on) strike(st.note, { kind: "tteul", side: "r" }); }
  else if (e.key === "ArrowUp" || e.key === "ArrowDown") { e.preventDefault(); if (drill.on) return; const P = [2, 4, 7], i = P.indexOf(st.pos) + (e.key === "ArrowUp" ? 1 : -1); if (P[i]) move(P[i]); }
  else if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); if (drill.on) return; const L = IN[st.pos], i = L.indexOf(st.note), n = i < 0 ? L[0] : L[i + (e.key === "ArrowRight" ? 1 : -1)]; if (n) strike(n); }
});
addEventListener("keyup", (e) => { if (e.key === "Alt") e.preventDefault(); });
document.addEventListener("visibilitychange", () => { if (document.hidden) { part().pause(); voice.hush(); } });

/* 따라 하기 */
const cellOf = (n) => (n.pos ? cells.find((c) => c.dataset.s === n.s && Number(c.dataset.f) === n.fret) : opens.find((b) => b.dataset.s === n.s));
const tools = { $, st, name, mark, say, strike, light, draw, voice, stage, cellOf, icon, store }, song = tools.song = new Song(tools), drill = new Drill(tools);

/* 전체 운지표: 처음 열 때 불러온다 */
let chart = null; async function openChart() { $("table").showModal(); chart ??= (await import("./chart.js")).draw($("chartbox"), $("picked"), { voice, show(n) { $("table").close(); part().quit(); strike(n); } }); }

/* 무대 */
stage.onView = (v) => all("#views button").forEach((b) => press(b, b.dataset.v === v));
const mode = (m) => all("#mode button").forEach((b) => press(b, b.dataset.m === m));
let opening = false; const tell = (t, sec) => { $("load").hidden = !t; $("load").querySelector("span").textContent = t; $("load").querySelector("progress").hidden = true; setTimeout(() => { if (!opening) $("load").hidden = true; }, sec * 1000); };
async function open3D(force = false) {
  if (stage.three || opening) return; opening = true; const bar = $("load").querySelector("progress"); $("load").hidden = false; $("load").querySelector("span").textContent = "3D 손을 불러오는 중이에요"; bar.hidden = false; bar.value = 0;
  try {
    const three = await stage.open(document.documentElement.dataset.model, (v) => { bar.value = v; }); opening = false; $("load").hidden = true; mode("3d"); if ($("glass").checked) three.glass(true); if (!$("golmu").checked) three.golmu(false); await new Promise((ok) => setTimeout(ok, 700)); if (!stage.three) return;
    let ms = stage.speed(); if (ms > 45) { three.lighten(); stage.redraw(); await new Promise((ok) => setTimeout(ok, 60)); ms = stage.speed(); } document.documentElement.dataset.ms = Math.round(ms); if (ms > 200 && !force) { stage.close(); mode("pic"); tell("이 기기에서는 3D가 느려서 그림으로 보여 드려요", 6); }
  } catch (err) { console.warn(err); opening = false; mode("pic"); tell("이 기기에서는 3D 대신 그림으로 보여 드려요", 5); }
}

mute(); mode("pic"); draw(); stage.play(st.note, "so", { quiet: true, jump: true }); document.documentElement.dataset.ready = "1"; addEventListener("resize", () => board());
function begin() { voice.warm([...IN[4], ...OPEN, ...IN[2], ...IN[7]].map((n) => [n, "so"]).concat(IN[4].map((n) => [n, "tteul"]))); if (old.mode !== "pic" && !navigator.connection?.saveData) open3D(old.mode === "3d" || new URLSearchParams(location.search).has("3d")); } // 데이터를 아끼는 중이면 3D를 스스로 받지 않는다. 안내 창에서 켤 수 있다
const later = () => ("requestIdleCallback" in window ? requestIdleCallback(begin, { timeout: 1500 }) : setTimeout(begin, 300)); if (document.readyState === "complete") later(); else addEventListener("load", later, { once: true });
