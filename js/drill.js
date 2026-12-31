// 따라 하기: 먼저 보고, 음 이름만 보며 지판에서 찾아 누른다. 막히면 자리를 글로, 그래도 막히면 칸을 깜박여 알려 준다
import { COURSES, STRING, placeOf, eul, ida } from "./notes.js";

const HINT = [4500, 9000]; // 자리를 글로 알려 주는 때, 칸을 깜박이는 때(ms)

export class Drill {
  shown = false; on = false; #c = null; #i = 0; #ok = []; #t = []; #state = ""; #clean = true; #text = null;
  constructor(x) {
    this.x = x; const { $ } = x; this.#list();
    $("follow").addEventListener("click", () => { this.#list(); $("courses").showModal(); }); $("course").addEventListener("click", () => { this.#stop(); this.#list(); $("courses").showModal(); });
    $("list").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; $("courses").close(); if (b.dataset.song) { this.quit(); x.song.open(b.dataset.song); } else { x.song.quit(); this.pick(b.dataset.id); } }); $("quit").addEventListener("click", () => this.quit());
    $("acts").addEventListener("click", (e) => { const a = e.target.closest("button")?.dataset.a; if (a) this[a](); });
  }
  #list() { const best = this.x.store.get().best || {}; this.x.$("list").innerHTML = '<h3>연습</h3>' + COURSES.map((c) => `<button data-id="${c.id}"><b>${c.name}</b><span>${c.sub}, ${c.list.length}음</span>${best[c.id] ? "<i>해냈어요</i>" : ""}</button>`).join("") + "<h3>노래</h3>" + this.x.song.list(); }
  #wait(f, ms) { this.#t.push(setTimeout(f, ms)); }
  #hide(on) { if (this.x.st.hide === on) return; this.x.st.hide = on; this.x.draw(); } // 묻는 동안에는 지판과 손에 답이 보이지 않게 한다
  #stop() { this.#t.forEach(clearTimeout); this.#t = []; this.on = false; this.x.st.hide = false; document.querySelectorAll(".ask,.miss").forEach((el) => el.classList.remove("ask", "miss")); }
  #acts(list) { this.x.$("acts").innerHTML = list.map(([a, t, i, main]) => `<button data-a="${a}"${main ? ' class="main"' : ""}>${i ? this.x.icon(i) : ""}${t}</button>`).join(""); }
  #say(t) { this.#text = typeof t === "function" ? t : () => t; this.x.$("say").textContent = this.#text(); } // 이름 방식을 바꾸면 다시 적어야 하는 글은 함수로 넘긴다
  /** 이 연습에서 부르는 이름. 구음을 배우는 연습에서는 구음으로 부른다 */
  #call(i) { const c = this.#c; return c.say?.[i] || this.x.name(c.list[i], c.how === "gu" ? "gu" : undefined).text; }

