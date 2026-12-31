// 노래 자료와 계산이 음 표와 맞는지 본다. 실행: node tests/check.mjs (저장소의 맨 위 폴더에서, Node 22 이상). 설치할 것은 없다
import assert from "node:assert/strict";
import { COURSES, IN, NOTES, nameOf, placeOf } from "../js/notes.js";
import { SONGS, SONG_SETUP } from "../js/songs.js";
import { AHEAD, LEAD, SPEEDS, SPOT_BEATS, callOf, change, countIn, finished, handOf, hardSpots, leadOf, notesOf, pairKey, playPlan, preview, readSong, secondsPerBeat, spotText, strokeAt } from "../js/score.js";

const read = (id) => readSong(SONGS.find((s) => s.id === id), SONG_SETUP[id]), at = (s, fret) => IN[4].find((n) => n.s === s && n.fret === fret), 대 = (f) => at("dae", f), 유 = (f) => at("yu", f);
const call = (doh) => (n) => callOf(nameOf(n, "sol", doh)); let groups = 0;
const group = (title, run) => { try { run(); groups++; } catch (e) { console.error("맞지 않습니다: " + title + "\n  " + e.message); process.exit(1); } };

group("노래: id가 겹치지 않고, 곡마다 조와 원곡과 빠르기가 있다", () => {
  assert.equal(new Set(SONGS.map((s) => s.id)).size, SONGS.length); assert.deepEqual(Object.keys(SONG_SETUP).sort(), SONGS.map((s) => s.id).sort());
  for (const s of SONGS) { assert.ok(s.origin.trim(), s.title + ": 원곡이 비었습니다"); assert.ok(s.bpm > 0 && s.beats > 0, s.title + ": 빠르기나 박자가 잘못되었습니다"); }
});

group("노래: 마디마다 박이 맞고, 모두 정한 괘법 한 자리에서 난다", () => {
  for (const s of SONGS) {
    const r = read(s.id); r.bars.forEach((sum, k) => assert.ok(Math.abs(sum - s.beats) < 1e-9, `${s.title}: ${k + 1}째 마디의 박이 ${sum}`)); assert.equal(r.lines.length, s.lines.length);
    for (const x of r.notes) assert.equal(x.note.pos, SONG_SETUP[s.id].pos, `${s.title}: ${placeOf(x.note)}`); assert.ok(hardSpots(r).length <= 3);
  }
});

group("노래: 앱이 부르는 이름이 곡에 적은 계이름과 같다(낮은 솔, 낮은 라까지)", () => {
  for (const s of SONGS) { const say = call(SONG_SETUP[s.id].doh), words = s.lines.join(" ").replaceAll("|", " ").trim().split(/\s+/).map((t) => t.split(":")[0].replace("낮은", "낮은 ").replace("높은", "높은 ")); assert.deepEqual(read(s.id).notes.map((x) => say(x.note)), words, s.title); }
});

group("계이름의 도: 황을 더해도 원래의 세 가지는 그대로다", () => {
  const all = (doh) => NOTES.map((n) => nameOf(n, "sol", doh)).map((q) => ["낮", "", "높"][q.oct + 1] + q.text).join(" ");
  assert.equal(all("jung"), "낮솔 낮라 도 레 미 파 솔 라 도 레 미 파 솔 라 시 높도 높레 파 솔 라 시 높도 높레 높미 높파 높솔 높라 낮솔 레 레 낮레");
  assert.equal(NOTES.filter((n) => n.pos === 4).map((n) => call("hwang")(n)).join(" "), "낮은 파 낮은 솔 낮은 라 낮은 시♭ 도 레 미 파 솔");
});

group("노래: 읽을 수 없는 음과 나지 않는 음은 곡 이름과 그 글을 알려 준다", () => {
  const bad = (line, setup = SONG_SETUP.airplane) => () => readSong({ ...SONGS[0], lines: [line] }, setup);
  assert.throws(bad("미 레 도♭ 레"), /비행기: 읽을 수 없는 음이에요 \(도♭\)/); assert.throws(bad("미:0 레"), /읽을 수 없는 음이에요 \(미:0\)/);
  assert.throws(bad("높은미 도"), /비행기: 4괘법에서 나지 않는 음이에요 \(높은미\)/); assert.throws(bad("파♯ 도"), /나지 않는 음이에요 \(파♯\)/);
});

group("노래: 크기, 쓰는 음, 줄 바꿈과 엄지 옮기기의 수", () => {
  const facts = Object.fromEntries(SONGS.map((s) => {
    const r = read(s.id), c = r.notes.slice(1).map((x, i) => change(r.notes[i].note, x.note));
    return [s.id, [r.notes.length, r.bars.length, r.beats, c.filter((q) => q.string).length, c.filter((q) => q.slide).length, notesOf(r).map((n) => ({ dae: "대", yu: "유" })[n.s] + n.fret).join(" ")]];
  }));
  assert.deepEqual(facts, {
    airplane: [25, 8, 32, 2, 0, "대4 대5 대6 유4"], butterfly: [54, 16, 64, 9, 7, "대4 대5 대6 대7 유4"], twinkle: [42, 12, 48, 8, 4, "대4 대5 대6 대7 유4 유5"],
    ode: [30, 8, 32, 4, 4, "대4 대5 대6 대7 유4"], arirang: [57, 16, 48, 9, 1, "대5 대6 유4 유5 유6 유8"],
  });
});

