import React from 'react';
import type { AwningHardwareStats } from '../../utils/awningHardwareUtils';

interface AwningFittingsTableProps {
  fittings: AwningHardwareStats['fittings'];
  cardBg: string;
  cardBorder: string;
  rowBorder: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  cyanAccent: string;
  amberAccent: string;
  purpleAccent: string;
}

export const AwningFittingsTable: React.FC<AwningFittingsTableProps> = ({
  fittings,
  cardBg,
  cardBorder,
  rowBorder,
  textPrimary,
  textSecondary,
  textMuted,
  cyanAccent,
  amberAccent,
  purpleAccent
}) => (
  <div
    style={{
      background: cardBg,
      border: cardBorder,
      borderRadius: '8px',
      padding: '10px',
      display: 'flex',
      flexDirection: 'column',
      gap: '8px'
    }}
  >
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <strong style={{ fontSize: '11.5px', color: purpleAccent }}>
        🔩 Ferragens, Mancais, Suportes L e Parafusos (Lista Separada):
      </strong>
      <span style={{ fontSize: '10px', color: textMuted }}>
        {fittings.length} itens de fixação e articulação
      </span>
    </div>

    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10px', textAlign: 'left' }}>
        <thead>
          <tr style={{ borderBottom: cardBorder, color: textMuted }}>
            <th style={{ padding: '6px 8px' }}>Componente</th>
            <th style={{ padding: '6px 8px' }}>Especificação Técnica</th>
            <th style={{ padding: '6px 8px' }}>Material</th>
            <th style={{ padding: '6px 8px', textAlign: 'center' }}>Qtd</th>
            <th style={{ padding: '6px 8px' }}>Finalidade / Aplicação</th>
          </tr>
        </thead>
        <tbody>
          {fittings.map((f) => (
            <tr key={f.key} style={{ borderBottom: rowBorder }}>
              <td style={{ padding: '6px 8px', fontWeight: 700, color: textPrimary }}>{f.label}</td>
              <td style={{ padding: '6px 8px', color: textSecondary }}>{f.spec}</td>
              <td style={{ padding: '6px 8px', color: cyanAccent }}>{f.material}</td>
              <td style={{ padding: '6px 8px', textAlign: 'center', fontWeight: 800, color: amberAccent }}>
                {f.qty} {f.unit}
              </td>
              <td style={{ padding: '6px 8px', color: textMuted, fontSize: '9px' }}>{f.notes}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);
