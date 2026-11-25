import * as THREE from 'three';
import { DrawerBuilder } from '../../src/three/boxes/DrawerBuilder';
import { InternalBoxItem } from '../../src/types';

console.log('--- TESTANDO GAVETA E PUXADOR ---');

const builder = new DrawerBuilder();
const mat = new THREE.MeshBasicMaterial();

const boxWithHandle: InternalBoxItem = {
  id: 'box_1',
  name: 'Gaveteiro',
  colStart: 0,
  rowStart: 0,
  colSpan: 1,
  rowSpan: 1,
  color: '#ffffff',
  heightMm: 400,
  type: 'slide_tray',
  drawerHandle: true,
  isOpen: false
};

const boxNoHandle: InternalBoxItem = {
  ...boxWithHandle,
  drawerHandle: false
};

const c1 = new THREE.Group();
builder.buildDrawerModule(c1, 0.5, 0.6, 0.4, mat, boxWithHandle, false, false);
let foundHandle1 = false;
c1.traverse((ch) => {
  if (ch.userData?.partLabel?.includes('Puxador')) foundHandle1 = true;
});
console.log('Com puxador:', foundHandle1);

const c2 = new THREE.Group();
builder.buildDrawerModule(c2, 0.5, 0.6, 0.4, mat, boxNoHandle, false, false);
let foundHandle2 = false;
c2.traverse((ch) => {
  if (ch.userData?.partLabel?.includes('Puxador')) foundHandle2 = true;
});
console.log('Sem puxador (drawerHandle: false):', foundHandle2);

// Agora com isOpen: true vs false
const cClosed = new THREE.Group();
builder.buildDrawerModule(cClosed, 0.5, 0.6, 0.4, mat, boxWithHandle, false, false);
const slideClosed = cClosed.getObjectByName('DrawerSlide') as THREE.Group;
console.log('Slide position fechado:', slideClosed.position);

const cOpen = new THREE.Group();
builder.buildDrawerModule(cOpen, 0.5, 0.6, 0.4, mat, boxWithHandle, false, true);
const slideOpen = cOpen.getObjectByName('DrawerSlide') as THREE.Group;
console.log('Slide position aberto:', slideOpen.position);
