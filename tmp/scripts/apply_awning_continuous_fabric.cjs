const fs = require('fs');
const path = require('path');

// 1. Update src/components/cutting/CuttingPlanSidePanel.tsx
const cuttingPanelPath = path.resolve('src/components/cutting/CuttingPlanSidePanel.tsx');
let cuttingPanelContent = fs.readFileSync(cuttingPanelPath, 'utf8');

cuttingPanelContent = cuttingPanelContent.replace(
  '[awning.enabled, awning.type, awning.side, awning.lengthMm, awning.extensionMm]',
  '[awning.enabled, awning.type, awning.side, awning.lengthMm, awning.extensionMm, awning.fabricPattern]'
);
fs.writeFileSync(cuttingPanelPath, cuttingPanelContent, 'utf8');
console.log('Updated CuttingPlanSidePanel.tsx');

// 2. Update src/components/cutting/AwningHardwareTab.tsx
const awningTabPath = path.resolve('src/components/cutting/AwningHardwareTab.tsx');
let awningTabContent = fs.readFileSync(awningTabPath, 'utf8');

awningTabContent = awningTabContent.replace(
  `              <div style={{ fontSize: '10px', color: '#94a3b8' }}>
                {stats.fabricCut.patternType === 'batwing_sectors'
                  ? '5 Gomos Radiais Articulados • Leque 270°'
                  : 'Painel Retangular Único • Toldo Dobrável 2 Pivôs'}
              </div>`,
  `              <div style={{ fontSize: '10px', color: '#94a3b8' }}>
                {stats.fabricCut.patternType === 'continuous'
                  ? 'Peça Única Contínua (Monobloco 270°) • Sem Emendas Radiais'
                  : stats.fabricCut.patternType === 'batwing_sectors'
                  ? '5 Gomos Radiais Articulados • Leque 270°'
                  : 'Painel Retangular Único • Toldo Dobrável 2 Pivôs'}
              </div>`
);

awningTabContent = awningTabContent.replace(
  `✂️ Lista Executiva de Peças e Moldes do Tecido ({stats.fabricCut.patternType === 'batwing_sectors' ? '5 Gomos Radiais + Reforço' : '1 Painel Principal + 4 Reforços'}):`,
  `✂️ Lista Executiva de Peças e Moldes do Tecido ({stats.fabricCut.patternType === 'continuous' ? '1 Lona Contínua 270° + 5 Fitas Passadeiras + Reforços' : stats.fabricCut.patternType === 'batwing_sectors' ? '5 Gomos Radiais + Reforço' : '1 Painel Principal + 4 Reforços'}):`
);

