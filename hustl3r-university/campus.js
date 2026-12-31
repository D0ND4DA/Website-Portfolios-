// The walk: a three.js campus whose camera is driven by scroll. Units are metres; north is -z.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const tour = $('tour');
const STOPS = [0, .5, 1];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
// Reads a value off a list of [progress, value] keyframes.
function track(keys, p) {
  for (let i = 1; i < keys.length; i++) if (p <= keys[i][0]) return mix(keys[i - 1][1], keys[i][1], ease(keys[i - 1][0], keys[i][0], p));
  return keys[keys.length - 1][1];
}

function walkTo(stop) {
  const y = tour.offsetTop + STOPS[stop] * (tour.offsetHeight - innerHeight) + (stop === 2 ? innerHeight : 0);
  scrollTo({ top: y, behavior: calm ? 'auto' : 'smooth' });
}
document.querySelectorAll('[data-stop]').forEach((b) => (b.onclick = () => walkTo(+b.dataset.stop)));
document.querySelectorAll('[href="#gates"]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); walkTo(0); }));
// Skipping goes straight there rather than fast-forwarding the whole walk.
document.querySelector('.skip').addEventListener('click', (e) => { e.preventDefault(); $('store').scrollIntoView({ behavior: 'instant' }); $('store').focus({ preventScroll: true }); });

function buildCampus() {
  const T = THREE;
  const renderer = new T.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  const scene = new T.Scene(); scene.fog = new T.Fog('#9fc4c4', 30, 150);
  const cam = new T.PerspectiveCamera(48, 1, .1, 400);

  const tex = (canvas, rx, ry) => {
    const t = new T.CanvasTexture(canvas); t.anisotropy = 8;
    if (rx) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); }
    return t;
  };
  const paint = (color, o) => new T.MeshLambertMaterial({ color, ...o });
  const M = {
    white: paint('#f7f0de'), stone: paint('#d9cfb8'), iron: paint('#1b2740'), roof: paint('#3b4a63'), copper: paint(INK.teal),
    brass: new T.MeshPhongMaterial({ color: '#d9a24e', specular: '#fff0c0', shininess: 60, side: T.DoubleSide }),
    bark: paint('#5a4740'), teal: paint(INK.teal), brickFlat: paint('#fff', { map: tex(brickTile(WALL), 4, 4) }),
  };
  const put = (geo, mat, x, y, z, parent = scene) => {
    const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
  };
  const box = (w, h, d, mat, x, y, z, parent) => put(new T.BoxGeometry(w, h, d), mat, x, y, z, parent);
  const rod = (r, h, mat, x, y, z, parent, r2 = r, n = 12) => put(new T.CylinderGeometry(r2, r, h, n), mat, x, y, z, parent);
  // A flat cut-out with transparent edges that still casts the right shadow.
  const cut = (canvas, w, h, x, y, z, parent, lit = false) => {
    const map = tex(canvas);
    const mat = new (lit ? T.MeshLambertMaterial : T.MeshBasicMaterial)({ map, color: '#f4f1ea', alphaTest: .5, side: T.DoubleSide });
    const m = put(new T.PlaneGeometry(w, h), mat, x, y, z, parent);
    m.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map, alphaTest: .5 });
    return m;
  };
  const dummy = new T.Object3D(), tint = new T.Color();
  const many = (geo, mat, list, shadow = true) => {
    const m = new T.InstancedMesh(geo, mat, list.length);
    list.forEach((f, i) => { dummy.position.set(0, 0, 0); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); f(dummy, i); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); });
    m.castShadow = shadow; m.receiveShadow = shadow; m.frustumCulled = false; scene.add(m); return m;
  };

  // Light and sky
  const sun = new T.DirectionalLight('#ffd9b0', .8); sun.position.set(-46, 34, 26); sun.target.position.set(0, 0, -26);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0012; sun.shadow.normalBias = .04;
  Object.assign(sun.shadow.camera, { left: -52, right: 52, top: 48, bottom: -48, near: 1, far: 150 });
  const air = new T.HemisphereLight('#a9cfe0', '#54706a', .7);
  scene.add(sun, sun.target, air);
  const sky = new T.Mesh(new T.SphereGeometry(300, 24, 24), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false,
    uniforms: { a: { value: new T.Color() }, b: { value: new T.Color() }, c: { value: new T.Color() } },
    vertexShader: 'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying float h;uniform vec3 a,b,c;void main(){vec3 k=mix(c,b,smoothstep(0.,.16,h));gl_FragColor=vec4(mix(k,a,smoothstep(.1,.62,h)),1.);}',
  }));
  scene.add(sky);
  const treeline = new T.Mesh(new T.CylinderGeometry(130, 130, 24, 48, 1, true), new T.MeshBasicMaterial({ map: tex(drawTreeline(), 5, 1), transparent: true, side: T.BackSide, fog: false }));
  treeline.position.set(0, 9, -25); scene.add(treeline);

  // Ground, brick walk and the crest set into the plaza
  const flat = (geo, mat, x, y, z) => { const m = put(geo, mat, x, y, z); m.rotation.x = -Math.PI / 2; m.castShadow = false; return m; };
  flat(new T.PlaneGeometry(320, 320), paint('#fff', { map: tex(drawGrass(), 60, 60) }), 0, 0, -25);
  const pave = brickTile(PAVE);
  flat(new T.PlaneGeometry(4.6, 86), paint('#fff', { map: tex(pave, 2.3, 43) }), 0, .02, -8);
  flat(new T.PlaneGeometry(60, 3.4), paint('#fff', { map: tex(pave, 30, 1.7) }), 0, .025, -31);
  for (const s of [-1, 1]) box(.22, .14, 86, M.stone, s * 2.4, .05, -8);
  flat(new T.CircleGeometry(6.6, 64), M.stone, 0, .04, -31);
  flat(new T.CircleGeometry(6.2, 64), paint('#fff', { map: tex(pave, 6, 6) }), 0, .05, -31);
  flat(new T.CircleGeometry(3.7, 64), M.stone, 0, .06, -31);
  const inlay = cut(sheet(1024, 860, (g) => drawLogo(g, 512, 4, 1000)), 6, 5.04, 0, .07, -31); inlay.rotation.x = -Math.PI / 2; inlay.castShadow = false;

  const blade = new T.BufferGeometry();
  blade.setAttribute('position', new T.Float32BufferAttribute([-.05, 0, 0, .05, 0, 0, .06, .34, .03, .02, 0, .05, .1, 0, .02, -.05, .26, .06], 3));
  const blades = many(blade, new T.MeshBasicMaterial({ side: T.DoubleSide }), Array.from({ length: 5200 }, () => (d) => {
    const s = rnd() < .5 ? -1 : 1; d.position.set(s * (2.55 + rnd() ** 2 * 15), 0, between(-46, 24)); d.rotation.y = rnd() * 6.3; d.scale.setScalar(between(.5, 1.25));
    if (Math.hypot(d.position.x, d.position.z + 31) < 6.8 || Math.abs(d.position.z + 31) < 1.9) d.scale.setScalar(0.001);
  }), false);
  for (let i = 0; i < 5200; i++) blades.setColorAt(i, tint.set(['#4f8a72', '#3e7263', '#6aa381', '#5b9478'][i % 4]));

  // Front wall and gates (z = 14)
  const GZ = 14;
  for (const s of [-1, 1]) {
    const wall = box(36, 1.1, .5, paint('#fff', { map: tex(brickTile(WALL), 18, .55) }), s * 22, .55, GZ);
    wall.castShadow = true; box(36, .14, .66, M.stone, s * 22, 1.17, GZ);
    box(36, .07, .07, M.iron, s * 22, 2.95, GZ); box(36, .07, .07, M.iron, s * 22, 1.5, GZ);
    const pier = paint('#fff', { map: tex(brickTile(WALL), .75, 2.5) });
    box(1.3, 5, 1.3, pier, s * 4.05, 2.5, GZ); box(1.6, .22, 1.6, M.stone, s * 4.05, 5.1, GZ); box(1.45, .5, 1.45, M.stone, s * 4.05, .25, GZ);
    for (let k = 1; k < 5; k++) { box(.95, 3.4, .95, M.brickFlat, s * (3.75 + k * 8), 1.7, GZ); box(1.15, .18, 1.15, M.stone, s * (3.75 + k * 8), 3.48, GZ); }
    put(new T.SphereGeometry(.36, 20, 14), new T.MeshBasicMaterial({ color: '#ffe6b4' }), s * 4.05, 5.62, GZ).castShadow = false;
  }
  many(new T.CylinderGeometry(.026, .026, 2.1, 6), M.iron, Array.from({ length: 200 }, (_, i) => (d) => d.position.set((i % 2 ? 1 : -1) * (4.6 + (i >> 1) * .32), 2.2, GZ)));
  many(new T.ConeGeometry(.07, .24, 5), M.iron, Array.from({ length: 200 }, (_, i) => (d) => d.position.set((i % 2 ? 1 : -1) * (4.6 + (i >> 1) * .32), 3.35, GZ)));
  cut(drawArch(), 7.7, 2.41, 0, 5.72, GZ + .85);

  const crestArt = sheet(1536, 1280, (g) => drawLogo(g, 768, 3, 1520));
  const leaves2 = [-1, 1].map((s) => {
    const leaf = new T.Group(); leaf.position.set(s * 3.1, 0, GZ); scene.add(leaf);
    const top = (x) => 3.35 + .95 * Math.sin((x / 3.05) * Math.PI / 2);
    for (let i = 0; i <= 11; i++) { const x = .06 + i * .268, h = top(x); rod(i % 11 ? .028 : .055, h, M.iron, -s * x, h / 2 + .12, 0, leaf, undefined, 6); put(new T.ConeGeometry(.06, .24, 5), M.iron, -s * x, h + .22, 0, leaf); }
    for (const y of [.3, 1.05, 3.3]) box(3.0, .08, .08, M.iron, -s * 1.52, y, 0, leaf);
    for (let i = 0; i < 6; i++) { const o = put(new T.TorusGeometry(.2, .025, 6, 18), M.iron, -s * (.3 + i * .5), .68, 0, leaf); o.castShadow = false; }
    // each leaf carries half of the crest, so it parts when the gates do
    const m = cut(crestArt, 1.68, 2.8, -s * (3.06 - .84), 2.25, .07, leaf);
    const uv = m.geometry.attributes.uv; for (let i = 0; i < 4; i++) uv.setX(i, uv.getX(i) / 2 + (s > 0 ? .5 : 0));
    return leaf;
  });

  // Oaks
  const leafMap = tex(drawLeaves()), foliage = [], shade = [];
  const oak = (x, z, k = 1) => {
    rod(.62 * k, 5.4 * k, M.bark, x, 2.7 * k, z, scene, .36 * k);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26 + rnd(), b = rod(.24 * k, 4 * k, M.bark, x + Math.cos(a) * 1.3 * k, 5.9 * k, z + Math.sin(a) * 1.3 * k, scene, .09 * k, 7);
      b.rotation.set(Math.sin(a) * .85, 0, -Math.cos(a) * .85);
    }
    const lumps = [[0, 9.2, 0, 2.9]];
    for (let i = 0; i < 7; i++) { const a = i * .9 + rnd() * .4; lumps.push([Math.cos(a) * 3.1, between(6.9, 8.4), Math.sin(a) * 3.1, between(1.9, 2.6)]); }
    for (const [lx, ly, lz, r] of lumps) for (let i = 0; i < 62; i++) {
      const u = rnd() * 2 - 1, a = rnd() * 6.3, q = Math.sqrt(1 - u * u), nx = q * Math.cos(a), nz = q * Math.sin(a);
      const lit = clamp((-nx * .55 + u * .75 + nz * .35 + .6) / 1.6) * .8 + clamp((ly - 6.5) / 5) * .2;
      foliage.push((d) => {
        d.position.set(x + (lx + nx * r) * k, (ly + u * r * .8) * k, z + (lz + nz * r) * k);
        d.lookAt(d.position.x + nx + between(-.5, .5), d.position.y + u * .6 + between(-.4, .4), d.position.z + nz + between(-.5, .5)); d.rotateZ(rnd() * 6.3);
        d.scale.setScalar(between(1.5, 2.3) * k);
      }); shade.push(lit);
    }
  };
  [[-9, 6.5, 1], [9.6, 5, 1.05], [-8.6, -16, .95], [8.6, -16, .95], [-14.5, -4, 1.1], [15, -7, 1.15], [-13, -43, .9], [13, -43, .9], [-22, 8, 1.1], [22, 9, 1.1], [-36, -14, 1.2], [36, -14, 1.2]].forEach((t) => oak(...t));
  const leafMat = new T.MeshBasicMaterial({ map: leafMap, alphaTest: .45, side: T.DoubleSide });
  const crown = many(new T.PlaneGeometry(1, 1), leafMat, foliage);
  crown.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: leafMap, alphaTest: .45 });
  const dark = new T.Color('#1f4a4c'), light = new T.Color('#9cc98a');
  shade.forEach((v, i) => crown.setColorAt(i, tint.copy(dark).lerp(light, v)));

  // Buildings
  const gable = (w, h, d) => { const s = new T.Shape([new T.Vector2(-w / 2, 0), new T.Vector2(w / 2, 0), new T.Vector2(0, h)]); return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); };
  const house = (w, h, d, o, x, z, turn = 0) => {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = turn; scene.add(g);
    const front = paint('#fff', { map: tex(drawFacade(w, h, o)) });
    const side = paint('#fff', { map: tex(brickTile(WALL), d / 2, h / 2) });
    const b = put(new T.BoxGeometry(w, h, d), [side, side, M.roof, side, front, side], 0, h / 2, -d / 2, g);
    b.castShadow = true; box(w + .8, .5, d + .8, M.white, 0, h + .25, -d / 2, g);
    const r = put(gable(d + 1, 3.6, w + .6), M.roof, -w / 2 - .3, h + .5, -d / 2, g); r.rotation.y = Math.PI / 2;
    return g;
  };
  for (const s of [-1, 1]) {
    const g = house(27, 9.4, 12, { cols: 9, gap: 2 }, s * 23, -31, -s * Math.PI / 2);
    // white door-case facing the plaza
    box(4.4, .5, 1.6, M.white, 0, 4.6, .8, g); const top = put(gable(4.6, 1.1, 1.5), M.white, 0, 4.85, .1, g); top.castShadow = true;
    for (const k of [-1, 1]) rod(.2, 4.4, M.white, k * 1.8, 2.2, 1.3, g);
    box(1.9, 3.4, .12, M.iron, 0, 1.7, .05, g);
    const sign = put(new T.PlaneGeometry(4.2, .42), paint('#fff', { map: tex(drawSign(s < 0 ? 'Field House' : 'Library', 1024, 102, 76, INK.cream, INK.navy)) }), 0, 4.6, 1.62, g); sign.castShadow = false;
  }
  const HZ = -58, FL = 1.44;
  const hall = house(40, 11.4, 15, { cols: 13, gap: 7 }, 0, HZ);
  for (let i = 0; i < 9; i++) box(17.6, .16, .42 * (9 - i) + 5.6, M.stone, 0, .08 + i * .16, (.42 * (9 - i) + 5.6) / 2, hall);
  for (let i = 0; i < 6; i++) {
    const x = -7.3 + i * 2.92; rod(.52, 7.9, M.white, x, FL + 4.1, 4.7, hall, .43, 20);
    box(1.25, .3, 1.25, M.white, x, FL + .15, 4.7, hall); box(1.2, .34, 1.2, M.white, x, FL + 8.1, 4.7, hall);
  }
  box(17, 1.5, 6.2, M.white, 0, FL + 9, 2.7, hall);
  const name = put(new T.PlaneGeometry(13, 1.1), new T.MeshLambertMaterial({ map: tex(drawSign('CAMPUS STORE', 1664, 141, 118, '#f7f0de', INK.navy)) }), 0, FL + 9, 5.82, hall); name.castShadow = false;
  put(gable(18.2, 3.7, 6.4), M.white, 0, FL + 9.75, -.3, hall);
  box(18.4, .22, 6.8, M.stone, 0, FL + 9.78, 2.8, hall);
  const badge = cut(crestArt, 3, 2.5, 0, FL + 11.25, 6.14, hall); badge.castShadow = false;
  // doorway into the store
  box(4.6, 6.1, .3, M.white, 0, FL + 3.05, .05, hall);
  const inside = put(new T.PlaneGeometry(3.6, 5.4), new T.MeshBasicMaterial({ color: INK.teal, fog: false }), 0, FL + 2.7, .22, hall); inside.castShadow = false;
  const doors = [-1, 1].map((s) => {
    const d = new T.Group(); d.position.set(s * 1.8, FL, .3); hall.add(d);
    box(1.79, 5.4, .1, M.iron, -s * .9, 2.7, 0, d);
    for (const y of [1.3, 3.9]) box(1.25, y < 2 ? 1.6 : 2.3, .06, paint('#2c3f64'), -s * .9, y, .06, d);
    rod(.05, .7, M.brass, -s * 1.6, 2.5, .15, d); return d;
  });
  // clock tower, with a dome the green of old copper
  box(5.6, 5, 5.6, M.white, 0, 16.4, -6, hall); box(6.3, .4, 6.3, M.stone, 0, 19, -6, hall); box(5, 4.4, 5, M.white, 0, 21.2, -6, hall); box(5.7, .4, 5.7, M.stone, 0, 23.5, -6, hall);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .39; rod(.2, 3, M.white, Math.cos(a) * 1.9, 25.2, -6 + Math.sin(a) * 1.9, hall); }
  rod(1.1, 3, M.roof, 0, 25.2, -6, hall); rod(2.4, .35, M.stone, 0, 26.8, -6, hall, 2.4, 24);
  const dome = put(new T.SphereGeometry(2.2, 28, 14, 0, 6.3, 0, Math.PI / 2), M.copper, 0, 26.95, -6, hall); dome.scale.y = 1.15;
  rod(.09, 3, M.brass, 0, 30.6, -6, hall, .02);
  const face = put(new T.CircleGeometry(1.75, 40), paint('#fff', { emissive: '#4a3a22', map: tex(sheet(512, 512, (g) => {
    g.fillStyle = INK.cream; g.fillRect(0, 0, 512, 512); g.strokeStyle = INK.navy; g.lineWidth = 22; g.beginPath(); g.arc(256, 256, 243, 0, 7); g.stroke();
    for (let i = 0; i < 12; i++) { g.save(); g.translate(256, 256); g.rotate(i * Math.PI / 6); g.fillStyle = INK.navy; g.fillRect(-9, -216, 18, i % 3 ? 34 : 60); g.restore(); }
  })) }), 0, 21.2, -3.46, hall); face.castShadow = false;
  const hand = (l, w) => { const g = new T.Group(); g.position.set(0, 21.2, -3.42); hall.add(g); box(w, l, .04, M.iron, 0, l / 2 - .15, 0, g).castShadow = false; return g; };
  const hourHand = hand(.95, .2), minHand = hand(1.45, .13);

  // Lamps and banners along the walk
  const glowMap = tex(drawGlow()), glows = [], cloths = [];
  const glowAt = (x, y, z, s) => { const g = new T.Sprite(new T.SpriteMaterial({ map: glowMap, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); g.position.set(x, y, z); g.scale.setScalar(s); scene.add(g); glows.push(g.material); };
  const flags = [drawBanner(INK.navy, INK.cream), drawBanner(INK.cream, INK.navy)];
  [8.5, -2.5, -23.5, -39.5].forEach((z, i) => [-1, 1].forEach((s) => {
    const x = s * 3.3; rod(.07, 4.3, M.iron, x, 2.15, z); rod(.17, .5, M.iron, x, .25, z);
    put(new T.SphereGeometry(.27, 16, 12), new T.MeshBasicMaterial({ color: '#ffe8bd' }), x, 4.5, z).castShadow = false;
    glowAt(x, 4.5, z + .1, 3.2); box(.95, .05, .05, M.iron, x + s * .5, 3.95, z);
    cloths.push(cut(flags[(i + (s > 0)) % 2], .84, 1.84, x + s * .52, 3, z));
  }));
  for (const s of [-1, 1]) glowAt(s * 4.05, 5.62, GZ + .4, 3);

  // Pennants strung for homecoming
  const tri = new T.BufferGeometry(); tri.setAttribute('position', new T.Float32BufferAttribute([-.24, 0, 0, .24, 0, 0, 0, -.62, 0], 3)); tri.computeVertexNormals();
  const strings = [[-23.5, 3.3, 4.9, 1.0], [-39.5, 3.3, 4.9, .9]], pens = [];
  for (const [z, half, y, sag] of strings) {
    const at = (t) => [mix(-half, half, t), y - Math.sin(t * Math.PI) * sag * .6, z];
    const pts = Array.from({ length: 25 }, (_, i) => new T.Vector3(...at(i / 24)));
    scene.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, .015, 4), M.iron));
    for (let i = 0; i < 12; i++) pens.push((d) => d.position.set(...at((i + .5) / 12)));
  }
  const pennants = many(tri, new T.MeshBasicMaterial({ side: T.DoubleSide }), pens);
  pens.forEach((_, i) => pennants.setColorAt(i, tint.set([INK.teal, INK.cream, INK.navy, '#c06a55'][i % 4])));

  // The band left its gear out
  const headArt = tex(sheet(512, 512, (g) => { g.fillStyle = '#fbf6e6'; g.fillRect(0, 0, 512, 512); drawLogo(g, 256, 100, 350); }));
  const drum = (x, z, r, turn) => {
    const g = new T.Group(); g.position.set(x, r + .03, z); g.rotation.y = turn; scene.add(g);
    const shell = rod(r, .5, M.iron, 0, 0, 0, g, r, 36); shell.rotation.x = Math.PI / 2;
    const skin = put(new T.CircleGeometry(r * .96, 36), paint('#fff', { map: headArt }), 0, 0, .27, g); skin.castShadow = false;
    put(new T.TorusGeometry(r, .035, 8, 40), M.teal, 0, 0, .26, g); put(new T.TorusGeometry(r, .035, 8, 40), M.teal, 0, 0, -.26, g);
  };
  drum(4.3, 6.2, .62, -.5); drum(5.5, 5.6, .52, -.25); drum(4.1, 5, .4, -.7);
  const horn = new T.Group(); horn.position.set(-4.5, .62, 5.6); horn.rotation.set(-.12, .5, .1); scene.add(horn);
  put(new T.TorusGeometry(.55, .085, 10, 40), M.brass, 0, 0, 0, horn); put(new T.TorusGeometry(.42, .06, 10, 40), M.brass, .05, .02, .12, horn);
  const neck = new T.CatmullRomCurve3([[-.5, .2, 0], [-.62, .8, -.05], [-.42, 1.25, -.05], [-.1, 1.4, .12]].map((p) => new T.Vector3(...p)));
  put(new T.TubeGeometry(neck, 24, .1, 10), M.brass, 0, 0, 0, horn);
  const bell = put(new T.LatheGeometry([[.1, 0], [.13, .2], [.2, .4], [.36, .55], [.62, .64]].map((p) => new T.Vector2(...p)), 32), M.brass, -.12, 1.38, .1, horn); bell.rotation.set(1.25, 0, -.35);
  for (const [x, z] of [[-5.9, 1], [5.9, -.6]]) { // benches
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2; scene.add(g);
    for (let i = 0; i < 4; i++) box(2.2, .06, .12, M.white, 0, .5, i * .15 - .2, g);
    for (let i = 0; i < 3; i++) box(2.2, .12, .05, M.white, 0, .7 + i * .17, -.3, g);
    for (const s of [-1, 1]) box(.08, 1.05, .08, M.iron, s, .52, -.3, g), box(.08, .5, .08, M.iron, s, .25, .22, g);
  }

  // The first collection, hung between two oaks
  const LZ = -16, LY = 4.35, ropeY = (x) => LY + (x * x) / 170;
  scene.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([-8.6, -5, -2.5, 0, 2.5, 5, 8.6].map((x) => new T.Vector3(x, ropeY(x), LZ))), 60, .022, 5), M.stone));
  const wear = PIECES.map((p, i) => {
    const x = [-5.15, -2.55, 2.55, 5.15][i], g = new T.Group(); g.position.set(x, ropeY(x) + .02, LZ); scene.add(g);
    cut(p.art, 2.75, 2.75, 0, -1.13, .03, g);
    const b = document.createElement('button'); b.type = 'button'; b.dataset.piece = i; b.hidden = true;
    b.innerHTML = `<span>${p.name}<br>$${p.price}</span>`; $('spots').append(b);
    return { g, x, b };
  });

  // Camera
  let W = 0, H = 0, tall = 0;
  function size() {
    W = $('stage').clientWidth; H = $('stage').clientHeight; const a = W / H;
    renderer.setPixelRatio(Math.min(devicePixelRatio, W < 760 ? 1.75 : 2)); renderer.setSize(W, H, false);
    cam.aspect = a; cam.fov = clamp(2 * Math.atan(Math.tan(.35) / a) * 57.3, 48, 76); cam.updateProjectionMatrix(); tall = clamp((1.25 - a) / .5);
  }
  addEventListener('resize', size); size();

  const PZ = [[0, 25.5], [.1, 21.5], [.28, 8], [.44, -6.2], [.62, -7.4], [.74, -21], [.92, -48], [1, -56.4]];
  const PY = [[0, 1.75], [.86, 1.75], [.93, 3.2], [1, 3.35]];
  const LOOK = [[0, 3.0], [.14, 2.7], [.3, 3.0], [.44, 3.0], [.62, 3.0], [.76, 6.4], [.88, 5.2], [1, 4.2]];
  const PAN = [[.38, 0], [.45, -3.7], [.5, -3.7], [.57, 3.7], [.61, 3.7], [.67, 0]];
  const C = (d, m) => [new T.Color(d), new T.Color(m)];
  const tones = { a: C('#1a2b4e', '#5fb0c0'), b: C('#4d7f95', '#b5dcd2'), c: C('#f3b48c', '#fbe9c8') };
  const fogC = C('#8c9aa0', '#c9ddd0'), sunC = C('#ffc79a', '#fff0d2'), leafC = C('#8fa0b8', '#ffffff'), lineC = C('#46707c', '#7fb0a4');
  let gateWas = -1;

  function pose(p, t) {
    const day = ease(.05, .62, p);
    for (const k in tones) sky.material.uniforms[k].value.copy(tones[k][0]).lerp(tones[k][1], day);
    scene.fog.color.copy(fogC[0]).lerp(fogC[1], day); sun.color.copy(sunC[0]).lerp(sunC[1], day); sun.intensity = mix(.62, .78, day); air.intensity = mix(.62, .74, day);
    leafMat.color.copy(leafC[0]).lerp(leafC[1], day); blades.material.color.copy(leafMat.color); treeline.material.color.copy(lineC[0]).lerp(lineC[1], day);
    glows.forEach((m) => (m.opacity = mix(.95, .12, day)));

    const gate = ease(.05, .2, p); leaves2[0].rotation.y = gate * 1.75; leaves2[1].rotation.y = -gate * 1.75;
    const door = ease(.84, .95, p); doors[0].rotation.y = -door * 1.7; doors[1].rotation.y = door * 1.7;
    if (gate + door !== gateWas) { gateWas = gate + door; renderer.shadowMap.needsUpdate = true; }

    const mins = 342 + p * 108, h = Math.floor(mins / 60), m = Math.floor(mins % 60);
    minHand.rotation.z = -((mins % 60) / 60) * 6.2832; hourHand.rotation.z = -(mins / 720) * 6.2832;
    $('time').textContent = `${h}:${String(m).padStart(2, '0')} am`;
    $('place').textContent = p < .24 ? 'Front Gates' : p < .82 ? 'The Yard' : 'Campus Store';
    const stop = p < .24 ? 0 : p < .82 ? 1 : 2;
    document.querySelectorAll('[data-stop]').forEach((b) => (+b.dataset.stop === stop ? b.setAttribute('aria-current', 'location') : b.removeAttribute('aria-current')));
    $('intro').style.opacity = 1 - ease(.03, .09, p); $('intro').style.visibility = p > .1 ? 'hidden' : '';
    $('glow').style.opacity = ease(.955, .995, p);

    const z = track(PZ, p), pan = track(PAN, p) * tall;
    const bob = calm ? 0 : Math.sin(z * 2.1) * .028;
    cam.position.set(pan * .8, track(PY, p) + bob, z); cam.lookAt(pan, track(LOOK, p), z - 11);
    $('dot').setAttribute('cy', mix(176, 30, clamp((25.5 - z) / 81.9)));
    if (!calm) {
      wear.forEach((w, i) => { w.g.rotation.x = Math.sin(t * .9 + i * 1.3) * .035; w.g.rotation.y = Math.sin(t * .6 + i) * .05; });
      cloths.forEach((c, i) => (c.rotation.y = Math.sin(t * .8 + i) * .13));
    }
    renderer.render(scene, cam);

    const shop = p > .4 && p < .645; // garments can be opened while you stand at the line
    wear.forEach((w) => {
      const a = new T.Vector3(w.x - 1.15, ropeY(w.x), LZ).project(cam), b = new T.Vector3(w.x + 1.15, ropeY(w.x) - 2.4, LZ).project(cam);
      const x = (a.x + 1) / 2 * W, y = (1 - a.y) / 2 * H, r = (b.x + 1) / 2 * W, d = (1 - b.y) / 2 * H, mid = (x + r) / 2;
      w.b.hidden = !shop || mid < 30 || mid > W - 30;
      if (!w.b.hidden) { w.b.style.transform = `translate(${x}px,${y}px)`; w.b.style.width = r - x + 'px'; w.b.style.height = d - y + 'px'; }
    });
  }

  const goal = () => {
    const p = clamp((scrollY - tour.offsetTop) / (tour.offsetHeight - innerHeight));
    // reduced motion: cut between still views instead of travelling
    return calm ? [0, .24, .48, .59, .76, .9].reduce((a, b) => (Math.abs(b - p) < Math.abs(a - p) ? b : a)) : p;
  };
  let at = goal(), last = 0;
  function frame(ms) {
    requestAnimationFrame(frame);
    const dt = Math.min(.1, (ms - last) / 1000); last = ms;
    if (scrollY > tour.offsetTop + tour.offsetHeight) { at = goal(); return; } // off screen, save the battery
    const g = goal(); at = calm || Math.abs(g - at) < .0002 ? g : at + (g - at) * (1 - Math.exp(-dt * 6));
    pose(at, ms / 1000); band.move(at);
  }
  renderer.shadowMap.needsUpdate = true;
  requestAnimationFrame(frame);
}

