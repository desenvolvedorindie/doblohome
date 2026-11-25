// Mock browser globals
const dummyCtx = new Proxy({}, {
  get: () => () => ({ width: 100, addColorStop: () => {} })
});

(global as any).document = {
  createElement: () => ({
    getContext: () => dummyCtx,
    width: 256,
    height: 256,
  }),
};

import * as THREE from 'three';

const baseTopY = 2.473;
const yLevel1 = baseTopY + 0.020; // 2.493
const railH = 0.020;
const railCenterY = baseTopY + railH / 2; // 2.483

const railBottom = railCenterY - railH / 2; // 2.473 -> touches baseTopY!
const railTop = railCenterY + railH / 2; // 2.493 -> matches yLevel1!

const slidingGap = 0.006; // 6mm
const yTopPillar = yLevel1 + 0.015 + slidingGap; // 2.514
const postH = yTopPillar - baseTopY; // 0.041 (41mm)
const yTopRail = yTopPillar + 0.015; // 2.529
const yLevel2 = yTopRail + 0.030; // 2.559

console.log('railBottom:', railBottom, '(should equal baseTopY:', baseTopY, ')');
console.log('railTop:', railTop);
console.log('yLevel1:', yLevel1);
console.log('Level 1 tray top:', yLevel1 + 0.015);
console.log('yTopPillar (cradle bottom):', yTopPillar);
console.log('sliding clearance:', yTopPillar - (yLevel1 + 0.015));
console.log('yTopRail (cradle center):', yTopRail);
console.log('yLevel2:', yLevel2);
console.log('postH:', postH);