const continuousRowsAwningTab = `                {stats.fabricCut.patternType === 'continuous' ? (
                  <>
                    <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                      <td style={{ padding: '5px 8px', color: '#94a3b8' }}>1</td>
                      <td style={{ padding: '5px 8px', fontWeight: 700, color: '#f8fafc' }}>
                        Lona Principal 270° (Peça Única Contínua - Monobloco)
                      </td>
                      <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>
                        Raio R = {stats.fabricCut.cutLengthMm} mm (Arco 270°)
                      </td>
                      <td style={{ padding: '5px 8px', color: '#38bdf8' }}>
                        Raio R = {stats.fabricCut.finishedLengthMm} mm ({stats.fabricCut.netAreaM2} m²)
                      </td>
                      <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>
                        Bainha perimetral dupla 40mm (zero costuras no corpo da lona)
                      </td>
                      <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                        1 un
                      </td>
                      <td style={{ padding: '5px 8px', color: '#34d399' }}>
                        Oxford Ripstop 600D
                      </td>
                    </tr>
                    {[1, 2, 3, 4, 5].map((idx) => (
                      <tr key={\`passadeira-\${idx}\`} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                        <td style={{ padding: '5px 8px', color: '#94a3b8' }}>{1 + idx}</td>
                        <td style={{ padding: '5px 8px', fontWeight: 700, color: '#38bdf8' }}>
                          Fita Passadeira / Túnel do Braço Radial #{idx}
                        </td>
                        <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>
                          1650 × 40 mm
                        </td>
                        <td style={{ padding: '5px 8px', color: '#38bdf8' }}>
                          1650 × 40 mm
                        </td>
                        <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>
                          Costurada na face inferior da lona para encaixe do braço
                        </td>
                        <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                          1 un
                        </td>
                        <td style={{ padding: '5px 8px', color: '#94a3b8' }}>
                          Fita Poliéster / Oxford 600D
                        </td>
                      </tr>
                    ))}
                    <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                      <td style={{ padding: '5px 8px', color: '#94a3b8' }}>7</td>
                      <td style={{ padding: '5px 8px', fontWeight: 700, color: '#f87171' }}>
                        Reforço do Pivô Central (Vértice 270°)
                      </td>
                      <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>
                        Ø 300 mm (Raio 150 mm)
                      </td>
                      <td style={{ padding: '5px 8px', color: '#38bdf8' }}>
                        Setor 270° R = 150 mm
                      </td>
                      <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>
                        Costura circular reforçada no ponto de maior tensão mecânica
                      </td>
                      <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                        1 un
                      </td>
                      <td style={{ padding: '5px 8px', color: '#f87171' }}>
                        PVC Náutico 650g/m²
                      </td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                      <td style={{ padding: '5px 8px', color: '#94a3b8' }}>8</td>
                      <td style={{ padding: '5px 8px', fontWeight: 700, color: '#f87171' }}>
                        Reforços das Ponteiras dos Braços (Ilhoses)
                      </td>
                      <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>
                        100 × 100 mm (5 unidades)
                      </td>
                      <td style={{ padding: '5px 8px', color: '#38bdf8' }}>
                        100 × 100 mm
                      </td>
                      <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>
                        Pesponto duplo nos 5 vértices de ancoragem das estacas
                      </td>
                      <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                        5 un
                      </td>
                      <td style={{ padding: '5px 8px', color: '#f87171' }}>
                        PVC Náutico 650g/m²
                      </td>
                    </tr>
                  </>
                ) : stats.fabricCut.patternType === 'batwing_sectors' ? (`;

awningTabContent = awningTabContent.replace(
  `                {stats.fabricCut.patternType === 'batwing_sectors' ? (`,
  continuousRowsAwningTab
);
fs.writeFileSync(awningTabPath, awningTabContent, 'utf8');
console.log('Updated AwningHardwareTab.tsx');

// 3. Update src/components/modals/bom/BomAwningTab.tsx
const bomAwningTabPath = path.resolve('src/components/modals/bom/BomAwningTab.tsx');
let bomAwningTabContent = fs.readFileSync(bomAwningTabPath, 'utf8');

bomAwningTabContent = bomAwningTabContent.replace(
  `                {awningStats.fabricCut.patternType === 'batwing_sectors'
                  ? '5 Gomos Radiais Articulados • Leque 270°'
                  : 'Painel Retangular Único • Toldo Dobrável 2 Pivôs'}`,
  `                {awningStats.fabricCut.patternType === 'continuous'
                  ? 'Peça Única Contínua (Monobloco 270°) • Sem Emendas Radiais'
                  : awningStats.fabricCut.patternType === 'batwing_sectors'
                  ? '5 Gomos Radiais Articulados • Leque 270°'
                  : 'Painel Retangular Único • Toldo Dobrável 2 Pivôs'}`
);

