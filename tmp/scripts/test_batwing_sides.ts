import * as THREE from 'three';
import { AwningSystem } from '../../src/three/AwningSystem';

const scene = new THREE.Scene();

// Test Passenger (Right / Direita)
const awningPass = new AwningSystem(scene, {
  enabled: true,
  type: 'batwing_270',
  side: 'passenger',
  isOpen: true,
  openProgress: 1.0,
  lengthMm: 1750,
  extensionMm: 1700,
  fabricColor: '#c2b280'
}, 1.60, 1.80, 0, 1.85);

awningPass.update({
  enabled: true,
  type: 'batwing_270',
  side: 'passenger',
  isOpen: true,
  openProgress: 1.0,
  lengthMm: 1750,
  extensionMm: 1700,
  fabricColor: '#c2b280'
});

const passMeshes = awningPass.getGroup().children.length;
console.log('Passenger meshes count:', passMeshes);

// Test Driver (Left / Esquerda)
const awningDriver = new AwningSystem(scene, {
  enabled: true,
  type: 'batwing_270',
  side: 'driver',
  isOpen: true,
  openProgress: 1.0,
  lengthMm: 1750,
  extensionMm: 1700,
  fabricColor: '#c2b280'
}, 1.60, 1.80, 0, 1.85);

awningDriver.update({
  enabled: true,
  type: 'batwing_270',
  side: 'driver',
  isOpen: true,
  openProgress: 1.0,
  lengthMm: 1750,
  extensionMm: 1700,
  fabricColor: '#c2b280'
});

const driverMeshes = awningDriver.getGroup().children.length;
console.log('Driver meshes count:', driverMeshes);
console.log('Both sides built successfully!');
