/* 거문고 운지표를 SVG 문자열로 그린다. 브라우저와 Node에서 함께 쓴다. */
(function (root) {
  'use strict';

  const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const FRETS = Array.from({ length: 16 }, (_, i) => i + 1);
  const n1 = (v) => +v.toFixed(1);
  const SYM_CSS = typeof module !== 'undefined' && module.exports ? require('./sym-font.js') : root.GEOMUNGO_SYM_CSS || '';

  function parseNote(name) {
    const m = /^([A-G])([♭♮♯]?)(\d)$/.exec(name);
    if (!m) throw new Error('음이름 형식 오류: ' + name);
    const [, letter, acc, oct] = m;
    const shift = acc === '♭' ? -1 : acc === '♯' ? 1 : 0;
    return { letter, acc, oct: +oct, midi: (+oct + 1) * 12 + STEP[letter] + shift };
  }

  // 한 칸(줄 × 괘)에 있는 음들. fret 0 = 개방현
  function cellNotes(D, sid, fret) {
    const str = D.strings.find((s) => s.id === sid);
    const make = (tech, pitch, extra) => Object.assign(
      { string: sid, stringName: str.name, fret, technique: tech, pitch, midi: parseNote(pitch).midi, main: false, yul: null }, extra);
    if (!fret) return [make('open', str.open)];
    const out = [];
    ['light', 'push'].forEach((tech) => {
      D.frets[sid][tech][fret - 1].forEach((pitch, i) => {
        const hit = D.main[sid].find((m) => m[0] === fret && m[1] === tech && m[2] === pitch);
        out.push(make(tech, pitch, {
          main: !!hit, yul: hit ? hit[3] : null,
          parenthesized: tech === 'light' && fret === 1 && i === 1,
        }));
      });
    });
    return out;
  }

  /* ---------- 공통 그림 조각 ---------- */

  // 음이름: 글자 + 위첨자 ♭♮ + 아래첨자 옥타브
  function pitchText(name, x, y, size, cls, paren) {
    const { letter, acc, oct } = parseNote(name);
    const sm = n1(size * 0.78);
    const a = acc ? `<tspan font-size="${sm}" dy="${n1(-size * 0.3)}">${acc}</tspan>` : '';
    const drop = n1(size * (acc ? 0.46 : 0.16));
    const open = paren ? '(' : '';
    const close = paren ? `<tspan dy="${-drop}">)</tspan>` : '';
    return `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}"${cls ? ` class="${cls}"` : ''}>${open}${letter}${a}<tspan font-size="${sm}" dy="${drop}">${oct}</tspan>${close}</text>`;
  }

  const text = (x, y, str, size, cls, anchor) =>
    `<text x="${x}" y="${y}" font-size="${size}" class="${cls || ''}" text-anchor="${anchor || 'start'}">${str}</text>`;

  function rect(x, y, w, h, r, cls) {
    return `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" rx="${r}" class="${cls}"/>`;
  }

  // 음 하나. 주요음은 색 칸 + 율명 두 줄, 그 밖은 어두운 칸
  function chip(cx, cy, w, note, size, plainH) {
    if (note.main) {
      return `<g class="gm-n gm-main-${note.string}">${rect(cx - w / 2, cy - 16, w, 32, 7, '')}` +
        pitchText(note.pitch, cx, n1(cy - 1.5), size, 'gm-b') +
        text(cx, n1(cy + 12.5), note.yul, size - 1.5, 'gm-b', 'middle') + '</g>';
    }
    return `<g class="gm-n gm-plain">${rect(cx - w / 2, cy - plainH / 2, w, plainH, 6, '')}` +
      pitchText(note.pitch, cx, n1(cy + size * 0.3), size) + '</g>';
  }

  // 1괘 경안: 두 음(두 번째는 원표의 괄호 음)
  function twinChip(cx, cy, w, a, b, size) {
    return `<g class="gm-n gm-plain">${rect(cx - w / 2, cy - 16, w, 32, 6, '')}` +
      pitchText(a.pitch, cx, n1(cy - 1.5), size) +
      pitchText(b.pitch, cx, n1(cy + 12), size - 2, 'gm-dim', true) + '</g>';
  }

  function cellAttrs(D, sid, fret) {
    const notes = cellNotes(D, sid, fret);
    const word = { light: '경안', push: '역안', open: '개방현' };
    const label = notes[0].stringName + (fret ? ` ${fret}괘: ` : ' ') +
      notes.map((n) => `${word[n.technique]} ${n.pitch}${n.yul ? ` ${n.yul}` : ''}`).join(', ');
    return { notes, attrs: `class="gm-cell" data-s="${sid}" data-f="${fret}" tabindex="0" role="button" aria-label="${label}"` };
  }

  const STYLE = `
.gm-svg{display:block;-webkit-tap-highlight-color:transparent}
.gm-svg.gm-fluid{width:100%;height:auto}
.gm-svg text{font-family:GmSym,Pretendard,'Apple SD Gothic Neo','Noto Sans KR','Noto Sans CJK KR','Malgun Gothic',sans-serif}
.gm-svg .gm-title{font-family:GmSym,'Gowun Batang','Nanum Myeongjo',AppleMyungjo,'Noto Serif KR','Noto Serif CJK KR',Batang,serif;font-weight:700}
.gm-svg .gm-ink{fill:#211b17}.gm-svg .gm-ink2{fill:#5f554d}
.gm-svg .gm-lit{fill:#f6ecd8}.gm-svg .gm-dim{fill:#c9b395}.gm-svg .gm-b{font-weight:700}
.gm-svg .gm-page{fill:#f5f5f2}
.gm-svg .gm-board{fill:#2b1d16}
.gm-svg .gm-grain{fill:none;stroke:#3a281d;stroke-width:1.2}
.gm-svg .gm-gwae{fill:#d9c094;stroke:#8a6c45;stroke-width:1}
.gm-svg .gm-str{fill:none;stroke:#e6d6ae;stroke-linecap:round}
.gm-svg .gm-anjok{fill:#d9c094;stroke:#8a6c45;stroke-width:1;stroke-linejoin:round}
.gm-svg .gm-daemo{fill:#130c08;stroke:#5a4434;stroke-width:1}
.gm-svg .gm-suldae{stroke:#c7a164;stroke-width:8;stroke-linecap:round}
.gm-svg .gm-plain rect{fill:#3d2b20;stroke:#96806a;stroke-width:1}
.gm-svg .gm-plain text{fill:#f6ecd8}.gm-svg .gm-plain text.gm-dim{fill:#c9b395}
.gm-svg .gm-main-yu rect{fill:#c4412b;stroke:#f6ecd8;stroke-width:1.2}
.gm-svg .gm-main-dae rect{fill:#2d6cb5;stroke:#f6ecd8;stroke-width:1.2}
.gm-svg .gm-main-yu text,.gm-svg .gm-main-dae text{fill:#fff}
.gm-svg .gm-mark-yu{fill:#c4412b}.gm-svg .gm-mark-dae{fill:#2d6cb5}
.gm-svg .gm-cell{cursor:pointer;outline:none}
.gm-svg .gm-hit{fill:transparent}
.gm-svg .gm-sel{fill:none;stroke:transparent;stroke-width:2.5}
@media (hover:hover){.gm-svg .gm-cell:hover .gm-sel{stroke:#8d7350}}
.gm-svg .gm-cell:focus-visible .gm-sel{stroke:#ffd45e;stroke-dasharray:5 3}
.gm-svg .gm-cell.is-selected .gm-sel{stroke:#ffd45e}
.gm-svg.gm-mainonly .gm-cell:not([data-f="0"]) .gm-plain{opacity:.13}`;

  const open = (vb, label, full) => {
    const [, , w, h] = vb.split(' ');
    const size = full ? `class="gm-svg" width="${w}" height="${h}"` : 'class="gm-svg gm-fluid"';
    return `<svg xmlns="http://www.w3.org/2000/svg" ${size} viewBox="${vb}" role="group" aria-label="${label}"><style>${SYM_CSS}${STYLE}</style>`;
  };

  function legend(x, y, size) {
    const item = (dx, cls, label) =>
      `<g class="${cls}">${rect(x + dx, y - 11, 22, 15, 4, '')}</g>` + text(x + dx + 27, y + 1, label, size, 'gm-ink');
    return (w) => item(0, 'gm-main-yu', '유현 주요음') + item(w, 'gm-main-dae', '대현 주요음') +
      item(w * 2, 'gm-plain', '그 밖의 음');
  }

  const SOURCE = '음높이: 국립국악원 국악사전 ‘거문고’ (정악 조율, 2026-12-25 확인)';
  const gueumLine = (D, sid) => D.gueum[sid].map(([f, a, b]) => `${f} ${a}(${b})`).join(' · ');

  /* ---------- 가로형: 연주자가 내려다본 모습 ---------- */
  function renderWide(D, opt = {}) {
    const full = opt.standalone !== false;
    const W = 1200, LEFT = 132, COL = 62;
    const X = (f) => LEFT + COL * (f - 0.5);
    const Y = { mu: 134, ha: 160, sang: 189, dae: 232, yu: 366, mun: 498 };
    let s = open(full ? `0 0 ${W} 606` : `6 82 1188 466`, '거문고 운지표 (가로)', full);

    if (full) {
      s += rect(0, 0, W, 606, 0, 'gm-page');
      s += text(22, 44, '거문고 운지표', 31, 'gm-title gm-ink');
      s += text(22, 70, '정악 조율 · 연주자가 내려다본 모습 · 괘를 짚는 줄은 주로 유현과 대현', 14, 'gm-ink2');
      s += legend(790, 38, 13.5)(132);
      s += text(1186, 68, '줄 위의 칸 = 경안(가볍게 짚기) · 줄 아래 칸 = 역안(밀어 짚기)', 13.5, 'gm-ink2', 'end');
    }

    s += rect(10, 86, 1180, 458, 14, 'gm-board');
    [122, 209, 318, 450, 515].forEach((y, i) => {
      s += `<path class="gm-grain" d="M14 ${y} C 300 ${y - 7 + i} 620 ${y + 8 - i} 1186 ${y - 3}"/>`;
    });
    s += rect(1128, 118, 58, 398, 9, 'gm-daemo');

    // 괘 (유현·대현·괘상청 밑에만 놓인다)
    FRETS.forEach((f) => {
      const w = 15 - (f - 1) * 0.55;
      s += rect(X(f) - w / 2, 176, w, 208, 3, 'gm-gwae');
      s += text(X(f), 110, f + '괘', 13, 'gm-dim gm-b', 'middle');
    });

    // 줄과 안족
    D.strings.forEach((st) => {
      s += `<path class="gm-str" stroke-width="${st.gauge}" d="M112 ${Y[st.id]}H1186"/>`;
    });
    ['mu', 'ha', 'mun'].forEach((id) => {
      s += `<path class="gm-anjok" d="M113 ${Y[id] + 12}L118 ${Y[id] - 4}Q122 ${Y[id] - 8} 126 ${Y[id] - 4}L131 ${Y[id] + 12}H126Q122 ${Y[id]} 118 ${Y[id] + 12}Z"/>`;
    });
    s += `<path class="gm-suldae" d="M1146 326L1174 214"/>`;
    s += text(1157, 346, '술대', 12, 'gm-dim', 'middle');

    // 줄 이름
    D.strings.forEach((st) => {
      const y = Y[st.id];
      if (!st.fretted) {
        const { notes, attrs } = cellAttrs(D, st.id, 0);
        s += `<g ${attrs}>` + rect(16, y - 13, 96, 26, 6, 'gm-hit') + rect(16, y - 13, 96, 26, 6, 'gm-sel') +
          text(22, y + 4.5, st.name, 13.5, 'gm-lit gm-b') +
          chip(88, y, 40, notes[0], 12.5, 20) + '</g>';
        return;
      }
      s += rect(20, y - 10, 6, 20, 2, 'gm-mark-' + st.id);
      s += text(32, y + 5.5, st.name, 17, 'gm-lit gm-b');
      s += text(80, y + 4, '경안', 11.5, 'gm-dim');
      s += text(80, y + 41, '역안', 11.5, 'gm-dim');
    });

    // 음
    ['dae', 'yu'].forEach((sid) => {
      const y = Y[sid];
      FRETS.forEach((f) => {
        const { notes, attrs } = cellAttrs(D, sid, f);
        const light = notes.filter((n) => n.technique === 'light');
        const push = notes.filter((n) => n.technique === 'push');
        const cx = X(f);
        let g = `<g ${attrs}>` + rect(cx - 29, y - 20, 58, 128, 9, 'gm-hit') + rect(cx - 29, y - 20, 58, 128, 9, 'gm-sel');
        g += light.length > 1 ? twinChip(cx, y, 44, light[0], light[1], 13) : chip(cx, y, 44, light[0], 13, 22);
        let top = y + 22;
        push.forEach((n) => {
          const h = n.main ? 32 : 19;
          g += chip(cx, top + h / 2, 44, n, 13, 19);
          top += h + 3;
        });
        s += g + '</g>';
      });
    });

    s += text(LEFT, 532, '← 낮은 음', 12.5, 'gm-dim');
    s += text(628, 532, '모식도 · 괘·안족의 위치와 크기는 실제 비율이 아닙니다', 12.5, 'gm-dim', 'middle');
    s += text(1124, 532, '높은 음 · 술대 치는 쪽 →', 12.5, 'gm-dim', 'end');

    if (full) {
      s += text(22, 570, `<tspan font-weight="700">구음</tspan>　유현 — ${gueumLine(D, 'yu')}　　대현 — ${gueumLine(D, 'dae')}　　술대 역획(거꾸로 뜯기)은 ‘뜰’`, 13, 'gm-ink');
      s += text(22, 593, SOURCE + ' · 산조는 조율이 다릅니다 · 그림은 새로 그린 모식도', 12, 'gm-ink2');
    }
    return s + '</svg>';
  }

  /* ---------- 세로형: 휴대폰용 (가로형을 시계 방향으로 90도 돌린 배치) ---------- */
  function renderTall(D, opt = {}) {
    const full = opt.standalone !== false;
    const W = 390, TOP = 166, ROW = 48, END = TOP + ROW * 16, H = END + 118;
    const RY = (f) => TOP + ROW * (f - 1) + ROW / 2;
    const Xs = { mun: 44, yu: 80, dae: 226, sang: 354, ha: 366, mu: 378 };
    let s = open(full ? `0 0 ${W} ${H}` : `2 104 386 ${END + 36 - 104}`, '거문고 운지표 (세로)', full);

    if (full) {
      s += rect(0, 0, W, H, 0, 'gm-page');
      s += text(10, 32, '거문고 운지표', 25, 'gm-title gm-ink');
      s += text(10, 51, '정악 조율 · 연주자가 내려다본 모습', 12.5, 'gm-ink2');
      s += legend(12, 74, 12)(122);
      s += text(10, 97, '개방현　문현 E♭2 · 괘상청·괘하청 B♭2 · 무현 B♭1', 12, 'gm-ink2');
    }

    s += rect(4, 108, 382, END + 12 - 108, 12, 'gm-board');
    [118, 196, 282, 342].forEach((x, i) => {
      s += `<path class="gm-grain" d="M${x} 112 C ${x - 6 + i * 2} ${n1(END * 0.38)} ${x + 7 - i} ${n1(END * 0.7)} ${x - 2} ${END + 8}"/>`;
    });

    FRETS.forEach((f) => {
      const h = 11 - (f - 1) * 0.45;
      s += rect(60, RY(f) - h / 2, 302, h, 2, 'gm-gwae');
      s += text(20, RY(f) + 5, String(f), 13.5, 'gm-lit gm-b', 'middle');
    });
    D.strings.forEach((st) => {
      s += `<path class="gm-str" stroke-width="${n1(st.gauge * 0.8)}" d="M${Xs[st.id]} 165V${END + 8}"/>`;
    });

    // 줄 이름
    s += text(20, 158, '괘', 11.5, 'gm-dim', 'middle');
    ['yu', 'dae'].forEach((sid) => {
      const x = Xs[sid], name = D.strings.find((q) => q.id === sid).name;
      s += rect(x - 28, 118, 56, 23, 6, 'gm-mark-' + sid);
      s += `<text x="${x}" y="134.5" font-size="14" class="gm-b" fill="#fff" text-anchor="middle">${name}</text>`;
      s += text(x, 158, '경안', 11.5, 'gm-dim', 'middle');
      s += text(x + 70, 158, '역안', 11.5, 'gm-dim', 'middle');
    });
    D.strings.filter((q) => !q.fretted).forEach((st) => {
      const x = Xs[st.id];
      const { attrs } = cellAttrs(D, st.id, 0);
      const half = st.id === 'mun' ? 11 : 6;
      let g = `<g ${attrs}>` + rect(x - half, 112, half * 2, 52, 4, 'gm-hit') + rect(x - half, 112, half * 2, 52, 4, 'gm-sel');
      [...st.name].forEach((ch, i) => { g += text(x, 125 + i * 13, ch, 11, 'gm-lit', 'middle'); });
      s += g + '</g>';
    });

    ['yu', 'dae'].forEach((sid) => {
      const x = Xs[sid];
      FRETS.forEach((f) => {
        const { notes, attrs } = cellAttrs(D, sid, f);
        const light = notes.filter((n) => n.technique === 'light');
        const push = notes.filter((n) => n.technique === 'push');
        const cy = RY(f);
        let g = `<g ${attrs}>` + rect(x - 22, cy - ROW / 2, 142, ROW, 8, 'gm-hit') + rect(x - 22, cy - 21, 142, 42, 8, 'gm-sel');
        g += light.length > 1 ? twinChip(x, cy, 36, light[0], light[1], 12.5) : chip(x, cy, 36, light[0], 12.5, 24);
        push.forEach((n, i) => { g += chip(x + 38 + i * 32, cy, 30, n, 12.5, 24); });
        s += g + '</g>';
      });
    });

    s += text(195, END + 28, '▼ 높은 음 · 술대 치는 쪽　(괘 간격은 실제 비율이 아닙니다)', 11.5, full ? 'gm-ink2' : 'gm-dim', 'middle');
    if (full) {
      s += text(10, END + 55, `<tspan font-weight="700">구음</tspan>　유현: ${gueumLine(D, 'yu')}`, 11.5, 'gm-ink');
      s += text(10, END + 73, `　　　대현: ${gueumLine(D, 'dae')}`, 11.5, 'gm-ink');
      s += text(10, END + 94, SOURCE, 10.5, 'gm-ink2');
      s += text(10, END + 109, '산조는 조율이 다릅니다 · 그림은 새로 그린 모식도', 10.5, 'gm-ink2');
    }
    return s + '</svg>';
  }

  const api = { parseNote, cellNotes, renderWide, renderTall, FRETS };
  root.GeomungoRender = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
