const fs = require('fs');

// ─────────────────────────────────────────────────────────────
// 1. LineupTypes.ts: add isWedge and isCornerPatch
// ─────────────────────────────────────────────────────────────
const typesPath = 'src/three/scene/LineupTypes.ts';
let types = fs.readFileSync(typesPath, 'utf8');
if (!types.includes('isWedge?: boolean;')) {
  types = types.replace(
    'isFabric?: boolean;',
    'isFabric?: boolean;\n  isWedge?: boolean;\n  isCornerPatch?: boolean;'
  );
  fs.writeFileSync(typesPath, types, 'utf8');
  console.log('LineupTypes.ts updated.');
}

// ─────────────────────────────────────────────────────────────
// 2. BarsLineupCollector.ts: do NOT mix fabric into aluminum awningItems!
// ─────────────────────────────────────────────────────────────
const collectorPath = 'src/three/scene/BarsLineupCollector.ts';
let collector = fs.readFileSync(collectorPath, 'utf8');

// Replace the fabric items creation in BarsLineupCollector.ts
const oldFabricLoop = `        const fabricItem: LineupItem = {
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
        };
        fabricItems.push(fabricItem);
        awningItems.push(fabricItem);
      }

      // Reforços de canto em PVC Náutico
      if (isBatwing) {
        const pivotPatch: LineupItem = {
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
        };
        fabricItems.push(pivotPatch);
        awningItems.push(pivotPatch);
      } else {
        for (let i = 0; i < 4; i++) {
          const cornerPatch: LineupItem = {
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
          };
          fabricItems.push(cornerPatch);
          awningItems.push(cornerPatch);
        }
      }`;

const newFabricLoop = `        const fabricItem: LineupItem = {
          sourceMesh: null,
          type: 'awning',
          isFabric: true,
          isWedge: isBatwing,
          length: cutLenM,
          width: cutWidthM,
          thickness: 0.003,
          thicknessMm: 3,
          area: +(cutLenM * cutWidthM).toFixed(3),
          name: \`\${panelName}\`,
          profileSpec: \`Corte Bruto: \${fc.cutWidthMm}×\${fc.cutLengthMm}mm (Bainha \${fc.hemmingMarginMm}mm)\`,
          material: fc.fabricType,
          colorHex: 0x0284c7
        };
        fabricItems.push(fabricItem);
      }

      // Reforços de canto em PVC Náutico
      if (isBatwing) {
        const pivotPatch: LineupItem = {
          sourceMesh: null,
          type: 'awning',
          isFabric: true,
          isCornerPatch: true,
          length: 0.14,
          width: 0.07,
          thickness: 0.002,
          thicknessMm: 2,
          area: 0.01,
          name: 'Reforço de Vértice do Pivô',
          profileSpec: '140×70mm (Cunha do Pivô)',
          material: 'PVC Náutico 650g/m²',
          colorHex: 0xef4444
        };
        fabricItems.push(pivotPatch);
      } else {
        for (let i = 0; i < 4; i++) {
          const cornerPatch: LineupItem = {
            sourceMesh: null,
            type: 'awning',
            isFabric: true,
            isCornerPatch: true,
            length: 0.10,
            width: 0.10,
            thickness: 0.002,
            thicknessMm: 2,
            area: 0.01,
            name: \`Reforço Triangular de Canto #\${i + 1}\`,
            profileSpec: '100×100mm (Reforço Ilhós)',
            material: 'PVC Náutico 650g/m²',
            colorHex: 0xef4444
          };
          fabricItems.push(cornerPatch);
        }
      }`;

if (collector.includes(oldFabricLoop)) {
  collector = collector.replace(oldFabricLoop, newFabricLoop);
  fs.writeFileSync(collectorPath, collector, 'utf8');
  console.log('BarsLineupCollector.ts updated: separated fabricItems from awningItems.');
} else {
  console.log('Warning: oldFabricLoop not found in BarsLineupCollector.ts');
}

// ─────────────────────────────────────────────────────────────
// 3. BarsLineupBuilder.ts: Proper 3D wedge geometry, tooltip, purpose & category
// ─────────────────────────────────────────────────────────────
const builderPath = 'src/three/scene/BarsLineupBuilder.ts';
let builder = fs.readFileSync(builderPath, 'utf8');

// Update headerColor for awning
builder = builder.replace(
  `: row.type === 'awning'\n          ? '#f59e0b'`,
  `: row.type === 'awning'\n          ? (row.key === 'awning_fabric_row' ? '#38bdf8' : '#f59e0b')`
);

