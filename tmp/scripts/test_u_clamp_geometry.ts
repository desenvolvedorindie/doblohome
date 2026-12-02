import * as THREE from 'three';

// Create the shape for the U-bracket plate
function createUClampShape(spanHalf = 0.036, dip = 0.024, t = 0.0035, flatHalf = 0.018) {
  const shape = new THREE.Shape();
  
  // Upper boundary (going from left to right)
  shape.moveTo(-spanHalf, 0);
  shape.lineTo(-flatHalf, 0);
  // Curve down to (0, -dip + t) and up to (flatHalf, 0)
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
  shape.lineTo(spanHalf, 0);
  
  // Right tip
  shape.lineTo(spanHalf, -t);
  
  // Lower boundary (going from right to left)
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
  shape.lineTo(-spanHalf, -t);
  
  // Left tip
  shape.closePath();
  return shape;
}

const shape = createUClampShape();
const extrudeSettings: THREE.ExtrudeGeometryOptions = {
  depth: 0.032,
  bevelEnabled: true,
  bevelThickness: 0.001,
  bevelSize: 0.001,
  bevelSegments: 2,
  steps: 1
};

const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
geo.center();
geo.computeBoundingBox();

console.log('U-Clamp geometry created successfully!');
console.log('Bounding Box min:', geo.boundingBox?.min);
console.log('Bounding Box max:', geo.boundingBox?.max);
const size = new THREE.Vector3();
geo.boundingBox?.getSize(size);
console.log('Size (m):', size);
console.log('Size (mm):', {
  x: +(size.x * 1000).toFixed(1),
  y: +(size.y * 1000).toFixed(1),
  z: +(size.z * 1000).toFixed(1)
});
