// 전체 운지표. 그림은 앞서 만든 운지표의 코드(js/chart/)를 그대로 쓴다. 칸을 누르면 그 자리의 음을 들려준다
import { NOTES, STRING } from "./notes.js";

const load = (src) => new Promise((ok, no) => { const s = document.createElement("script"); s.src = new URL(src, import.meta.url); s.onload = ok; s.onerror = no; document.head.append(s); });
const WORD = { light: "경안", push: "역안", open: "개방현" };

export async function draw(box, line, { voice, show }) {
  for (const f of ["geomungo-data.js", "sym-font.js", "render.js"]) await load(`./chart/${f}`); const D = window.GEOMUNGO, R = window.GeomungoRender; let mode = "";
  const paint = () => { const m = box.clientWidth >= 900 ? "wide" : "tall"; if (m === mode || !box.clientWidth) return; mode = m; box.innerHTML = m === "wide" ? R.renderWide(D, { standalone: false }) : R.renderTall(D, { standalone: false }); }; new ResizeObserver(paint).observe(box); paint();
  const flat = (p) => p.replace("♭", "b").replace("♮", ""), sound = (q) => voice.hit({ id: `_${q.string}${q.fret ? String(q.fret).padStart(2, "0") : ""}_${flat(q.pitch)}`, s: q.string, fret: q.fret, pos: q.fret ? 4 : 0, midi: q.midi, freq: 440 * 2 ** ((q.midi - 69) / 12) });
  const pick = (el) => {
    const s = el.dataset.s, f = Number(el.dataset.f), list = R.cellNotes(D, s, f), main = list.find((q) => q.main) || list[0], pose = NOTES.filter((n) => n.s === s && n.fret === f).sort((a, b) => (a.finger === "엄지") - (b.finger === "엄지"))[0]; box.querySelectorAll(".is-selected").forEach((e) => e.classList.remove("is-selected")); el.classList.add("is-selected"); sound(main);
    line.innerHTML = `<span>${STRING[s]} ${f ? `${f}괘` : "개방현"}</span>${list.map((q, i) => `<button data-i="${i}">${WORD[q.technique]} ${q.pitch}${q.yul ? ` ${q.yul}` : ""}</button>`).join("")}${pose ? '<button class="go">손 모양 보기</button>' : ""}`;
    line.onclick = (e) => { const b = e.target.closest("button"); if (!b) return; if (b.classList.contains("go")) show(pose); else sound(list[Number(b.dataset.i)]); };
  };
  box.addEventListener("click", (e) => { const c = e.target.closest(".gm-cell"); if (c) pick(c); }); box.addEventListener("keydown", (e) => { const c = e.target.closest?.(".gm-cell"); if (c && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); pick(c); } });
  line.textContent = "칸을 누르면 여기에 음 이름이 나와요."; return true;
}
