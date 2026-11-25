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
import { SolarTrayBuilder } from '../../src/three/SolarTrayBuilder';
import { DEFAULT_SOLAR_PANEL_PRESETS } from '../../src/data/solarPanelPresets';

const p200 = DEFAULT_SOLAR_PANEL_PRESETS.find(p => p.id === 'inohouse-200w')!;

console.log('=== TRAY DIMENSIONS FOR INOHOUSE 200W ===');
[1, 2, 3, 4].forEach(count => {
  const dLong = SolarTrayBuilder.calculateTrayDimensions(count, 'longitudinal', p200);
  const dTrans = SolarTrayBuilder.calculateTrayDimensions(count, 'transverse', p200);
  console.log(`Count=${count}:`);
  console.log(`  Longitudinal: width=${dLong.trayWidth.toFixed(3)}m, length=${dLong.trayLength.toFixed(3)}m`);
  console.log(`  Transverse:   width=${dTrans.trayWidth.toFixed(3)}m, length=${dTrans.trayLength.toFixed(3)}m`);
});
