// Draws the film. Everything is a pure function of T:
//   0–1   the tangle is pulled apart, the plug goes into the socket
//   1–7   six services, one drawing per whole number
//   7–10  phone, calendar, visit
import * as THREE from '../../assets/vendor/three.module.min.js';
import SHAPES, { AREAS } from './shapes.js';
import { createCable } from './cable.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const linear = (t, a, b) => clamp((t - a) / (b - a)), span = (t, a, b) => { const x = linear(t, a, b); return x * x * (3 - 2 * x); };
const ORDER = ['plugged', 'laptop', 'wlan', 'drucker', 'neu', 'daten', 'kauf', 'anruf', 'termin', 'besuch'];
export const COLORS = { berry: '#cf124c', paper: '#f1f6f2', green: '#0b3b2e', white: '#ffffff', blush: '#ffc4d4', pink: '#ff9ab6', leaf: '#17594a', chalk: '#e9e6e8' };

// Where a drawing sits on screen: centre and available room as parts of the screen, plus its own size in units.
const SPOT = {
  tangle: { wide: { x: .745, y: .5, w: .43, h: .8 }, tall: { x: .54, y: .25, w: .82, h: .3 }, size: [4.6, 4], yaw: -.25, pitch: .06, at: [0, 0, .4] },
  plugged: { wide: { x: .69, y: .52, w: .46, h: .6 }, tall: { x: .5, y: .34, w: .9, h: .4 }, size: [4, 3.6], yaw: -.62, pitch: .2, at: [.45, -.45, .4] },
  shape: { wide: { x: .73, y: .53, w: .44, h: .68 }, tall: { x: .5, y: .33, w: .82, h: .4 }, size: [4.4, 3.5], yaw: 0, pitch: 0, at: [0, 0, 0] }
};
function rounded(points, r) {
  const s = new THREE.Shape(), n = points.length;
  points.forEach((p, i) => {
    const a = points[(i + n - 1) % n], b = points[(i + 1) % n], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), q = Math.min(r, la / 2, lb / 2);
    const x = p[0] + (a[0] - p[0]) / la * q, y = p[1] + (a[1] - p[1]) / la * q; if (i) s.lineTo(x, y); else s.moveTo(x, y);
    s.quadraticCurveTo(p[0], p[1], p[0] + (b[0] - p[0]) / lb * q, p[1] + (b[1] - p[1]) / lb * q);
  });
  s.closePath(); return s;
}

