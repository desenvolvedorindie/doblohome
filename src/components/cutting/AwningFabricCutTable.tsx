import React from 'react';
import type { AwningHardwareStats } from '../../utils/awningHardwareUtils';

interface AwningFabricCutTableProps {
  fabricCut: AwningHardwareStats['fabricCut'];
  onViewFabricIn3D?: () => void;
}

const CoverCutRows: React.FC<{ coverCut: NonNullable<AwningHardwareStats['fabricCut']['coverCut']> }> = ({
  coverCut
}) => (
  <>
    <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
      <td style={{ padding: '5px 8px', color: '#94a3b8' }}>8</td>
      <td style={{ padding: '5px 8px', fontWeight: 700, color: '#cbd5e1' }}>
        Capa do Toldo — Corpo Principal
      </td>
      <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>
        {coverCut.bodyCutWidthMm} × {coverCut.bodyCutLengthMm} mm
      </td>
      <td style={{ padding: '5px 8px', color: '#38bdf8' }}>
        Estojo {coverCut.caseWidthMm}×{coverCut.caseHeightMm}×{coverCut.caseLengthMm}mm
      </td>
      <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>
        Aba cobre-zíper 50mm + Zíper nº 10 ({coverCut.zipperLengthMm}mm)
      </td>
      <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
        1 un
      </td>
      <td style={{ padding: '5px 8px', color: '#94a3b8' }}>Lona PVC 1000D Preta</td>
    </tr>
    <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
      <td style={{ padding: '5px 8px', color: '#94a3b8' }}>9</td>
      <td style={{ padding: '5px 8px', fontWeight: 700, color: '#cbd5e1' }}>
        Capa do Toldo — Tampas Laterais
      </td>
      <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>
        {coverCut.endCapCutWidthMm} × {coverCut.endCapCutHeightMm} mm
      </td>
      <td style={{ padding: '5px 8px', color: '#38bdf8' }}>
        {coverCut.caseWidthMm} × {coverCut.caseHeightMm} mm
      </td>
      <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>Costura 20mm nas 4 bordas</td>
      <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
        {coverCut.endCapsQty} un
      </td>
      <td style={{ padding: '5px 8px', color: '#94a3b8' }}>Lona PVC 1000D Preta</td>
    </tr>
  </>
);

