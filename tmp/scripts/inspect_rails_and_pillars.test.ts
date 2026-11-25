// @vitest-environment jsdom
import { describe, it } from 'vitest';
import * as THREE from 'three';
import { SolarSystem } from '../../src/three/SolarSystem';

describe('Inspect Rails and Pillars', () => {
  it('inspect level 2 sliding', () => {
    const scene = new THREE.Scene();
    const solarSystem = new SolarSystem(scene);
    solarSystem.level2.slideDirection = 'longitudinal';
    solarSystem.buildSystem();

    console.log('=== SOLAR SYSTEM GEOMETRY INSPECTION WITH LEVEL 2 SLIDING ===');
    console.log('BASE_Y:', solarSystem.BASE_Y);
    console.log('currentBaseY:', solarSystem.currentBaseY);
    console.log('baseTopY:', solarSystem.currentBaseY + solarSystem.BASE_PROFILE_H / 2);
    console.log('Y_LEVEL1_LOWER:', solarSystem.Y_LEVEL1_LOWER);
    console.log('Y_LEVEL1_UPPER:', solarSystem.Y_LEVEL1_UPPER);
    console.log('Y_LEVEL2:', solarSystem.Y_LEVEL2);
    console.log('UPPER_TRAY_Y:', solarSystem.UPPER_TRAY_Y);
    console.log('level1 config:', solarSystem.level1);
    console.log('level2 config:', solarSystem.level2);

    solarSystem.group.traverse((obj) => {
      const d = obj.userData;
      if (!d) return;

      if (d.barLabel && (d.barLabel.includes('Pilar') || d.barLabel.includes('Superior') || d.barLabel.includes('Trilho') || d.barLabel.includes('Braquete'))) {
        const box = new THREE.Box3().setFromObject(obj);
        const center = new THREE.Vector3();
        box.getCenter(center);
        const size = new THREE.Vector3();
        box.getSize(size);
        console.log(`[${d.barLabel}] center: X=${center.x.toFixed(4)}, Y=${center.y.toFixed(4)}, Z=${center.z.toFixed(4)} | box Y: [${box.min.y.toFixed(4)}, ${box.max.y.toFixed(4)}] | size Y=${size.y.toFixed(4)}`);
      }
    });
  });
});