// Helper function to create tapered wedge geometry for fabric sectors
const wedgeHelper = `// Cria geometria prismática em cunha/setor cônico para os gomos radiais de alfaiataria do toldo 270°
function createAwningWedgeGeometry(wNarrow: number, wWide: number, lengthL: number, heightH: number): THREE.BufferGeometry {
  const hw1 = wNarrow / 2;
  const hw2 = wWide / 2;
  const hh = heightH / 2;
  const L = lengthL;

  // 8 vértices no prisma trapezoidal:
  // p0: (-hw1,  hh, 0)
  // p1: ( hw1,  hh, 0)
  // p2: ( hw2,  hh, L)
  // p3: (-hw2,  hh, L)
  // p4: (-hw1, -hh, 0)
  // p5: ( hw1, -hh, 0)
  // p6: ( hw2, -hh, L)
  // p7: (-hw2, -hh, L)
  const positions: number[] = [
    // Face Superior (+Y)
    -hw1, hh, 0,    hw2, hh, L,    hw1, hh, 0,
    -hw1, hh, 0,   -hw2, hh, L,    hw2, hh, L,
    // Face Inferior (-Y)
    -hw1, -hh, 0,   hw1, -hh, 0,    hw2, -hh, L,
    -hw1, -hh, 0,   hw2, -hh, L,   -hw2, -hh, L,
    // Borda Frontal Externa (z = L)
    -hw2,  hh, L,   hw2, -hh, L,    hw2,  hh, L,
    -hw2,  hh, L,  -hw2, -hh, L,    hw2, -hh, L,
    // Borda Traseira Pivô (z = 0)
    -hw1,  hh, 0,   hw1,  hh, 0,    hw1, -hh, 0,
    -hw1,  hh, 0,   hw1, -hh, 0,   -hw1, -hh, 0,
    // Borda Lateral Esquerda
    -hw1,  hh, 0,  -hw1, -hh, 0,   -hw2, -hh, L,
    -hw1,  hh, 0,  -hw2, -hh, L,   -hw2,  hh, L,
    // Borda Lateral Direita
     hw1,  hh, 0,   hw2, -hh, L,    hw1, -hh, 0,
     hw1,  hh, 0,   hw2,  hh, L,    hw2, -hh, L
  ];

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}
`;

if (!builder.includes('function createAwningWedgeGeometry')) {
  builder = wedgeHelper + '\n' + builder;
}

// Replace the awning mesh construction inside BarsLineupBuilder
const oldMeshBuild = `        } else if (item.type === 'awning') {
          if (item.isFabric) {
            const fabricMat = new THREE.MeshStandardMaterial({
              color: item.colorHex || 0x0284c7,
              roughness: 0.85,
              metalness: 0.05,
              side: THREE.DoubleSide
            });
            const geo = new THREE.BoxGeometry(item.width, item.thickness, item.length);
            const mesh = new THREE.Mesh(geo, fabricMat);
            mesh.castShadow = true;
            mesh.receiveShadow = true;

            const edgeGeo = new THREE.EdgesGeometry(geo);
            const edgeMat = new THREE.LineBasicMaterial({
              color: item.colorHex === 0xef4444 ? 0xf87171 : 0x38bdf8,
              transparent: true,
              opacity: 0.9
            });
            mesh.add(new THREE.LineSegments(edgeGeo, edgeMat));

            partObj = mesh;
          } else {`;

const newMeshBuild = `        } else if (item.type === 'awning') {
          if (item.isFabric) {
            const fabricMat = new THREE.MeshStandardMaterial({
              color: item.colorHex || 0x0284c7,
              roughness: 0.85,
              metalness: 0.05,
              side: THREE.DoubleSide
            });
            let geo: THREE.BufferGeometry;
            if (item.isWedge) {
              // Setor cônico / gomo em leque real com vértice estreito no pivô e base larga externa
              geo = createAwningWedgeGeometry(0.10, item.width, item.length, item.thickness);
            } else if (item.isCornerPatch) {
              geo = createAwningWedgeGeometry(0.02, item.width, item.length, item.thickness);
            } else {
              geo = new THREE.BoxGeometry(item.width, item.thickness, item.length);
            }
            const mesh = new THREE.Mesh(geo, fabricMat);
            mesh.castShadow = true;
            mesh.receiveShadow = true;

            const edgeGeo = new THREE.EdgesGeometry(geo);
            const edgeMat = new THREE.LineBasicMaterial({
              color: item.colorHex === 0xef4444 ? 0xf87171 : 0x38bdf8,
              transparent: true,
              opacity: 0.9
            });
            mesh.add(new THREE.LineSegments(edgeGeo, edgeMat));

            partObj = mesh;
          } else {`;

builder = builder.replace(oldMeshBuild, newMeshBuild);

// Update userData in BarsLineupBuilder to set proper purpose, category and isBar: false for fabrics
builder = builder.replace(
  `isBar: item.type === 'metal' || item.type === 'awning',`,
  `isBar: item.type === 'metal' || (item.type === 'awning' && !item.isFabric),
          isFabric: Boolean(item.isFabric),`
);

builder = builder.replace(
  `category: row.title,`,
  `category: item.isFabric ? '🎪 Corte de Tecido & Alfaiataria do Toldo' : row.title,`
);

builder = builder.replace(
  `purpose: item.type === 'awning'
            ? 'Perfil de Alumínio Estrutural do Toldo Retrátil Overland'`,
  `purpose: item.isFabric
            ? (item.name.includes('Gomo')
                ? 'Molde de alfaiataria do Gomo Radial 270° em Oxford Ripstop 600D c/ costura francesa e bainha dupla'
                : item.name.includes('Reforço')
                  ? 'Reforço de ancoragem em PVC Náutico 650g/m² p/ ilhoses latão Ø12mm e articulação do mancal'
                  : 'Painel da lona impermeável do toldo em tecido Oxford Ripstop 600D resinado PU 3000mm')
            : item.type === 'awning'
            ? 'Perfil de Alumínio Estrutural do Toldo Retrátil Overland'`
);

// Update label sprite icon in createBarLengthSprite
builder = builder.replace(
  `ctx.fillText(\`\${isWood ? '🪵' : isUpholstery ? '🛏️' : isPvc ? '💧' : isAwning ? '⛺' : '🔩'} #\${rank}\`, 12, 26);`,
  `ctx.fillText(\`\${isWood ? '🪵' : isUpholstery ? '🛏️' : isPvc ? '💧' : isAwning ? (item.isFabric ? '🎪' : '⛺') : '🔩'} #\${rank}\`, 12, 26);`
);

fs.writeFileSync(builderPath, builder, 'utf8');
console.log('BarsLineupBuilder.ts updated with realistic wedge geometry and proper tooltips!');
