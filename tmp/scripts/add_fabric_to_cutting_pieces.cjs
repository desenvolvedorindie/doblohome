const fs = require('fs');

// 1. LineupTypes.ts
const lineupTypesPath = 'src/three/scene/LineupTypes.ts';
let lineupTypes = fs.readFileSync(lineupTypesPath, 'utf8');
if (!lineupTypes.includes('isFabric?: boolean;')) {
  lineupTypes = lineupTypes.replace(
    'isUpholstery?: boolean;',
    'isUpholstery?: boolean;\n  isFabric?: boolean;'
  );
  fs.writeFileSync(lineupTypesPath, lineupTypes, 'utf8');
  console.log('LineupTypes.ts updated.');
}

// 2. BarsLineupCollector.ts
const collectorPath = 'src/three/scene/BarsLineupCollector.ts';
let collector = fs.readFileSync(collectorPath, 'utf8');

const oldAwningRowBlock = `      if (awningItems.length > 0) {
        sortedAwningRows.push({
          key: 'awning_profiles_row',
          type: 'awning',
          title: \`⛺ PERFIS DE ALUMÍNIO DO TOLDO • \${awningStats.typeLabel.toUpperCase()}\`,
          subtitle: \`\${awningItems.length} perfis de alumínio • \${awningStats.totalLinearMeters} m (\${awningStats.sideLabel})\`,
          profileSpec: 'Perfis de Alumínio do Toldo',
          colorHex: 0xf59e0b,
          items: awningItems
        });
      }`;

const newAwningRowBlock = `      if (awningItems.length > 0) {
        sortedAwningRows.push({
          key: 'awning_profiles_row',
          type: 'awning',
          title: \`⛺ PERFIS DE ALUMÍNIO DO TOLDO • \${awningStats.typeLabel.toUpperCase()}\`,
          subtitle: \`\${awningItems.length} perfis de alumínio • \${awningStats.totalLinearMeters} m (\${awningStats.sideLabel})\`,
          profileSpec: 'Perfis de Alumínio do Toldo',
          colorHex: 0xf59e0b,
          items: awningItems
        });
      }

      // ─── 2. PEÇAS DE CORTE DE TECIDO DA LONA (ALFAIATARIA) ───
      const fc = awningStats.fabricCut;
      const isBatwing = fc.patternType === 'batwing_sectors';
      const fabricPanelsCount = isBatwing ? 5 : 1;
      const fabricItems: LineupItem[] = [];

      for (let i = 0; i < fabricPanelsCount; i++) {
        const panelName = isBatwing
          ? \`Gomo Radial #\${i + 1} (270°)\`
          : 'Lona Retangular Principal';
        const cutLenM = fc.cutLengthMm / 1000;
        const cutWidthM = fc.cutWidthMm / 1000;

        fabricItems.push({
          sourceMesh: null,
          type: 'awning',
          isFabric: true,
          length: cutLenM,
          width: cutWidthM,
          thickness: 0.003,
          thicknessMm: 3,
          area: +(cutLenM * cutWidthM).toFixed(3),
          name: \`\${panelName} • \${fc.fabricType}\`,
          profileSpec: \`Corte Bruto: \${fc.cutWidthMm}×\${fc.cutLengthMm}mm (Bainha \${fc.hemmingMarginMm}mm)\`,
          material: fc.fabricType,
          colorHex: 0x0284c7
        });
      }

      // Reforços de canto em PVC Náutico
      if (isBatwing) {
        fabricItems.push({
          sourceMesh: null,
          type: 'awning',
          isFabric: true,
          length: 0.14,
          width: 0.07,
          thickness: 0.002,
          thicknessMm: 2,
          area: 0.01,
          name: 'Reforço de Vértice do Pivô • PVC Náutico 650g/m²',
          profileSpec: '140×70mm (Cunha do Pivô)',
          material: 'PVC Náutico 650g/m²',
          colorHex: 0xef4444
        });
      } else {
        for (let i = 0; i < 4; i++) {
          fabricItems.push({
            sourceMesh: null,
            type: 'awning',
            isFabric: true,
            length: 0.10,
            width: 0.10,
            thickness: 0.002,
            thicknessMm: 2,
            area: 0.01,
            name: \`Reforço Triangular de Canto #\${i + 1} • PVC Náutico\`,
            profileSpec: '100×100mm (Reforço Ilhós)',
            material: 'PVC Náutico 650g/m²',
            colorHex: 0xef4444
          });
        }
      }

      if (fabricItems.length > 0) {
        sortedAwningRows.push({
          key: 'awning_fabric_row',
          type: 'awning',
          title: \`🎪 CORTE DE TECIDO DA LONA • \${isBatwing ? '5 GOMOS RADIAIS (270°)' : 'PAINEL RETANGULAR'}\`,
          subtitle: \`\${fabricItems.length} peças de tecido cortadas • Área Útil: \${fc.netAreaM2} m² (Bruta: \${fc.grossAreaM2} m²) • \${fc.fabricType}\`,
          profileSpec: 'Tecido Oxford Ripstop 600D',
          colorHex: 0x0284c7,
          items: fabricItems
        });
      }`;

if (collector.includes(oldAwningRowBlock)) {
  collector = collector.replace(oldAwningRowBlock, newAwningRowBlock);
  fs.writeFileSync(collectorPath, collector, 'utf8');
  console.log('BarsLineupCollector.ts updated.');
} else {
  console.log('Warning: oldAwningRowBlock not found in BarsLineupCollector.ts');
}
