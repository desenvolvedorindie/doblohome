import * as THREE from 'three';
import { AwningSystem } from '../../src/three/AwningSystem';

for (const side of ['passenger', 'driver'] as const) {
  const awningOpen = new AwningSystem(
    {
      enabled: true,
      type: 'batwing_270',
      side,
      lengthMm: 1750,
      extensionMm: 1700,
      isOpen: true,
      openProgress: 1.0,
      fabricColor: '#c2b280'
    },
    2.06,
    0.40,
    1.40,
    1.80
  );

  const meshes = awningOpen.group.children[0].children as THREE.Mesh[];
  const arms = meshes.filter((m) => m.userData?.isAwningProfile);
  const fabric = meshes.find((m) => m.userData?.isAwningFabric)!;
  const eyelets = meshes.filter((m) => m.userData?.isAwningEyelet);
  const hookShanks = meshes.filter((m) => m.userData?.isAwningHook);

  if (eyelets.length !== 48) {
    throw new Error(`[${side}] Expected 48 eyelets, got ${eyelets.length}`);
  }
  if (hookShanks.length !== 48) {
    throw new Error(`[${side}] Expected 48 J-hooks, got ${hookShanks.length}`);
  }

  // Extract arm axes (fixed bar is along +Z, cylinders rotated along local +Z)
  const armAxes = arms.map((arm) => {
    arm.updateMatrixWorld(true);
    return new THREE.Vector3(0, 0, 1).transformDirection(arm.matrixWorld).normalize();
  });

  // 1. Verify every J-hook lies in the exact 90° plane of its arm
  let maxAngleErrDeg = 0;
  for (const hook of hookShanks) {
    const hookDir = (hook.userData.hookDir as THREE.Vector3).clone().normalize();
    const match = (hook.userData.partLabel as string).match(/Haste (\d+)/);
    const armIdx = match ? parseInt(match[1], 10) - 1 : 0;
    const dot = Math.abs(hookDir.dot(armAxes[armIdx]));
    const angleFrom90 = Math.abs(90 - (Math.acos(Math.min(1, dot)) * 180) / Math.PI);
    if (angleFrom90 > maxAngleErrDeg) maxAngleErrDeg = angleFrom90;
  }

  // 2. Verify every eyelet has a REAL OPEN HOLE in the fabric (min distance to fabric ~4.4-5.0mm, not 0!)
  const pos = fabric.geometry.getAttribute('position') as THREE.BufferAttribute;
  const tri = new THREE.Triangle();
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const closest = new THREE.Vector3();

  let minHoleClearance = Infinity;
  let maxHoleClearance = 0;
  for (const e of eyelets) {
    let minD = Infinity;
    for (let i = 0; i < pos.count; i += 3) {
      a.fromBufferAttribute(pos, i);
      b.fromBufferAttribute(pos, i + 1);
      c.fromBufferAttribute(pos, i + 2);
      tri.set(a, b, c);
      tri.closestPointToPoint(e.position, closest);
      const d = closest.distanceTo(e.position);
      if (d < minD) minD = d;
    }
    if (minD < minHoleClearance) minHoleClearance = minD;
    if (minD > maxHoleClearance) maxHoleClearance = minD;
  }

  console.log(
    `[OK] side=${side.padEnd(9)} | eyelets=${eyelets.length} | hooks=${hookShanks.length} | maxAngleErrFrom90=${maxAngleErrDeg.toFixed(4)}° | holeRadius=${(minHoleClearance * 1000).toFixed(2)}..${(maxHoleClearance * 1000).toFixed(2)}mm`
  );

  if (maxAngleErrDeg > 0.01) {
    throw new Error(`[${side}] Hook not at 90°! maxAngleErrDeg=${maxAngleErrDeg}`);
  }
  if (minHoleClearance < 0.003) {
    throw new Error(`[${side}] Eyelet hole is covered by fabric! minHoleClearance=${minHoleClearance}`);
  }
}
console.log('ALL 90° HOOKS & REAL FABRIC EYELET HOLES VERIFIED!');
