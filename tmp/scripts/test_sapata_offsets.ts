import * as THREE from 'three';

const zCenter = 0.40;

[0.60, 0.55, 0.50, 0.45, 0.40].forEach(offset => {
  const frontZ = zCenter + offset;
  const rearZ = zCenter - offset;
  const span = 2 * offset;
  console.log(`Offset: ${offset.toFixed(2)}m -> Front Z: ${frontZ.toFixed(2)}m, Rear Z: ${rearZ.toFixed(2)}m, Span: ${span.toFixed(2)}m`);
});
