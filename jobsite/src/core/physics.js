// Rapier wrapper. Fixed 60 Hz. Everything solid in the world goes through here (kit does it for you with {solid:true}).
import * as THREE from '../../vendor/three.js';
import RAPIER from '../../vendor/rapier.js';
// collision groups: membership << 16 | filter
export const G = { STATIC: 1, DYNAMIC: 2, PLAYER: 4, MACHINE: 8, SENSOR: 16, NPC: 32, TERRAIN: 64, TWIN: 128 };
const ALL = 0xffff;
const pack = (m, f) => ((m & 0xffff) << 16) | (f & 0xffff);
export const GROUPS = {
  static: pack(G.STATIC, ALL), terrain: pack(G.TERRAIN, ALL), dynamic: pack(G.DYNAMIC, ALL & ~G.SENSOR), player: pack(G.PLAYER, G.STATIC | G.DYNAMIC | G.MACHINE | G.TERRAIN | G.TWIN),
  machine: pack(G.MACHINE, ALL & ~G.SENSOR), npc: pack(G.NPC, G.DYNAMIC | G.PLAYER | G.MACHINE), ray: pack(ALL, G.STATIC | G.DYNAMIC | G.MACHINE | G.TERRAIN | G.NPC), dynamicRay: pack(ALL, G.DYNAMIC), solidRay: pack(ALL, G.STATIC | G.TERRAIN | G.MACHINE),
};
const _q = new THREE.Quaternion(), _v = new THREE.Vector3();
export async function createPhysics() {
  await RAPIER.init();
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 }); world.timestep = 1 / 60;
  const meta = new Map();     // collider handle -> {tag, surface, zone, mat, onHit}
  const tracked = [];         // {body, obj, prev, cur, sleepingSynced}
  const kin = new Set();      // kinematic platforms
  let acc = 0;
  const api = {
    RAPIER, world, meta, tracked, G, GROUPS, alpha: 0, steps: 0,
    // half extents! static collider. q is a THREE.Quaternion or null
    box(x, y, z, hx, hy, hz, q, info = {}) { const d = RAPIER.ColliderDesc.cuboid(Math.max(hx, .005), Math.max(hy, .005), Math.max(hz, .005)).setTranslation(x, y, z).setFriction(info.friction ?? .8); if (q) d.setRotation(q); return api._static(d, info); },
    cylinder(x, y, z, r, halfH, q, info = {}) { const d = RAPIER.ColliderDesc.cylinder(halfH, r).setTranslation(x, y, z).setFriction(info.friction ?? .8); if (q) d.setRotation(q); return api._static(d, info); },
    trimesh(positions, indices, info = {}) { const d = RAPIER.ColliderDesc.trimesh(positions, indices); return api._static(d, info); },
    // heights is column-major (nrows+1)*(ncols+1); see Rapier heightfield docs. scale = full extents
    heightfield(nrows, ncols, heights, scale, x, y, z, info = {}) { const d = RAPIER.ColliderDesc.heightfield(nrows, ncols, heights, scale).setTranslation(x, y, z); return api._static(d, { ...info, terrain: true }); },
    _static(desc, info) { desc.setCollisionGroups(info.terrain ? GROUPS.terrain : (info.groups ?? GROUPS.static)); const c = world.createCollider(desc); meta.set(c.handle, info); return c; },
    sensorBox(x, y, z, hx, hy, hz, info = {}) { const d = RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setSensor(true).setCollisionGroups(pack(G.SENSOR, G.PLAYER)); const c = world.createCollider(d); meta.set(c.handle, info); return c; },
    remove(collider) { if (!collider) return; meta.delete(collider.handle); world.removeCollider(collider, false); },
    // Dynamic rigid body following a THREE object. colliders: [{box:[hx,hy,hz]}|{cyl:[r,halfH]}|{ball:r}|{hull:Float32Array}, at:[x,y,z], q, density|mass, friction, restitution]
    dynamic(obj, { pos, quat, colliders, mass, linDamp = .05, angDamp = .3, ccd = false, tag, groups, sleep = true, gravityScale = 1, info = {} }) {
      const bd = RAPIER.RigidBodyDesc.dynamic().setTranslation(pos.x, pos.y, pos.z).setLinearDamping(linDamp).setAngularDamping(angDamp).setCcdEnabled(ccd).setGravityScale(gravityScale); if (quat) bd.setRotation(quat);
      const body = world.createRigidBody(bd); api._attach(body, colliders, { mass, tag, groups: groups ?? GROUPS.dynamic, info }); if (sleep) body.sleep();
      const t = { body, obj, prev: { p: new THREE.Vector3(pos.x, pos.y, pos.z), q: quat ? quat.clone() : new THREE.Quaternion() }, cur: { p: new THREE.Vector3(pos.x, pos.y, pos.z), q: quat ? quat.clone() : new THREE.Quaternion() }, awake: true, onMove: null };
      tracked.push(t); return t;
    },
    // Kinematic (scripted) body: call .move(posVec3, quat) every fixed step. The player rides on it when platform:true
    kinematic(obj, { pos, quat, colliders, tag, groups, platform = false, info = {} }) {
      const bd = RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(pos.x, pos.y, pos.z); if (quat) bd.setRotation(quat);
      const body = world.createRigidBody(bd); api._attach(body, colliders, { tag, groups: groups ?? GROUPS.machine, info: { ...info, kinematic: true } });
      // The character controller zeroes the player's movement when it touches a kinematic body, so the player never meets one: they collide with a fixed twin
      // that is moved to the same place, while loose objects, people and rays keep meeting the real body.
      const mine = colliders.map((c) => c.groups ?? groups ?? GROUPS.machine), meets = mine.map((g) => (g >>> 16) & (GROUPS.player & 0xffff) && g & G.PLAYER); let twin = null;
      if (meets.some(Boolean)) { const fd = RAPIER.RigidBodyDesc.fixed().setTranslation(pos.x, pos.y, pos.z); if (quat) fd.setRotation(quat); twin = world.createRigidBody(fd); api._attach(twin, colliders.filter((_, i) => meets[i]).map((c) => ({ ...c, groups: pack(G.TWIN, G.PLAYER) })), { tag, info: { ...info, kinematic: true, twin: true } }); for (let i = 0; i < mine.length; i++) if (meets[i]) body.collider(i).setCollisionGroups(((mine[i] >>> 16) << 16) | (mine[i] & 0xffff & ~G.PLAYER)); }
      const k = { body, obj, platform, prev: { p: new THREE.Vector3().copy(pos), q: quat ? quat.clone() : new THREE.Quaternion() }, cur: { p: new THREE.Vector3().copy(pos), q: quat ? quat.clone() : new THREE.Quaternion() }, move(p, q) { k.next = k.next || { p: new THREE.Vector3(), q: new THREE.Quaternion() }; k.next.p.copy(p); if (q) k.next.q.copy(q); else k.next.q.copy(k.cur.q); body.setNextKinematicTranslation(k.next.p); body.setNextKinematicRotation(k.next.q); if (twin) { twin.setTranslation(k.next.p, false); twin.setRotation(k.next.q, false); api.moved = true; } }, next: null, twin };
      body.userData = k; kin.add(k); return k;
    },
    _attach(body, colliders, { mass, tag, groups, info }) {
      const n = colliders.length;
      for (const c of colliders) {
        let d; if (c.box) d = RAPIER.ColliderDesc.cuboid(...c.box); else if (c.cyl) d = RAPIER.ColliderDesc.cylinder(c.cyl[1], c.cyl[0]); else if (c.ball) d = RAPIER.ColliderDesc.ball(c.ball); else if (c.capsule) d = RAPIER.ColliderDesc.capsule(c.capsule[1], c.capsule[0]); else if (c.hull) d = RAPIER.ColliderDesc.convexHull(c.hull);
        if (c.at) d.setTranslation(...c.at); if (c.q) d.setRotation(c.q); d.setFriction(c.friction ?? .7).setRestitution(c.restitution ?? .05).setCollisionGroups(c.groups ?? groups);
        if (c.mass != null) d.setMass(c.mass); else if (mass != null) d.setMass(mass / n); else if (c.density != null) d.setDensity(c.density);
        const col = world.createCollider(d, body); meta.set(col.handle, { tag, ...info });
      }
    },
    removeBody(t) { const b = t.body || t; for (let i = 0; i < b.numColliders(); i++) meta.delete(b.collider(i).handle); world.removeRigidBody(b); if (t.twin) { for (let i = 0; i < t.twin.numColliders(); i++) meta.delete(t.twin.collider(i).handle); world.removeRigidBody(t.twin); t.twin = null; } const i = tracked.indexOf(t); if (i >= 0) tracked.splice(i, 1); kin.delete(t); },
    // Raycast. Returns null or {dist, point, normal, info, collider, body}
    ray(from, dir, max = 50, { groups = GROUPS.ray, exclude = null, excludeBody = null, solid = true } = {}) {
      const r = new RAPIER.Ray(from, dir); const h = world.castRayAndGetNormal(r, max, solid, undefined, groups, exclude, excludeBody); if (!h) return null;
      const dist = h.timeOfImpact; return { dist, point: new THREE.Vector3(from.x + dir.x * dist, from.y + dir.y * dist, from.z + dir.z * dist), normal: new THREE.Vector3(h.normal.x, h.normal.y, h.normal.z), collider: h.collider, body: h.collider.parent(), info: meta.get(h.collider.handle) || {} };
    },
    // is there a clear line between two points (ignores the last `slack` metres)?
    clear(a, b, slack = .35) { _v.subVectors(b, a); const d = _v.length(); if (d < slack + .05) return true; _v.divideScalar(d); return !api.ray(a, _v, d - slack, { groups: GROUPS.solidRay }); },
    // call before a character sweep: scripted bodies moved this step, so their player-only twins must be where they are going
    settle() { if (api.moved) { api.moved = false; world.propagateModifiedBodyPositionsToColliders(); } },
    // main step: calls fixed(dt) before each sub step
    step(dt, fixed) {
      acc = Math.min(acc + dt, 3 / 60); let n = 0;
      while (acc >= 1 / 60) {
        fixed?.(1 / 60);
        world.step(); acc -= 1 / 60; n++; api.steps++;
        for (const t of tracked) { const asleep = t.body.isSleeping(); if (asleep && !t.awake) continue; t.awake = !asleep; t.prev.p.copy(t.cur.p); t.prev.q.copy(t.cur.q); const p = t.body.translation(), q = t.body.rotation(); t.cur.p.set(p.x, p.y, p.z); t.cur.q.set(q.x, q.y, q.z, q.w); t.dirty = 2; }
        for (const k of kin) { if (k.twin && k.twin.isEnabled() !== k.body.isEnabled()) k.twin.setEnabled(k.body.isEnabled()); k.prev.p.copy(k.cur.p); k.prev.q.copy(k.cur.q); if (k.next) { k.cur.p.copy(k.next.p); k.cur.q.copy(k.next.q); } }
      }
      const a = api.alpha = acc * 60;
      for (const t of tracked) { if (!t.dirty) continue; t.dirty--; if (t.obj) { t.obj.position.lerpVectors(t.prev.p, t.cur.p, a); t.obj.quaternion.slerpQuaternions(t.prev.q, t.cur.q, a); } t.onMove?.(t.prev, t.cur, a); }
      for (const k of kin) if (k.obj) { k.obj.position.lerpVectors(k.prev.p, k.cur.p, a); k.obj.quaternion.slerpQuaternions(k.prev.q, k.cur.q, a); }
      return n;
    },
  };
  return api;
}
