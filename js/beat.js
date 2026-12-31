// 박자: 재생 계획(score.js의 playPlan)을 소리판의 시계에 맞춰 흘린다.
// 0.025초마다 시계를 보고, 곧 날 소리를 미리 맡기고, 두 손을 소리보다 조금 먼저 움직이고, 음이 나는 순간을 알려 준다.
// 화면 타이머로 음을 하나씩 내면 3D를 그리느라 바쁠 때마다 박이 밀린다. 여기서는 때를 모두 첫 음에서 세므로 밀림이 쌓이지 않는다
import { AHEAD, START, handOf, leadOf, strokeAt } from "./score.js";

const TICK = 25, WAIT = 1000; // 시계를 보는 틈, 소리판이 열리기를(또는 다시 흐르기를) 기다리는 가장 긴 때(ms)

export class Beat {
  #r = null; #seq = 0;
  constructor(voice, stage) { this.voice = voice; this.stage = stage; }
  get on() { return !!this.#r; }

  /** plan: 재생 계획, beat: 한 박(초), count: 예비 박의 수, level: 소리의 크기. 사람이 누른 그 자리에서 불러야 휴대폰이 소리를 허락한다.
   *  onNote(지금 치기, 다음 치기), onCount(몇째 예비 박, 끝나면 0), onLit(지금 음에서 몇째 박), onEnd(), onStuck(): 소리판이 멎었다 */
  start(plan, { beat, count = 0, level = 1, onNote, onCount, onLit, onEnd, onStuck }) {
    this.stop(); const seq = ++this.#seq, c = this.voice.wake(), until = performance.now() + WAIT; this.#r = { plan, beat, count, level, onNote, onCount, onLit, onEnd, onStuck, click: 0, book: 0, hand: 0, show: -1, lit: 0, said: 0, timer: 0 };
    this.voice.ready([...new Set(plan.list.map((q) => q.note))]);
    const wait = () => { if (seq !== this.#seq) return; if (c && !this.voice.live && performance.now() < until) setTimeout(wait, 20); else this.#begin(); }; wait();
  }
  /** 멈춘다. 맡겨 둔 소리도 거둔다 */
  stop() { this.#seq++; if (!this.#r) return; clearInterval(this.#r.timer); this.#r = null; this.voice.hush(); }

  /** 시계를 고르고 첫 음이 날 때를 정한다. 소리판을 열 수 없으면 화면의 시계로 소리 없이 간다 */
  #begin() {
    const r = this.#r, { voice } = this; r.sound = voice.live; r.now = r.sound ? () => voice.time : () => performance.now() / 1000; r.seen = r.now(); r.seenAt = performance.now();
    r.t0 = r.seen + START + r.count * r.beat; r.timer = setInterval(() => this.#turn(), TICK); this.#turn();
  }
  #turn() {
    const r = this.#r, { voice, stage } = this; if (!r) return; const { plan, beat } = r, now = r.now(), when = (q) => r.t0 + q.at * beat; let q;
    if (now !== r.seen) { r.seen = now; r.seenAt = performance.now(); } else if (performance.now() - r.seenAt > WAIT) { this.stop(); r.onStuck(); return; } // 전화가 오거나 해서 소리판이 멎은 때
    // 1) 소리: 곧 날 딱 소리와 음을 미리 맡긴다. 화면이 바빠도 소리는 맡긴 때에 난다. 이미 0.1초 넘게 늦은 음은 건너뛴다
    for (; r.click < r.count && r.t0 - (r.count - r.click) * beat < now + AHEAD; r.click++) if (r.sound) voice.click(r.t0 - (r.count - r.click) * beat, r.click === 0);
    for (; (q = strokeAt(plan, r.book)) && when(q) < now + AHEAD; r.book++) if (r.sound && when(q) > now - 0.1) voice.hit(q.note, "so", when(q), r.level);
    // 2) 두 손: 술대가 줄을 놓는 때를 소리에 맞춘다. 그림만 쓰거나 움직임을 줄인 기기에서는 옮기는 모습이 없으므로 조금만 앞선다
    const heard = now - (r.sound ? voice.late : 0), moves = stage.three && !stage.calm; let due = null; // heard: 지금 귀에 닿는 소리의 때
    for (; (q = strokeAt(plan, r.hand)) && heard >= when(q) - (moves ? leadOf(q.gap === null ? null : q.gap * beat) : 0.08); r.hand++) due = q;
    if (due) { const left = Math.max(0.05, when(due) - heard); stage.play(due.note, "so", { lead: left, hand: handOf(left) }); }
    // 3) 알림: 예비 박의 수, 음이 나는 순간, 그 음에서 지나간 박
    if (r.count) { const b = Math.floor((heard - r.t0) / beat + 1e-6) + r.count + 1, said = b > 0 && b <= r.count ? b : 0; if (said !== r.said) { r.said = said; r.onCount(said); } }
    let turned = false; while ((q = strokeAt(plan, r.show + 1)) && heard >= when(q)) { r.show++; turned = true; }
    if (turned) { r.lit = 0; r.onNote(strokeAt(plan, r.show), strokeAt(plan, r.show + 1)); if (this.#r !== r) return; }
    if (!plan.cycle && heard >= r.t0 + plan.beats * beat) { clearInterval(r.timer); this.#r = null; this.#seq++; r.onEnd(); return; } // 마지막 음은 멈추지 않고 제풀에 사라지게 둔다
    if (r.show >= 0) { const lit = Math.floor((heard - when(strokeAt(plan, r.show))) / beat + 1e-6) + 1; if (lit !== r.lit) { r.lit = lit; r.onLit(lit); } }
  }
}
