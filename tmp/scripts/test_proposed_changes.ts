import * as THREE from 'three';

// Proposed values
const boxL = 1.60;
const boxW = 1.00;
const boxH = 0.33;
const diameterMm = 200;
const pipeRadiusM = (diameterMm / 2) / 1000;
const PROFILE_SIZE = 0.04;
const DEFAULT_SUBCHASSIS_LENGTH = 1.80;

const requiredLength = boxL * 1.025 + 2 * pipeRadiusM + 2 * PROFILE_SIZE + 0.038;
const length = Math.max(DEFAULT_SUBCHASSIS_LENGTH, +requiredLength.toFixed(3));

const zCenter = 0.40;
const halfL = (boxL * 1.025) / 2;
const zFrontFrame = zCenter + length / 2;
const zRearFrame = zCenter - length / 2;
const zInnerFront = zFrontFrame - PROFILE_SIZE;
const zInnerRear = zRearFrame + PROFILE_SIZE;

const isRear = false;
const zTransversePipe = isRear ? (zInnerRear + pipeRadiusM) : (zInnerFront - pipeRadiusM);
const zPipeObstacleFront = isRear ? (zInnerFront - 0.018) : (zTransversePipe - pipeRadiusM - 0.019);
const zPipeObstacleRear = isRear ? (zTransversePipe + pipeRadiusM + 0.019) : (zInnerRear + 0.018);

const desiredCenterZ = zPipeObstacleFront - halfL;
const minCenterZ = zPipeObstacleRear + halfL;
const boxCenterZ = Math.max(desiredCenterZ, minCenterZ);

const zPipeClearFront = isRear ? (zInnerFront - 0.020) : (zInnerFront - 2 * pipeRadiusM - 0.025);
const zPipeClearRear = isRear ? (zInnerRear + 2 * pipeRadiusM + 0.025) : (zInnerRear + 0.020);

// Proposed tower positioning:
// Allow front tower to advance forward along the longarina up to zInnerFront - pSize / 2,
// aligning near the front sapata (zCenter + 0.85 = 1.25m) or boxCenterZ + boxL/2 + 0.14
const maxTowerHalf = (length / 2) - PROFILE_SIZE;
const frontTowerZ = Math.min(zInnerFront - PROFILE_SIZE / 2, Math.min(boxCenterZ + boxL / 2 + 0.14, zCenter + 0.85));
const rearTowerZ = Math.max(zInnerRear + PROFILE_SIZE / 2, isRear ? zPipeClearRear + PROFILE_SIZE / 2 : boxCenterZ - (boxL / 2 + 0.12));

console.log('Results:');
console.log('length:', length);
console.log('zFrontFrame:', zFrontFrame.toFixed(3));
console.log('zRearFrame:', zRearFrame.toFixed(3));
console.log('boxCenterZ:', boxCenterZ.toFixed(3));
console.log('frontTowerZ:', frontTowerZ.toFixed(3));
console.log('rearTowerZ:', rearTowerZ.toFixed(3));
console.log('Front sapata Z:', (zCenter + 0.85).toFixed(3));
console.log('Front sapata to front frame:', ((zFrontFrame - (zCenter + 0.85 + 0.04)) * 1000).toFixed(1), 'mm');
console.log('Front tower distance to front sapata:', ((frontTowerZ - (zCenter + 0.85)) * 1000).toFixed(1), 'mm');
console.log('Old front tower was at 1.105m. Advance:', ((frontTowerZ - 1.105) * 1000).toFixed(1), 'mm');
