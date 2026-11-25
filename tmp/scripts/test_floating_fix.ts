import * as THREE from 'three';

interface BarNode {
  mesh: THREE.Mesh;
  box: THREE.Box3;
  center: THREE.Vector3;
  label: string;
  isBase: boolean;
  isTelescopicRail: boolean;
}

function checkFloatingSim(scene: THREE.Scene) {
  const bars: BarNode[] = [];

  scene.traverse((obj) => {
    if (!obj.userData?.isBar) return;
    if (!(obj as THREE.Mesh).isMesh) return;
    if (obj.name === '__hitbox') return;

    const mesh = obj as THREE.Mesh;
    mesh.updateWorldMatrix(true, false);
    const box = new THREE.Box3().setFromObject(mesh);
    if (box.isEmpty()) return;

    const center = new THREE.Vector3();
    box.getCenter(center);

    const label = obj.userData.barLabel || obj.name || 'Perfil';
    const isBase = Boolean(
      obj.userData?.isSubchassis ||
      obj.userData?.isBaseAnchor ||
      obj.parent?.name === 'SubchassisBase' ||
      label.toLowerCase().includes('subchassi') ||
      label.toLowerCase().includes('sapata') ||
      label.toLowerCase().includes('ancoragem de base') ||
      label.toLowerCase().includes('ancoragem base')
    );

    bars.push({
      mesh,
      box,
      center,
      label,
      isBase,
      isTelescopicRail: Boolean(obj.userData?.isTelescopicRail)
    });
  });

  const supported = new Set<BarNode>();
  let baseCount = 0;

  bars.forEach((b) => {
    if (b.isBase) {
      supported.add(b);
      baseCount++;
    }
  });

  let changed = true;
  while (changed) {
    changed = false;
    for (const a of bars) {
      if (supported.has(a)) continue;

      for (const b of supported) {
        // Condição A: Apoio vertical direto
        const isBelow = (b.box.max.y >= a.box.min.y - 0.120) && (b.box.min.y < a.box.min.y);
        if (isBelow) {
          const xOverlap = Math.max(0, Math.min(a.box.max.x, b.box.max.x) - Math.max(a.box.min.x, b.box.min.x));
          const zOverlap = Math.max(0, Math.min(a.box.max.z, b.box.max.z) - Math.max(a.box.min.z, b.box.min.z));
          if (xOverlap > 0.005 && zOverlap > 0.005) {
            supported.add(a);
            changed = true;
            break;
          }
        }

        // Condição B: União estrutural rígida em quadro
        const yOverlap = Math.max(0, Math.min(a.box.max.y, b.box.max.y) - Math.max(a.box.min.y, b.box.min.y));
        if (yOverlap > 0.010 || Math.abs(a.center.y - b.center.y) <= 0.025) {
          const xTouch = Math.max(a.box.min.x, b.box.min.x) <= Math.min(a.box.max.x, b.box.max.x) + 0.015;
          const zTouch = Math.max(a.box.min.z, b.box.min.z) <= Math.min(a.box.max.z, b.box.max.z) + 0.015;
          if (xTouch && zTouch) {
            supported.add(a);
            changed = true;
            break;
          }
        }

        // Condição C: Acoplamento em calha/corrediça telescópica
        if (a.isTelescopicRail && b.isTelescopicRail) {
          const dy = Math.abs(a.center.y - b.center.y);
          const dx = Math.abs(a.center.x - b.center.x);
          const dz = Math.abs(a.center.z - b.center.z);
          if (dy <= 0.020 && (dx <= 0.035 || dz <= 0.035)) {
            supported.add(a);
            changed = true;
            break;
          }
        }

        // Condição D: Acoplamento concêntrico vertical de guia telescópica (tubo interno/haste e tubo externo/coluna)
        const isConcentricVertical = Math.hypot(a.center.x - b.center.x, a.center.z - b.center.z) <= 0.030;
        if (isConcentricVertical) {
          const yOverlapConcentric = Math.min(a.box.max.y, b.box.max.y) - Math.max(a.box.min.y, b.box.min.y);
          const yProximity = Math.abs(a.box.min.y - b.box.max.y);
          const yBaseProximity = Math.abs(a.box.min.y - b.box.min.y);
          if (yOverlapConcentric > 0.010 || yProximity <= 0.050 || yBaseProximity <= 0.050) {
            supported.add(a);
            changed = true;
            break;
          }
        }
      }
    }
  }

  const floatingList: any[] = [];
  bars.forEach((b) => {
    if (!supported.has(b)) {
      floatingList.push(b.label);
    }
  });

  return {
    totalBars: bars.length,
    baseBars: baseCount,
    checkedBars: bars.length - baseCount,
    floatingBars: floatingList.length,
    passedBars: bars.length - baseCount - floatingList.length,
    floatingList
  };
}

const scene = new THREE.Scene();

// 1. Subchassi mesh
const subGeo = new THREE.BoxGeometry(0.04, 0.04, 2.20);
const subMesh = new THREE.Mesh(subGeo, new THREE.MeshBasicMaterial());
subMesh.position.set(0, 1.95, 0);
subMesh.userData = { isBar: true, isSubchassis: true, barLabel: 'Subchassi' };
scene.add(subMesh);

// 2. Rod mesh (ancorada na base)
const rodGeo = new THREE.BoxGeometry(0.018, 0.40, 0.018);
const rodMesh = new THREE.Mesh(rodGeo, new THREE.MeshBasicMaterial());
rodMesh.position.set(0.30, 0.74, 0.50);
rodMesh.userData = {
  isBar: true,
  isHardware: true,
  moduleName: 'Gavetão Armario',
  barLabel: 'Gavetão Armario • Barra de Ferro Guia de Ancoragem de Base (Quina Traseira Direita)'
};
scene.add(rodMesh);

// 3. Sleeve mesh (coluna telescópica sobre a haste)
const sleeveGeo = new THREE.BoxGeometry(0.025, 0.40, 0.025);
const sleeveMesh = new THREE.Mesh(sleeveGeo, new THREE.MeshBasicMaterial());
sleeveMesh.position.set(0.30, 0.75, 0.50);
sleeveMesh.userData = {
  isBar: true,
  isHardware: true,
  moduleName: 'Gavetão Armario',
  barLabel: 'Gavetão Armario • Torre Fixa de Sustentação / Coluna Guia de Ferro 25x25mm (Quina Traseira Direita)'
};
scene.add(sleeveMesh);

const res = checkFloatingSim(scene);
console.log('Result with simulated fix:', res);
