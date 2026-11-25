import { JSDOM } from 'jsdom';
const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
(global as any).document = dom.window.document;
(global as any).window = dom.window;
(global as any).HTMLCanvasElement = dom.window.HTMLCanvasElement;

import * as THREE from 'three';
import { CargoBoxSystem } from '../../src/three/CargoBox';

const config = {
  enabled: true,
  length: 1600,
  width: 1000,
  height: 330,
  verticalLiftMm: 0,
  isTelescopic: false,
  hingeSide: 'driver' as const,
  tiltAngle: 0,
  lidAngle: 0
};

const cargoBox = new CargoBoxSystem(config, 2.06, 0.40, 'aluminum', 'silver', 'mm', true, 200, 2.0, 1.5, 'front');

console.log('Subchassis children:');
cargoBox.subchassisGroup.children.forEach(c => console.log(' - subchassis child:', c.name || (c as any).userData?.barLabel));

console.log('HingeUpperLeaves children:');
cargoBox.hingeUpperLeavesGroup.children.forEach(c => console.log(' - upperLeaves child:', c.name || (c as any).userData?.barLabel));
