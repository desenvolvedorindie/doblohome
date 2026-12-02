const fs = require('fs');

// 1. LineupTypes.ts
const typesPath = 'src/three/scene/LineupTypes.ts';
let types = fs.readFileSync(typesPath, 'utf8');
types = types.replace(
  'isUpholstery?: boolean;',
  'isUpholstery?: boolean;\n  isFabric?: boolean;'
);
fs.writeFileSync(typesPath, types, 'utf8');
console.log('LineupTypes updated.');

// 2. CuttingPlanSidePanel.tsx
const panelPath = 'src/components/cutting/CuttingPlanSidePanel.tsx';
let panel = fs.readFileSync(panelPath, 'utf8');

const oldPushBatwing = `      groups.push({
        key: 'awning_fabric_cut',
        label: isBatwing ? 'Gomo Radial 270°' : 'Lona Retangular do Toldo',
        moduleName: isBatwing ? '⛺ Toldo Asa de Morcego' : '⛺ Toldo Reto Dobrável',
        lengthMm: fc.cutLengthMm,
        widthMm: fc.cutWidthMm,
        thicknessMm: 1,
        qty: panelsCount,
        material: fc.fabricType,
        woodMaterial: '🎪 Tecido Oxford 600D (Toldo)',
        isPerforated: false,
        isUpholstery: false,
        partType: 'awning_fabric'
      });`;

const newPushBatwing = `      const lenM = fc.cutLengthMm / 1000;
      const widM = fc.cutWidthMm / 1000;
      const aM2 = +(lenM * widM).toFixed(3);
      groups.push({
        key: 'awning_fabric_cut',
        label: isBatwing ? 'Gomo Radial 270°' : 'Lona Retangular do Toldo',
        moduleName: isBatwing ? '⛺ Toldo Asa de Morcego' : '⛺ Toldo Reto Dobrável',
        lengthMm: fc.cutLengthMm,
        widthMm: fc.cutWidthMm,
        thicknessMm: 1,
        lengthM: lenM,
        widthM: widM,
        areaM2: aM2,
        qty: panelsCount,
        totalAreaM2: +(aM2 * panelsCount).toFixed(3),
        material: fc.fabricType,
        woodMaterial: '🎪 Tecido Oxford 600D (Toldo)',
        isPerforated: false,
        isUpholstery: false,
        partType: 'awning_fabric'
      });`;

if (panel.includes(oldPushBatwing)) {
  panel = panel.replace(oldPushBatwing, newPushBatwing);
  fs.writeFileSync(panelPath, panel, 'utf8');
  console.log('CuttingPlanSidePanel updated.');
} else {
  console.log('Notice: oldPushBatwing not matched.');
}
