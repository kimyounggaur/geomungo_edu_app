// 노래의 계산: 곡 읽기, 두 운지 견주기, 어려운 곳, 재생 계획, 때, 안내 문장.
// 화면과 소리와 3D를 모르는 함수만 둔다. 검사(tests/)도 이 파일을 쓴다
import { IN, OCT, eul, ida, placeOf, ro } from "./notes.js";

const SOLFEGE = ["도", "도♯", "레", "레♯", "미", "파", "파♯", "솔", "솔♯", "라", "라♯", "시"];

/* 값 */
export const SPEEDS = [0.5, 0.7, 1];     // 빠르기
export const GUIDE = 0.45;               // 따라 타기에서 길잡이 소리의 크기
export const START = 0.25;               // 누른 뒤 첫 박까지의 틈(초)
export const AHEAD = 0.25;               // 소리를 이만큼 앞까지 미리 맡긴다(초). 가장 짧은 음(0.3초)보다 짧아야 한다
export const LEAD = 0.34;                // 두 손은 소리보다 많아야 이만큼 먼저 움직이기 시작한다(초)
export const SPOT_BEATS = 2;             // 어려운 곳에서 한 음의 박 수

/* 곡 읽기: 적힌 계이름 → 도에서의 반음 수 → 높이 → 그 괘법에서 나는 음.
   값: notes[{ note, beat(처음부터의 박), dur, line, bar, index }], lines[[처음, 끝 다음]], bars[마디마다 박의 합], beats */
export function readSong(song, { tonic, pos }) {
  const notes = [], lines = [], bars = []; let beat = 0;
  song.lines.forEach((text, line) => {
    const from = notes.length;
    for (const barText of text.split("|")) {
      let sum = 0;
      for (const token of barText.trim().split(/\s+/)) {
        const [raw, len] = token.split(":"); let name = raw, octave = 0;
        while (name.startsWith("낮은")) { octave -= 12; name = name.slice(2); }
        while (name.startsWith("높은")) { octave += 12; name = name.slice(2); }
        const degree = SOLFEGE.indexOf(name), dur = len === undefined ? 1 : Number(len);
        if (degree < 0 || !(dur > 0)) throw new Error(`${song.title}: 읽을 수 없는 음이에요 (${token})`);
        const note = IN[pos].find((n) => n.midi === tonic + degree + octave);
        if (!note) throw new Error(`${song.title}: ${pos}괘법에서 나지 않는 음이에요 (${token})`);
        notes.push({ note, beat, dur, line, bar: bars.length, index: notes.length }); beat += dur; sum += dur;
      }
      bars.push(sum);
    }
    lines.push([from, notes.length]);
  });
  return { notes, lines, bars, beats: beat };
}
/** 곡이 쓰는 음들(낮은 음부터) */
export const notesOf = (read) => [...new Set(read.notes.map((x) => x.note))].sort((a, b) => a.midi - b.midi);

/* 두 운지 견주기. string: 줄이 바뀐다, slide: 같은 줄에서 같은 손가락이 다른 괘로 옮긴다, far: 세 괘 이상 떨어져 있다, score: 어려움 */
export function change(a, b) {
  const string = a.s !== b.s, slide = !string && a.finger === b.finger && a.fret !== b.fret, far = string && Math.abs(a.fret - b.fret) >= 3;
  return { string, slide, far, score: (string ? 2 : 0) + (slide ? 2 : 0) + (far ? 1 : 0) };
}
export const pairKey = (a, b) => [a.midi, b.midi].sort((x, y) => x - y).join("-");
/** 어려운 곳: 어려움이 2 이상인 짝을 어려운 순, 자주 나오는 순, 먼저 나오는 순으로 많아야 most개. 방향만 다른 짝은 하나로 친다 */
export function hardSpots(read, most = 3) {
  const found = new Map();
  for (let i = 1; i < read.notes.length; i++) {
    const a = read.notes[i - 1].note, b = read.notes[i].note, c = change(a, b); if (c.score < 2) continue;
    const key = pairKey(a, b), seen = found.get(key); if (seen) seen.times++; else found.set(key, { a, b, key, ...c, times: 1, at: i });
  }
  return [...found.values()].sort((x, y) => y.score - x.score || y.times - x.times || x.at - y.at).slice(0, most);
}
export const spotText = (s) => (s.string ? (s.far ? "줄 바꾸며 멀리" : "줄 바꾸기") : `${s.a.finger} 옮기기`);

