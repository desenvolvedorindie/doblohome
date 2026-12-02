import * as THREE from 'three';
import { SolarSystem } from '../../src/three/SolarSystem';

if (typeof document === 'undefined') {
  const dummyCtx = new Proxy({
    width: 100,
    height: 100,
    measureText: () => ({ width: 10 })
  }, {
    get: (target, prop) => {
      if (prop in target) return (target as any)[prop];
      return () => {};
    }
  });

  (globalThis as any).document = {
    createElement: () => ({
      getContext: () => dummyCtx,
      width: 100,
      height: 100
    })
  };
}

const scene = new THREE.Scene();
const sys = new SolarSystem(scene);
sys.setSlideRailType('three_bolts');
sys.setLevel1Direction('both_front_rear');
sys.setLevel1SubLevels(true);

const links: any[] = [];
sys.group.traverse((obj: any) => {
  if (obj.userData?.barLabel?.includes('Ligação')) {
    const box = new THREE.Box3().setFromObject(obj);
    links.push({
      label: obj.userData.barLabel,
      pos: obj.position,
      minZ: box.min.z,
      maxZ: box.max.z,
      minY: box.min.y,
      maxY: box.max.y,
      minX: box.min.x,
      maxX: box.max.x,
      length: obj.userData.barLength
    });
  }
});

console.log('--- LIGAÇÕES VERTICAIS ENCONTRADAS ---', links.length);
links.forEach(l => console.log(l.label, 'X:', l.pos.x.toFixed(4), 'Y:', l.pos.y.toFixed(4), 'Z:', l.pos.z.toFixed(4), 'Y range:', l.minY.toFixed(4), '->', l.maxY.toFixed(4)));

const floating = (sys as any).checkFloating ? (sys as any).checkFloating() : null;
console.log('Floating count:', floating?.unsupportedBars?.length || 0);
if (floating?.unsupportedBars?.length) {
  console.log('Floating items:', floating.unsupportedBars.map((b: any) => b.name));
}
