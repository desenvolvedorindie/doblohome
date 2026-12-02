const fs = require('fs');

// ─────────────────────────────────────────────────────────────
// 1. BarsLineupBuilder.ts: Support awning fabric rendering
// ─────────────────────────────────────────────────────────────
const builderPath = 'src/three/scene/BarsLineupBuilder.ts';
let builder = fs.readFileSync(builderPath, 'utf8');

const oldAwningBuilder = `        } else if (item.type === 'awning') {
          const isRound = item.profileSpec?.includes('Ø');
          const aluMat = new THREE.MeshStandardMaterial({
            color: 0x475569,
            metalness: 0.85,
            roughness: 0.25
          });
          let geo: THREE.BufferGeometry;
          if (isRound) {
            geo = new THREE.CylinderGeometry(item.width / 2, item.width / 2, item.length, 16);
            geo.rotateX(Math.PI / 2);
          } else {
            geo = new THREE.BoxGeometry(item.width, item.thickness, item.length);
          }
          const mesh = new THREE.Mesh(geo, aluMat);
          mesh.castShadow = true;
          mesh.receiveShadow = true;

          const edgeGeo = new THREE.EdgesGeometry(geo, isRound ? 25 : undefined);
          const edgeMat = new THREE.LineBasicMaterial({
            color: 0xf59e0b,
            transparent: true,
            opacity: 0.85
          });
          mesh.add(new THREE.LineSegments(edgeGeo, edgeMat));

          partObj = mesh;`;

const newAwningBuilder = `        } else if (item.type === 'awning') {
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
          } else {
            const isRound = item.profileSpec?.includes('Ø');
            const aluMat = new THREE.MeshStandardMaterial({
              color: 0x475569,
              metalness: 0.85,
              roughness: 0.25
            });
            let geo: THREE.BufferGeometry;
            if (isRound) {
              geo = new THREE.CylinderGeometry(item.width / 2, item.width / 2, item.length, 16);
              geo.rotateX(Math.PI / 2);
            } else {
              geo = new THREE.BoxGeometry(item.width, item.thickness, item.length);
            }
            const mesh = new THREE.Mesh(geo, aluMat);
            mesh.castShadow = true;
            mesh.receiveShadow = true;

            const edgeGeo = new THREE.EdgesGeometry(geo, isRound ? 25 : undefined);
            const edgeMat = new THREE.LineBasicMaterial({
              color: 0xf59e0b,
              transparent: true,
              opacity: 0.85
            });
            mesh.add(new THREE.LineSegments(edgeGeo, edgeMat));

            partObj = mesh;
          }`;

if (builder.includes(oldAwningBuilder)) {
  builder = builder.replace(oldAwningBuilder, newAwningBuilder);
  fs.writeFileSync(builderPath, builder, 'utf8');
  console.log('BarsLineupBuilder.ts updated.');
} else {
  console.log('Warning: oldAwningBuilder not found in BarsLineupBuilder.ts');
}

// ─────────────────────────────────────────────────────────────
// 2. types.ts in cutting: add fabric_roll to SheetStandard
// ─────────────────────────────────────────────────────────────
const typesPath = 'src/components/cutting/types.ts';
let types = fs.readFileSync(typesPath, 'utf8');
if (!types.includes("'fabric_roll'")) {
  types = types.replace(
    "export type SheetStandard = 'plywood_2440' | 'mdf_2750' | 'foam_1900' | 'foam_2000' | 'custom';",
    "export type SheetStandard = 'plywood_2440' | 'mdf_2750' | 'foam_1900' | 'foam_2000' | 'fabric_roll' | 'custom';"
  );
  fs.writeFileSync(typesPath, types, 'utf8');
  console.log('types.ts updated.');
}

// ─────────────────────────────────────────────────────────────
// 3. useCuttingPlan.ts: support fabric_roll dimensions
// ─────────────────────────────────────────────────────────────
const useCuttingPath = 'src/components/cutting/useCuttingPlan.ts';
let useCutting = fs.readFileSync(useCuttingPath, 'utf8');
if (!useCutting.includes("'fabric_roll'")) {
  useCutting = useCutting.replace(
    `: sheetStandard === 'foam_2000'\n            ? 2000\n            : customSheetW;`,
    `: sheetStandard === 'foam_2000'\n            ? 2000\n            : sheetStandard === 'fabric_roll'\n              ? 3000\n              : customSheetW;`
  );
  useCutting = useCutting.replace(
    `: sheetStandard === 'foam_2000'\n            ? 1400\n            : customSheetH;`,
    `: sheetStandard === 'foam_2000'\n            ? 1400\n            : sheetStandard === 'fabric_roll'\n              ? 1500\n              : customSheetH;`
  );
  fs.writeFileSync(useCuttingPath, useCutting, 'utf8');
  console.log('useCuttingPlan.ts updated.');
}

