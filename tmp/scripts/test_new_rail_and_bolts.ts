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
import { MaterialLibrary } from '../../src/three/Materials';

function testRails(directionSign: number) {
  const mats = MaterialLibrary.materials;
  const railH = 0.020;
  const railW = 0.020;
  const length = 1.205;
  const width = 0.94;
  const xCenter = 0;
  const yLevel = 2.493;
  const zCenter = directionSign > 0 ? -0.1875 : -1.4125;
  const baseTopY = 2.453;

  const extraTrack = Math.max(0.20, Math.min(0.50, length * 0.35));
  const baseTrackLength = length + extraTrack;
  const zBaseTrack = zCenter + directionSign * (extraTrack / 2);

  const boltZPositions = [
    zCenter - directionSign * (length / 2 - 0.05),
    zCenter - directionSign * (length / 2 - 0.18),
    zCenter + directionSign * (length / 2 - 0.05)
  ];

  console.log(`\n=== GAVETA (directionSign = ${directionSign > 0 ? '+1 FRENTE' : '-1 TRÁS'}) ===`);
  console.log(`Perfil Fixo: len=${baseTrackLength.toFixed(3)}m | Z=[${(zBaseTrack - baseTrackLength/2).toFixed(3)} a ${(zBaseTrack + baseTrackLength/2).toFixed(3)}]`);
  console.log(`Perfil Móvel: len=${length.toFixed(3)}m | Z=[${(zCenter - length/2).toFixed(3)} a ${(zCenter + length/2).toFixed(3)}]`);
  console.log(`Parafusos Guia (3 no total por lado):`);
  boltZPositions.forEach((bz, idx) => {
    const role = idx === 0 ? 'Traseiro 1 (Final)' : idx === 1 ? 'Traseiro 2 (Anti-tombamento)' : 'Dianteiro 3 (Final)';
    console.log(`  #${idx + 1} ${role}: Z = ${bz.toFixed(3)}m (offset = ${(bz - zCenter).toFixed(3)}m)`);
  });
}

testRails(+1);
testRails(-1);
