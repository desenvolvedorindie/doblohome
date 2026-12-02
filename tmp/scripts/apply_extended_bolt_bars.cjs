const fs = require('fs');
const path = require('path');

const targetFile = path.resolve('src/three/TelescopicRails.ts');
let content = fs.readFileSync(targetFile, 'utf-8');

// Target 1: In addLongitudinalThreeBoltsRails (around line 773)
const searchTarget1 = `    const stroke = travelDistance || 0;
    const tailExtension = 0.22;
    let baseTrackLength: number;
    let zBaseTrack: number;

    if (rackLength) {
      const rCenterZ = (rackCenterZ !== undefined) ? rackCenterZ : -0.15;
      const zRackMin = +(rCenterZ - rackLength / 2 + 0.02).toFixed(4);
      const zRackMax = +(rCenterZ + rackLength / 2 - 0.02).toFixed(4);

      // O trilho de parafusos (duas barras finas paralelas) prolonga-se por todo o comprimento do rack, de ponta a ponta
      baseTrackLength = +(zRackMax - zRackMin).toFixed(4);
      zBaseTrack = +((zRackMin + zRackMax) / 2).toFixed(4);
    } else {
      const extraTrack = Math.max(0.25, Math.min(0.50, length * 0.35));
      baseTrackLength = +(length + tailExtension + extraTrack * 2).toFixed(4);
      zBaseTrack = zCenter;
    }`;

const replacement1 = `    const stroke = travelDistance || 0;
    const tailExtension = 0.22;
    let baseTrackLength: number;
    let zBaseTrack: number;

    // Centro longitudinal de referência (alinhado aos pilares de sustentação e bandejas)
    const refCenterZ = (rackCenterZ !== undefined) ? rackCenterZ : zCenter;

    // Envergadura longitudinal dos pilares de sustentação
    // Os pilares apoiam o Nível 2 / berço do rack com vão de rackLength ou l2Length (>= 1.80m)
    const pillarSpan = rackLength ? Math.max(rackLength, 1.80) : Math.max(length * 2, 1.80);
    const zPillarRearEdge = +(refCenterZ - pillarSpan / 2).toFixed(4);
    const zPillarFrontEdge = +(refCenterZ + pillarSpan / 2).toFixed(4);

    // Posições extremas que os parafusos guia atingem no curso (fechado e aberto)
    const zBoltMin = +(zCenter - (length / 2 + tailExtension - 0.04) + (directionSign < 0 ? -stroke : 0)).toFixed(4);
    const zBoltMax = +(zCenter + (length / 2 - 0.05) + (directionSign > 0 ? stroke : 0)).toFixed(4);

    // As barras chatas de correr o parafuso prolongam-se de forma contínua até alcançar perfeitamente os pilares de sustentação
    // dianteiro e traseiro, cobrindo o curso completo dos parafusos guia com apoio sólido na estrutura
    const zTrackMin = Math.min(zPillarRearEdge, zBoltMin - 0.04);
    const zTrackMax = Math.max(zPillarFrontEdge, zBoltMax + 0.04);

    baseTrackLength = +(zTrackMax - zTrackMin).toFixed(4);
    zBaseTrack = +((zTrackMin + zTrackMax) / 2).toFixed(4);`;

if (!content.includes(searchTarget1)) {
  console.error('Target 1 in TelescopicRails.ts not found!');
  process.exit(1);
}

content = content.replace(searchTarget1, replacement1);

// Target 2: Also fix rCenterZ default in window_profile addLongitudinalRails (around line 1253)
const searchTarget2 = `    if (rackLength) {
      const rCenterZ = (rackCenterZ !== undefined) ? rackCenterZ : -0.15;
      const zRackMin = +(rCenterZ - rackLength / 2 + 0.02).toFixed(4);
      const zRackMax = +(rCenterZ + rackLength / 2 - 0.02).toFixed(4);

      // O trilho de janela de correr prolonga-se por todo o comprimento do rack, garantindo curso suave e apoio contínuo
      baseTrackLength = +(zRackMax - zRackMin).toFixed(4);
      zBaseTrack = +((zRackMin + zRackMax) / 2).toFixed(4);
    }`;

const replacement2 = `    if (rackLength) {
      const rCenterZ = (rackCenterZ !== undefined) ? rackCenterZ : zCenter;
      const pillarSpan = Math.max(rackLength, 1.80);
      const zRackMin = +(rCenterZ - pillarSpan / 2 + 0.02).toFixed(4);
      const zRackMax = +(rCenterZ + pillarSpan / 2 - 0.02).toFixed(4);

      // O trilho de janela de correr prolonga-se até os pilares de sustentação de ponta a ponta
      baseTrackLength = +(zRackMax - zRackMin).toFixed(4);
      zBaseTrack = +((zRackMin + zRackMax) / 2).toFixed(4);
    }`;

if (content.includes(searchTarget2)) {
  content = content.replace(searchTarget2, replacement2);
  console.log('Also updated rCenterZ default in window_profile addLongitudinalRails');
}

fs.writeFileSync(targetFile, content, 'utf-8');
console.log('Successfully updated TelescopicRails.ts to extend flat bars to reach support pillars!');
