// 거문고와 두 손의 3D. 파일 하나(뼈, 눌린 살, 짚은 줄, 자세 클립이 든 GLB)를 열어 정해 준 자세와 시점으로 그린다.
// 왼손과 오른손은 따로 움직인다. 그래서 개방현을 칠 때 왼손은 짚던 자리에 그대로 있다.
import * as THREE from "three";
import { GLTFLoader } from "../vendor/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "../vendor/libs/meshopt_decoder.module.js";
import { handMaterial, neighbours, pressed, studio } from "./skin.js";

const ease = (t) => t * t * (3 - 2 * t), clamp01 = (t) => Math.min(1, Math.max(0, t)), V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const RIGHT = { mun: "open_mun_Eb2", yu: "p4_yu04_Eb3", dae: "p4_dae04_Ab2", sang: "open_sang_Bb2", ha: "open_ha_Bb2", mu: "open_mu_Bb1" }; // 줄마다 오른손 자세를 가져올 클립
const RING = 1.1; // 화면에서 줄이 떨리는 때(초)

export class Scene3D {
  static async open(data) { const s = new Scene3D(); await s.#build(data); return s; }

  async #build(data) {
    const canvas = this.canvas = document.createElement("canvas"), g = this.gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    g.toneMapping = THREE.ACESFilmicToneMapping; g.shadowMap.enabled = true; g.shadowMap.type = THREE.BasicShadowMap; g.autoClear = false; // 부드러운 그림자는 skin.js가 그린다
    const S = this.scene = new THREE.Scene(); S.environment = studio(g); S.environmentIntensity = 0.62; // 위는 밝고 아래는 어두운 방
    const key = this.key = new THREE.DirectionalLight(0xfff1e2, 2.1), rim = this.rim = new THREE.DirectionalLight(0xe8f1ff, 0.6);
    key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.0012; key.shadow.camera.near = 0.1; key.shadow.camera.far = 2.4; S.add(key, key.target, rim, rim.target);

    const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data, ""); S.add(gltf.scene);
    const node = this.node = {}, mats = new Set(); this.skins = [];
    gltf.scene.traverse((o) => {
      node[o.name] = o; if (!o.isMesh) return; o.frustumCulled = false; o.castShadow = o.receiveShadow = true;
      if (/^(Skin|Nail)_/.test(o.material.name)) { o.material = handMaterial(o.material, o.material.name[0] === "N"); this.skins.push(o.material); }
      mats.add(o.material); if (/Soundboard|Body|Head|Daemo|_nails/.test(o.name)) o.castShadow = false;
    });
    for (const m of mats) { m.envMapIntensity = m.name === "GolmuLeather" ? 1.9 : 1; for (const t of [m.map, m.normalMap, m.roughnessMap]) if (t) t.anisotropy = 8; m.needsUpdate = true; }

