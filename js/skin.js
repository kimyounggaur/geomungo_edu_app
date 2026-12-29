// 피부와 손톱 재질(three.js r170). 소금 화면에서 정한 손 재질을 뼈로 움직이는 GLB 손에 맞게 옮겼다.
// 정점 값: color(그늘과 팔 끝의 투명도), press와 ring(줄이나 술대에 눌려 핏기가 빠진 자리와 그 둘레)
import * as THREE from 'three';

// 그림자 가장자리를 화소마다 돌린 열여섯 점으로 흐린다(모든 재질에 함께 쓴다). shadow.radius는 그림자 그림의 비율이다
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace(/shadow = texture2DCompare\( shadowMap, shadowCoord\.xy, shadowCoord\.z \);/g, `{
    float turn = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), sum = 0.0;
    for (int i = 0; i < 16; i++) { float r = sqrt((float(i) + 0.5) / 16.0), t = float(i) * 2.399963 + turn; sum += texture2DCompare(shadowMap, shadowCoord.xy + shadowRadius * r * vec2(cos(t), sin(t)), shadowCoord.z); }
    shadow = sum / 16.0; }`);
const wrap = { value: new THREE.Vector3(0.36, 0.17, 0.11) }; // 빛이 살 속에서 번져 그늘 쪽으로 넘어가는 정도(빨강이 가장 멀리 간다)
export function handMaterial(src, nail) {
  const m = new THREE.MeshPhysicalMaterial({ name: src.name, map: src.map, normalMap: src.normalMap, normalScale: src.normalScale.clone(), roughnessMap: src.roughnessMap, roughness: 1, metalness: 0, clearcoat: nail ? 0.55 : 0.1, clearcoatRoughness: nail ? 0.14 : 0.4, vertexColors: true, transparent: !nail });
  m.onBeforeCompile = (sh) => {
    const C = THREE.ShaderChunk; sh.uniforms.uWrap = wrap;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n attribute float press, ring; varying float vPress, vRing;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vPress = press; vRing = ring;');
    const direct = C.lights_physical_pars_fragment.replace(/reflectedLight\.directDiffuse \+= irradiance \* BRDF_Lambert\( material\.diffuseColor \);\s*\}/, `
      float nA = dot(geometryNormal, directLight.direction), nB = dot(gSoftN, directLight.direction);
      vec3 nl = vec3(mix(nA, nB, 0.92), mix(nA, nB, 0.55), mix(nA, nB, 0.12)), dw = clamp((nl + uWrap) / (1.0 + uWrap), 0.0, 1.0);
      reflectedLight.directDiffuse += dw * dw * (vec3(1.0) + 0.35 * uWrap) * directLight.color * BRDF_Lambert( material.diffuseColor );
    }`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n uniform vec3 uWrap; varying float vPress, vRing; vec3 gSoftN; float gShade = 1.0;')
      .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= mix(vec3(1.0), vec3(1.18, 1.25, 1.15), clamp(vPress, 0.0, 1.0)) * mix(vec3(1.0), vec3(1.03, 0.92, 0.92), clamp(vRing, 0.0, 1.0));')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec3 eye = normalize(vViewPosition); normal = normalize(mix(normal, nonPerturbedNormal, 0.75 * (1.0 - smoothstep(0.1, 0.5, dot(nonPerturbedNormal, eye))))); normal = normalize(normal + eye * max(0.0, 0.1 - dot(normal, eye)));
        gSoftN = normalize(mix(nonPerturbedNormal, normal, 0.28));`)
      .replace('#include <lights_physical_pars_fragment>', direct)
      .replace('#include <lights_fragment_begin>', C.lights_fragment_begin.replace(/directLight\.color \*= \( directLight\.visible && receiveShadow \) \? (getShadow\([^;]*\)) : 1\.0;/g, 'gShade = ( directLight.visible && receiveShadow ) ? $1 : 1.0; directLight.color *= mix( vec3( 0.07, 0.04, 0.03 ), vec3( 1.0 ), pow( vec3( gShade ), vec3( 0.84, 0.96, 1.03 ) ) );'))
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        float occ = clamp(1.0 - (1.0 - vColor.g) / 0.62, 0.0, 1.0), gloss = clamp(occ * occ * 1.1, 0.0, 1.0);
        reflectedLight.indirectDiffuse *= mix(vec3(1.13, 0.96, 0.88), vec3(1.05, 0.99, 0.95), gShade); // 그늘진 살도 둘레 살에서 번진 붉은 빛을 받는다(그대로 두면 그림자가 멍처럼 잿빛이 된다)
        float calm = gloss * mix(0.45, 1.0, gShade); reflectedLight.indirectSpecular *= calm; reflectedLight.directSpecular *= mix(1.0, gloss, 0.5); clearcoatSpecularIndirect *= calm; clearcoatSpecularDirect *= mix(1.0, gloss, 0.5);`);
  };
  return m;
}
// 자리가 같은 정점을 묶고 이웃을 찾아 둔다(눌린 자리의 둘레를 부드럽게 넓힐 때 쓴다)
export function neighbours(geo) {
  const p = geo.attributes.position, n = p.count, key = new Map(), w = new Int32Array(n); let k = 0;
  for (let i = 0; i < n; i++) { const s = `${p.getX(i).toFixed(5)},${p.getY(i).toFixed(5)},${p.getZ(i).toFixed(5)}`; let q = key.get(s); if (q === undefined) key.set(s, (q = k++)); w[i] = q; }
  const ix = geo.index, a = [], b = []; for (let i = 0; i < ix.count; i += 3) for (let e = 0; e < 3; e++) { a.push(w[ix.getX(i + e)]); b.push(w[ix.getX(i + (e + 1) % 3)]); }
  const c = new Float32Array(k); for (let i = 0; i < a.length; i++) { c[a[i]]++; c[b[i]]++; }
  return { w, k, blur(v, times) { for (let t = 0; t < times; t++) { const s = new Float32Array(k); for (let i = 0; i < a.length; i++) { s[a[i]] += v[b[i]]; s[b[i]] += v[a[i]]; } for (let i = 0; i < k; i++) v[i] = 0.5 * v[i] + 0.5 * s[i] / Math.max(1, c[i]); } return v; } };
}
// raw: 정점마다 눌린 정도(0~1) → 살과 둘레의 값
export function pressed(nb, raw) {
  const v = new Float32Array(nb.k); for (let i = 0; i < raw.length; i++) v[nb.w[i]] = Math.max(v[nb.w[i]], raw[i]);
  const p = nb.blur(v, 2), r = nb.blur(p.slice(), 9), n = raw.length, P = new Uint8Array(n), Q = new Uint8Array(n), c = (x) => Math.min(1, Math.max(0, x));
  for (let i = 0; i < n; i++) { const a = p[nb.w[i]], b = r[nb.w[i]]; P[i] = 255 * c(a * 1.15); Q[i] = 255 * c(b * 2.0) * (1 - c(a * 1.5)); } return { P, Q };
}
// 위는 밝고 아래는 어두운 방
export function studio(renderer) {
  const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer), c = document.createElement("canvas"); c.width = 4; c.height = 256;
  const x = c.getContext("2d"), g = x.createLinearGradient(0, 0, 0, 256);
  for (const [p, v] of [[0, "#eef1ee"], [0.25, "#c4cbc6"], [0.45, "#87918b"], [0.6, "#5e6259"], [0.8, "#83796a"], [1, "#958672"]]) g.addColorStop(p, v);
  x.fillStyle = g; x.fillRect(0, 0, 4, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 32), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide })));
  const panel = (w, h, color, k, at) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide })); p.position.set(...at); p.lookAt(0, 0, 0); s.add(p); };
  panel(7, 6, 0xfff4e8, 4.6, [-6, 7, 6]); panel(3, 7, 0xe9f2ee, 2.0, [9, 3, 2]); panel(9, 3, 0xffffff, 1.8, [1, 8, -6]);
  const e = pm.fromScene(s, 0.02).texture; pm.dispose(); return e;
}