  pick(id) {
    this.#stop(); this.#c = COURSES.find((c) => c.id === id); this.shown = true; this.x.$("card").dataset.mode = "drill"; this.x.$("course").firstElementChild.textContent = this.#c.name; this.#reset("ready");
    const first = this.#c.list.find((n) => n.pos); this.x.st.pos = first.pos; this.x.strike(first, { quiet: true }); this.#say(this.#c.tip); this.#acts([["watch", "먼저 보기", "i-play"], ["start", "따라 하기", "", true]]);
  }
  #reset(s) { this.#state = s; this.#i = 0; this.#ok = this.#c.list.map(() => ""); this.names(); }
  /** 음 띠를 다시 그린다 */
  names() {
    if (!this.shown) return; const { $, name } = this.x, c = this.#c, el = $("strip"); if (this.#text) $("say").textContent = this.#text();
    const sub = (n) => (c.how === "gu" ? name(n, this.x.st.how === "gu" ? "sol" : undefined) : name(n, this.x.st.how === "gu" ? "sol" : "gu")).text;
    el.innerHTML = c.list.map((n, i) => { const k = this.#ok[i] || (i === this.#i && /watch|try/.test(this.#state) ? "now" : ""); return `<li data-s="${k}"${k === "now" ? ' aria-current="step"' : ""}>${this.#call(i)}<small>${c.say ? STRING[n.s] : sub(n)}</small>${k === "ok" ? "<i>○</i>" : k === "re" ? "<i>△</i>" : ""}</li>`; }).join("");
    $("count").textContent = this.#state === "ready" ? `${c.list.length}음` : `${Math.min(this.#i + 1, c.list.length)} / ${c.list.length}`; const li = el.children[Math.min(this.#i, c.list.length - 1)]; el.scrollTo({ left: li.offsetLeft - el.clientWidth / 2 + li.offsetWidth / 2, behavior: "smooth" });
  }

  /** 먼저 보기: 차례대로 짚고 친다 */
  watch() {
    this.#stop(); this.#reset("watch"); this.#acts([["halt", "멈추기", "i-stop"]]); this.x.voice.wake(); const c = this.#c, slow = this.x.stage.slow > 1, unit = slow ? 2300 : c.id === "star" ? 860 : 1080;
    const step = (i) => {
      this.#i = i; if (i >= c.list.length) { this.halt(); return; } const n = c.list[i], next = c.list.slice(i).find((q) => q.pos), pair = c.say && i % 2 === 0; this.names(); this.#say(n.pos ? `${eul(placeOf(n))} ${n.finger}로 짚어요.` : `${eul(STRING[n.s])} 먼저 쳐요.`);
      this.x.strike(n, { kind: "so", lead: slow ? 1.5 : 0.5, left: n.pos ? undefined : next?.id }); this.#wait(() => step(i + 1), unit * (c.beat?.[i] || 1) * (pair ? 0.72 : c.say ? 1.25 : 1));
    }; step(0);
  }
  halt() { this.#stop(); this.#reset("ready"); this.#say("이제 지판에서 직접 눌러 보세요."); this.#acts([["watch", "다시 보기", "i-play"], ["start", "따라 하기", "", true]]); }

  /** 따라 하기: 소리를 듣고 지판에서 찾는다 */
  start() { this.#stop(); this.#reset("try"); this.#acts([["again", "소리 다시 듣기", "i-sound"], ["show", "자리 보기", ""]]); this.#ask(); }
  #ask() {
    const c = this.#c, n = c.list[this.#i]; this.#clean = true; this.on = true; this.#hide(true); this.names(); this.#say(() => `‘${this.#call(this.#i)}’ 자리를 눌러 보세요.`); this.x.voice.hit(n, "so");
    this.#wait(() => this.#tell(), HINT[0]); this.#wait(() => this.x.cellOf(n).classList.add("ask"), HINT[1]);
  }
  #tell(lead = "") { const n = this.#c.list[this.#i]; this.#say(lead + (n.pos ? `${placeOf(n)}, ${ida(n.finger)}.` : `${ida(STRING[n.s])}. 왼손으로 짚지 않는 줄이에요.`)); }
  again() { if (this.#state === "try") this.x.voice.hit(this.#c.list[this.#i], "so"); }
  show() { if (this.#state !== "try") return; this.#clean = false; this.#tell(); this.x.cellOf(this.#c.list[this.#i]).classList.add("ask"); }
  answer(n, el) {
    if (!this.on) return; const want = this.#c.list[this.#i], right = n.s === want.s && n.fret === want.fret; this.x.voice.wake();
    if (!right) {
      this.#clean = false; el?.classList.remove("miss"); void el?.offsetWidth; el?.classList.add("miss"); this.x.voice.hit(n, "so"); this.#t.forEach(clearTimeout); this.#t = [];
      this.#tell(`누른 곳은 ${ida(n.pos ? placeOf(n) : STRING[n.s])}. 찾는 곳은 `); this.#wait(() => this.x.cellOf(want).classList.add("ask"), 900); return;
    }
    this.#stop(); this.#ok[this.#i] = this.#clean ? "ok" : "re"; this.x.strike(want, { kind: "so" }); const cell = this.x.cellOf(want); cell.classList.add("yes"); this.#wait(() => cell.classList.remove("yes"), 520); this.#say(this.#clean ? "맞았어요." : "찾았어요."); this.#i++; this.names();
    this.#wait(() => { cell.classList.remove("yes"); if (this.#i < this.#c.list.length) this.#ask(); else this.#done(); }, 760);
  }
  #done() {
    this.#state = "done"; const all = this.#ok.length, ok = this.#ok.filter((k) => k === "ok").length, i = COURSES.indexOf(this.#c), next = COURSES[i + 1]; this.names(); this.x.$("count").textContent = `${ok} / ${all}`;
    this.#say(ok === all ? `${all}음을 모두 한 번에 찾았어요.` : `${all}음 가운데 ${ok}음을 한 번에 찾았어요. △는 다시 찾은 음이에요.`); if (ok === all) this.x.store.set({ best: { ...this.x.store.get().best, [this.#c.id]: 1 } });
    this.#acts([["start", "한 번 더", ""], ...(next ? [["next", `다음: ${next.name}`, "", true]] : [["quit", "마치기", "", true]])]);
  }
  next() { this.pick(COURSES[COURSES.indexOf(this.#c) + 1].id); }
  pause() { if (this.#state === "watch") this.halt(); }
  quit() { if (!this.shown) return; this.#stop(); this.shown = false; this.#state = ""; this.x.$("card").dataset.mode = "note"; this.x.draw(); }
}