bomAwningTabContent = bomAwningTabContent.replace(
  `✂️ Peças Cortadas do Tecido & Reforços ({awningStats.fabricCut.patternType === 'batwing_sectors' ? '5 Gomos Radiais + Reforço' : '1 Painel Principal + 4 Reforços'}):`,
  `✂️ Peças Cortadas do Tecido & Reforços ({awningStats.fabricCut.patternType === 'continuous' ? '1 Lona Contínua 270° + 5 Fitas Passadeiras + Reforços' : awningStats.fabricCut.patternType === 'batwing_sectors' ? '5 Gomos Radiais + Reforço' : '1 Painel Principal + 4 Reforços'}):`
);

const continuousRowsBomAwningTab = `              {awningStats.fabricCut.patternType === 'continuous' ? (
                <>
                  <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                    <td style={{ padding: '4px 8px', color: '#94a3b8' }}>1</td>
                    <td style={{ padding: '4px 8px', fontWeight: 700, color: '#f8fafc' }}>
                      Lona Principal 270° (Peça Única Contínua - Monobloco)
                    </td>
                    <td style={{ padding: '4px 8px', fontWeight: 800, color: '#fbbf24' }}>
                      Raio R = {awningStats.fabricCut.cutLengthMm} mm (Arco 270°)
                    </td>
                    <td style={{ padding: '4px 8px', color: '#38bdf8' }}>
                      Raio R = {awningStats.fabricCut.finishedLengthMm} mm ({awningStats.fabricCut.netAreaM2} m²)
                    </td>
                    <td style={{ padding: '4px 8px', color: '#cbd5e1' }}>
                      Bainha perimetral dupla 40mm (zero costuras no corpo da lona)
                    </td>
                    <td style={{ padding: '4px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                      1 un
                    </td>
                    <td style={{ padding: '4px 8px', color: '#34d399' }}>
                      Oxford Ripstop 600D
                    </td>
                  </tr>
                  {[1, 2, 3, 4, 5].map((idx) => (
                    <tr key={\`passadeira-bom-\${idx}\`} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                      <td style={{ padding: '4px 8px', color: '#94a3b8' }}>{1 + idx}</td>
                      <td style={{ padding: '4px 8px', fontWeight: 700, color: '#38bdf8' }}>
                        Fita Passadeira / Túnel do Braço Radial #{idx}
                      </td>
                      <td style={{ padding: '4px 8px', fontWeight: 800, color: '#fbbf24' }}>
                        1650 × 40 mm
                      </td>
                      <td style={{ padding: '4px 8px', color: '#38bdf8' }}>
                        1650 × 40 mm
                      </td>
                      <td style={{ padding: '4px 8px', color: '#cbd5e1' }}>
                        Costurada sob a lona para encaixe do braço
                      </td>
                      <td style={{ padding: '4px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                        1 un
                      </td>
                      <td style={{ padding: '4px 8px', color: '#94a3b8' }}>
                        Fita Poliéster / Oxford 600D
                      </td>
                    </tr>
                  ))}
                  <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                    <td style={{ padding: '4px 8px', color: '#94a3b8' }}>7</td>
                    <td style={{ padding: '4px 8px', fontWeight: 700, color: '#f87171' }}>
                      Reforço do Pivô Central (Vértice 270°)
                    </td>
                    <td style={{ padding: '4px 8px', fontWeight: 800, color: '#fbbf24' }}>
                      Ø 300 mm (Raio 150 mm)
                    </td>
                    <td style={{ padding: '4px 8px', color: '#38bdf8' }}>
                      Setor 270° R = 150 mm
                    </td>
                    <td style={{ padding: '4px 8px', color: '#cbd5e1' }}>
                      Costura circular reforçada no pivô central
                    </td>
                    <td style={{ padding: '4px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                      1 un
                    </td>
                    <td style={{ padding: '4px 8px', color: '#f87171' }}>
                      PVC Náutico 650g/m²
                    </td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                    <td style={{ padding: '4px 8px', color: '#94a3b8' }}>8</td>
                    <td style={{ padding: '4px 8px', fontWeight: 700, color: '#f87171' }}>
                      Reforços das Ponteiras dos Braços (Ilhoses)
                    </td>
                    <td style={{ padding: '4px 8px', fontWeight: 800, color: '#fbbf24' }}>
                      100 × 100 mm (5 unidades)
                    </td>
                    <td style={{ padding: '4px 8px', color: '#38bdf8' }}>
                      100 × 100 mm
                    </td>
                    <td style={{ padding: '4px 8px', color: '#cbd5e1' }}>
                      Pesponto duplo nos 5 vértices de ancoragem
                    </td>
                    <td style={{ padding: '4px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                      5 un
                    </td>
                    <td style={{ padding: '4px 8px', color: '#f87171' }}>
                      PVC Náutico 650g/m²
                    </td>
                  </tr>
                </>
              ) : awningStats.fabricCut.patternType === 'batwing_sectors' ? (`;

