// 거문고 정악 조율의 음 31개와 화면에 쓰는 글.
// 자리와 손가락: 국립국악원 『창작을 위한 국악기 이해와 활용』 3장의 괘법표, 국악사전 「거문고」

export const STRING = { mun: "문현", yu: "유현", dae: "대현", sang: "괘상청", ha: "괘하청", mu: "무현" };
export const POS = { 2: { name: "2괘법", sub: "낮은 자리" }, 4: { name: "4괘법", sub: "가운데 자리" }, 7: { name: "7괘법", sub: "높은 자리" } };

// [3D 자세, 괘법(0은 개방현), 줄, 괘, 율명, 음, 미디 번호, 손가락, 1이면 역안(밀어 짚기)]
const ROWS = [
  ["p2_dae02_Eb2", 2, "dae", 2, "황", "E♭2", 39, "중지", 0], ["p2_dae03_F2", 2, "dae", 3, "태", "F2", 41, "검지", 0], ["p2_dae04_Ab2", 2, "dae", 4, "중", "A♭2", 44, "엄지", 1], ["p2_dae05_Bb2", 2, "dae", 5, "임", "B♭2", 46, "엄지", 1],
  ["p2_yu02_C3", 2, "yu", 2, "남", "C3", 48, "약지", 1], ["p2_yu03_Db3", 2, "yu", 3, "무", "D♭3", 49, "검지", 1], ["p2_yu04_Eb3", 2, "yu", 4, "황", "E♭3", 51, "엄지", 1], ["p2_yu05_F3", 2, "yu", 5, "태", "F3", 53, "엄지", 1],
  ["p4_dae04_Ab2", 4, "dae", 4, "중", "A♭2", 44, "중지", 1], ["p4_dae05_Bb2", 4, "dae", 5, "임", "B♭2", 46, "검지", 1], ["p4_dae06_C3", 4, "dae", 6, "남", "C3", 48, "엄지", 1], ["p4_dae07_Db3", 4, "dae", 7, "무", "D♭3", 49, "엄지", 1],
  ["p4_yu04_Eb3", 4, "yu", 4, "황", "E♭3", 51, "약지", 1], ["p4_yu05_F3", 4, "yu", 5, "태", "F3", 53, "검지", 1], ["p4_yu06_G3", 4, "yu", 6, "고", "G3", 55, "엄지", 1], ["p4_yu07_Ab3", 4, "yu", 7, "중", "A♭3", 56, "엄지", 1], ["p4_yu08_Bb3", 4, "yu", 8, "임", "B♭3", 58, "엄지", 1],
  ["p7_dae07_Db3", 7, "dae", 7, "무", "D♭3", 49, "중지", 1], ["p7_dae08_Eb3", 7, "dae", 8, "황", "E♭3", 51, "검지", 1], ["p7_dae09_F3", 7, "dae", 9, "태", "F3", 53, "엄지", 1], ["p7_dae10_G3", 7, "dae", 10, "고", "G3", 55, "엄지", 1],
  ["p7_yu07_Ab3", 7, "yu", 7, "중", "A♭3", 56, "약지", 1], ["p7_yu08_Bb3", 7, "yu", 8, "임", "B♭3", 58, "검지", 1], ["p7_yu09_C4", 7, "yu", 9, "남", "C4", 60, "엄지", 1], ["p7_yu10_Db4", 7, "yu", 10, "무", "D♭4", 61, "엄지", 0], ["p7_yu11_Eb4", 7, "yu", 11, "황", "E♭4", 63, "엄지", 0], ["p7_yu12_F4", 7, "yu", 12, "태", "F4", 65, "엄지", 0],
  ["open_mun_Eb2", 0, "mun", 0, "황", "E♭2", 39, "", 0], ["open_sang_Bb2", 0, "sang", 0, "임", "B♭2", 46, "", 0], ["open_ha_Bb2", 0, "ha", 0, "임", "B♭2", 46, "", 0], ["open_mu_Bb1", 0, "mu", 0, "임", "B♭1", 34, "", 0],
];

