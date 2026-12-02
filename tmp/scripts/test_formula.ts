import * as THREE from 'three';

// Let's test the values with the parameters from rackBoltSlide.test.ts line 270:
const trayLength = 1.20;
const zCenter = 0.50;
const dirSign = +1;
const rackLength = 2.00;
const stroke = 0.90;
const tailExtension = 0.22;
const rackCenterZ = undefined;

const refCenterZ = (rackCenterZ !== undefined) ? rackCenterZ : zCenter;
const pillarSpan = rackLength ? Math.max(rackLength, 1.80) : Math.max(trayLength * 2, 1.80);
const zPillarRearEdge = +(refCenterZ - pillarSpan / 2).toFixed(4);
const zPillarFrontEdge = +(refCenterZ + pillarSpan / 2).toFixed(4);

const zBoltMin = +(zCenter - (trayLength / 2 + tailExtension - 0.04) + (dirSign < 0 ? -stroke : 0)).toFixed(4);
const zBoltMax = +(zCenter + (trayLength / 2 - 0.05) + (dirSign > 0 ? stroke : 0)).toFixed(4);

const zTrackMin = Math.min(zPillarRearEdge, zBoltMin - 0.04);
const zTrackMax = Math.max(zPillarFrontEdge, zBoltMax + 0.04);

const baseTrackLength = +(zTrackMax - zTrackMin).toFixed(4);
const zBaseTrack = +((zTrackMin + zTrackMax) / 2).toFixed(4);

console.log({
  zPillarRearEdge,
  zPillarFrontEdge,
  zBoltMin,
  zBoltMax,
  zTrackMin,
  zTrackMax,
  baseTrackLength,
  zBaseTrack
});

// Check if zLimitStop is inside rail:
const zLimitStop = +(zCenter + dirSign * (-(trayLength / 2 + tailExtension - 0.10) + stroke + 0.030)).toFixed(4);
const isInsideRail = (zLimitStop > zBaseTrack - baseTrackLength / 2 + 0.03) && (zLimitStop < zBaseTrack + baseTrackLength / 2 - 0.03);
console.log('zLimitStop:', zLimitStop, 'isInsideRail:', isInsideRail);