bomAwningTabContent = bomAwningTabContent.replace(
  `              {awningStats.fabricCut.patternType === 'batwing_sectors' ? (`,
  continuousRowsBomAwningTab
);
fs.writeFileSync(bomAwningTabPath, bomAwningTabContent, 'utf8');
console.log('Updated BomAwningTab.tsx');

// 4. Update src/three/scene/BarsLineupCollector.ts
const lineupCollectorPath = path.resolve('src/three/scene/BarsLineupCollector.ts');
let lineupCollectorContent = fs.readFileSync(lineupCollectorPath, 'utf8');

const oldFabricCollector = `      // ─── 2. PEÇAS DE CORTE DE TECIDO DA LONA (ALFAIATARIA 3D) ───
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

        const fabricItem: LineupItem = {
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
      }

      if (fabricItems.length > 0) {
        sortedAwningRows.push({
          key: 'awning_fabric_row',
          type: 'awning',
          title: \`🎪 CORTE DE TECIDO DA LONA • \${isBatwing ? '5 GOMOS RADIAIS (270°)' : 'PAINEL RETANGULAR'}\`,
          subtitle: \`\${fabricItems.length} peças de tecido cortadas • Área Útil: \${fc.netAreaM2} m² (Bruta: \${fc.grossAreaM2} m²) • \${fc.fabricType}\`,
          colorHex: 0x0284c7,
          items: fabricItems
        });
      }`;

