import * as THREE from 'three';
import { MaterialLibrary } from '../../src/three/Materials';

// Inicializa materiais
MaterialLibrary.materials.telescopicRail = new THREE.MeshStandardMaterial({
  color: 0xd4d4d8,
  metalness: 0.85,
  roughness: 0.25,
});
MaterialLibrary.materials.flexiblePanelSubstrate = new THREE.MeshStandardMaterial({
  color: 0xf8fafc,
  roughness: 0.4,
});

console.log('Validating window rail and roller materials initialized successfully.');
