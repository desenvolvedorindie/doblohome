const fs = require('fs');

// ─────────────────────────────────────────────────────────────
// 1. Fix src/types/structure.ts (add isFabric & isAwningPart to BarMeasurementData)
// ─────────────────────────────────────────────────────────────
const structFile = 'src/types/structure.ts';
let structContent = fs.readFileSync(structFile, 'utf8');
if (!structContent.includes('isFabric?: boolean;')) {
  structContent = structContent.replace(
    'isCover?: boolean;',
    'isCover?: boolean;\n  isFabric?: boolean;\n  isAwningPart?: boolean;'
  );
  fs.writeFileSync(structFile, structContent, 'utf8');
  console.log('Updated src/types/structure.ts');
}

// ─────────────────────────────────────────────────────────────
// 2. Fix src/three/scene/raycaster/RaycasterHoverPayloads.ts
// ─────────────────────────────────────────────────────────────
const rayFile = 'src/three/scene/raycaster/RaycasterHoverPayloads.ts';
let rayContent = fs.readFileSync(rayFile, 'utf8');
if (!rayContent.includes('isFabric: Boolean(d.isFabric)')) {
  rayContent = rayContent.replace(
    'category: d.category || (d.isWoodPart ? \'🪵 Madeira 15mm\' : \'🔩 Perfil Metálico\'),\n      isMetalonCap: d.isMetalonCap,',
    `category: d.category || (d.isWoodPart ? '🪵 Madeira 15mm' : d.isFabric ? '🎪 Corte de Tecido & Alfaiataria do Toldo' : '🔩 Perfil Metálico'),\n      isMetalonCap: d.isMetalonCap,\n      isFabric: Boolean(d.isFabric),\n      isAwningPart: Boolean(d.isAwningPart),`
  );
  fs.writeFileSync(rayFile, rayContent, 'utf8');
  console.log('Updated RaycasterHoverPayloads.ts');
}

// ─────────────────────────────────────────────────────────────
// 3. Fix src/three/scene/BarsLineupBuilder.ts (createBarLengthSprite signature and call)
// ─────────────────────────────────────────────────────────────
const lineupFile = 'src/three/scene/BarsLineupBuilder.ts';
let lineupContent = fs.readFileSync(lineupFile, 'utf8');

// Update caller / static call
lineupContent = lineupContent.replace(
  'caller.createBarLengthSprite(idx + 1, item.length, item.width, item.area, item.type, customLabel)',
  'caller.createBarLengthSprite(idx + 1, item.length, item.width, item.area, item.type, customLabel, item.isFabric)'
);
lineupContent = lineupContent.replace(
  'BarsLineupBuilder.createBarLengthSprite(idx + 1, item.length, item.width, item.area, item.type, customLabel)',
  'BarsLineupBuilder.createBarLengthSprite(idx + 1, item.length, item.width, item.area, item.type, customLabel, item.isFabric)'
);

// Update method signature
lineupContent = lineupContent.replace(
  'type: \'metal\' | \'wood\' | \'upholstery\' | \'pvc\' | \'awning\',\n    customLabel?: string\n  ): THREE.Sprite {',
  'type: \'metal\' | \'wood\' | \'upholstery\' | \'pvc\' | \'awning\',\n    customLabel?: string,\n    isFabric?: boolean\n  ): THREE.Sprite {'
);

// Ensure line 526 uses isFabric
lineupContent = lineupContent.replace(
  'isAwning ? (item.isFabric ? \'🎪\' : \'⛺\') : \'🔩\'',
  'isAwning ? (isFabric ? \'🎪\' : \'⛺\') : \'🔩\''
);

fs.writeFileSync(lineupFile, lineupContent, 'utf8');
console.log('Updated BarsLineupBuilder.ts');

// ─────────────────────────────────────────────────────────────
// 4. Fix src/components/BarTooltip.tsx
// ─────────────────────────────────────────────────────────────
const tooltipFile = 'src/components/BarTooltip.tsx';
let tooltipContent = fs.readFileSync(tooltipFile, 'utf8');

// Tooltip theme accent / icon for fabric and awning
if (!tooltipContent.includes('hoveredBar.isFabric')) {
  tooltipContent = tooltipContent.replace(
    "} else if (isCover) {",
    `} else if (hoveredBar.isFabric || hoveredBar.category?.includes('🎪') || hoveredBar.category?.includes('Tecido')) {
    accentColor = '#06b6d4';
    icon = '🎪';
  } else if (hoveredBar.isAwningPart || hoveredBar.category?.includes('⛺')) {
    accentColor = '#f59e0b';
    icon = '⛺';
  } else if (isCover) {`
  );

  // Label for profile / fabric mold
  tooltipContent = tooltipContent.replace(
    `<span style={{ color: '#94a3b8' }}>{isCover ? 'Compatibilidade / Medida:' : isAppliance ? 'Dimensões:' : 'Perfil:'}</span>`,
    `<span style={{ color: '#94a3b8' }}>{hoveredBar.isFabric ? 'Molde / Corte:' : isCover ? 'Compatibilidade / Medida:' : isAppliance ? 'Dimensões:' : 'Perfil:'}</span>`
  );

  // Footer purpose icon
  tooltipContent = tooltipContent.replace(
    `💡 {hoveredBar.purpose}`,
    `{hoveredBar.isFabric ? '🎪' : '💡'} {hoveredBar.purpose}`
  );

  fs.writeFileSync(tooltipFile, tooltipContent, 'utf8');
  console.log('Updated BarTooltip.tsx');
}
