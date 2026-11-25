function testTight(padding: number) {
  const boxL = 1.60;
  const boxW = 1.00;
  const diameters = [100, 150, 200, 250, 300, 350];
  const PROFILE_SIZE = 0.04;
  const DEFAULT_SUBCHASSIS_LENGTH = 1.80;

  console.log(`\n=== Testing padding: ${padding} ===`);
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

    // We split padding equally between front pipe clearance and rear clearance
    // For front connection:
    // Minimum clearance to pipe must be >= 15mm
    const margin = Math.max(0.015, padding / 2);
    const zTransversePipe = zInnerFront - pipeRadiusM;
    const zPipeObstacleFront = zTransversePipe - pipeRadiusM - margin;
    const zPipeObstacleRear = zInnerRear + margin;

    const desiredCenterZ = zPipeObstacleFront - halfL;
    const minCenterZ = zPipeObstacleRear + halfL;
    const boxCenterZ = Math.max(desiredCenterZ, minCenterZ);

    const boxFrontFace = boxCenterZ + halfL;
    const boxRearFace = boxCenterZ - halfL;
    const zPipeFace = zInnerFront - 2 * pipeRadiusM;
    const longClearanceFront = Math.round((zPipeFace - boxFrontFace) * 1000);
    const rearClearance = Math.round((boxRearFace - zInnerRear) * 1000);

    console.log(`d=${d}mm: L=${length}m, frontOverhang=${((zFrontFrame - 1.29)*1000).toFixed(0)}mm, frontClear=${longClearanceFront}mm, rearClear=${rearClearance}mm`);
  });
}

testTight(0.040);
testTight(0.035);
testTight(0.030);
