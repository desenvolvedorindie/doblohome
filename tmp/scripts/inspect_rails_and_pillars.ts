import * as THREE from 'three';
import { SolarSystem } from '../../src/three/SolarSystem';

const container = {
  clientWidth: 800,
  clientHeight: 600
} as any;

const scene = new THREE.Scene();
const solarSystem = new SolarSystem(scene);
solarSystem.buildSystem();

console.log('=== SOLAR SYSTEM GEOMETRY INSPECTION ===');
console.log('BASE_Y:', solarSystem.BASE_Y);
console.log('currentBaseY:', solarSystem.currentBaseY);
console.log('Y_LEVEL1_LOWER:', solarSystem.Y_LEVEL1_LOWER);
console.log('Y_LEVEL1_UPPER:', solarSystem.Y_LEVEL1_UPPER);
console.log('Y_LEVEL2:', solarSystem.Y_LEVEL2);
console.log('UPPER_TRAY_Y:', solarSystem.UPPER_TRAY_Y);
console.log('level1 config:', solarSystem.level1);
console.log('level2 config:', solarSystem.level2);

solarSystem.group.traverse((obj) => {
  const d = obj.userData;
  if (!d) return;

  if (d.barLabel && (d.barLabel.includes('Pilar') || d.barLabel.includes('Superior') || d.barLabel.includes('Trilho') || d.barLabel.includes('Bandeja'))) {
    const box = new THREE.Box3().setFromObject(obj);
    const center = new THREE.Vector3();
    box.getCenter(center);
    const size = new THREE.Vector3();
    box.getSize(size);
    console.log(`\n[${d.barLabel}]`);
    console.log(`  center: X=${center.x.toFixed(4)}, Y=${center.y.toFixed(4)}, Z=${center.z.toFixed(4)}`);
    console.log(`  size:   W=${size.x.toFixed(4)}, H=${size.y.toFixed(4)}, L=${size.z.toFixed(4)}`);
    console.log(`  box Y:  min=${box.min.y.toFixed(4)}, max=${box.max.y.toFixed(4)}`);
    console.log(`  box X:  min=${box.min.x.toFixed(4)}, max=${box.max.x.toFixed(4)}`);
  }
});
