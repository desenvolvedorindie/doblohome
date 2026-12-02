import * as THREE from 'three';
import { SolarTrayBuilder } from '../../src/three/SolarTrayBuilder';

const calc = SolarTrayBuilder.calculateTrayDimensions;
const specs = { width: 0.60, length: 1.00, thickness: 0.003 };

// Test with 2 panels lateral, subLevels = true
const leftDims = calc(1, 'longitudinal', specs);
console.log('Left tray dims:', leftDims);

const yLower = 2.100;
const yUpper = 2.138;

console.log('yLower (sub-nível 1A):', yLower);
console.log('yUpper (sub-nível 1B):', yUpper);
console.log('Delta Y between trays:', +(yUpper - yLower).toFixed(3), 'm (38mm - accommodates 30mm profile + 8mm rail gap)');