const newFabricCollector = `      // ─── 2. PEÇAS DE CORTE DE TECIDO DA LONA (ALFAIATARIA 3D) ───
      const fc = awningStats.fabricCut;
      const isContinuous = fc.patternType === 'continuous';
      const isBatwing = fc.patternType === 'batwing_sectors';
      const fabricPanelsCount = isBatwing ? 5 : 1;
      const fabricItems: LineupItem[] = [];

      if (isContinuous) {
        const cutLenM = fc.cutLengthMm / 1000;
        const cutWidthM = fc.cutWidthMm / 1000;

        // 1. Lona principal inteira em peça contínua
        fabricItems.push({
          sourceMesh: null,
          type: 'awning',
          isFabric: true,
          isWedge: true,
          length: cutLenM,
          width: cutWidthM,
          thickness: 0.003,
          thicknessMm: 3,
          area: +(cutLenM * cutWidthM).toFixed(3),
          name: 'Lona Inteira 270° (Peça Única Contínua - Monobloco)',
          profileSpec: \`Corte Contínuo 270°: R=\${fc.cutLengthMm}mm (Bainha 40mm, Zero Emendas Radiais)\`,
          material: fc.fabricType,
          colorHex: 0x0284c7
        });

        // 2. Fitas passadeiras dos 5 braços radiais
        for (let i = 0; i < 5; i++) {
          fabricItems.push({
            sourceMesh: null,
            type: 'awning',
            isFabric: true,
            isCornerPatch: false,
            length: 1.65,
            width: 0.04,
            thickness: 0.002,
            thicknessMm: 2,
            area: 0.066,
            name: \`Fita Passadeira do Braço Radial #\${i + 1}\`,
            profileSpec: '1650×40mm (Túnel sob a lona para braço articulado)',
            material: 'Fita Poliéster / Oxford 600D',
            colorHex: 0x38bdf8
          });
        }

        // 3. Reforço do pivô central em PVC Náutico
        fabricItems.push({
          sourceMesh: null,
          type: 'awning',
          isFabric: true,
          isCornerPatch: true,
          length: 0.30,
          width: 0.30,
          thickness: 0.002,
          thicknessMm: 2,
          area: 0.09,
          name: 'Reforço do Pivô Central (Ø300mm)',
          profileSpec: 'Disco/Setor 270° Ø300mm (PVC Náutico 650g/m²)',
          material: 'PVC Náutico 650g/m²',
          colorHex: 0xef4444
        });

        // 4. Reforços das ponteiras dos 5 braços
        for (let i = 0; i < 5; i++) {
          fabricItems.push({
            sourceMesh: null,
            type: 'awning',
            isFabric: true,
            isCornerPatch: true,
            length: 0.10,
            width: 0.10,
            thickness: 0.002,
            thicknessMm: 2,
            area: 0.01,
            name: \`Reforço da Ponteira do Braço #\${i + 1}\`,
            profileSpec: '100×100mm (Ponteira / Ilhós)',
            material: 'PVC Náutico 650g/m²',
            colorHex: 0xef4444
          });
        }
      } else {
        for (let i = 0; i < fabricPanelsCount; i++) {
          const panelName = isBatwing
            ? \`Gomo Radial #\${i + 1} (270°)\`
            : 'Lona Retangular Principal';
          const cutLenM = fc.cutLengthMm / 1000;
          const cutWidthM = fc.cutWidthMm / 1000;

          const fabricItem: LineupItem = {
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
        }
      }

      if (fabricItems.length > 0) {
        sortedAwningRows.push({
          key: 'awning_fabric_row',
          type: 'awning',
          title: \`🎪 CORTE DE TECIDO DA LONA • \${isContinuous ? 'PEÇA ÚNICA CONTÍNUA (270° MONOBLOCO)' : isBatwing ? '5 GOMOS RADIAIS (270°)' : 'PAINEL RETANGULAR'}\`,
          subtitle: \`\${fabricItems.length} peças de tecido cortadas • Área Útil: \${fc.netAreaM2} m² (Bruta: \${fc.grossAreaM2} m²) • \${fc.fabricType}\`,
          colorHex: 0x0284c7,
          items: fabricItems
        });
      }`;

lineupCollectorContent = lineupCollectorContent.replace(oldFabricCollector, newFabricCollector);
fs.writeFileSync(lineupCollectorPath, lineupCollectorContent, 'utf8');
console.log('Updated BarsLineupCollector.ts');

// 5. Update src/components/modals/TechnicalDrawingModal.tsx
const techModalPath = path.resolve('src/components/modals/TechnicalDrawingModal.tsx');
let techModalContent = fs.readFileSync(techModalPath, 'utf8');

// Check isContinuous in TechnicalDrawingModal
if (!techModalContent.includes('const isContinuous = fabricCut.patternType === \'continuous\';')) {
  techModalContent = techModalContent.replace(
    'const fabricCut = awningStats.fabricCut;',
    'const fabricCut = awningStats.fabricCut;\n  const isContinuous = fabricCut.patternType === \'continuous\';'
  );
}

techModalContent = techModalContent.replace(
  `{/* LONA DO TOLDO EM LEQUE 270° (5 GOMOS RADIAIS COM CORTES RETOS) */}`,
  `{/* LONA DO TOLDO EM LEQUE 270° (\${isContinuous ? 'PEÇA ÚNICA CONTÍNUA MONOBLOCO' : '5 GOMOS RADIAIS COM CORTES RETOS'}) */}`
);

