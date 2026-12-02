import * as THREE from 'three';

export function createSlottedTubeGeometry(
  width: number,
  height: number,
  length: number,
  slotHeight: number,
  wallThickness: number,
  slotFacing: 'left' | 'right' | 'front' | 'rear',
  axis: 'z' | 'x' = 'z'
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const W = width;
  const H = height;
  const t = wallThickness;
  const S = slotHeight;

  // For Z-axis extrusion: shape in X-Y plane.
  // slotFacing 'left' means slot is at -X.
  // slotFacing 'right' means slot is at +X.
  // For X-axis extrusion: shape in Z-Y plane.
  // slotFacing 'rear' means slot is at -Z.
  // slotFacing 'front' means slot is at +Z.
  const sign = (slotFacing === 'left' || slotFacing === 'rear') ? -1 : 1;

  const uBackOuter = -sign * (W / 2);
  const uBackInner = -sign * (W / 2 - t);
  const uFrontOuter = sign * (W / 2);
  const uFrontInner = sign * (W / 2 - t);

  const vTopOuter = H / 2;
  const vTopInner = H / 2 - t;
  const vBottomOuter = -H / 2;
  const vBottomInner = -H / 2 + t;

  const vSlotTop = S / 2;
  const vSlotBottom = -S / 2;

  // Closed polygon loop of C-channel / slotted tube profile
  shape.moveTo(uBackOuter, vBottomOuter);
  shape.lineTo(uFrontOuter, vBottomOuter);
  shape.lineTo(uFrontOuter, vSlotBottom);
  shape.lineTo(uFrontInner, vSlotBottom);
  shape.lineTo(uFrontInner, vBottomInner);
  shape.lineTo(uBackInner, vBottomInner);
  shape.lineTo(uBackInner, vTopInner);
  shape.lineTo(uFrontInner, vTopInner);
  shape.lineTo(uFrontInner, vSlotTop);
  shape.lineTo(uFrontOuter, vSlotTop);
  shape.lineTo(uFrontOuter, vTopOuter);
  shape.lineTo(uBackOuter, vTopOuter);
  shape.closePath();

  const extrudeSettings: THREE.ExtrudeGeometryOptions = {
    depth: length,
    bevelEnabled: false
  };

  const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
  geo.center();

  if (axis === 'x') {
    // Shape was in (u=Z, v=Y) extruded along depth=Z.
    // Rotate +90 deg around Y: +Z goes to +X, +X goes to -Z
    // Let's verify rotation:
    // If shape coordinates were (X, Y), rotating by +Math.PI / 2 around Y:
    // new X = Z, new Z = -X.
    // If u was along X, after rotateY(Math.PI / 2): u is along -Z.
    // Let's explicitly rotate so extrusion is along X and u is along Z.
    geo.rotateY(Math.PI / 2);
  }

  return geo;
}

const geoLongL = createSlottedTubeGeometry(0.020, 0.030, 2.00, 0.010, 0.002, 'right', 'z');
const boxLongL = new THREE.Box3().setFromBufferAttribute(geoLongL.attributes.position as any);
console.log('Longitudinal Right Facing Box size:', boxLongL.getSize(new THREE.Vector3()));

const geoTransF = createSlottedTubeGeometry(0.020, 0.030, 1.40, 0.010, 0.002, 'rear', 'x');
const boxTransF = new THREE.Box3().setFromBufferAttribute(geoTransF.attributes.position as any);
console.log('Transversal Rear Facing Box size:', boxTransF.getSize(new THREE.Vector3()));
