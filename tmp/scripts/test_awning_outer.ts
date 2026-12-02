import * as THREE from 'three';

function testAwningPositions(rackWidth: number, rackLength: number) {
  const sideSign = -1; // passenger
  const profileSize = 0.04;
  const rackOffsetZ = 0.40;
  const baseY = 2.06;

  const longarinaCenterX = sideSign * (rackWidth / 2 - profileSize / 2);
  const longarinaInnerX = sideSign * (rackWidth / 2 - profileSize);
  const longarinaOuterX = sideSign * (rackWidth / 2);

  const caseW = 0.12;
  const caseH = 0.14;
  const caseL = 2.00;

  // Awning placed on the outside of the longarina with 20mm bracket standoff
  const standoff = 0.020;
  const mountX = longarinaOuterX + sideSign * (standoff + caseW / 2);

  const caseInnerX = mountX - sideSign * (caseW / 2);
  const caseOuterX = mountX + sideSign * (caseW / 2);

  console.log(`\n--- Rack Width: ${rackWidth}m, Rack Length: ${rackLength}m ---`);
  console.log(`Longarina X: inner=${longarinaInnerX.toFixed(3)}, outer=${longarinaOuterX.toFixed(3)}`);
  console.log(`Awning mountX: ${mountX.toFixed(3)}`);
  console.log(`Awning X: inner=${caseInnerX.toFixed(3)}, outer=${caseOuterX.toFixed(3)}`);
  console.log(`Clearance between longarina outer face and awning inner face: ${Math.abs(caseInnerX - longarinaOuterX) * 1000}mm`);

  const rackRearZ = rackOffsetZ - (rackLength / 2);
  const pivotZ = rackRearZ;
  const caseCenterZ = pivotZ + caseL / 2;
  console.log(`Rack Rear Z: ${rackRearZ.toFixed(3)}, Awning pivotZ: ${pivotZ.toFixed(3)}, caseCenterZ: ${caseCenterZ.toFixed(3)}`);
}

testAwningPositions(1.40, 1.955);
testAwningPositions(1.51, 1.955);
testAwningPositions(1.40, 2.20);