/* 재생 계획. 어려운 곳이면 두 음을 두 박씩(멈출 때까지), 줄 되풀이면 지금 줄(멈출 때까지), 아니면 지금 음부터 끝까지(한 번).
   값: list[{ note, at(이 재생의 처음부터의 박), dur, index? }], beats(한 바퀴의 박), cycle(되풀이하는가), first(화면이 가 있을 음) */
export function playPlan(read, { index = 0, loop = false, spot = null } = {}) {
  if (spot) return { list: [spot.a, spot.b].map((note, k) => ({ note, at: k * SPOT_BEATS, dur: SPOT_BEATS })), beats: 2 * SPOT_BEATS, cycle: true, first: index };
  const { notes, lines } = read; let from = index, to = notes.length;
  if (loop) [from, to] = lines[notes[index].line]; else if (from >= notes.length - 1) from = 0; // 마지막 음에 있으면 처음부터
  const start = notes[from].beat, last = notes[to - 1];
  return { list: notes.slice(from, to).map((x) => ({ note: x.note, at: x.beat - start, dur: x.dur, index: x.index })), beats: last.beat + last.dur - start, cycle: loop, first: from };
}
export const secondsPerBeat = (bpm, speed) => 60 / (bpm * speed);
/** 계획의 n째 치기(0부터, 되풀이하면 끝없이 이어진다). 끝났으면 null. at: 첫 음에서 센 박, gap: 바로 앞 치기에서 떨어진 박(첫 음은 null) */
export function strokeAt(plan, n) {
  const size = plan.list.length; if (n < 0 || (!plan.cycle && n >= size)) return null;
  const k = n % size, pass = Math.floor(n / size), x = plan.list[k], prev = k ? plan.list[k - 1].at : plan.list[size - 1].at - plan.beats;
  return { ...x, k, at: pass * plan.beats + x.at, gap: n ? x.at - prev : null };
}
/** 두 손이 소리보다 먼저 움직이기 시작하는 때(초). gap: 앞 음이 난 뒤 이 음까지(초). 짧은 음에서는 앞 음을 치는 모습이 보이게 덜 앞선다 */
export const leadOf = (gap) => (gap === null ? LEAD : Math.min(LEAD, gap * 0.6));
/** 왼손이 자리를 옮기는 데 쓸 수 있는 때(초). left: 소리가 나기까지 남은 때 */
export const handOf = (left) => Math.max(0.12, left - 0.05);

/* 안내 문장. call: 음을 부르는 이름('미', '낮은 라') */
export function preview(note, next, call) {
  if (!next) return "마지막 음이에요."; const name = call(next), base = ida(name);
  if (note === next) return `다음도 ${base}. 그대로 한 번 더 쳐요.`; const c = change(note, next), place = placeOf(next);
  if (c.string) return `다음은 ${base}. 줄을 바꿔 ${eul(place)} ${ro(next.finger)} 짚어요.`;
  if (c.slide) return `다음은 ${base}. ${eul(next.finger)} ${ro(place)} 옮겨요.`;
  return `다음은 ${base}. ${eul(place)} ${ro(next.finger)} 짚어요.`;
}
export const countIn = (first, call) => `곧 시작해요. 첫 음은 ${call(first)}, ${placeOf(first)} ${ida(first.finger)}.`;
export const finished = (speed) => { const next = SPEEDS[SPEEDS.indexOf(speed) + 1]; return next ? `끝까지 탔어요. 다음에는 ${Math.round(next * 100)}%로 해 보세요.` : "제 빠르기로 끝까지 탔어요."; };
/** 음을 부르는 이름. name: { text, oct }(notes.js의 nameOf) */
export const callOf = (name) => OCT[name.oct] + name.text;
