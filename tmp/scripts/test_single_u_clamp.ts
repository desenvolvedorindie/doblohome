import * as THREE from 'three';

function buildSingleUClampGeometry(boltSpacing = 0.052, depth = 0.034, t = 0.0035, dip = 0.018) {
  const halfSpan = boltSpacing / 2 + 0.011; // 37mm
  const flatHalf = boltSpacing / 2 - 0.008; // 18mm

  const shape = new THREE.Shape();
  // Origin Y=0 is the top surface of the flat ears
  shape.moveTo(-halfSpan, 0);
  shape.lineTo(-flatHalf, 0);
  shape.bezierCurveTo(
    -flatHalf * 0.5, -dip * 0.85,
    -flatHalf * 0.2, -dip + t,
    0, -dip + t
  );
  shape.bezierCurveTo(
    flatHalf * 0.2, -dip + t,
    flatHalf * 0.5, -dip * 0.85,
    flatHalf, 0
  );
  shape.lineTo(halfSpan, 0);
  shape.lineTo(halfSpan, -t);
  shape.lineTo(flatHalf, -t);
  shape.bezierCurveTo(
    flatHalf * 0.5, -dip * 0.85 - t * 0.5,
    flatHalf * 0.2, -dip,
    0, -dip
  );
  shape.bezierCurveTo(
    -flatHalf * 0.2, -dip,
    -flatHalf * 0.5, -dip * 0.85 - t * 0.5,
    -flatHalf, -t
  );
  shape.lineTo(-halfSpan, -t);
  shape.closePath();

  const extrudeSettings: THREE.ExtrudeGeometryOptions = {
    depth: depth,
    bevelEnabled: true,
    bevelThickness: 0.001,
    bevelSize: 0.001,
    bevelSegments: 2,
    steps: 1
  };

  const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
  // Do NOT call geo.center() on Y!
  // Instead, center only in X and Z:
  geo.computeBoundingBox();
  const bb = geo.boundingBox!;
  const centerX = (bb.max.x + bb.min.x) / 2;
  const centerZ = (bb.max.z + bb.min.z) / 2;
  geo.translate(-centerX, 0, -centerZ);

  return geo;
}

const geo = buildSingleUClampGeometry();
geo.computeBoundingBox();
console.log('Bounding Box of single U-plate:');
console.log('X:', geo.boundingBox?.min.x, 'to', geo.boundingBox?.max.x);
console.log('Y:', geo.boundingBox?.min.y, 'to', geo.boundingBox?.max.y);
console.log('Z:', geo.boundingBox?.min.z, 'to', geo.boundingBox?.max.z);