// ─────────────────────────────────────────────────────────────
// 4. CuttingToolbar.tsx: add fabric roll option
// ─────────────────────────────────────────────────────────────
const toolbarPath = 'src/components/cutting/CuttingToolbar.tsx';
let toolbar = fs.readFileSync(toolbarPath, 'utf8');
if (!toolbar.includes('fabric_roll')) {
  toolbar = toolbar.replace(
    `<option value="foam_2000">Bloco Espuma 2000 × 1400 mm</option>`,
    `<option value="foam_2000">Bloco Espuma 2000 × 1400 mm</option>\n          <option value="fabric_roll">🎪 Bobina Tecido 3000 × 1500 mm (Toldo)</option>`
  );
  fs.writeFileSync(toolbarPath, toolbar, 'utf8');
  console.log('CuttingToolbar.tsx updated.');
}

// ─────────────────────────────────────────────────────────────
// 5. CuttingPlanSidePanel.tsx: add awning fabric to cut groups & totals
// ─────────────────────────────────────────────────────────────
const sidePanelPath = 'src/components/cutting/CuttingPlanSidePanel.tsx';
let sidePanel = fs.readFileSync(sidePanelPath, 'utf8');

const oldTotalAllPieces = `  const totalAllPieces =
    woodStats.totalPieces +
    barStats.totalPieces +
    (waterTank.enabled ? pvcStats.totalPieces : 0) +
    (awning.enabled ? awningStats.totalProfilePieces : 0);`;

const newTotalAllPieces = `  const awningFabricPiecesCount = awning.enabled
    ? (awningStats.fabricCut.patternType === 'batwing_sectors' ? 5 : 1)
    : 0;

  const totalAllPieces =
    woodStats.totalPieces +
    barStats.totalPieces +
    (waterTank.enabled ? pvcStats.totalPieces : 0) +
    (awning.enabled ? awningStats.totalProfilePieces + awningFabricPiecesCount : 0);

  // Inclui as peças de corte de tecido/lona no otimizador de plano de corte 2D
  const allCutGroups = useMemo(() => {
    const groups = [...woodStats.cutGroups];
    if (awning.enabled) {
      const fc = awningStats.fabricCut;
      const isBatwing = fc.patternType === 'batwing_sectors';
      const panelsCount = isBatwing ? 5 : 1;
      groups.push({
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
      });
    }
    return groups;
  }, [woodStats.cutGroups, awning.enabled, awningStats.fabricCut]);`;

if (sidePanel.includes(oldTotalAllPieces)) {
  sidePanel = sidePanel.replace(oldTotalAllPieces, newTotalAllPieces);
  sidePanel = sidePanel.replace(
    'woodCutGroups={woodStats.cutGroups}',
    'woodCutGroups={allCutGroups}'
  );
  sidePanel = sidePanel.replace(
    `⛺ Toldo {awning.enabled ? \`(\${awningStats.totalProfilePieces})\` : '(Off)'}`,
    `⛺ Toldo {awning.enabled ? \`(\${awningStats.totalProfilePieces + awningFabricPiecesCount})\` : '(Off)'}`
  );
  fs.writeFileSync(sidePanelPath, sidePanel, 'utf8');
  console.log('CuttingPlanSidePanel.tsx updated.');
} else {
  console.log('Warning: oldTotalAllPieces not found in CuttingPlanSidePanel.tsx');
}

// ─────────────────────────────────────────────────────────────
// 6. AwningHardwareTab.tsx: Add dedicated table of fabric cut pieces
// ─────────────────────────────────────────────────────────────
const awningTabPath = 'src/components/cutting/AwningHardwareTab.tsx';
let awningTab = fs.readFileSync(awningTabPath, 'utf8');

const targetBeforeFittings = `{/* 5. Tabela de Ferragens, Mancais, Buchas e Parafusos (Separada) */}`;