export function createWorld(canvas, { onLost } = {}) {
  const small = Math.min(screen.width, screen.height) < 700;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, .1, 200), C = Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, new THREE.Color(v)]));
  scene.background = new THREE.Color();

  const studio = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer), glow = i => new THREE.MeshBasicMaterial({ color: new THREE.Color().setScalar(i), side: THREE.DoubleSide });
  studio.add(new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), glow(.75)));
  [[0, 9, 2, Math.PI / 2, 0, 3.4], [-9, 2, 4, 0, Math.PI / 2, 2]].forEach(([x, y, z, rx, ry, i]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(9, 6), glow(i)); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); studio.add(m); });
  scene.environment = pm.fromScene(studio, .04).texture; pm.dispose();

  const sun = new THREE.DirectionalLight(0xffffff, 1.45); sun.position.set(-4.5, 7.5, 10); sun.castShadow = true; sun.shadow.mapSize.setScalar(small ? 1024 : 2048); sun.shadow.radius = 7; sun.shadow.bias = -.0005; sun.shadow.normalBias = .02;
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 5, bottom: -5, near: 1, far: 30 }); scene.add(sun);

  // Wall: plain page colour, a growing disc for colour changes, and a layer that only shows shadows.
  const WALL = -.16, disc = new THREE.Mesh(new THREE.CircleGeometry(1, 96), new THREE.MeshBasicMaterial({ toneMapped: false })); disc.position.z = WALL - .02; scene.add(disc);
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(200, 120), new THREE.ShadowMaterial({ opacity: .16 })); shade.position.z = WALL; shade.receiveShadow = true; scene.add(shade);

  const cableMaterial = new THREE.MeshStandardMaterial({ roughness: .5, envMapIntensity: .55 }), cable = createCable(cableMaterial); scene.add(cable.root);
  const matte = color => new THREE.MeshStandardMaterial({ color, roughness: .7, envMapIntensity: .75 });
  const cast = m => { m.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); return m; };

  // Schuko plug, pointing along -z
  const plug = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: 0xc9d0cd, roughness: .3, metalness: .8 }), turn = (geometry, material, z, x = 0) => { const m = new THREE.Mesh(geometry, material); m.rotation.x = Math.PI / 2; m.position.set(x, 0, z); plug.add(m); };
  const profile = [[0, .62], [.13, .62], [.15, .42], [.2, .34], [.44, .24], [.5, .16], [.5, -.14], [.46, -.2], [0, -.2]].map(([r, y]) => new THREE.Vector2(r, y)).reverse();
  turn(new THREE.LatheGeometry(profile, 40), cableMaterial, 0); [-.2, .2].forEach(x => turn(new THREE.CylinderGeometry(.052, .052, .5, 16), steel, -.42, x)); scene.add(cast(plug));
  // Wall socket
  const socket = new THREE.Group(), white = matte(0xffffff), hollow = matte(0xc3d1c9), dark = matte(0x24453a);
  const face = rounded([[-1, -1], [1, -1], [1, 1], [-1, 1]], .26); face.holes.push(new THREE.Path().absarc(0, 0, .6, 0, Math.PI * 2, true)); // a real opening: the plug slides .3 deep into it
  const plate = new THREE.ExtrudeGeometry(face, { depth: .36, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 3, curveSegments: 40 });
  socket.add(new THREE.Mesh(plate, white));
  const well = new THREE.Mesh(new THREE.CircleGeometry(.62, 48), hollow); well.position.z = .09; socket.add(well); const tube = new THREE.Mesh(new THREE.CylinderGeometry(.572, .572, .28, 48, 1, true), new THREE.MeshStandardMaterial({ color: 0xd5dfd9, roughness: .7, envMapIntensity: .75, side: THREE.BackSide })); tube.rotation.x = Math.PI / 2; tube.position.z = .23; socket.add(tube); [-.2, .2].forEach(x => { const h = new THREE.Mesh(new THREE.CircleGeometry(.075, 20), dark); h.position.set(x, 0, .094); socket.add(h); });
  socket.position.z = WALL; scene.add(cast(socket));

  // Colour areas behind the drawings
  const tones = { area: matte(COLORS.blush), mark: matte(COLORS.white), paper: matte(COLORS.white) }, groups = {};
  for (const [name, list] of Object.entries(AREAS)) {
    const g = groups[name] = new THREE.Group(); g.visible = false; scene.add(g);
    list.forEach(a => { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(rounded(a.p, a.r), { depth: .04, bevelEnabled: false, curveSegments: 10 }), tones[a.tone || 'area']); m.receiveShadow = true; m.castShadow = a.z > 0 || a.tone === 'mark'; m.position.z = a.z ?? (a.tone === 'mark' ? WALL + .06 : WALL + .01); m.userData = { ...a, z: m.position.z }; g.add(m); });
  }
  function areas(name, T, n, time) {
    for (const [key, g] of Object.entries(groups)) {
      const show = key === name ? span(T, n + .22, n + .55) : ORDER.indexOf(key) === n - 1 ? 1 - span(T, n, n + .2) : 0; g.visible = show > .001; if (!g.visible) continue;
      const u = key === name ? T - n : 1.2;
      g.children.forEach(m => {
        const a = m.userData; m.scale.set(show, show, 1); m.position.set(0, 0, a.z);
        if (a.grow !== undefined) { const w = span(u, .42 + a.grow * .1, .66 + a.grow * .1); m.scale.x = Math.max(.001, w * show); m.position.x = -.95 * (1 - w); }
        if (a.slide) { const s = span(u, .42, .85); m.scale.set(show, Math.max(.001, s) * show, 1); m.position.y = -.3 * (1 - s); }
        if (a.fly !== undefined) { // photos travel along the line from the left device to the right one
          const t = clamp(linear(u, .4, 1.1) * 1.5 - a.fly * .25), e = t * t * (3 - 2 * t), x = lerp(-1.32, 1.32, clamp((e - .22) / .56)), y = e < .22 ? lerp(-.5, 1.4, e / .22) : e > .78 ? lerp(1.4, -.5, (e - .78) / .22) : 1.4;
          m.position.set(x, y + (a.fly - 1) * -.12 * (t === 0 || t === 1 ? 1 : 0), a.z - .04 * a.fly * (t < 1 ? 1 : -1)); m.rotation.z = (a.fly - 1) * .12;
        }
      });
    }
  }

  let W = 1, H = 1, override = null; const look = new THREE.Vector3();
  const fit = (spot, portrait) => { const r = portrait ? spot.tall : spot.wide, tan = 2 * Math.tan(camera.fov * Math.PI / 360); return { x: r.x, y: r.y, d: Math.max(spot.size[0] / (r.w * tan * W / H), spot.size[1] / (r.h * tan)), yaw: spot.yaw, pitch: spot.pitch, at: spot.at }; };
  const blend = (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), d: lerp(a.d, b.d, t), yaw: lerp(a.yaw, b.yaw, t), pitch: lerp(a.pitch, b.pitch, t), at: a.at.map((v, i) => lerp(v, b.at[i], t)) });

  function render(T, time = 0) {
    const portrait = W <= 820 || W < H, n = clamp(Math.floor(T), 0, 9), u = T - n, spots = { ...SPOT, ...override?.spots };
    let view;
    if (T < 1) {
      const pull = linear(T, .1, .6), push = span(T, .6, .78);
      if (T < .6) cable.set(SHAPES.tangle, SHAPES.out, pull, { stagger: .45, lift: .35, sway: 1 - pull, time }); else cable.set(SHAPES.out, SHAPES.plugged, push, { stagger: 0, lift: 0 });
      view = blend(fit(spots.tangle, portrait), fit(spots.plugged, portrait), span(T, .2, .64)); view.yaw += Math.sin(time * .35) * .07 * (1 - pull);
    } else {
      cable.set(SHAPES[ORDER[n - 1]], SHAPES[ORDER[n]], linear(u, .02, .56));
      view = blend(fit(n === 1 ? spots.plugged : spots.shape, portrait), fit(spots.shape, portrait), span(u, 0, .5));
      if (n > 1 || u > 0) view.yaw += (n === 1 ? span(u, 0, .5) : 1) * lerp(-.2, .16, u) * (n % 2 ? 1 : -1); // each drawing turns a little while it is on screen
      if (n > 1) view.yaw += lerp((n % 2 ? .36 : -.36), 0, span(u, 0, .4)); view.pitch += .05;
    }
    areas(T < 1 ? '' : ORDER[n], T, n, time);

    // Colour: berry → paper when the plug goes in, paper → green for the last chapter
    const flood = span(T, .8, 1), last = span(T, 7.02, 7.5), late = T >= 7;
    scene.background.copy(T < 1 ? C.berry : last === 1 ? C.green : C.paper); disc.material.color.copy(late ? C.green : C.paper); const r = T < 1 ? flood : late ? last : 0; disc.visible = r > 0 && r < 1; disc.scale.setScalar(Math.max(.001, r * r * 26));
    cableMaterial.color.lerpColors(C.chalk, C.berry, span(T, .8, .92)).lerp(C.pink, last); tones.area.color.lerpColors(C.blush, C.leaf, last); tones.mark.color.lerpColors(C.white, C.paper, last);
    shade.material.opacity = lerp(lerp(.2, .13, flood), .3, last);

    const ends = 1 - span(T, 1, 1.22); plug.visible = socket.visible = ends > .001; plug.scale.setScalar(Math.max(.001, ends)); socket.scale.setScalar(Math.max(.001, ends * span(T, .24, .48)));
    if (plug.visible) { plug.position.copy(cable.end).addScaledVector(cable.direction, .45); plug.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), cable.direction); }

    look.set(...view.at); const cp = Math.cos(view.pitch); camera.position.set(Math.sin(view.yaw) * cp, Math.sin(view.pitch), Math.cos(view.yaw) * cp).multiplyScalar(view.d).add(look); camera.aspect = W / H; camera.lookAt(look);
    camera.setViewOffset(W, H, (.5 - view.x) * W, (.5 - view.y) * H, W, H); camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); onLost?.(); });
  return {
    render,
    resize(w, h, ratio) { W = w; H = h; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); },
    /** Other framing, used for still pictures. */
    direct(value) { override = value; }, info: () => renderer.info.render, renderer
  };
}
