const fs = require('fs');
const path = require('path');

const targetPath = path.resolve('src/utils/awningHardwareUtils.ts');
let content = fs.readFileSync(targetPath, 'utf8');

// 1. Fix line 400: config?.fabricPattern === 'continuous'
content = content.replace(
  "const isContinuous = config.fabricPattern === 'continuous';",
  "const isContinuous = config?.fabricPattern === 'continuous';"
);

// 2. Replace the re-definition of effectiveFabricCut (lines 649-685)
const oldEffectiveDef = `  const effectiveFabricCut: AwningFabricCutPiece = type === 'batwing_270'
    ? {
        fabricType: 'Oxford Ripstop 600D Resinado PU 3000mm Anti-Rasgo UV50+',
        color: 'Coyote Sand / Areia Overland',
        patternType: 'batwing_sectors',
        cutWidthMm: 1650,
        cutLengthMm: extensionMm + 80,
        finishedWidthMm: 1570,
        finishedLengthMm: extensionMm,
        hemmingMarginMm: 40,
        seamAllowanceMm: 30,
        grossAreaM2: 11.2,
        netAreaM2: 9.1,
        sectorCount: 5,
        sectorRadiusMm: extensionMm + 80,
        sectorAngleDeg: 54,
        eyeletsQty: 8,
        reinforcementPatchesQty: 6,
        hemmingInstructions: 'Bainha perimetral dupla 20mm + 20mm pespontada c/ fio poliamida nº 40. Costura francesa reforçada (30mm) unindo os 5 gomos radiais.',
        cuttingNotes: 'Corte em leque de 5 gomos triangulares com raio de corte de 1780mm. Triângulos de reforço em PVC náutico 650g/m² no mancal do pivô e terminais dos braços.'
      }
    : {
        fabricType: 'Oxford Ripstop 600D com Laminação PU 3000mm Impermeável',
        color: 'Cinza Grafite Overland / Verde Militar',
        patternType: 'single_rectangular',
        cutWidthMm: lengthMm + 80,
        cutLengthMm: lengthMm + 80,
        finishedWidthMm: lengthMm,
        finishedLengthMm: lengthMm,
        hemmingMarginMm: 40,
        grossAreaM2: +(((lengthMm + 80) * (lengthMm + 80)) / 1_000_000).toFixed(2),
        netAreaM2: +((lengthMm * lengthMm) / 1_000_000).toFixed(2),
        eyeletsQty: 4,
        reinforcementPatchesQty: 4,
        hemmingInstructions: 'Bainha perimetral dupla de 20mm + 20mm (40mm total por borda) com costura pespontada dupla e perfil keder Ø7mm na calha frontal.',
        cuttingNotes: 'Corte retangular único no esquadro 90°. Reforços triangulares em PVC náutico soldado nos 4 cantos dos postes e pivôs.'
      };`;

// Also let's check what variable holds fabricCut from each branch.
// In the batwing branch: const fabricCut: AwningFabricCutPiece = ...
// In the rear branch: const fabricCut: AwningFabricCutPiece = ...
// Let's declare `let effectiveFabricCut!: AwningFabricCutPiece;` before `if (type === 'batwing_270')`,
// and at the end of each branch, do `effectiveFabricCut = fabricCut;`.

content = content.replace(
  "  if (type === 'batwing_270') {",
  "  let effectiveFabricCut!: AwningFabricCutPiece;\n  if (type === 'batwing_270') {"
);

// After fittings.push for batwing:
content = content.replace(
  "        : `Área acabada: ${fabricCut.netAreaM2} m² (5 gomos radiais cobrindo 270°). Inclui bainhas duplas, ${fabricCut.eyeletsQty} ilhoses e reforços triangulares em PVC.`\n    });\n  } else {",
  "        : `Área acabada: ${fabricCut.netAreaM2} m² (5 gomos radiais cobrindo 270°). Inclui bainhas duplas, ${fabricCut.eyeletsQty} ilhoses e reforços triangulares em PVC.`\n    });\n    effectiveFabricCut = fabricCut;\n  } else {"
);

// After fittings.push for rear:
content = content.replace(
  "      notes: `Área acabada: ${fabricCut.netAreaM2} m² (${fabricCut.finishedWidthMm}×${fabricCut.finishedLengthMm}mm). Inclui bainhas duplas, ${fabricCut.eyeletsQty} ilhoses e reforços triangulares em PVC.`\n    });\n  }",
  "      notes: `Área acabada: ${fabricCut.netAreaM2} m² (${fabricCut.finishedWidthMm}×${fabricCut.finishedLengthMm}mm). Inclui bainhas duplas, ${fabricCut.eyeletsQty} ilhoses e reforços triangulares em PVC.`\n    });\n    effectiveFabricCut = fabricCut;\n  }"
);

// Replace the old re-definition of effectiveFabricCut with empty or comment
content = content.replace(oldEffectiveDef, '// effectiveFabricCut assigned directly from active fabricCut above');

fs.writeFileSync(targetPath, content, 'utf8');
console.log('Fixed effectiveFabricCut in awningHardwareUtils.ts');