const GUEUM = { dae: { 중지: "덩", 검지: "둥", 엄지: "등" }, yu: { 약지: "당", 검지: "동", 엄지: "징" }, mun: "흥", sang: "청", ha: "청", mu: "청" };
export const NOTES = ROWS.map(([id, pos, s, fret, yul, pitch, midi, finger, push]) => ({ id, pos, s, fret, yul, pitch, midi, finger, push: push === 1, freq: 440 * 2 ** ((midi - 69) / 12), gu: pos ? GUEUM[s][finger] : GUEUM[s], base: pos ? (s === "yu" ? "약지" : "중지") : "" }));
export const byId = Object.fromEntries(NOTES.map((n) => [n.id, n]));
/** 괘법 하나에서 나는 음을 낮은 음부터 늘어놓은 것. 숫자 단축키의 차례와 같다 */
export const IN = Object.fromEntries([2, 4, 7].map((p) => [p, NOTES.filter((n) => n.pos === p)]));
export const OPEN = ["mun", "sang", "ha", "mu"].map((s) => NOTES.find((n) => !n.pos && n.s === s));

// 계이름. '도'를 어디에 두는지에 따라 이름이 달라진다. 기본은 중(A♭)을 도로 부르는 것(황종 평조에서 황 = 솔)
const SOL = {
  jung: { root: 8, name: { 8: "도", 10: "레", 0: "미", 1: "파", 3: "솔", 5: "라", 7: "시" } },
  mu: { root: 1, name: { 1: "도", 3: "레", 5: "미", 7: "파♯", 8: "솔", 10: "라", 0: "시" } },
  c: { root: 0, name: { 0: "도", 1: "레♭", 3: "미♭", 5: "파", 7: "솔", 8: "라♭", 10: "시♭" } },
};
/** 음 이름. how: sol 계이름, yul 율명, gu 구음. 돌려주는 oct는 -1 낮은, 0, 1 높은 */
export function nameOf(n, how = "sol", doh = "jung") {
  const S = SOL[doh], oct = Math.max(-1, Math.min(1, Math.floor((n.midi - S.root) / 12) - (S.root ? 3 : 4))); // 도(A♭2)부터 시(G3)까지가 가운데
  return { text: how === "sol" ? S.name[n.midi % 12] : how === "yul" ? n.yul : n.gu, oct: how === "gu" ? 0 : oct };
}
export const OCT = { "-1": "낮은 ", 0: "", 1: "높은 " };
export const placeOf = (n) => (n.pos ? `${STRING[n.s]} ${n.fret}괘` : `${STRING[n.s]} 개방현`);

const eul = (t) => t + ((t.charCodeAt(t.length - 1) - 44032) % 28 ? "을" : "를"), ro = (t) => { const c = (t.charCodeAt(t.length - 1) - 44032) % 28; return t + (c && c !== 8 ? "으로" : "로"); };
/** '이에요'와 '예요'를 받침에 맞춰 붙인다 */
export const ida = (t) => t + ((t.charCodeAt(t.length - 1) - 44032) % 28 ? "이에요" : "예요");
export { eul, ro };
/** 왼손이 할 일 */
export function leftHow(n) {
  if (!n.pos) return "왼손은 줄에 가볍게 얹어 두어요.";
  if (!n.push) return n.finger === n.base ? `${ro(n.finger)} ${eul(placeOf(n))} 가볍게 짚어요. 줄은 밀지 않아요.` : `${n.base}는 ${n.pos}괘에 두고, ${ro(n.finger)} ${n.fret}괘를 가볍게 짚어요.`;
  if (n.finger === n.base) return `${ro(n.finger)} ${eul(placeOf(n))} 누르고 ${n.s === "yu" ? "대현" : "괘상청"} 쪽으로 밀어요.`;
  return `${ro(n.base)} ${n.pos}괘에서 줄을 민 채, ${ro(n.finger)} ${n.fret}괘를 짚어요.`;
}
/** 오른손이 할 일 */
export function rightHow(n, kind) {
  if (kind === "tteul") return `술대를 바깥에서 몸 쪽으로 거슬러 ${eul(STRING[n.s])} 뜯어요.`;
  return { mun: "술대를 몸 가까이 두었다가 문현을 크게 밀어 쳐요.", yu: "술대를 몸 쪽에서 바깥으로 밀어 유현을 뜯어요.", dae: "술대를 몸 쪽에서 바깥으로 밀어 대현을 뜯어요.", sang: "술대를 대모에 붙인 채 괘상청을 부드럽게 지나가요.", ha: "팔을 앞으로 뻗으며 괘하청을 바깥으로 내쳐요.", mu: "무현을 부드럽게 쳐서 마무리해요." }[n.s];
}

