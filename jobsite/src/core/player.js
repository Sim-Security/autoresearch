// First-person walker: Rapier kinematic character controller, stairs, ladders, moving platforms, fall detection, carrying things.
import * as THREE from '../../vendor/three.js';
import { GROUPS } from './physics.js';
export function createPlayer(sim) {
  const { RAPIER, world } = sim.physics; const R = .28, HALF = .55, EYE = 1.66, CROUCH = 1.05;
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, 1, 0)); const col = world.createCollider(RAPIER.ColliderDesc.capsule(HALF, R).setCollisionGroups(GROUPS.player).setFriction(0), body); sim.physics.meta.set(col.handle, { tag: 'player' });
  const cc = world.createCharacterController(.02); cc.enableAutostep(.42, .18, true); cc.enableSnapToGround(.35); cc.setMaxSlopeClimbAngle(50 * Math.PI / 180); cc.setMinSlopeSlideAngle(55 * Math.PI / 180); cc.setApplyImpulsesToDynamicBodies(true); cc.setCharacterMass(85); cc.setSlideEnabled(true);
  const pos = new THREE.Vector3(), prev = new THREE.Vector3(), v = new THREE.Vector3(), eye = new THREE.Vector3(), dir = new THREE.Vector3(), want = new THREE.Vector3(), push = new THREE.Vector3(); const ladders = [], lip = new THREE.Vector3(); let auto = 0, ladderNo = 1, bob = 0, step = 0, peakY = 0, eyeH = EYE, plat = null, held = null, lag = 0, roll = 0;
  const FOOT = HALF + R; const down = { x: 0, y: -1, z: 0 }, rel = new THREE.Vector3(), dq = new THREE.Quaternion(), carried = new THREE.Vector3();
  // Ride a kinematic platform: take exactly the motion it will make this step (modules' fixed() ran just before us), including its turning.
  function carry(d) {
    carried.set(0, 0, 0); if (!plat.next) return; const t = body.translation(); rel.set(t.x, t.y, t.z).sub(plat.cur.p); dq.copy(plat.cur.q).invert().premultiply(plat.next.q); const yaw = 2 * Math.atan2(dq.y, dq.w); if (Math.abs(yaw) > 1e-6) { api.yaw += yaw; rel.applyAxisAngle(THREE.Object3D.DEFAULT_UP, yaw); } rel.add(plat.next.p);
    carried.set(rel.x - t.x, rel.y - t.y, rel.z - t.z); // applied directly: the controller would treat the rising floor as an obstacle
    body.setTranslation({ x: t.x + carried.x, y: t.y + carried.y, z: t.z + carried.z }, true); sim.physics.world.propagateModifiedBodyPositionsToColliders();
  }
  // From above you start just under the lip, however gently the thumb pushes. by: -1 climbs down by itself until the stick is touched
  const mount = (l, by) => { api.ladder = l; auto = by; v.set(0, 0, 0); pos.y = Math.min(pos.y, l.y1 - .03); sim.bus.emit('player:ladder', l); };
  const api = {
    body, collider: col, pos, vel: v, yaw: 0, pitch: 0, grounded: true, crouch: false, ladder: null, enabled: true, speed: 3.1, held: null, eye, forward: dir, platform: null, frozen: false, surface: 'concrete', godmode: false,
    // Feet position. yaw 0 looks toward -Z (north); positive yaw turns LEFT (three.js convention)
    teleport(x, y, z, yaw, pitch = 0) { body.setTranslation({ x, y: y + FOOT + .03, z }, true); body.setNextKinematicTranslation({ x, y: y + FOOT + .03, z }); pos.set(x, y, z); prev.copy(pos); v.set(0, 0, 0); peakY = y; api.ladder = null; plat = null; if (yaw != null) { api.yaw = yaw; api.pitch = pitch; } eyeH = EYE; api.syncCamera(1, 0); sim.bus.emit('player:teleport'); },
    lookAt(x, y, z) { const dx = x - pos.x, dy = y - (pos.y + eyeH), dz = z - pos.z; api.yaw = Math.atan2(-dx, -dz); api.pitch = Math.atan2(dy, Math.hypot(dx, dz)); },
    // Walking off the top edge over a ladder climbs down it. The prompt does the same with one tap: you go down by yourself until you touch the stick.
    addLadder(l) {
      ladders.push(l); const n = l.id ??= 'ladder-' + ladderNo++;
      sim.interact?.add({ id: n, at: () => (l.y1 > l.y0 + 1.2 ? lip.set(l.x, l.y1 + .5, l.z) : null), r: 1.3, priority: -1, label: 'Climb down', icon: 'ladder', when: () => !api.ladder && !held && Math.abs(pos.y - l.y1) < .45, use: () => mount(l, -1) }); return l;
    },
    removeLadder(l) { const i = ladders.indexOf(l); if (i >= 0) ladders.splice(i, 1); sim.interact?.remove(l.id); }, ladders,
    fixed(dt) {
      prev.copy(pos); if (!api.enabled || api.frozen) return; const m = sim.input.move; const s = Math.sin(api.yaw), c = Math.cos(api.yaw);
      // ladders: walk into one while facing it to climb; look down / back away to descend
      if (!api.ladder && Math.abs(m.y) > .3) for (const l of ladders) { const dx = pos.x - l.x, dz = pos.z - l.z; if (dx * dx + dz * dz < .75 * .75 && pos.y > l.y0 - .4 && pos.y < l.y1 + .3) { const fx = -Math.sin(l.ry), fz = -Math.cos(l.ry); const facing = -s * fx + -c * fz; if (pos.y < l.y1 - .25 ? facing > .55 && m.y > 0 : facing < -.3 && m.y > 0 && (dx * fx + dz * fz) > 0) { mount(l, 0); break; } } }
      if (api.ladder) {
        const l = api.ladder, fx = -Math.sin(l.ry), fz = -Math.cos(l.ry); const facing = -s * fx + -c * fz; if (auto && Math.abs(m.y) > .3) auto = 0; const climb = auto ? auto * 1.2 : (facing >= -.2 ? 1 : -1) * m.y * (api.pitch < -.9 && m.y > 0 ? -1 : 1) * 1.35; let ny = pos.y + climb * dt; let nx = l.x - fx * .34, nz = l.z - fz * .34; peakY = ny;
        if (climb > 0 && ny >= l.y1) { ny = l.y1 + .05; nx = l.x + fx * .55; nz = l.z + fz * .55; api.ladder = null; } else if (ny <= l.y0) { ny = l.y0 + .02; nx = l.x - fx * .55; nz = l.z - fz * .55; api.ladder = null; } else if (sim.input.pressed('jump')) { api.ladder = null; nx -= fx * .4; nz -= fz * .4; }
        pos.set(api.ladder ? pos.x + (nx - pos.x) * .2 : nx, ny, api.ladder ? pos.z + (nz - pos.z) * .2 : nz); body.setTranslation({ x: pos.x, y: pos.y + FOOT, z: pos.z }, true); body.setNextKinematicTranslation({ x: pos.x, y: pos.y + FOOT, z: pos.z }); step += Math.abs(climb) * dt; if (step > .3) { step = 0; sim.bus.emit('player:step', { surface: 'ladder' }); } return;
      }
      const sp = api.speed * (api.crouch ? .5 : sim.input.sprint ? 1.65 : 1); want.set(m.x * c - m.y * s, 0, -m.x * s - m.y * c).multiplyScalar(sp); const k = api.grounded ? 14 : 3; v.x += (want.x - v.x) * Math.min(1, k * dt); v.z += (want.z - v.z) * Math.min(1, k * dt);
      if (api.grounded && sim.input.pressed('jump') && !api.crouch) { v.y = 3.6; api.grounded = false; sim.bus.emit('player:jump'); } else v.y = api.grounded ? Math.max(v.y, -.5) - 9.81 * dt : v.y - 9.81 * dt; v.y = Math.max(v.y, -40);
      const d = { x: v.x * dt, y: v.y * dt, z: v.z * dt }; if (plat) carry(d);
      sim.physics.settle(); let touching = false; cc.computeColliderMovement(col, d, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, GROUPS.player); const o = cc.computedMovement();
      // The controller pushes dynamic bodies but never wakes sleeping ones, so settled props would feel bolted down.
      for (let i = 0, n = cc.numComputedCollisions(); i < n; i++) { const b = cc.computedCollision(i)?.collider?.parent(); if (!b || !b.isDynamic()) continue; if (b.isSleeping()) b.wakeUp(); touching = true; }
      // Lean on it: people push with their hands at chest height, about 300 N, which is what tips tall stacks and drums.
      if (touching && (want.x || want.z)) { push.set(want.x, 0, want.z).normalize(); const c = body.translation(); const hit = sim.physics.ray({ x: c.x, y: c.y + .35, z: c.z }, push, R + .3, { excludeBody: body, groups: GROUPS.dynamicRay }); if (hit?.body?.isDynamic()) hit.body.applyImpulseAtPoint({ x: push.x * 300 * dt, y: 0, z: push.z * 300 * dt }, hit.point, true); }
      const t = body.translation(); const nx = t.x + o.x, ny = t.y + o.y, nz = t.z + o.z; body.setNextKinematicTranslation({ x: nx, y: ny, z: nz }); const was = api.grounded; api.grounded = cc.computedGrounded(); if (v.y > 0 && o.y < d.y * .5) v.y = 0;
      const px = pos.x, pz = pos.z; pos.set(nx, ny - FOOT, nz); if (!api.grounded) peakY = Math.max(peakY, pos.y);
      if (api.grounded) { if (!was) { const fall = peakY - pos.y; if (fall > .5) sim.bus.emit('player:land', { height: fall }); if (fall > 2.4 && !api.godmode) sim.bus.emit('player:fall', { height: fall, pos: pos.clone() }); v.y = 0; } peakY = pos.y; }
      if (pos.y < -30) { sim.bus.emit('player:void'); api.teleport(sim.cfg.SITE.spawn.x, sim.cfg.GRADE + .1, sim.cfg.SITE.spawn.z, 0); return; }
      if (sim.physics.steps % 6 === 0 || plat) { const g = sim.physics.ray({ x: nx, y: pos.y + 1, z: nz }, down, 1.6, { excludeBody: body }); if (g && g.body?.userData?.platform && api.grounded) { const lift = g.point.y + .02 - pos.y; if (lift > .001 && lift < .6) { pos.y += lift; body.setNextKinematicTranslation({ x: nx, y: pos.y + FOOT, z: nz }); } } api.surface = g?.info?.surface || 'concrete'; const ud = g?.body?.userData; plat = ud && ud.platform ? ud : null; api.platform = plat; }
      const moved = Math.hypot(pos.x - px - (plat ? carried.x : 0), pos.z - pz - (plat ? carried.z : 0)); if (api.grounded) { step += moved; bob += moved; if (step > .78) { step = 0; sim.bus.emit('player:step', { surface: api.surface, sprint: sim.input.sprint }); } }
      if (held) { const it = held, e = api.eyePoint(); const want2 = new THREE.Vector3(0, -.35, -1.15).applyQuaternion(sim.camera.quaternion).add(e); const bp = it.body.translation(); const dv = want2.sub(new THREE.Vector3(bp.x, bp.y, bp.z)).multiplyScalar(12); if (dv.length() > 14) dv.setLength(14); it.body.setLinvel(dv, true); const av = it.body.angvel(); it.body.setAngvel({ x: av.x * .8, y: av.y * .8, z: av.z * .8 }, true); if (dv.length() <= 13.5) lag = 0; else if (++lag > 24) api.drop(); } // lets go when it has been stuck behind something for a moment, not on a quick turn of the head
    },
    eyePoint: () => new THREE.Vector3(pos.x, pos.y + eyeH, pos.z),
    update(dt) { if (api.enabled && !api.frozen) { const l = sim.input.takeLook(); api.yaw -= l.x; api.pitch = Math.max(-1.5, Math.min(1.5, api.pitch - l.y)); } if (sim.input.pressed('crouch')) api.crouch = !api.crouch; const tgt = api.crouch ? CROUCH : EYE; eyeH += (tgt - eyeH) * Math.min(1, dt * 10); },
    syncCamera(a, dt) { if (!api.enabled) return; const rm = sim.state?.get('settings.reducedMotion'); eye.lerpVectors(prev, pos, a); const b = rm ? 0 : Math.min(1, Math.hypot(v.x, v.z) / 3); sim.camera.position.set(eye.x, eye.y + eyeH + Math.sin(bob * 8) * .018 * b, eye.z); const sw = Math.sin(bob * 4) * .0035 * b; roll += (sw - roll) * .3; sim.camera.rotation.set(api.pitch, api.yaw, roll); sim.camera.updateMatrixWorld(); sim.camera.getWorldDirection(dir); },
    grab(item) { if (held) api.drop(); lag = 0; held = api.held = item; item.carried = true; item.body.wakeUp(); sim.bus.emit('player:grab', item); },
    drop(throwIt) { if (!held) return; const it = held; held = api.held = null; it.carried = false; if (throwIt) it.body.applyImpulse({ x: dir.x * it.body.mass() * 5, y: (dir.y + .2) * it.body.mass() * 5, z: dir.z * it.body.mass() * 5 }, true); else it.body.setLinvel({ x: 0, y: 0, z: 0 }, true); sim.bus.emit('player:drop', it); },
  };
  return api;
}
