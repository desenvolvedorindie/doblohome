import * as THREE from 'three';
import { AwningSystem } from '../../src/three/AwningSystem';
import { extractAwningHardwareStats } from '../../src/utils/awningHardwareUtils';

const awning = new AwningSystem(
  {
    enabled: true,
    type: 'batwing_270',
    side: 'passenger',
    lengthMm: 1750,
    extensionMm: 1700,
    isOpen: true,
    openProgress: 1.0,
    fabricColor: '#c2b280'
  },
  2.06,
  0.40,
  1.40,
  1.80
);

const meshes = awning.group.children[0].children as THREE.Mesh[];
const fabric = meshes.find((m) => m.userData?.isAwningFabric)!;
const pos = fabric.geometry.getAttribute('position') as THREE.BufferAttribute;

// Total 3D surface area
let totalArea = 0;
const vA = new THREE.Vector3();
const vB = new THREE.Vector3();
const vC = new THREE.Vector3();
const tri = new THREE.Triangle();

for (let i = 0; i < pos.count; i += 3) {
  vA.fromBufferAttribute(pos, i);
  vB.fromBufferAttribute(pos, i + 1);
  vC.fromBufferAttribute(pos, i + 2);
  tri.set(vA, vB, vC);
  totalArea += tri.getArea();
}

// Inspect sector 0 (first 120 verts = 20 strips * 6 verts)
const vertsPerSector = pos.count / 4;
const stripsPerSector = vertsPerSector / 6;

let lenEdgeA = 0;
let lenEdgeB = 0;
let innerChord = 0;
let outerChord = 0;
let sectorArea = 0;

for (let s = 0; s < stripsPerSector; s++) {
  const base = s * 6;
  // For passenger (sideSign < 0):
  // tri1: prevA (0), prevB (1), edgeB (2)
  // tri2: prevA (3), edgeB (4), edgeA (5)
  const prevA = new THREE.Vector3().fromBufferAttribute(pos, base + 0);
  const prevB = new THREE.Vector3().fromBufferAttribute(pos, base + 1);
  const edgeB = new THREE.Vector3().fromBufferAttribute(pos, base + 2);
  const edgeA = new THREE.Vector3().fromBufferAttribute(pos, base + 5);

  lenEdgeA += prevA.distanceTo(edgeA);
  lenEdgeB += prevB.distanceTo(edgeB);
  if (s === 0) innerChord = prevA.distanceTo(prevB);
  if (s === stripsPerSector - 1) outerChord = edgeA.distanceTo(edgeB);

  sectorArea += new THREE.Triangle(prevA, prevB, edgeB).getArea();
  sectorArea += new THREE.Triangle(prevA, edgeB, edgeA).getArea();
}

// Compare with flat 2D sector of angle 67.5° and radius 1.70m
const flatR = 1.70;
const flatTheta = (67.5 * Math.PI) / 180;
const flatOuterChord = 2 * flatR * Math.sin(flatTheta / 2);
const flatSectorArea = 0.5 * flatR * flatR * Math.sin(flatTheta);
const flatTotalArea = 4 * flatSectorArea;

// Unfolded effective apex angle of one 3D sector (trapezoid with sides lenEdgeA, lenEdgeB, bases innerChord, outerChord)
const effAngleRad = 2 * Math.asin((outerChord - innerChord) / (2 * lenEdgeA));
const effAngleDeg = (effAngleRad * 180) / Math.PI;

console.log('=== 3D MESH (AwningSystem) ===');
console.log(`Sectors: 4 (between 5 arms at 0°, 67.5°, 135°, 202.5°, 270°)`);
console.log(`Per-sector radial edge A: ${(lenEdgeA * 1000).toFixed(2)} mm | edge B: ${(lenEdgeB * 1000).toFixed(2)} mm`);
console.log(`Per-sector inner chord (at pivot): ${(innerChord * 1000).toFixed(2)} mm`);
console.log(`Per-sector outer chord (at tips):  ${(outerChord * 1000).toFixed(2)} mm`);
console.log(`Effective unfolded sector angle:   ${effAngleDeg.toFixed(3)}° (4× = ${(effAngleDeg * 4).toFixed(2)}°)`);
console.log(`Per-sector 3D area: ${sectorArea.toFixed(4)} m² | Total 3D area (4 sectors): ${totalArea.toFixed(4)} m²`);

console.log('\n=== FLAT 2D REFERENCE (R=1700mm, 4×67.5°) ===');
console.log(`Flat outer chord: ${(flatOuterChord * 1000).toFixed(2)} mm (diff vs 3D: ${((outerChord - flatOuterChord) * 1000).toFixed(2)} mm)`);
console.log(`Flat total area:  ${flatTotalArea.toFixed(4)} m² (diff vs 3D: ${(totalArea - flatTotalArea).toFixed(4)} m²)`);

const statsSeg = extractAwningHardwareStats({ enabled: true, type: 'batwing_270', side: 'passenger', lengthMm: 1750, extensionMm: 1700, fabricPattern: 'batwing_sectors' });
const statsCont = extractAwningHardwareStats({ enabled: true, type: 'batwing_270', side: 'passenger', lengthMm: 1750, extensionMm: 1700, fabricPattern: 'continuous' });

console.log('\n=== CURRENT CUTTING SPECS (awningHardwareUtils.ts) ===');
console.log('Segmented (batwing_sectors):', {
  sectorCount: statsSeg.fabricCut.sectorCount,
  sectorAngleDeg: statsSeg.fabricCut.sectorAngleDeg,
  finishedWidthMm: statsSeg.fabricCut.finishedWidthMm,
  finishedLengthMm: statsSeg.fabricCut.finishedLengthMm,
  cutWidthMm: statsSeg.fabricCut.cutWidthMm,
  cutLengthMm: statsSeg.fabricCut.cutLengthMm,
  netAreaM2: statsSeg.fabricCut.netAreaM2
});
console.log('Continuous (monobloco):', {
  sectorCount: statsCont.fabricCut.sectorCount,
  sectorAngleDeg: statsCont.fabricCut.sectorAngleDeg,
  finishedWidthMm: statsCont.fabricCut.finishedWidthMm,
  finishedLengthMm: statsCont.fabricCut.finishedLengthMm,
  cutWidthMm: statsCont.fabricCut.cutWidthMm,
  cutLengthMm: statsCont.fabricCut.cutLengthMm,
  netAreaM2: statsCont.fabricCut.netAreaM2
});