// Optional sound: a drumline somewhere past the hall, closer the further you walk.
const band = (() => {
  let ctx, out, tone, noise, timer, step = 0, next = 0;
  const hit = (t, vol, len, freq) => {
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); g.connect(tone);
    if (freq) { const o = ctx.createOscillator(); o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * .5, t + len); o.connect(g); o.start(t); o.stop(t + len); }
    else { const s = ctx.createBufferSource(); s.buffer = noise; s.connect(g); s.start(t, Math.random() * .5, len); }
  };
  const SNARE = '9336933693693636', BASS = '8000500880500050';
  const fill = () => { while (next < ctx.currentTime + .2) { const s = +SNARE[step % 16], b = +BASS[step % 16]; hit(next, s / 26, .09); if (b) hit(next, b / 9, .32, step % 4 ? 105 : 78); step++; next += .148; } };
  return {
    toggle() {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createGain(); tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.connect(out); out.connect(ctx.destination);
        noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        this.move(0);
      }
      const on = !timer;
      if (on) { ctx.resume(); next = ctx.currentTime + .05; timer = setInterval(fill, 60); } else { clearInterval(timer); timer = 0; ctx.suspend(); }
      $('sound').textContent = on ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', on);
    },
    move(p) { if (ctx) { out.gain.value = .1 + p * .4; tone.frequency.value = 350 + p * p * 4200; } },
  };
})();
$('sound').onclick = () => band.toggle();

// Signs are drawn to canvas, so wait briefly for the lettering to arrive.
Promise.race([document.fonts.load('40px Bevan', 'HUSTL3R'), new Promise((r) => setTimeout(r, 2500))]).catch(() => {}).then(() => {
  try { buildCampus(); } catch (e) { console.error(e); document.body.classList.add('flat'); document.querySelector('#intro p').textContent = 'This browser can’t draw the campus. Scroll down for the Campus Store.'; }
});
