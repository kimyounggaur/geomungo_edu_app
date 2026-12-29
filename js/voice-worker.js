// 소리를 미리 계산하는 일꾼. 화면이 멈칫하지 않게 따로 돈다
import { render } from "./voice.js";
onmessage = (e) => { for (const [id, n, kind] of e.data) { const y = render(n, kind); postMessage({ id, y }, [y.buffer]); } };
