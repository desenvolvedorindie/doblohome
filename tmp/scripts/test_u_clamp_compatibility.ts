import * as THREE from 'three';
import { FloatingChecker } from '../../src/three/FloatingChecker';
import { CollisionChecker } from '../../src/three/CollisionChecker';
import { BarsLineupCollector } from '../../src/three/scene/BarsLineupCollector';
import { parseProfileThickness } from '../../src/utils/weldedJointsUtils';

console.log('Testing weldedJointsUtils parseProfileThickness:');
const pAcc = parseProfileThickness('Presilha em U com 2 Parafusos M8', 'Presilha em U do Subchassi Base (#1)');
console.log('pAcc:', pAcc);
