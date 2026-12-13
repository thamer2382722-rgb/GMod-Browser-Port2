import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';

/**
 * GMod-Browser-Port2 — original browser Gravity Gun module.
 * No proprietary Garry's Mod / Half-Life 2 assets are included.
 *
 * Integration:
 *   const gravityGun = createGravityGun({ THREE, scene, camera, getTargets, onMessage });
 *   // In your game loop: gravityGun.update(deltaSeconds);
 *   // On primary-fire press: gravityGun.primary();
 *   // On primary-fire release: gravityGun.release();
 *   // When switching away from the Gravity Gun: gravityGun.release();
 *
 * getTargets() must return an array of THREE.Object3D targets. Each target may
 * expose userData.gravityGunMass (defaults to 1) and userData.gravityGunLocked.
 */
export function createGravityGun({
  THREE: T = THREE,
  scene,
  camera,
  getTargets = () => [],
  onMessage = () => {},
  holdDistance = 3.2,
  maxDistance = 24,
  throwForce = 19
} = {}) {
  if (!scene || !camera) throw new Error('Gravity Gun requires scene and camera.');

  const raycaster = new T.Raycaster();
  const center = new T.Vector2(0, 0);
  const direction = new T.Vector3();
  const holdPoint = new T.Vector3();
  const desired = new T.Vector3();
  const velocity = new T.Vector3();
  const heldOffset = new T.Vector3(0, 0, -holdDistance);

  let held = null;
  let disposed = false;

  // Original stylized weapon-energy effect: beam and glow are attached to the
  // camera, so they always originate from the player's weapon position.
  const effects = new T.Group();
  effects.name = 'OriginalGravityGunEffects';
  camera.add(effects);

  const beamGeometry = new T.CylinderGeometry(0.035, 0.09, 1, 10, 1, true);
  beamGeometry.rotateX(Math.PI / 2);
  const beamMaterial = new T.MeshBasicMaterial({
    color: 0x36aaff,
    transparent: true,
    opacity: 0.82,
    blending: T.AdditiveBlending,
    depthWrite: false
  });
  const beam = new T.Mesh(beamGeometry, beamMaterial);
  beam.position.set(0, -0.12, -1.45);
  beam.visible = false;
  effects.add(beam);

  const core = new T.Mesh(
    new T.SphereGeometry(0.105, 16, 12),
    new T.MeshBasicMaterial({ color: 0x8cddff })
  );
  core.position.set(0, -0.12, -1.42);
  core.visible = false;
  effects.add(core);

  const glow = new T.PointLight(0x299cff, 2.2, 4.5);
  glow.position.set(0, -0.12, -1.45);
  glow.visible = false;
  effects.add(glow);

  function validTarget(object) {
    return object && object.isObject3D &&
      object.userData.gravityGunLocked !== true &&
      object.userData.gravityGunStatic !== true;
  }

  function findTarget() {
    raycaster.setFromCamera(center, camera);
    const targets = getTargets().filter(validTarget);
    const hits = raycaster.intersectObjects(targets, true);
    for (const hit of hits) {
      if (hit.distance > maxDistance) continue;
      let root = hit.object;
      while (root.parent && !targets.includes(root)) root = root.parent;
      if (targets.includes(root)) return root;
    }
    return null;
  }

  function setEffects(active) {
    beam.visible = active;
    core.visible = active;
    glow.visible = active;
  }

  function primary() {
    if (disposed) return false;

    if (held) {
      release();
      return true;
    }

    const target = findTarget();
    if (!target) {
      onMessage('NO OBJECT IN RANGE');
      return false;
    }

    held = target;
    held.userData.gravityGunOriginalParent = held.parent;
    held.userData.gravityGunOriginalDepthTest = true;
    scene.attach(held);
    held.userData.gravityGunHeld = true;
    setEffects(true);
    onMessage('OBJECT GRABBED');
    return true;
  }

  function release() {
    if (!held) {
      setEffects(false);
      return false;
    }

    camera.getWorldDirection(direction);
    velocity.copy(direction).multiplyScalar(throwForce);
    held.userData.gravityGunHeld = false;
    held.userData.gravityGunVelocity = velocity.clone();
    held = null;
    setEffects(false);
    onMessage('OBJECT THROWN');
    return true;
  }

  function update(deltaSeconds = 1 / 60) {
    if (disposed) return;

    const dt = T.MathUtils.clamp(deltaSeconds, 0, 0.05);
    if (!held) return;

    camera.updateMatrixWorld();
    holdPoint.copy(heldOffset).applyMatrix4(camera.matrixWorld);
    desired.copy(holdPoint);

    // Smoothly move the held object toward the point in front of the camera.
    held.position.lerp(desired, 1 - Math.exp(-14 * dt));
    held.quaternion.slerp(camera.quaternion, 1 - Math.exp(-2.2 * dt));

    // Keep the beam aimed from the gun toward the held object.
    const localTarget = camera.worldToLocal(holdPoint.clone());
    const length = Math.max(0.25, localTarget.length() - 1.35);
    beam.scale.set(1, length, 1);
    beam.position.set(0, -0.12, -1.45 - length / 2);
    core.position.set(0, -0.12, -1.45 - length);
    glow.position.copy(core.position);
  }

  async function loadWeaponModel(url) {
    const loader = new GLTFLoader();
    const gltf = await loader.loadAsync(url);
    const model = gltf.scene;
    model.name = 'GravityGunGLB';
    model.traverse((node) => {
      if (node.isMesh) {
        node.castShadow = true;
        node.receiveShadow = true;
        if (node.material) {
          node.material.needsUpdate = true;
        }
      }
    });
    // Attach the model to the camera as a first-person weapon.
    model.position.set(0.32, -0.32, -0.72);
    model.rotation.set(0, Math.PI, 0);
    model.scale.setScalar(0.35);
    camera.add(model);
    return { model, animations: gltf.animations };
  }

  function dispose() {
    if (disposed) return;
    release();
    disposed = true;
    camera.remove(effects);
    beamGeometry.dispose();
    beamMaterial.dispose();
    core.material.dispose();
    core.geometry.dispose();
  }

  return {
    primary,
    release,
    update,
    loadWeaponModel,
    get heldObject() { return held; },
    dispose
  };
}
