// 노래: 듣기, 한 음씩, 어려운 곳, 따라 타기. 따라 하기 창(#drill)의 자리를 함께 쓴다.
// 박과 소리와 두 손은 beat.js가 맡고, 여기서는 고르기, 글, 계이름 칸, 지판의 표시를 맡는다
import { ida, placeOf, STRING } from "./notes.js";
import { SONGS, SONG_SETUP } from "./songs.js";
import { GUIDE, SPEEDS, callOf, countIn, finished, hardSpots, pairKey, playPlan, preview, readSong, secondsPerBeat, spotText } from "./score.js";
import { Beat } from "./beat.js";

const LISTEN = 0, ONE = 1, SPOT = 2, ALONG = 3, STEPS = ["듣기", "한 음씩", "어려운 곳", "따라 타기"], DOH = { jung: "중(A♭)을", hwang: "황(E♭)을" };
const HINT = [4500, 9000]; // 한 음씩에서 자리를 글로 알려 주는 때, 칸을 깜박이는 때(ms). 따라 하기와 같다

export class Song {
  shown = false; on = false; // on: 한 음씩에서 답을 기다리는 중
  #songs = []; #song = null; #step = LISTEN; #i = 0; #spots = []; #spot = 0; #speed = [0.7, 1, 0.5, 0.5]; #loop = false;
  #state = "ready"; #beat; #lit = 0; #seq = 0; #t = []; #ok = []; #clean = true; #text = () => ""; #drawn = ""; #html = ""; #slow = 1; #lock = null;

