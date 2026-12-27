// The cable itself: a tube whose centre line is blended between two drawings on every frame.
import * as THREE from '../../assets/vendor/three.module.min.js';
import { COUNT } from './shapes.js';
const SIDES = 12;
const ease = t => t * t * (3 - 2 * t), clamp = v => Math.min(1, Math.max(0, v));

export function createCable(material, radius = .1) {
  const position = new Float32Array(COUNT * SIDES * 3), normal = new Float32Array(COUNT * SIDES * 3), index = [], mid = new Float32Array(COUNT * 3);
  for (let i = 0; i < COUNT - 1; i++) for (let j = 0; j < SIDES; j++) { const a = i * SIDES + j, b = i * SIDES + (j + 1) % SIDES, c = a + SIDES, d = b + SIDES; index.push(a, c, b, b, c, d); }
  const geometry = new THREE.BufferGeometry(); geometry.setIndex(index);
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3).setUsage(THREE.DynamicDrawUsage)); geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3).setUsage(THREE.DynamicDrawUsage));
  const mesh = new THREE.Mesh(geometry, material); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(radius, 20, 14), material); cap.castShadow = true;
  const root = new THREE.Group(); root.add(mesh, cap);
  const tangent = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(), end = new THREE.Vector3(), direction = new THREE.Vector3();
  const cos = Array.from({ length: SIDES }, (_, j) => Math.cos(j / SIDES * Math.PI * 2)), sin = cos.map((_, j) => Math.sin(j / SIDES * Math.PI * 2));

  /** t blends a → b. The far end moves first, as if someone pulled on it. sway: slow movement for the tangle. */
  function set(a, b, t, { stagger = .5, lift = .5, sway = 0, time = 0 } = {}) {
    for (let i = 0; i < COUNT; i++) {
      const k = i * 3, along = clamp((i / COUNT - .45) / .55), e = ease(clamp(t * (1 + stagger) - stagger * along)), hump = Math.sin(e * Math.PI) * lift;
      mid[k] = a[k] + (b[k] - a[k]) * e; mid[k + 1] = a[k + 1] + (b[k + 1] - a[k + 1]) * e + hump * .25 * Math.sin(i * .021); mid[k + 2] = a[k + 2] + (b[k + 2] - a[k + 2]) * e + hump * (1 + .6 * Math.sin(i * .034));
      if (sway) { mid[k] += Math.sin(time * .7 + i * .011) * .05 * sway; mid[k + 1] += Math.sin(time * .9 + i * .013) * .05 * sway; }
    }
    up.set(0, .3, 1).normalize();
    for (let i = 0; i < COUNT; i++) {
      const k = i * 3, p = Math.max(0, i - 1) * 3, n = Math.min(COUNT - 1, i + 1) * 3;
      tangent.set(mid[n] - mid[p], mid[n + 1] - mid[p + 1], mid[n + 2] - mid[p + 2]).normalize();
      side.crossVectors(tangent, up); if (side.lengthSq() < 1e-6) side.set(0, 1, 0).cross(tangent); side.normalize(); up.crossVectors(side, tangent).normalize();
      for (let j = 0, v = i * SIDES * 3; j < SIDES; j++, v += 3) {
        const x = side.x * cos[j] + up.x * sin[j], y = side.y * cos[j] + up.y * sin[j], z = side.z * cos[j] + up.z * sin[j];
        normal[v] = x; normal[v + 1] = y; normal[v + 2] = z; position[v] = mid[k] + x * radius; position[v + 1] = mid[k + 1] + y * radius; position[v + 2] = mid[k + 2] + z * radius;
      }
    }
    geometry.attributes.position.needsUpdate = geometry.attributes.normal.needsUpdate = true;
    end.fromArray(mid, (COUNT - 1) * 3); cap.position.copy(end); direction.copy(end).sub(tangent.fromArray(mid, (COUNT - 6) * 3)).normalize();
  }
  return { root, set, end, direction };
}