const fabricPiecesTableSection = `{/* 4.1 Tabela Executiva de Peças e Moldes de Corte do Tecido */}
        <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: '11px', color: '#38bdf8' }}>
              ✂️ Lista Executiva de Peças e Moldes do Tecido ({stats.fabricCut.patternType === 'batwing_sectors' ? '5 Gomos Radiais + Reforço' : '1 Painel Principal + 4 Reforços'}):
            </strong>
            {setViewMode && setPartsFilter && (
              <button
                className="btn-compact primary"
                onClick={() => {
                  setPartsFilter('awning');
                  setViewMode('bars_lineup');
                }}
                style={{ fontSize: '9px', padding: '2px 8px', fontWeight: 700 }}
                title="Visualizar as peças de tecido lado a lado na bancada 3D no solo"
              >
                🛠️ Ver Tecido na Bancada 3D
              </button>
            )}
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '9.5px', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(148, 163, 184, 0.25)', color: '#94a3b8' }}>
                  <th style={{ padding: '5px 8px' }}>#</th>
                  <th style={{ padding: '5px 8px' }}>Peça / Molde</th>
                  <th style={{ padding: '5px 8px' }}>Corte Bruto (Tesoura)</th>
                  <th style={{ padding: '5px 8px' }}>Medida Acabada</th>
                  <th style={{ padding: '5px 8px' }}>Margens de Costura</th>
                  <th style={{ padding: '5px 8px', textAlign: 'center' }}>Qtd</th>
                  <th style={{ padding: '5px 8px' }}>Material</th>
                </tr>
              </thead>
              <tbody>
                {stats.fabricCut.patternType === 'batwing_sectors' ? (
                  <>
                    {[1, 2, 3, 4, 5].map((idx) => (
                      <tr key={idx} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                        <td style={{ padding: '5px 8px', color: '#94a3b8' }}>{idx}</td>
                        <td style={{ padding: '5px 8px', fontWeight: 700, color: '#f8fafc' }}>
                          Gomo Radial #{idx} (Setor 54°)
                        </td>
                        <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>
                          {stats.fabricCut.cutWidthMm} × {stats.fabricCut.cutLengthMm} mm
                        </td>
                        <td style={{ padding: '5px 8px', color: '#38bdf8' }}>
                          Raio R = {stats.fabricCut.finishedLengthMm} mm
                        </td>
                        <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>
                          Costura francesa 30mm + Bainha 40mm
                        </td>
                        <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                          1 un
                        </td>
                        <td style={{ padding: '5px 8px', color: '#34d399' }}>
                          Oxford Ripstop 600D
                        </td>
                      </tr>
                    ))}
                    <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                      <td style={{ padding: '5px 8px', color: '#94a3b8' }}>6</td>
                      <td style={{ padding: '5px 8px', fontWeight: 700, color: '#f87171' }}>
                        Reforço do Pivô Central
                      </td>
                      <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>
                        140 × 70 mm
                      </td>
                      <td style={{ padding: '5px 8px', color: '#38bdf8' }}>
                        Cunha 140 × 70 mm
                      </td>
                      <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>
                        Sem bainha (Solda / Pesponto)
                      </td>
                      <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                        1 un
                      </td>
                      <td style={{ padding: '5px 8px', color: '#f87171' }}>
                        PVC Náutico 650g/m²
                      </td>
                    </tr>
                  </>
                ) : (
                  <>
                    <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                      <td style={{ padding: '5px 8px', color: '#94a3b8' }}>1</td>
                      <td style={{ padding: '5px 8px', fontWeight: 700, color: '#f8fafc' }}>
                        Painel Principal Retangular
                      </td>
                      <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>
                        {stats.fabricCut.cutWidthMm} × {stats.fabricCut.cutLengthMm} mm
                      </td>
                      <td style={{ padding: '5px 8px', color: '#38bdf8' }}>
                        {stats.fabricCut.finishedWidthMm} × {stats.fabricCut.finishedLengthMm} mm
                      </td>
                      <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>
                        Bainha dupla 40mm perimetral (+80mm)
                      </td>
                      <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                        1 un
                      </td>
                      <td style={{ padding: '5px 8px', color: '#34d399' }}>
                        Oxford Ripstop 600D
                      </td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                      <td style={{ padding: '5px 8px', color: '#94a3b8' }}>2</td>
                      <td style={{ padding: '5px 8px', fontWeight: 700, color: '#f87171' }}>
                        Reforços Triangulares de Canto
                      </td>
                      <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>
                        100 × 100 mm (45°)
                      </td>
                      <td style={{ padding: '5px 8px', color: '#38bdf8' }}>
                        Triângulos 100 × 100 mm
                      </td>
                      <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>
                        Reforço dos ilhoses Ø12mm
                      </td>
                      <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                        4 un
                      </td>
                      <td style={{ padding: '5px 8px', color: '#f87171' }}>
                        PVC Náutico 650g/m²
                      </td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                      <td style={{ padding: '5px 8px', color: '#94a3b8' }}>3</td>
                      <td style={{ padding: '5px 8px', fontWeight: 700, color: '#38bdf8' }}>
                        Guia Keder Frontal Ø7mm
                      </td>
                      <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>
                        {stats.fabricCut.finishedWidthMm} mm
                      </td>
                      <td style={{ padding: '5px 8px', color: '#38bdf8' }}>
                        {stats.fabricCut.finishedWidthMm} mm
                      </td>
                      <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>
                        Inserção na bainha da barra frontal
                      </td>
                      <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                        1 un
                      </td>
                      <td style={{ padding: '5px 8px', color: '#38bdf8' }}>
                        Fita Keder Ø7mm
                      </td>
                    </tr>
                  </>
                )}
              </tbody>
            </table>
          </div>
        </div>\n\n      `;

if (awningTab.includes(targetBeforeFittings) && !awningTab.includes('Lista Executiva de Peças e Moldes do Tecido')) {
  awningTab = awningTab.replace(targetBeforeFittings, fabricPiecesTableSection + targetBeforeFittings);
  fs.writeFileSync(awningTabPath, awningTab, 'utf8');
  console.log('AwningHardwareTab.tsx updated with fabric cutting pieces table.');
} else {
  console.log('Notice: AwningHardwareTab.tsx target checked.');
}