export const AwningFabricCutTable: React.FC<AwningFabricCutTableProps> = ({
  fabricCut,
  onViewFabricIn3D
}) => (
  <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <strong style={{ fontSize: '11px', color: '#38bdf8' }}>
        ✂️ Lista Executiva de Peças e Moldes do Tecido (
        {fabricCut.patternType === 'continuous'
          ? '1 Lona Contínua 270° + 5 Fitas Passadeiras + Reforços'
          : fabricCut.patternType === 'batwing_sectors'
            ? `${fabricCut.sectorCount ?? 4} Gomos Radiais + Reforço`
            : '1 Painel Principal + 4 Reforços'}
        ):
      </strong>
      {onViewFabricIn3D && (
        <button
          className="btn-compact primary"
          onClick={onViewFabricIn3D}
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
          {fabricCut.patternType === 'continuous' ? (
            <>
              <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                <td style={{ padding: '5px 8px', color: '#94a3b8' }}>1</td>
                <td style={{ padding: '5px 8px', fontWeight: 700, color: '#f8fafc' }}>
                  Lona Principal 270° (Peça Única Contínua - Monobloco)
                </td>
                <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>
                  Raio R = {fabricCut.cutLengthMm} mm (Arco 270°)
                </td>
                <td style={{ padding: '5px 8px', color: '#38bdf8' }}>
                  Raio R = {fabricCut.finishedLengthMm} mm ({fabricCut.netAreaM2} m²)
                </td>
                <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>
                  Bainha perimetral dupla 40mm (zero costuras no corpo da lona)
                </td>
                <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                  1 un
                </td>
                <td style={{ padding: '5px 8px', color: '#34d399' }}>Tecido Acrílico Náutico</td>
              </tr>
              {[1, 2, 3, 4, 5].map((idx) => (
                <tr key={`passadeira-${idx}`} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                  <td style={{ padding: '5px 8px', color: '#94a3b8' }}>{1 + idx}</td>
                  <td style={{ padding: '5px 8px', fontWeight: 700, color: '#38bdf8' }}>
                    Fita Passadeira / Túnel do Braço Radial #{idx}
                  </td>
                  <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>1650 × 40 mm</td>
                  <td style={{ padding: '5px 8px', color: '#38bdf8' }}>1600 × 30 mm (Túnel p/ Tubo Ø24mm)</td>
                  <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>Costura dupla paralela na face inferior</td>
                  <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                    1 un
                  </td>
                  <td style={{ padding: '5px 8px', color: '#38bdf8' }}>Fita Náutica Poliéster 40mm</td>
                </tr>
              ))}
              <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                <td style={{ padding: '5px 8px', color: '#94a3b8' }}>7</td>
                <td style={{ padding: '5px 8px', fontWeight: 700, color: '#f87171' }}>
                  Reforço Central do Pivô (Mancal)
                </td>
                <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>Ø 300 mm (Disco 270°)</td>
                <td style={{ padding: '5px 8px', color: '#38bdf8' }}>Ø 300 mm</td>
                <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>
                  Pesponto radial anti-rasgamento no vértice central
                </td>
                <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                  1 un
                </td>
                <td style={{ padding: '5px 8px', color: '#f87171' }}>PVC Náutico 650g/m²</td>
              </tr>
              {fabricCut.coverCut && <CoverCutRows coverCut={fabricCut.coverCut} />}
              <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                <td style={{ padding: '5px 8px', color: '#94a3b8' }}>8</td>
                <td style={{ padding: '5px 8px', fontWeight: 700, color: '#f87171' }}>
                  Reforços das Ponteiras dos Braços (Ilhoses)
                </td>
                <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>
                  100 × 100 mm (5 unidades)
                </td>
                <td style={{ padding: '5px 8px', color: '#38bdf8' }}>100 × 100 mm</td>
                <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>
                  Pesponto duplo nos 5 vértices de ancoragem das estacas
                </td>
                <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                  5 un
                </td>
                <td style={{ padding: '5px 8px', color: '#f87171' }}>PVC Náutico 650g/m²</td>
              </tr>
              {fabricCut.coverCut && <CoverCutRows coverCut={fabricCut.coverCut} />}
            </>
          ) : fabricCut.patternType === 'batwing_sectors' ? (
            <>
              {[1, 2, 3, 4].map((idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                  <td style={{ padding: '5px 8px', color: '#94a3b8' }}>{idx}</td>
                  <td style={{ padding: '5px 8px', fontWeight: 700, color: '#f8fafc' }}>
                    Gomo Radial #{idx} (Setor {fabricCut.sectorAngleDeg ?? 67}°)
                  </td>
                  <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>
                    {fabricCut.cutWidthMm} × {fabricCut.cutLengthMm} mm
                  </td>
                  <td style={{ padding: '5px 8px', color: '#38bdf8' }}>
                    Base {fabricCut.finishedWidthMm}mm • Lado {fabricCut.radialEdgeMm ?? fabricCut.finishedLengthMm}mm
                  </td>
                  <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>Bainha 40mm + Costura nas tiras</td>
                  <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                    1 un
                  </td>
                  <td style={{ padding: '5px 8px', color: '#34d399' }}>Tecido Acrílico Náutico</td>
                </tr>
              ))}
              {fabricCut.armWrapStrips && (
                <>
                  <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                    <td style={{ padding: '5px 8px', color: '#94a3b8' }}>5</td>
                    <td style={{ padding: '5px 8px', fontWeight: 700, color: '#fbbf24' }}>
                      Tiras Envolventes Tubos Ø24mm (Superior + Inferior)
                    </td>
                    <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>
                      {fabricCut.armWrapStrips.roundStripWidthMm} × {fabricCut.armWrapStrips.cutLengthMm} mm
                    </td>
                    <td style={{ padding: '5px 8px', color: '#38bdf8' }}>
                      {fabricCut.armWrapStrips.roundArcMm}mm arco + 2×{fabricCut.armWrapStrips.seamFlangeMm}mm abas •{' '}
                      {fabricCut.armWrapStrips.finishedLengthMm}mm
                    </td>
                    <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>
                      Bainha {fabricCut.armWrapStrips.endHemMarginMm}mm pontas + Costura dupla abas
                    </td>
                    <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                      {fabricCut.armWrapStrips.roundStripsQty} un
                    </td>
                    <td style={{ padding: '5px 8px', color: '#34d399' }}>Tecido Acrílico Náutico</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                    <td style={{ padding: '5px 8px', color: '#94a3b8' }}>6</td>
                    <td style={{ padding: '5px 8px', fontWeight: 700, color: '#fbbf24' }}>
                      Tiras Envolventes Barra 30×30mm (Superior + Inferior)
                    </td>
                    <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>
                      {fabricCut.armWrapStrips.fixedStripWidthMm} × {fabricCut.armWrapStrips.cutLengthMm} mm
                    </td>
                    <td style={{ padding: '5px 8px', color: '#38bdf8' }}>
                      {fabricCut.armWrapStrips.fixedArcMm}mm ½ perím. + 2×{fabricCut.armWrapStrips.seamFlangeMm}mm abas •{' '}
                      {fabricCut.armWrapStrips.finishedLengthMm}mm
                    </td>
                    <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>
                      Bainha {fabricCut.armWrapStrips.endHemMarginMm}mm pontas + Costura dupla abas
                    </td>
                    <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                      {fabricCut.armWrapStrips.fixedStripsQty} un
                    </td>
                    <td style={{ padding: '5px 8px', color: '#34d399' }}>Tecido Acrílico Náutico</td>
                  </tr>
                </>
              )}
              <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                <td style={{ padding: '5px 8px', color: '#94a3b8' }}>7</td>
                <td style={{ padding: '5px 8px', fontWeight: 700, color: '#f87171' }}>Reforço do Pivô Central</td>
                <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>140 × 70 mm</td>
                <td style={{ padding: '5px 8px', color: '#38bdf8' }}>Cunha 140 × 70 mm</td>
                <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>Sem bainha (Solda / Pesponto)</td>
                <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                  1 un
                </td>
                <td style={{ padding: '5px 8px', color: '#f87171' }}>PVC Náutico 650g/m²</td>
              </tr>
              {fabricCut.coverCut && <CoverCutRows coverCut={fabricCut.coverCut} />}
            </>
          ) : (
            <>
              <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                <td style={{ padding: '5px 8px', color: '#94a3b8' }}>1</td>
                <td style={{ padding: '5px 8px', fontWeight: 700, color: '#f8fafc' }}>Painel Principal Retangular</td>
                <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>
                  {fabricCut.cutWidthMm} × {fabricCut.cutLengthMm} mm
                </td>
                <td style={{ padding: '5px 8px', color: '#38bdf8' }}>
                  {fabricCut.finishedWidthMm} × {fabricCut.finishedLengthMm} mm
                </td>
                <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>Bainha dupla 40mm perimetral (+80mm)</td>
                <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                  1 un
                </td>
                <td style={{ padding: '5px 8px', color: '#34d399' }}>Tecido Acrílico Náutico</td>
              </tr>
              <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                <td style={{ padding: '5px 8px', color: '#94a3b8' }}>2</td>
                <td style={{ padding: '5px 8px', fontWeight: 700, color: '#f87171' }}>
                  Reforços Triangulares de Canto
                </td>
                <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>100 × 100 mm (45°)</td>
                <td style={{ padding: '5px 8px', color: '#38bdf8' }}>Triângulos 100 × 100 mm</td>
                <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>Reforço dos ilhoses Ø12mm</td>
                <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                  4 un
                </td>
                <td style={{ padding: '5px 8px', color: '#f87171' }}>PVC Náutico 650g/m²</td>
              </tr>
              {fabricCut.coverCut && <CoverCutRows coverCut={fabricCut.coverCut} />}
              <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                <td style={{ padding: '5px 8px', color: '#94a3b8' }}>3</td>
                <td style={{ padding: '5px 8px', fontWeight: 700, color: '#38bdf8' }}>Guia Keder Frontal Ø7mm</td>
                <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>
                  {fabricCut.finishedWidthMm} mm
                </td>
                <td style={{ padding: '5px 8px', color: '#38bdf8' }}>{fabricCut.finishedWidthMm} mm</td>
                <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>Inserção na bainha da barra frontal</td>
                <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                  1 un
                </td>
                <td style={{ padding: '5px 8px', color: '#38bdf8' }}>Fita Keder Ø7mm</td>
              </tr>
            </>
          )}
        </tbody>
      </table>
    </div>
  </div>
);
