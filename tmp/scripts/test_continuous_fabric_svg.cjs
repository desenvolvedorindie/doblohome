const fs = require('fs');

// Testa a geração da geometria SVG do toldo contínuo 270°
function generateAwning270Svg(width, height) {
  // apex
  const cx = width * 0.65;
  const cy = height * 0.55;
  const radius = Math.min(cx, cy, width - cx, height - cy) * 0.95;

  // 5 arms spanning 270 degrees
  const armCount = 5;
  const totalSweepDeg = 270;
  const stepDeg = totalSweepDeg / (armCount - 1); // 67.5 deg
  const startAngleDeg = 90; // North

  const armPoints = [];
  for (let i = 0; i < armCount; i++) {
    const angleDeg = startAngleDeg + i * stepDeg;
    const rad = (angleDeg * Math.PI) / 180;
    const x = cx + radius * Math.cos(rad);
    const y = cy - radius * Math.sin(rad); // invert Y for SVG
    armPoints.push({ index: i + 1, angleDeg, x, y });
  }

  // Outer polygon points
  const polyPoints = [
    `${cx.toFixed(1)},${cy.toFixed(1)}`,
    ...armPoints.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
  ].join(' ');

  console.log('Center:', cx, cy, 'Radius:', radius);
  console.log('Polygon points:', polyPoints);
  armPoints.forEach(p => console.log(`Arm #${p.index}: (${p.x.toFixed(1)}, ${p.y.toFixed(1)}) angle: ${p.angleDeg}°`));
}

generateAwning270Svg(400, 300);
