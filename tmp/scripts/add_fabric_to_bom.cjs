const fs = require('fs');

const bomPath = 'src/components/modals/bom/BomAwningTab.tsx';
let bom = fs.readFileSync(bomPath, 'utf8');

const targetBeforeFittings = `{/* Tabela de Ferragens e Acessórios */}`;

const fabricPiecesTable = `{/* Tabela de Peças Cortadas da Lona (Alfaiataria Técnica) */}
        <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{ fontSize: '11px', fontWeight: 800, color: '#38bdf8' }}>
            ✂️ Peças Cortadas do Tecido & Reforços ({awningStats.fabricCut.patternType === 'batwing_sectors' ? '5 Gomos Radiais + Reforço' : '1 Painel Principal + 4 Reforços'}):
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10px', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(148, 163, 184, 0.25)', color: '#94a3b8' }}>
                <th style={{ padding: '4px 8px' }}>#</th>
                <th style={{ padding: '4px 8px' }}>Peça / Molde</th>
                <th style={{ padding: '4px 8px' }}>Medida de Corte Bruta</th>
                <th style={{ padding: '4px 8px' }}>Medida Acabada</th>
                <th style={{ padding: '4px 8px' }}>Margens de Costura</th>
                <th style={{ padding: '4px 8px', textAlign: 'center' }}>Qtd</th>
                <th style={{ padding: '4px 8px' }}>Material</th>
              </tr>
            </thead>
            <tbody>
              {awningStats.fabricCut.patternType === 'batwing_sectors' ? (
                <>
                  {[1, 2, 3, 4, 5].map((idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                      <td style={{ padding: '4px 8px', color: '#94a3b8' }}>{idx}</td>
                      <td style={{ padding: '4px 8px', fontWeight: 700, color: '#f8fafc' }}>
                        Gomo Radial #{idx} (Setor 54°)
                      </td>
                      <td style={{ padding: '4px 8px', fontWeight: 800, color: '#fbbf24' }}>
                        {awningStats.fabricCut.cutWidthMm} × {awningStats.fabricCut.cutLengthMm} mm
                      </td>
                      <td style={{ padding: '4px 8px', color: '#38bdf8' }}>
                        Raio R = {awningStats.fabricCut.finishedLengthMm} mm
                      </td>
                      <td style={{ padding: '4px 8px', color: '#cbd5e1' }}>
                        Costura francesa 30mm + Bainha 40mm
                      </td>
                      <td style={{ padding: '4px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                        1 un
                      </td>
                      <td style={{ padding: '4px 8px', color: '#34d399' }}>
                        Oxford Ripstop 600D
                      </td>
                    </tr>
                  ))}
                  <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                    <td style={{ padding: '4px 8px', color: '#94a3b8' }}>6</td>
                    <td style={{ padding: '4px 8px', fontWeight: 700, color: '#f87171' }}>
                      Reforço do Pivô Central
                    </td>
                    <td style={{ padding: '4px 8px', fontWeight: 800, color: '#fbbf24' }}>
                      140 × 70 mm
                    </td>
                    <td style={{ padding: '4px 8px', color: '#38bdf8' }}>
                      Cunha 140 × 70 mm
                    </td>
                    <td style={{ padding: '4px 8px', color: '#cbd5e1' }}>
                      Sem bainha (Solda térmica)
                    </td>
                    <td style={{ padding: '4px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                      1 un
                    </td>
                    <td style={{ padding: '4px 8px', color: '#f87171' }}>
                      PVC Náutico 650g/m²
                    </td>
                  </tr>
                </>
              ) : (
                <>
                  <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                    <td style={{ padding: '4px 8px', color: '#94a3b8' }}>1</td>
                    <td style={{ padding: '4px 8px', fontWeight: 700, color: '#f8fafc' }}>
                      Painel Principal Retangular
                    </td>
                    <td style={{ padding: '4px 8px', fontWeight: 800, color: '#fbbf24' }}>
                      {awningStats.fabricCut.cutWidthMm} × {awningStats.fabricCut.cutLengthMm} mm
                    </td>
                    <td style={{ padding: '4px 8px', color: '#38bdf8' }}>
                      {awningStats.fabricCut.finishedWidthMm} × {awningStats.fabricCut.finishedLengthMm} mm
                    </td>
                    <td style={{ padding: '4px 8px', color: '#cbd5e1' }}>
                      Bainha dupla 40mm (+80mm total)
                    </td>
                    <td style={{ padding: '4px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                      1 un
                    </td>
                    <td style={{ padding: '4px 8px', color: '#34d399' }}>
                      Oxford Ripstop 600D
                    </td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                    <td style={{ padding: '4px 8px', color: '#94a3b8' }}>2</td>
                    <td style={{ padding: '4px 8px', fontWeight: 700, color: '#f87171' }}>
                      Reforços Triangulares de Canto
                    </td>
                    <td style={{ padding: '4px 8px', fontWeight: 800, color: '#fbbf24' }}>
                      100 × 100 mm
                    </td>
                    <td style={{ padding: '4px 8px', color: '#38bdf8' }}>
                      Triângulos 100 × 100 mm
                    </td>
                    <td style={{ padding: '4px 8px', color: '#cbd5e1' }}>
                      Reforço nos 4 vértices dos ilhoses
                    </td>
                    <td style={{ padding: '4px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                      4 un
                    </td>
                    <td style={{ padding: '4px 8px', color: '#f87171' }}>
                      PVC Náutico 650g/m²
                    </td>
                  </tr>
                </>
              )}
            </tbody>
          </table>
        </div>\n\n      `;

if (bom.includes(targetBeforeFittings) && !bom.includes('Peças Cortadas do Tecido & Reforços')) {
  bom = bom.replace(targetBeforeFittings, fabricPiecesTable + targetBeforeFittings);
  fs.writeFileSync(bomPath, bom, 'utf8');
  console.log('BomAwningTab.tsx updated.');
} else {
  console.log('Notice: BomAwningTab.tsx already up to date or target not found.');
}