// 따라 하기. 음은 '줄괘'로 적는다. say는 그 음 위에 적을 말(없으면 고른 이름 방식)
const P = (pos, list) => list.map((k) => NOTES.find((n) => (OPENS[k] ? n.id === OPENS[k] : n.pos === pos && n.s === (k[0] === "유" ? "yu" : "dae") && n.fret === Number(k.slice(1)))));
const OPENS = { 문: "open_mun_Eb2", 상: "open_sang_Bb2", 하: "open_ha_Bb2", 무: "open_mu_Bb1" };
export const COURSES = [
  { id: "dang", name: "당 동 징", sub: "유현, 약지·검지·엄지", how: "gu", tip: "거문고는 짚는 손가락마다 부르는 소리가 있어요. 유현은 약지가 당, 검지가 동, 엄지가 징이에요.", list: P(4, ["유4", "유5", "유6", "유5", "유4"]) },
  { id: "deong", name: "덩 둥 등", sub: "대현, 중지·검지·엄지", how: "gu", tip: "대현은 중지가 덩, 검지가 둥, 엄지가 등이에요.", list: P(4, ["대4", "대5", "대6", "대5", "대4"]) },
  { id: "scale", name: "도레미파솔라시도", sub: "4괘법 한 자리에서", how: "sol", tip: "손자리를 옮기지 않고 대현에서 네 음, 유현에서 네 음을 이어요.", list: P(4, ["대4", "대5", "대6", "대7", "유4", "유5", "유6", "유7"]) },
  { id: "sal", name: "살갱과 슬기둥", sub: "문현을 먼저 치고 이어서", tip: "문현에 이어 유현을 치면 살갱, 대현을 치면 슬기둥이에요.", say: ["살", "갱", "슬기", "둥", "살", "갱", "슬기", "둥"], list: P(4, ["문", "유4", "문", "대5", "문", "유4", "문", "대5"]) },
  { id: "star", name: "작은 별", sub: "4괘법으로 치는 첫 노래", how: "sol", tip: "도에서 솔로 갈 때 대현에서 유현으로 줄이 바뀌어요.", list: P(4, ["대4", "대4", "유4", "유4", "유5", "유5", "유4", "대7", "대7", "대6", "대6", "대5", "대5", "대4"]), beat: [1, 1, 1, 1, 1, 1, 2, 1, 1, 1, 1, 1, 1, 2] },
  { id: "low", name: "낮은 자리 오르기", sub: "2괘법, 대현에서 유현으로", how: "sol", tip: "괘 사이가 넓어서 손가락을 더 벌려요.", list: P(2, ["대2", "대3", "대4", "대5", "유2", "유3", "유4", "유5"]) },
  { id: "high", name: "높은 자리 오르기", sub: "7괘법, 대현에서 유현으로", how: "sol", tip: "유현 9괘부터 12괘까지는 모두 엄지로 짚어요.", list: P(7, ["대7", "대8", "대9", "유7", "유8", "유9", "유10", "유11", "유12"]) },
];
