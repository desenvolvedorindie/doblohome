import { CargoBoxSystem } from '../../src/three/CargoBox';

const defaultCargoBoxConfig = {
  enabled: true,
  length: 1600,
  width: 1000,
  height: 330,
  volumeLiters: 450,
  tiltAngleDeg: 45,
  lidAngleDeg: 60,
  isTilted: false,
  isLidOpen: false,
  verticalLiftMm: 0,
  isTelescopic: true,
  hingeSide: 'driver' as const
};

// Test different length formulas
function testLength(extraPadding: number) {
  const boxL = 1.60;
  const boxW = 1.00;
  const diameterMm = 200;
  const pipeRadiusM = (diameterMm / 2) / 1000;
  const PROFILE_SIZE = 0.04;
  const DEFAULT_SUBCHASSIS_LENGTH = 1.80;

  // Currently: requiredLength = boxL * 1.025 + 2 * pipeRadiusM + 2 * PROFILE_SIZE + 0.060;
  const requiredLength = boxL * 1.025 + 2 * pipeRadiusM + 2 * PROFILE_SIZE + extraPadding;
  const length = Math.max(DEFAULT_SUBCHASSIS_LENGTH, +requiredLength.toFixed(3));
  
  const zCenter = 0.40;
  const zFrontFrame = zCenter + length / 2;
  const zRearFrame = zCenter - length / 2;
  const zInnerFront = zFrontFrame - PROFILE_SIZE;
  const zInnerRear = zRearFrame + PROFILE_SIZE;

  const halfL = (boxL * 1.025) / 2;
  const zTransversePipe = zInnerFront - pipeRadiusM;
  const zPipeObstacleFront = zTransversePipe - pipeRadiusM - 0.025;
  const zPipeObstacleRear = zInnerRear + 0.020;

  const desiredCenterZ = zPipeObstacleFront - halfL;
  const minCenterZ = zPipeObstacleRear + halfL;
  const boxCenterZ = Math.max(desiredCenterZ, minCenterZ);

  const boxFrontFace = boxCenterZ + halfL;
  const boxRearFace = boxCenterZ - halfL;
  const zPipeFace = zInnerFront - 2 * pipeRadiusM;
  const longClearance = zPipeFace - boxFrontFace;

  const rearClearance = boxRearFace - zInnerRear;

  console.log(`extraPadding: ${extraPadding}m -> length: ${length}m`);
  console.log(`  zFrontFrame: ${zFrontFrame.toFixed(3)}, zRearFrame: ${zRearFrame.toFixed(3)}`);
  console.log(`  boxCenterZ: ${boxCenterZ.toFixed(3)}, box Z: [${boxRearFace.toFixed(3)}, ${boxFrontFace.toFixed(3)}]`);
  console.log(`  front pipe Z: ${zTransversePipe.toFixed(3)}, pipe face: ${zPipeFace.toFixed(3)}`);
  console.log(`  longClearance to pipe: ${(longClearance * 1000).toFixed(1)}mm`);
  console.log(`  rear clearance to inner frame: ${(rearClearance * 1000).toFixed(1)}mm`);
  console.log(`  front sapata at 1.25m, frame extends past sapata by: ${((zFrontFrame - 1.29) * 1000).toFixed(1)}mm`);
}

testLength(0.060);
testLength(0.030);
testLength(0.015);
testLength(0.000);
