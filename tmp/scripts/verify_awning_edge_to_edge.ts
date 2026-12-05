import * as THREE from 'three';
import { AwningSystem } from '../../src/three/AwningSystem';

const armRadius = 0.012;

function verifyScenario(side: 'passenger' | 'driver', progress: number) {
  const awning = new AwningSystem(
    {
      enabled: true,
      type: 'batwing_270',
      side,
      lengthMm: 1750,
      extensionMm: 1700,
      isOpen: true,
      openProgress: progress,
      fabricColor: '#c2b280'
    },
    2.06,
    0.40,
    1.40,
    1.80
  );

  const meshes = awning.group.children[0].children as THREE.Mesh[];
  const arms = meshes.filter((m) => m.userData?.isAwningProfile);
  const fabric = meshes.find((m) => m.userData?.isAwningFabric);
  const bolt = meshes.find((m) => m.userData?.partLabel?.includes('Parafuso Central'));

  if (!bolt) {
    throw new Error(`[${side} p=${progress}] Bolt mesh not found`);
  }
  const boltH = (bolt.geometry as THREE.CylinderGeometry).parameters.height;
  const boltBottomY = bolt.position.y - boltH / 2;
  // Base bracket is at 2.06 with thickness 0.012 (bottom = 2.054), botHead height = 0.010 -> boltBottomY = 2.044
  if (Math.abs(boltBottomY - 2.044) > 1e-4) {
    throw new Error(`[${side} p=${progress}] Bolt bottom not aligned with base! boltBottomY=${boltBottomY}`);
  }

  if (progress === 0) {
    if (arms.length !== 1 || !arms[0].userData?.isFixedArm) {
      throw new Error(`[${side} p=0] Expected 1 fixed arm when closed, got ${arms.length}`);
    }
    console.log(`[OK] side=${side.padEnd(9)} progress=0.00 | fixedArm=1 | boltBottomY=${boltBottomY.toFixed(4)}`);
    return;
  }

  if (arms.length !== 5) {
    throw new Error(`[${side} p=${progress}] Expected 5 arms, got ${arms.length}`);
  }
  if (!fabric) {
    throw new Error(`[${side} p=${progress}] Fabric mesh not found`);
  }

  // Extract each arm's start and end from its world transform (cylinder rotated along local +Z)
  const armLines = arms.map((arm) => {
    arm.updateMatrixWorld(true);
    const len = (arm.geometry as THREE.CylinderGeometry).parameters.height;
    const p0 = new THREE.Vector3(0, 0, -len / 2).applyMatrix4(arm.matrixWorld);
    const p1 = new THREE.Vector3(0, 0, len / 2).applyMatrix4(arm.matrixWorld);
    const axis = new THREE.Vector3().subVectors(p1, p0).normalize();
    if (Math.abs(p0.y - p1.y) > 1e-5) {
      throw new Error(`[${side} p=${progress}] Arm is not horizontal! p0.y=${p0.y}, p1.y=${p1.y}`);
    }
    return { p0, p1, axis, len };
  });

  // Verify every fabric vertex lies at distance == armRadius from one of its sector's two cylinders
  const posAttr = fabric.geometry.getAttribute('position') as THREE.BufferAttribute;
  const totalVerts = posAttr.count;
  const vertsPerSector = totalVerts / 4;

  let maxRadiusErr = 0;
  let minMidClearance = Infinity;

  for (let s = 0; s < 4; s++) {
    const a = armLines[s];
    const b = armLines[s + 1];

    const distToLine = (pt: THREE.Vector3, line: { p0: THREE.Vector3; axis: THREE.Vector3 }) => {
      const v = new THREE.Vector3().subVectors(pt, line.p0);
      const proj = v.dot(line.axis);
      const closest = line.p0.clone().addScaledVector(line.axis, proj);
      return pt.distanceTo(closest);
    };

    const startIdx = s * vertsPerSector;
    const endIdx = startIdx + vertsPerSector;

    for (let i = startIdx; i < endIdx; i += 6) {
      // Each quad has 2 triangles (6 verts). Check all 6 vertices are on cylinder a or b surface
      for (let k = 0; k < 6; k++) {
        const v = new THREE.Vector3().fromBufferAttribute(posAttr, i + k);
        const dA = distToLine(v, a);
        const dB = distToLine(v, b);
        const err = Math.min(Math.abs(dA - armRadius), Math.abs(dB - armRadius));
        if (err > maxRadiusErr) maxRadiusErr = err;
      }

      // Check midpoint of the cross-edge (edgeA -> edgeB) is strictly outside both cylinders
      const v0 = new THREE.Vector3().fromBufferAttribute(posAttr, i + 0); // prevA
      const v1 = new THREE.Vector3().fromBufferAttribute(posAttr, i + 1); // prevB or edgeB
      const v2 = new THREE.Vector3().fromBufferAttribute(posAttr, i + 2); // edgeB or prevB
      const edgePtA = v0;
      const edgePtB = distToLine(v1, b) < distToLine(v2, b) ? v1 : v2;
      const mid = new THREE.Vector3().addVectors(edgePtA, edgePtB).multiplyScalar(0.5);
      const clearA = distToLine(mid, a) - armRadius;
      const clearB = distToLine(mid, b) - armRadius;
      minMidClearance = Math.min(minMidClearance, clearA, clearB);
    }
  }

  console.log(
    `[OK] side=${side.padEnd(9)} progress=${progress.toFixed(2)} | arms=5 | verts=${totalVerts} | maxRadiusErr=${(maxRadiusErr * 1000).toFixed(4)}mm | minMidClearance=${(minMidClearance * 1000).toFixed(2)}mm`
  );

  if (maxRadiusErr > 1e-4) {
    throw new Error(`maxRadiusErr too high: ${maxRadiusErr}`);
  }
  if (minMidClearance <= 0) {
    throw new Error(`Fabric penetrates cylinder! minMidClearance=${minMidClearance}`);
  }
}

for (const side of ['passenger', 'driver'] as const) {
  for (const progress of [0, 0.25, 0.5, 1.0]) {
    verifyScenario(side, progress);
  }
}
console.log('ALL EDGE-TO-EDGE CYLINDER CHECKS PASSED!');
