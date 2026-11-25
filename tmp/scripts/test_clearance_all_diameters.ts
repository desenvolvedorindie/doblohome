function checkDiameters(padding: number) {
  const diameters = [100, 150, 200, 250, 300, 350];
  const boxL = 1.60;
  const boxW = 1.00;
  const PROFILE_SIZE = 0.04;
  const DEFAULT_SUBCHASSIS_LENGTH = 1.80;

  console.log(`\n--- Testing padding: ${padding}m ---`);
  let allPass = true;

  diameters.forEach(d => {
    const pipeRadiusM = (d / 2) / 1000;
    const requiredLength = boxL * 1.025 + 2 * pipeRadiusM + 2 * PROFILE_SIZE + padding;
    const length = Math.max(DEFAULT_SUBCHASSIS_LENGTH, +requiredLength.toFixed(3));

    const zCenter = 0.40;
    const halfL = (boxL * 1.025) / 2;
    const zFrontFrame = zCenter + length / 2;
    const zRearFrame = zCenter - length / 2;
    const zInnerFront = zFrontFrame - PROFILE_SIZE;
    const zInnerRear = zRearFrame + PROFILE_SIZE;

    // Front connection
    const zTransversePipe = zInnerFront - pipeRadiusM;
    const zPipeObstacleFront = zTransversePipe - pipeRadiusM - 0.020;
    const zPipeObstacleRear = zInnerRear + 0.015;

    const desiredCenterZ = zPipeObstacleFront - halfL;
    const minCenterZ = zPipeObstacleRear + halfL;
    const boxCenterZ = Math.max(desiredCenterZ, minCenterZ);

    const boxFrontFace = boxCenterZ + halfL;
    const boxRearFace = boxCenterZ - halfL;
    const zPipeFace = zInnerFront - 2 * pipeRadiusM;
    const longClearanceFront = (zPipeFace - boxFrontFace) * 1000;
    const rearClearance = (boxRearFace - zInnerRear) * 1000;

    // Rear connection
    const zTransversePipeRear = zInnerRear + pipeRadiusM;
    const zPipeObstacleRearConn = zTransversePipeRear + pipeRadiusM + 0.020;
    const zPipeObstacleFrontConn = zInnerFront - 0.015;
    const minCenterZRear = zPipeObstacleRearConn + halfL;
    const maxCenterZRear = zPipeObstacleFrontConn - halfL;
    const boxCenterZRear = Math.min(Math.max(zCenter, minCenterZRear), maxCenterZRear);
    const zPipeFaceRear = zInnerRear + 2 * pipeRadiusM;
    const boxRearFaceRear = boxCenterZRear - halfL;
    const longClearanceRear = (boxRearFaceRear - zPipeFaceRear) * 1000;

    const pass = longClearanceFront >= 15 && longClearanceRear >= 15 && rearClearance >= 10;
    if (!pass) allPass = false;

    console.log(`d=${d}mm: length=${length}m, frontOverhang=${((zFrontFrame - 1.29)*1000).toFixed(0)}mm, frontClear=${longClearanceFront.toFixed(1)}mm, rearClear=${longClearanceRear.toFixed(1)}mm, rearMargin=${rearClearance.toFixed(1)}mm, pass=${pass}`);
  });
  console.log('All pass:', allPass);
}

checkDiameters(0.060);
checkDiameters(0.045);
checkDiameters(0.040);
checkDiameters(0.035);
