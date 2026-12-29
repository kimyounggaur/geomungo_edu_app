/* 거문고 운지 데이터 (정악 조율)
 * 출처: 국립국악원 국악사전 「거문고」 https://www.gugak.go.kr/ency/topic/view/88
 *   - 거문고 대현과 유현 음역 / 거문고의 음역 및 조율법 / 거문고의 기본 구음
 * 확인일 2026-12-25. 표의 수치를 옮긴 것이며 원본 도판은 쓰지 않는다.
 */
(function (root) {
  'use strict';

  const GEOMUNGO = {
    tuning: '정악',
    source: {
      name: '국립국악원 국악사전 「거문고」',
      url: 'https://www.gugak.go.kr/ency/topic/view/88',
      checked: '2026-12-25',
    },

    // 연주자 쪽부터 (제1현 → 제6현). gauge = 화면에 그릴 줄 굵기
    strings: [
      { id: 'mun', name: '문현', fretted: false, open: 'E♭2', gauge: 3.8 },
      { id: 'yu', name: '유현', fretted: true, gauge: 2.0 },
      { id: 'dae', name: '대현', fretted: true, gauge: 5.0 },
      { id: 'sang', name: '괘상청', fretted: false, open: 'B♭2', gauge: 2.6 },
      { id: 'ha', name: '괘하청', fretted: false, open: 'B♭2', gauge: 3.0 },
      { id: 'mu', name: '무현', fretted: false, open: 'B♭1', gauge: 3.4 },
    ],

    // 괘별 음높이. 배열 0번이 1괘. light = 경안(가볍게 짚기), push = 역안(밀어 짚기)
    // 1괘 경안의 두 번째 값은 원표에서 괄호로 적힌 음
    frets: {
      dae: {
        light: [
          ['C2', 'D♭2'], ['E♭2'], ['F2'], ['G2'], ['A♭2'], ['B♭2'], ['C3'], ['D3'],
          ['E3'], ['G♭3'], ['A♭3'], ['B♭3'], ['C4'], ['D4'], ['F4'], ['G4'],
        ],
        push: [
          [], ['F2', 'G♭2'], ['G2', 'A♭2'], ['A♭2', 'B♭2'], ['B♭2', 'D♭3'], ['C3', 'E♭3'], ['D♭3', 'E3'], ['E♭3', 'G♭3'],
          ['F3', 'A♭3'], ['G3', 'B♭3'], ['B♭3', 'D♭4'], ['C4', 'E♭4'], ['D4', 'F4'], ['E4', 'G4'], ['G4', 'B♭4'], ['A4', 'C5'],
        ],
      },
      yu: {
        light: [
          ['G2', 'A♭2'], ['B♭2'], ['C3'], ['D3'], ['E3'], ['G♭3'], ['G3'], ['A3'],
          ['B3'], ['D♭4'], ['E♭4'], ['F4'], ['G4'], ['A4'], ['B4'], ['D5'],
        ],
        push: [
          [], ['C3', 'E♭3'], ['D♭3', 'E3'], ['E♭3', 'G♭3'], ['F3', 'A♭3'], ['G3', 'B♭3'], ['A♭3', 'B♭3', 'B♮3'], ['B♭3', 'C4', 'D♭4'],
          ['C4', 'E♭4'], ['E♭4', 'G♭4'], ['F4', 'A♭4'], ['G4', 'A♭4', 'B♭4'], ['B♭4', 'C5'], ['C5', 'D♭5'], ['D♭5', 'E♭5', 'E♮5'], ['F5', 'G♭5'],
        ],
      },
    },

    // 원표에서 색칠된 칸 = 정악에서 주로 쓰는 음: [괘, 누르는 법, 음이름, 율명]
    main: {
      dae: [
        [2, 'light', 'E♭2', '황'], [3, 'light', 'F2', '태'], [4, 'push', 'A♭2', '중'], [5, 'push', 'B♭2', '임'],
        [6, 'push', 'C3', '남'], [7, 'push', 'D♭3', '무'], [8, 'push', 'E♭3', '황'], [9, 'push', 'F3', '태'],
      ],
      yu: [
        [2, 'push', 'C3', '남'], [3, 'push', 'D♭3', '무'], [4, 'push', 'E♭3', '황'], [5, 'push', 'F3', '태'],
        [6, 'push', 'G3', '고'], [7, 'push', 'A♭3', '중'], [8, 'push', 'B♭3', '임'], [9, 'push', 'C4', '남'],
        [10, 'light', 'D♭4', '무'], [11, 'light', 'E♭4', '황'], [12, 'light', 'F4', '태'],
      ],
    },

    // 구음은 손가락에 따라 정해진다: [손가락, 구음, 자출 구음]
    gueum: {
      dae: [['중지', '덩', '러'], ['검지', '둥', '루'], ['엄지', '등', '르']],
      yu: [['약지', '당', '라'], ['검지', '동', '로'], ['엄지', '징', '리']],
    },
  };

  root.GEOMUNGO = GEOMUNGO;
  if (typeof module !== 'undefined' && module.exports) module.exports = GEOMUNGO;
})(typeof window !== 'undefined' ? window : globalThis);
