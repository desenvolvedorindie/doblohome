import * as THREE from 'three';
import { SolarTrayBuilder } from '../../src/three/SolarTrayBuilder';

const calc = SolarTrayBuilder.calculateTrayDimensions;
const specs = { width: 0.60, length: 1.00, thickness: 0.003 };

const dims2Long = calc(2, 'longitudinal', specs);
console.log('2 Placas Longitudinal dims:', dims2Long);

const dims1Long = calc(1, 'longitudinal', specs);
console.log('1 Placa Individual dims:', dims1Long);

// If width of rack is 1.40m:
console.log('Rack width:', 1.40);
console.log('Single tray width:', dims1Long.trayWidth); // ~0.66m
console.log('Two trays side-by-side on same level width:', dims1Long.trayWidth * 2 + 0.02); // ~1.34m + rails = ~1.46m (STOURA O RACK!)
console.log('Two trays in 2 sub-levels (stacked in Z/X):');
console.log('Left tray centered at X=0, width:', dims1Long.trayWidth, '-> fits comfortably inside 1.40m!');
