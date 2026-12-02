import { calculateWeldedJoints } from '../../src/utils/weldedJointsUtils';

const report = calculateWeldedJoints([
  'Longarina do Subchassi Base (Esquerda)',
  'Longarina do Subchassi Base (Direita)',
  'Travessa do Subchassi (Dianteira)',
  'Travessa do Subchassi (Traseira)',
  'Presilha em U / Sapata com 2 Parafusos (Subchassi Base #1)',
  'Presilha em U / Sapata com 2 Parafusos (Subchassi Base #2)',
  'Presilha em U / Sapata com 2 Parafusos (Subchassi Base #3)',
  'Presilha em U / Sapata com 2 Parafusos (Subchassi Base #4)'
], true);

console.log('Mount brackets joints count:', report.mountBracketsJoints);