    S.updateMatrixWorld(true); this.#arms(); this.#veils(); this.#blanch(); this.#clips(gltf);
    this.cam = new THREE.PerspectiveCamera(); this.cam.matrixAutoUpdate = false; this.#masks();
  }

  // 팔뚝은 손목 뒤 170~250mm에서 서서히 사라진다. 정점 색에는 손가락 사이의 그늘이 들어 있다
  #arms() {
    this.hand = {}; const { node } = this;
    for (const [side, n, p] of [["L", "LeftHand", "L_"], ["R", "RightHand", "R_"]]) {
      const o = node[n + "_mesh"], g = o.geometry, w = node[p + "wrist"].getWorldPosition(V3()), d = node[p + "forearm"].getWorldPosition(V3()).sub(w).normalize(), c = g.attributes.position.count, q = g.attributes.color, a = new Uint8Array(c * 4), v = V3(); o.skeleton.update();
      for (let i = 0; i < c; i++) { o.getVertexPosition(i, v); const k = clamp01((v.applyMatrix4(o.matrixWorld).sub(w).dot(d) - 0.17) / 0.08); a[i * 4] = q.getX(i) * 255; a[i * 4 + 1] = q.getY(i) * 255; a[i * 4 + 2] = q.getZ(i) * 255; a[i * 4 + 3] = Math.round(255 * (1 - ease(k))); }
      g.setAttribute("color", new THREE.BufferAttribute(a, 4, true));
      for (const h of [o, node[n + "_nails"]]) for (const k of ["press", "ring"]) h.geometry.setAttribute(k, new THREE.BufferAttribute(new Uint8Array(h.geometry.attributes.position.count), 1, true));
      this.hand[side] = { o, g, nb: neighbours(g), at: {} };
    }
  }

  // 손을 비쳐 보일 때 깊이만 먼저 그려 두면 가장 앞의 겉면 한 겹만 비친다. 없으면 겹친 손가락이 얼룩진다
  #veils() {
    const n = this.node; this.veil = [n.LeftHand_mesh, n.LeftHand_nails, n.RightHand_mesh, n.RightHand_nails].map((o) => {
      const v = new THREE.SkinnedMesh(o.geometry, new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
      v.bind(o.skeleton, o.bindMatrix); v.morphTargetInfluences = o.morphTargetInfluences; v.morphTargetDictionary = o.morphTargetDictionary; v.position.copy(o.position); v.quaternion.copy(o.quaternion); v.scale.copy(o.scale); v.frustumCulled = false; v.renderOrder = 1; o.renderOrder = 2; v.visible = false; o.parent.add(v); return v;
    });
  }

  // 줄에 눌린 살은 핏기가 빠져 옅어진다: 눌린 모양(press_…)이 큰 자리에서 구한다
  #blanch() {
    const { L, R } = this.hand, n = L.g.attributes.position.count; this.none = { P: new Uint8Array(n), Q: new Uint8Array(n) };
    const s = this.node.Suldae, q = s.getWorldPosition(V3()), u = V3(0, 0, 1).transformDirection(s.matrixWorld), raw = new Float32Array(R.g.attributes.position.count), v = V3(); // 오른손은 쥔 모양이 하나다: 술대에 닿은 살
    for (let i = 0; i < raw.length; i++) { R.o.getVertexPosition(i, v); v.applyMatrix4(R.o.matrixWorld).sub(q); const l = v.dot(u); raw[i] = l < 0.02 || l > 0.19 ? 0 : clamp01((0.0053 - v.addScaledVector(u, -l).length()) / 0.0009); }
    const r = pressed(R.nb, raw); R.g.attributes.press.array.set(r.P); R.g.attributes.ring.array.set(r.Q);
  }
  #pale(clip) {
    const L = this.hand.L, k = "press_" + clip.replace(/_[A-G]b?\d$/, ""), t = L.o.morphTargetDictionary[k]; if (t === undefined) return this.none; if (L.at[k]) return L.at[k];
    const q = L.g.morphAttributes.position[t], raw = new Float32Array(q.count); let top = 1e-9; for (let i = 0; i < q.count; i++) { raw[i] = Math.hypot(q.getX(i), q.getY(i), q.getZ(i)); top = Math.max(top, raw[i]); }
    for (let i = 0; i < raw.length; i++) raw[i] = Math.min(1, (raw[i] / top) * 1.2) ** 0.8; return (L.at[k] = pressed(L.nb, raw));
  }

  // 자세 클립을 왼손(짚은 줄과 골무까지)과 오른손으로 나눈다. 치는 클립은 RightStroke 마디만 움직여서 자세와 섞이지 않는다
  #clips(gltf) {
    const n = this.node, right = /^(RightHand|R_)/, info = Object.fromEntries(gltf.parser.json.animations.map((q) => [q.name, q.extras]));
    this.mix = new THREE.AnimationMixer(gltf.scene); this.beat = new THREE.AnimationMixer(gltf.scene); this.L = {}; this.R = {}; this.hit = {}; this.at = { L: {}, R: {} };
    const still = (name, tracks) => { const a = this.mix.clipAction(new THREE.AnimationClip(name, 1, tracks)); a.play(); a.setEffectiveWeight(0); return a; }, spot = (c, k) => { const t = c.tracks.find((q) => q.name === k + ".position"); return V3().fromArray(t.values); };
    for (const c of gltf.animations) {
      if (/^(so|tteul)_/.test(c.name)) { const a = this.beat.clipAction(c); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; this.hit[c.name] = { a, len: c.duration, ...info[c.name] }; continue; }
      if (!/^open_|^rest/.test(c.name) || c.name === "open_mun_Eb2") { this.L[c.name] = still("L_" + c.name, c.tracks.filter((t) => !right.test(t.name))); this.at.L[c.name] = spot(c, "LeftHand"); }
      for (const s in RIGHT) if (RIGHT[s] === c.name) { this.R[s] = still("R_" + s, c.tracks.filter((t) => right.test(t.name))); this.at.R[s] = spot(c, "RightHand"); }
    }
    const wrap = (o) => { const g = new THREE.Group(); o.parent.add(g); g.add(o); return g; }; this.up = { L: wrap(n.LeftHand), R: wrap(n.RightStroke) }; // 자리를 옮길 때 손을 드는 묶음
  }
  /** 두 자세 사이의 거리(m) */
  gap(side, a, b) { const p = this.at[side]; return p[a] && p[b] ? p[a].distanceTo(p[b]) : 0; }

  /** 손의 자세. l과 r은 { from, to, t(0~1), lift(m) } */
  pose(l, r) {
    for (const [set, q] of [[this.L, l], [this.R, r]]) for (const k in set) set[k].setEffectiveWeight(k === q.to ? (q.from === q.to ? 1 : q.t) : k === q.from ? 1 - q.t : 0);
    this.mix.setTime(0.5); const up = (q) => (q.t < 1 ? q.lift * Math.sin(Math.PI * q.t) : 0); this.up.L.position.set(0, up(l), up(l) * 0.3); this.up.R.position.set(0, up(r), 0);
    const tone = l.from + l.to + l.t; if (tone === this.tone) return; this.tone = tone;
    const a = this.#pale(l.from), b = this.#pale(l.to), P = this.hand.L.g.attributes.press, Q = this.hand.L.g.attributes.ring; for (let i = 0; i < P.count; i++) { P.array[i] = a.P[i] + (b.P[i] - a.P[i]) * l.t; Q.array[i] = a.Q[i] + (b.Q[i] - a.Q[i]) * l.t; } P.needsUpdate = Q.needsUpdate = true;
  }

  /** 술대로 치는 순간. name: so_yu 따위, t: 클립의 시각(초), v: 줄을 놓은 뒤 지난 때, fret: 짚은 괘, join: 앞 동작과 잇는 정도(0~1) */
  strike(name, t, v, fret, join = 1) {
    const h = this.hit[name], o = this.node.RightStroke, s = name && this.node["String_" + name.split("_")[1]]; if (this.on && this.on !== s) this.#calm(this.on); this.on = s || null;
    for (const k in this.hit) if (this.hit[k] !== h) this.hit[k].a.stop();
    if (!h) { o.position.set(0, 0, 0); o.quaternion.identity(); return; }
    const p0 = this.p0, q0 = this.q0; h.a.reset().play(); this.beat.setTime(Math.min(t, h.len - 1e-4)); if (join < 1 && p0) { o.position.lerpVectors(p0, o.position.clone(), join); o.quaternion.copy(q0.clone().slerp(o.quaternion.clone(), join)); }
    this.#calm(s); const d = s.morphTargetDictionary, w = s.morphTargetInfluences, P = h.pluck; // 술대에 밀렸다가 놓이면 짚은 괘까지가 떨린다
    if (t > P.times[0] && t < P.times.at(-1)) { let i = 1; while (P.times[i] < t) i++; const u = (t - P.times[i - 1]) / (P.times[i] - P.times[i - 1]); w[d[P.morph]] = P.weights[i - 1] * (1 - u) + P.weights[i] * u; }
    if (v > 0 && v < RING) w[d[fret ? "vib_" + String(fret).padStart(2, "0") : "vib_open"]] = h.vibration.amplitude * (P.morph === "pluck_so" ? 1 : -1) * Math.cos(2 * Math.PI * h.vibration.hz * v) * Math.exp(-v / h.vibration.decaySeconds);
  }
  /** 다음 치기가 이어받을 수 있게 지금 술대의 자리를 적어 둔다 */
  keep() { this.p0 = this.node.RightStroke.position.clone(); this.q0 = this.node.RightStroke.quaternion.clone(); }
  #calm(o) { const d = o.morphTargetDictionary, w = o.morphTargetInfluences; for (const k in d) if (/^(pluck|vib)_/.test(k)) w[d[k]] = 0; }

  glass(on) { for (const v of this.veil) v.visible = on; for (const m of this.skins) { m.transparent = on || m.name[0] === "S"; m.opacity = on ? 0.42 : 1; m.depthWrite = !on; m.needsUpdate = true; } }
  golmu(on) { this.node.Golmu.visible = this.node.Golmu_stitch.visible = on; }

  // 창의 둥근 모서리: 모서리에 깊이만 적어 두면 그 자리에는 아무것도 그려지지 않는다. 겹친 작은 창은 바탕색도 칠한다
  #masks() {
    const quad = (body, extra) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { size: { value: new THREE.Vector2() }, r: { value: 0 }, a: { value: new THREE.Color() }, b: { value: new THREE.Color() } }, vertexShader: "varying vec2 q; void main() { q = uv; gl_Position = vec4(position.xy, -1.0, 1.0); }", fragmentShader: `uniform vec2 size; uniform float r; uniform vec3 a, b; varying vec2 q; float out_() { vec2 p = abs(q - 0.5) * size - size * 0.5 + r; return length(max(p, 0.0)) - r; } void main() { ${body} }`, ...extra })); m.frustumCulled = false; const s = new THREE.Scene(); s.add(m); return { s, u: m.material.uniforms }; };
    this.edge = quad("if (out_() < 0.0) discard; gl_FragColor = vec4(0.0);", { colorWrite: false, depthFunc: THREE.AlwaysDepth });
    this.fill = quad("if (out_() > 0.0) discard; gl_FragColor = vec4(mix(b, a, q.y), 1.0);", { depthTest: false, depthWrite: false, toneMapped: false }); this.flat = new THREE.Camera();
  }
  size(w, h, dpr) { if (this.w === w && this.h === h && this.d === dpr) return; Object.assign(this, { w, h, d: dpr }); this.gl.setPixelRatio(dpr); this.gl.setSize(w, h, false); }

  /** 창마다 그린다. 창: { x, y, W, H(px), s(1mm의 크기), ox, oy(바라보는 곳의 자리), b: { x, y, z, eye, at }(mm), dist, round, fill } */
  render(panes) {
    const g = this.gl, c = this.cam; g.setScissorTest(false); g.setViewport(0, 0, this.w, this.h); g.clear(); g.setScissorTest(true);
    for (const p of panes) {
      const y = this.h - p.y - p.H, k = 0.001, near = 0.12, far = p.dist * k + 1.1, n = near / (p.dist * k) / p.s * k; g.setViewport(p.x, y, p.W, p.H); g.setScissor(p.x, y, p.W, p.H); g.clearDepth();
      if (p.round) for (const q of p.fill ? [this.fill, this.edge] : [this.edge]) { q.u.size.value.set(p.W, p.H); q.u.r.value = p.round; if (p.fill) { q.u.a.value.set(p.fill[0]).convertLinearToSRGB(); q.u.b.value.set(p.fill[1]).convertLinearToSRGB(); } g.render(q.s, this.flat); }
      const { x, y: u, z, eye, at } = p.b; c.matrix.set(x[0], u[0], z[0], eye[0] * k, x[1], u[1], z[1], eye[1] * k, x[2], u[2], z[2], eye[2] * k, 0, 0, 0, 1); c.matrixWorldNeedsUpdate = true; c.near = near; c.far = far;
      c.projectionMatrix.makePerspective(-p.ox * n, (p.W - p.ox) * n, p.oy * n, -(p.H - p.oy) * n, near, far); c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
      this.#light(p.b, at.map((q) => q * k), Math.min(0.55, Math.max(0.2, (Math.max(p.W, p.H) / p.s) * 0.62 * k))); g.render(this.scene, c);
    }
    g.setScissorTest(false);
  }
  #light({ x, y, z }, f, r) { // 빛은 보는 사람을 따라간다
    const F = V3(...f), put = (l, a, b, c) => { l.target.position.copy(F); l.position.copy(F).addScaledVector(V3(...x), a).addScaledVector(V3(...y), b).addScaledVector(V3(...z), c); }, k = this.key.shadow.camera;
    put(this.key, -0.42, 0.72, 0.62); put(this.rim, 0.6, 0.35, -0.35); this.key.shadow.radius = 0.0021 / r; k.left = k.bottom = -r; k.right = k.top = r; k.updateProjectionMatrix();
  }
  /** 한 장면을 그리는 데 걸리는 때(ms) */
  speed(panes) { const g = this.gl.getContext(), px = new Uint8Array(4), t = performance.now(); this.render(panes); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); return performance.now() - t; }
  /** 느린 기기: 그림자와 화소를 줄인다 */
  lighten() { this.key.shadow.mapSize.set(1024, 1024); this.key.shadow.map?.dispose(); this.key.shadow.map = null; this.light = true; }
  dispose() { this.scene.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const v of Object.values(o.material)) v?.isTexture && v.dispose(); o.material.dispose(); }); this.gl.dispose(); this.gl.forceContextLoss(); this.canvas.remove(); }
}
