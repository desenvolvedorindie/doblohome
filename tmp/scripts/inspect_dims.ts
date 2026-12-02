import { SolarSystem } from '../../src/three/SolarSystem';
import * as THREE from 'three';

const dummyCtx = new Proxy({}, { get: () => () => dummyCtx });
globalThis.document = { createElement: () => ({ width: 256, height: 256, getContext: () => dummyCtx, toDataURL: () => '' }) } as any;
globalThis.window = {} as any;

const scene = new THREE.Scene();
const solarSystem = new SolarSystem(scene);
solarSystem.setSlideRailType('three_bolts');

console.log({
  rackWidth: solarSystem.rackWidth,
  rackLength: solarSystem.rackLength,
  panelWidth: solarSystem.panelWidth,
  panelLength: solarSystem.panelLength,
  panelCount: solarSystem.panelCount,
  stackLevels: solarSystem.stackLevels,
  trayWidthL1: solarSystem.trayWidthL1,
  trayLengthL1: solarSystem.trayLengthL1,
  trayWidthL2: solarSystem.trayWidthL2,
  trayLengthL2: solarSystem.trayLengthL2,
  slideRailType: solarSystem.slideRailType
});