  constructor(x) {
    this.x = x; const { $ } = x; this.#beat = new Beat(x.voice, x.stage);
    for (const s of SONGS) try { this.#songs.push({ ...s, ...SONG_SETUP[s.id], read: readSong(s, SONG_SETUP[s.id]) }); } catch (e) { console.error(e.message); } // 읽을 수 없는 곡은 목록에서 뺀다
    $("steps").innerHTML = STEPS.map((t, k) => `<button data-step="${k}">${t}</button>`).join("");
    $("steps").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b && this.shown) this.#go(Number(b.dataset.step)); });
    $("strip").addEventListener("click", (e) => { const b = e.target.closest("[data-spot]"); if (!b) return; const again = this.#beat.on; this.#spot = Number(b.dataset.spot); this.#go(SPOT); if (again) this.#play(); });
    $("acts").addEventListener("click", (e) => { const g = e.target.closest("button")?.dataset.g; if (g) this.#press(g); });
    $("prev").addEventListener("click", () => this.#line(-1)); $("next").addEventListener("click", () => this.#line(1));
    $("course").addEventListener("click", () => { if (this.shown) this.#ready(); }); $("quit").addEventListener("click", () => this.quit());
  }
  list() { return this.#songs.map((s) => `<button data-song="${s.id}"><b>${s.title}</b><span>${s.lines.length}줄, ${s.read.notes.length}음</span></button>`).join(""); }
  #call = (n) => callOf(this.x.name(n));
  get #now() { return this.#song.read.notes[this.#i]; }

  /* 열고 닫기 */
  open(id) {
    this.#halt(); if (!this.shown) this.#slow = this.x.stage.slow; const { $, st, stage } = this.x, card = $("card"), s = this.#song = this.#songs.find((q) => q.id === id);
    this.shown = true; stage.slow = 1; st.tune = s.doh; card.dataset.mode = "drill"; card.dataset.song = id; $("course").firstElementChild.textContent = s.title; this.#spots = hardSpots(s.read); this.#spot = 0; this.#drawn = this.#html = ""; this.#go(LISTEN, 0);
  }
  quit() {
    if (!this.shown) return; this.#halt(); this.shown = false; const { $, st, stage } = this.x, card = $("card"); delete card.dataset.song; card.dataset.mode = "note"; st.tune = null; stage.slow = this.#slow;
    $("strip").className = ""; $("strip").style.gridTemplateColumns = ""; $("say").setAttribute("aria-live", "polite"); this.x.draw();
  }
  /** 재생을 멈춘다. 한 음씩에서는 따라 하기처럼 그대로 둔다 */
  pause() { if (this.#beat.on) this.#ready(); }
  /** 이름 방식을 바꾸면 다시 적는다 */
  names() { if (this.shown) { this.#drawn = ""; this.#paint(); } }

  /** 하던 것을 모두 멈춘다 */
  #halt() {
    this.#seq++; this.#beat.stop(); this.#lit = 0; this.#t.forEach(clearTimeout); this.#t = []; this.on = false; this.#lock?.release().catch(() => {}); this.#lock = null; this.x.$("beat").textContent = ""; this.#next(null);
    document.querySelectorAll(".ask,.miss,.yes").forEach((el) => el.classList.remove("ask", "miss", "yes")); if (this.x.st.hide) { this.x.st.hide = false; this.x.draw(); }
  }
  #go(step, i = this.#i) { this.#step = step; this.#i = i; this.#ready(); const n = step === SPOT && this.#spots.length ? this.#spots[this.#spot].a : this.#now.note; this.x.strike(n, { kind: "so", quiet: true }); }
  #line(d) { const { lines } = this.#song.read, l = this.#now.line + d; if (this.#step === SPOT || !lines[l]) return; this.#go(this.#step, lines[l][0]); }
  #ready(text = null) {
    this.#halt(); this.#state = "ready"; const s = this.#song, p = this.#spots[this.#spot]; this.#ok = [];
    this.#text = text || [() => `원곡: ${s.origin}. ${DOH[s.doh]} 도로 불러요.`, () => "이 줄의 음을 하나씩 들려 드려요. 그 자리를 지판에서 찾아 눌러 보세요.",
      () => (p ? `두 음을 두 박씩 오가요. ${placeOf(p.a)} ${p.a.finger}, ${placeOf(p.b)} ${ida(p.b.finger)}.` : "이 곡에는 크게 바뀌는 곳이 없어요."), () => `예비 박 ${s.beats}번 뒤에 시작해요. 거문고로 함께 타 보세요. 앱의 소리는 작게 나요.`][this.#step]; this.#paint();
  }

  /* 이어서 치기 */
  /** soon: 예비 박 없이(재생하는 동안 빠르기나 줄 되풀이를 바꾼 때) */
  #play(soon = false) {
    this.#halt(); const { x } = this, s = this.#song, step = this.#step, seq = this.#seq, count = step === ALONG && !soon ? s.beats : 0;
    const plan = playPlan(s.read, { index: this.#i, loop: this.#loop, spot: step === SPOT ? this.#spots[this.#spot] : null }), first = plan.list[0].note; if (step !== SPOT) this.#i = plan.first;
    x.stage.fetch(plan.list.map((q) => q.note)); x.strike(first, { kind: "so", quiet: true }); // 첫 음의 자리를 먼저 잡는다
    this.#beat.start(plan, { beat: secondsPerBeat(s.bpm, this.#speed[step]), count, level: step === ALONG ? GUIDE : 1, onNote: (q, next) => this.#note(q, next), onCount: (n) => { x.$("beat").textContent = n || ""; }, onLit: (n) => { this.#lit = n; this.#dots(); },
      onEnd: () => { const text = step === ALONG ? finished(this.#speed[ALONG]) : "끝까지 들었어요."; this.#ready(() => text); }, onStuck: () => this.#ready(() => "소리가 멎어서 연습도 멈췄어요. 다시 눌러 주세요.") });
    this.#state = "play"; this.#text = count ? () => countIn(first, this.#call) : () => "시작해요."; this.#paint();
    navigator.wakeLock?.request("screen").then((l) => { if (seq === this.#seq) this.#lock = l; else l.release(); }).catch(() => {}); // 재생하는 동안 화면이 꺼지지 않게 부탁한다
  }
  /** 음 하나가 났다 */
  #note(q, next) { if (q.index !== undefined) this.#i = q.index; this.#lit = 1; this.#text = () => preview(q.note, next?.note, this.#call); this.x.light(q.note); this.#next(next && next.note !== q.note ? next.note : null); this.#paint(); }
  /** 지판에서 다음 칸을 테두리로 미리 보여 준다 */
  #next(n) { document.querySelectorAll(".c.next").forEach((el) => el.classList.remove("next")); if (n) this.x.cellOf(n).classList.add("next"); }

  /* 한 음씩: 소리를 듣고 지판에서 찾는다. 묻는 차례와 글은 따라 하기(drill.js)와 같다 */
  #wait(f, ms) { this.#t.push(setTimeout(f, ms)); }
  #say(f) { this.#text = typeof f === "function" ? f : () => f; this.x.$("say").textContent = this.#text(); }
  #try() { this.#halt(); const [from, to] = this.#song.read.lines[this.#now.line]; this.#i = from; this.#ok = Array(to - from).fill(""); this.#ask(); }
  #ask() {
    const { x } = this, n = this.#now.note; this.#state = "try"; this.#clean = true; this.on = true; x.voice.ready([n]); if (!x.st.hide) { x.st.hide = true; x.draw(); } this.#text = () => `‘${this.#call(n)}’ 자리를 눌러 보세요.`; this.#paint(); x.voice.hit(n, "so");
    this.#wait(() => this.#tell(), HINT[0]); this.#wait(() => x.cellOf(n).classList.add("ask"), HINT[1]);
  }
  #tell(lead = "") { const n = this.#now.note; this.#say(`${lead}${placeOf(n)}, ${ida(n.finger)}.`); }
  answer(n, el) {
    if (!this.on) return; const { x } = this, want = this.#now.note, [from, to] = this.#song.read.lines[this.#now.line]; x.voice.wake();
    if (n.s !== want.s || n.fret !== want.fret) {
      this.#clean = false; el?.classList.remove("miss"); void el?.offsetWidth; el?.classList.add("miss"); x.voice.hit(n, "so"); this.#t.forEach(clearTimeout); this.#t = [];
      this.#tell(`누른 곳은 ${ida(n.pos ? placeOf(n) : STRING[n.s])}. 찾는 곳은 `); this.#wait(() => x.cellOf(want).classList.add("ask"), 900); return;
    }
    const clean = this.#clean, cell = x.cellOf(want); this.#halt(); this.#ok[this.#i - from] = clean ? "ok" : "re"; x.strike(want, { kind: "so" }); cell.classList.add("yes"); this.#wait(() => cell.classList.remove("yes"), 520); this.#text = () => (clean ? "맞았어요." : "찾았어요."); this.#paint();
    this.#wait(() => { cell.classList.remove("yes"); if (this.#i + 1 < to) { this.#i++; this.#ask(); } else this.#done(); }, 760);
  }
  #done() { this.#state = "done"; const all = this.#ok.length, ok = this.#ok.filter((k) => k === "ok").length; this.#text = () => (ok === all ? `${all}음을 모두 한 번에 찾았어요.` : `${all}음 가운데 ${ok}음을 한 번에 찾았어요. △는 다시 찾은 음이에요.`); this.#paint(); }

  /* 화면 */
  #paint() {
    const { $ } = this.x, step = this.#step, { lines } = this.#song.read, l = this.#now.line, run = this.#beat.on; this.#strip();
    $("say").setAttribute("aria-live", run ? "off" : "polite"); $("say").textContent = this.#text(); // 재생하는 동안에는 음마다 읽지 않는다
    $("count").textContent = step === SPOT ? "" : `${l + 1} / ${lines.length}줄`; for (const [id, d] of [["prev", -1], ["next", 1]]) $(id).disabled = step === SPOT || !lines[l + d];
    [...$("steps").children].forEach((b, k) => b.setAttribute("aria-pressed", String(k === step))); this.#acts(run);
  }
  #acts(run) {
    const step = this.#step, last = this.#now.line === this.#song.read.lines.length - 1, b = (g, t, { icon = "", main = false, on } = {}) => `<button data-g="${g}"${main ? ' class="main"' : ""}${on === undefined ? "" : ` aria-pressed="${on}"`}>${icon ? this.x.icon(icon) : ""}${t}</button>`;
    const list = step === ONE ? { ready: [b("try", "시작", { main: true })], try: [b("again", "소리 다시 듣기", { icon: "i-sound" }), b("show", "자리 보기")], done: [b("try", "한 번 더"), last ? b("spot", "어려운 곳으로", { main: true }) : b("line", "다음 줄", { main: true })] }[this.#state]
      : [run ? b("halt", "멈추기", { icon: "i-stop", main: true }) : b("play", ["듣기", "", "되풀이", "시작"][step], { icon: "i-play", main: true }), b("speed", `빠르기 ${Math.round(this.#speed[step] * 100)}%`), ...(step === SPOT ? [] : [b("loop", "줄 되풀이", { on: this.#loop })])];
    const html = list.join(""), el = this.x.$("acts"); if (this.#html === html) return; // 같은 단추이면 다시 만들지 않는다. 누르는 도중에 바뀌면 눌리지 않는다
    const g = el.contains(document.activeElement) ? document.activeElement.dataset.g : ""; el.innerHTML = this.#html = html; if (g) (el.querySelector(`[data-g="${g}"]`) || el.firstElementChild).focus({ preventScroll: true });
  }
  /** 계이름 줄. 줄이 바뀔 때만 새로 만들고, 그 밖에는 칸의 표시만 옮긴다 */
  #strip() {
    const { $, name, mark, st } = this.x, el = $("strip"), step = this.#step, { notes, lines } = this.#song.read, [from, to] = lines[this.#now.line], key = [this.#song.id, step === SPOT, from, st.how].join();
    if (key !== this.#drawn || !el.childElementCount) {
      this.#drawn = key; el.className = step === SPOT ? "spots" : "";
      if (step === SPOT) { el.style.gridTemplateColumns = `repeat(${Math.max(1, this.#spots.length)},minmax(0,1fr))`; el.innerHTML = this.#spots.map((s, k) => `<li><button data-spot="${k}">${this.#call(s.a)} · ${this.#call(s.b)}<small>${spotText(s)}</small></button></li>`).join(""); }
      else {
        const list = notes.slice(from, to), hard = new Set(this.#spots.map((s) => s.key)), sub = st.how === "gu" ? "sol" : "gu"; el.style.gridTemplateColumns = list.map((q) => `minmax(24px,${q.dur}fr)`).join(" ");
        el.innerHTML = list.map((q, k) => {
          const bar = k && q.bar !== list[k - 1].bar, h = k && hard.has(pairKey(list[k - 1].note, q.note)), dots = q.dur >= 2 ? `<span class="dots">${"<u></u>".repeat(q.dur)}</span>` : "";
          return `<li class="${[bar && "bar", h && "hard"].filter(Boolean).join(" ")}" aria-label="${this.#call(q.note)}, ${placeOf(q.note)} ${q.note.finger}, ${q.dur}박${h ? ", 어려운 곳" : ""}">${mark(q.note)}<small>${name(q.note, sub).text}</small>${dots}</li>`;
        }).join("");
      }
    }
    if (step === SPOT) { el.querySelectorAll("button").forEach((b, k) => b.setAttribute("aria-pressed", String(k === this.#spot))); return; }
    [...el.children].forEach((li, k) => {
      const d = k - (this.#i - from), ok = this.#ok[k], s = ok || (d === 0 && this.#state !== "done" ? "now" : d < 0 && this.#beat.on ? "done" : ""); li.dataset.s = s; if (s === "now") li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
      const m = ok === "ok" ? "○" : ok === "re" ? "△" : "", i = li.querySelector("i"); if (!m) i?.remove(); else if (!i) li.insertAdjacentHTML("beforeend", `<i>${m}</i>`); else i.textContent = m;
    });
    this.#dots();
  }
  /** 두 박 이상인 음: 지나간 박만큼 점을 채운다. 거문고 소리는 저절로 사라지므로 눈으로 박을 센다 */
  #dots() { const from = this.#song.read.lines[this.#now.line][0]; [...this.x.$("strip").children].forEach((li, k) => li.querySelectorAll(".dots u").forEach((u, j) => u.classList.toggle("lit", k === this.#i - from && j < this.#lit))); }

  /* 누르기 */
  #press(g) {
    if (g === "play") this.#play(); else if (g === "halt") this.#ready(); else if (g === "try") this.#try(); else if (g === "again") this.x.voice.hit(this.#now.note, "so");
    else if (g === "show") { if (!this.on) return; this.#clean = false; this.#tell(); this.x.cellOf(this.#now.note).classList.add("ask"); }
    else if (g === "line") { this.#line(1); this.#try(); } else if (g === "spot") this.#go(SPOT);
    else if (g === "speed") { const s = this.#step; this.#speed[s] = SPEEDS[(SPEEDS.indexOf(this.#speed[s]) + 1) % SPEEDS.length]; this.#again(); } else if (g === "loop") { this.#loop = !this.#loop; this.#again(); }
  }
  #again() { if (this.#beat.on) this.#play(true); else this.#paint(); }
  /** 단축키. 처리했으면 true. Space 큰 단추, ← → 앞뒤 줄, Esc 멈추기나 그만두기 */
  key(e) {
    if (e.key === "Escape") { if (this.#beat.on) this.#ready(); else this.quit(); } else if (e.code === "Space") { if (!e.repeat) this.#press(this.#beat.on ? "halt" : this.#step !== ONE ? "play" : this.#state === "try" ? "again" : "try"); }
    else if (e.key === "ArrowLeft" || e.key === "ArrowRight") { if (!e.repeat) this.#line(e.key === "ArrowLeft" ? -1 : 1); } else return false; return true;
  }
}