techModalContent = techModalContent.replace(
  `4. PLANO DE CORTE DO TECIDO — 5 GOMOS RADIAIS (ESC. 1:20)`,
  `4. PLANO DE CORTE DO TECIDO — {isContinuous ? 'PEÇA ÚNICA CONTÍNUA 270° MONOBLOCO' : '5 GOMOS RADIAIS'} (ESC. 1:20)`
);

techModalContent = techModalContent.replace(
  `Molde industrial retilíneo • 5 gomos trapezoidais • Cortes retos • Base: {fabricCut.cutWidthMm}mm`,
  `{isContinuous ? 'Corte contínuo 270° • Sem emendas radiais • Túneis passadeiras costurados sob a lona' : \`Molde industrial retilíneo • 5 gomos trapezoidais • Cortes retos • Base: \${fabricCut.cutWidthMm}mm\`}`
);

techModalContent = techModalContent.replace(
  `× 5 GOMOS IGUAIS`,
  `{isContinuous ? 'LONA CONTÍNUA (1 PEÇA)' : '× 5 GOMOS IGUAIS'}`
);

techModalContent = techModalContent.replace(
  `5× Gomos R={fabricCut.cutLengthMm} mm`,
  `{isContinuous ? \`Peça Única R=\${fabricCut.cutLengthMm} mm\` : \`5× Gomos R=\${fabricCut.cutLengthMm} mm\`}`
);

fs.writeFileSync(techModalPath, techModalContent, 'utf8');
console.log('Updated TechnicalDrawingModal.tsx');

// 6. Update tests/awningCutting.test.ts
const testPath = path.resolve('tests/awningCutting.test.ts');
let testContent = fs.readFileSync(testPath, 'utf8');

if (!testContent.includes('9.3 Toldo Asa de Morcego 270° com corte inteiro contínuo')) {
  const testToInsert = `    // 9.3 Toldo Asa de Morcego 270° com corte inteiro contínuo (peça única monobloco)
    const statsContinuous = extractAwningHardwareStats({
      enabled: true,
      type: 'batwing_270',
      side: 'passenger',
      lengthMm: 1750,
      extensionMm: 1700,
      fabricPattern: 'continuous'
    });

    expect(statsContinuous.fabricCut).toBeDefined();
    expect(statsContinuous.fabricCut.patternType).toBe('continuous');
    expect(statsContinuous.fabricCut.sectorCount).toBe(1);
    expect(statsContinuous.fabricCut.sectorAngleDeg).toBe(270);
    expect(statsContinuous.fabricCut.cutLengthMm).toBe(1780); // 1700 + 80mm
    expect(statsContinuous.fabricCut.finishedLengthMm).toBe(1700);
    expect(statsContinuous.fabricCut.eyeletsQty).toBe(8);
    expect(statsContinuous.fabricCut.reinforcementPatchesQty).toBe(6);

    const fabricFittingContinuous = statsContinuous.fittings.find(f => f.key === 'awning_cut_fabric_panel');
    expect(fabricFittingContinuous).toBeDefined();
    expect(fabricFittingContinuous!.label).toContain('Peça Única Contínua');
  });
});`;

  testContent = testContent.replace(
    `    const fabricFittingBatwing = statsBatwing.fittings.find(f => f.key === 'awning_cut_fabric_panel');
    expect(fabricFittingBatwing).toBeDefined();
    expect(fabricFittingBatwing!.label).toContain('5 Gomos Radiais');
  });
});`,
    `    const fabricFittingBatwing = statsBatwing.fittings.find(f => f.key === 'awning_cut_fabric_panel');
    expect(fabricFittingBatwing).toBeDefined();
    expect(fabricFittingBatwing!.label).toContain('5 Gomos Radiais');
${testToInsert}`
  );
  fs.writeFileSync(testPath, testContent, 'utf8');
  console.log('Updated tests/awningCutting.test.ts');
}