group("두 운지 견주기와 어려운 곳", () => {
  assert.deepEqual(change(유(4), 대(6)), { string: true, slide: false, far: false, score: 2 }); assert.deepEqual(change(유(4), 대(7)), { string: true, slide: false, far: true, score: 3 });
  assert.deepEqual(change(대(6), 대(7)), { string: false, slide: true, far: false, score: 2 }); assert.equal(change(대(5), 대(6)).score, 0); assert.equal(change(대(6), 대(6)).score, 0);
  const spots = (id) => hardSpots(read(id)).map((s) => `${call(SONG_SETUP[id].doh)(s.a)}·${call(SONG_SETUP[id].doh)(s.b)} ${spotText(s)} ${s.times}`);
  assert.deepEqual(spots("airplane"), ["미·솔 줄 바꾸기 2"]); assert.deepEqual(spots("butterfly"), ["파·솔 줄 바꾸며 멀리 2", "솔·미 줄 바꾸기 7", "미·파 엄지 옮기기 7"]);
  assert.deepEqual(spots("twinkle"), ["솔·파 줄 바꾸며 멀리 4", "파·미 엄지 옮기기 4", "도·솔 줄 바꾸기 3"]); assert.deepEqual(spots("ode"), ["파·솔 줄 바꾸며 멀리 4", "미·파 엄지 옮기기 4"]);
  assert.deepEqual(spots("arirang"), ["낮은 라·도 줄 바꾸기 9", "솔·미 엄지 옮기기 1"]); assert.equal(pairKey(유(4), 대(6)), "48-51");
});

group("재생 계획: 처음부터, 중간부터, 줄 되풀이, 어려운 곳", () => {
  const r = read("airplane"), whole = playPlan(r), mid = playPlan(r, { index: 3 }), line = playPlan(r, { index: 9, loop: true }), [spot] = hardSpots(r), two = playPlan(r, { index: 3, spot });
  assert.deepEqual([whole.list.length, whole.beats, whole.cycle, whole.first], [25, 32, false, 0]); assert.deepEqual([mid.list.length, mid.beats, mid.first, mid.list[0].at], [22, 29, 3, 0]); assert.equal(playPlan(r, { index: 24 }).first, 0, "마지막 음에서 시작하면 처음부터");
  assert.deepEqual([line.first, line.list.length, line.beats, line.cycle], [7, 6, 8, true]); assert.deepEqual([two.list.map((q) => q.at), two.beats, two.cycle, two.first], [[0, SPOT_BEATS], 4, true, 3]);
});

group("치기의 차례: 되풀이해도 박이 끊기지 않고, 끝나면 없다", () => {
  const r = read("airplane"), whole = playPlan(r), line = playPlan(r, { index: 0, loop: true });
  assert.equal(strokeAt(whole, 25), null); assert.equal(strokeAt(whole, -1), null); assert.deepEqual([strokeAt(whole, 0).gap, strokeAt(whole, 7).at, strokeAt(whole, 7).gap], [null, 8, 2]);
  assert.deepEqual([strokeAt(line, 7).k, strokeAt(line, 7).at, strokeAt(line, 7).gap], [0, 8, 2]); assert.equal(strokeAt(line, 700).at, 800);
  for (const s of SONGS) { const p = playPlan(read(s.id)); p.list.forEach((q, k) => k && assert.ok(Math.abs(q.at - p.list[k - 1].at - p.list[k - 1].dur) < 1e-9, s.title)); }
});

group("때: 미리 맡기는 때가 가장 짧은 음보다 짧고, 두 손이 앞 음을 넘지 않는다", () => {
  assert.equal(secondsPerBeat(100, 0.5), 1.2); let least = 9;
  for (const s of SONGS) for (const v of SPEEDS) for (const x of read(s.id).notes) { const sec = x.dur * secondsPerBeat(s.bpm, v); least = Math.min(least, sec); assert.ok(leadOf(sec) < sec && leadOf(sec) <= LEAD); }
  assert.ok(Math.abs(least - 0.3) < 1e-9); assert.ok(AHEAD < least); assert.equal(leadOf(null), LEAD); assert.ok(handOf(LEAD) < LEAD); assert.equal(handOf(0.05), 0.12);
});

group("안내 문장", () => {
  const say = (a, b, doh = "jung") => preview(a, b, call(doh));
  assert.equal(say(유(4), 대(6)), "다음은 미예요. 줄을 바꿔 대현 6괘를 엄지로 짚어요."); assert.equal(say(대(6), 대(7)), "다음은 파예요. 엄지를 대현 7괘로 옮겨요."); assert.equal(say(대(5), 대(4)), "다음은 도예요. 대현 4괘를 중지로 짚어요.");
  assert.equal(say(유(4), 유(4)), "다음도 솔이에요. 그대로 한 번 더 쳐요."); assert.equal(say(유(4), 대(6), "hwang"), "다음은 낮은 라예요. 줄을 바꿔 대현 6괘를 엄지로 짚어요."); assert.equal(say(유(4), null), "마지막 음이에요.");
  assert.equal(countIn(대(6), call("jung")), "곧 시작해요. 첫 음은 미, 대현 6괘 엄지예요."); assert.equal(finished(0.5), "끝까지 탔어요. 다음에는 70%로 해 보세요."); assert.equal(finished(0.7), "끝까지 탔어요. 다음에는 100%로 해 보세요."); assert.equal(finished(1), "제 빠르기로 끝까지 탔어요.");
});

group("따라 하기: 나머지 여섯 가지가 그대로 있다", () => assert.deepEqual(COURSES.map((c) => `${c.name} ${c.list.length}`), ["당 동 징 5", "덩 둥 등 5", "도레미파솔라시도 8", "살갱과 슬기둥 8", "낮은 자리 오르기 8", "높은 자리 오르기 9"]));

console.log(`모두 맞습니다: 음 ${NOTES.length}개, 노래 ${SONGS.length}곡 ${SONGS.reduce((n, s) => n + read(s.id).notes.length, 0)}음, 검사 ${groups}묶음`);
