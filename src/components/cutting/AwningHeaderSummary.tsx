import React from 'react';
import type { AwningHardwareStats } from '../../utils/awningHardwareUtils';

interface AwningHeaderSummaryProps {
  stats: AwningHardwareStats;
  cardAltBg: string;
  cardBorder: string;
  textPrimary: string;
  textMuted: string;
  cyanAccent: string;
  amberAccent: string;
  purpleAccent: string;
  greenAccent: string;
  onCopyPlan: () => void;
  onOpen3D?: () => void;
}

export const AwningHeaderSummary: React.FC<AwningHeaderSummaryProps> = ({
  stats,
  cardAltBg,
  cardBorder,
  textPrimary,
  textMuted,
  cyanAccent,
  amberAccent,
  purpleAccent,
  greenAccent,
  onCopyPlan,
  onOpen3D
}) => (
  <div
    style={{
      padding: '10px 12px',
      background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.15), rgba(217, 119, 6, 0.22))',
      borderRadius: '8px',
      border: '1px solid rgba(245, 158, 11, 0.4)',
      display: 'flex',
      flexDirection: 'column',
      gap: '8px'
    }}
  >
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span style={{ fontSize: '22px' }}>⛺</span>
        <div>
          <strong style={{ fontSize: '12px', color: '#fbbf24' }}>
            PLANO DE CORTE DA FERRAGEM — {stats.typeLabel.toUpperCase()}
          </strong>
          <div style={{ fontSize: '10px', color: '#cbd5e1' }}>
            Configuração da Doblò • {stats.sideLabel} • Comprimento: {stats.lengthMm} mm • Extensão: {stats.extensionMm} mm
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
        <button
          className="btn-compact"
          onClick={onCopyPlan}
          style={{ fontSize: '9.5px', padding: '3px 8px', fontWeight: 700 }}
          title="Copiar relatório e lista de corte da ferragem do toldo"
        >
          📋 Copiar Plano
        </button>
        {onOpen3D && (
          <button
            className="btn-compact primary"
            onClick={onOpen3D}
            style={{
              fontSize: '9.5px',
              padding: '3px 8px',
              fontWeight: 800,
              background: 'rgba(245, 158, 11, 0.25)',
              borderColor: '#f59e0b',
              color: '#fbbf24'
            }}
            title="Ver os perfis de alumínio do toldo alinhados na bancada 3D no solo"
          >
            📏 Ver no 3D
          </button>
        )}
      </div>
    </div>

    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))',
        gap: '6px',
        marginTop: '2px'
      }}
    >
      <div style={{ background: cardAltBg, border: cardBorder, padding: '5px 8px', borderRadius: '5px', fontSize: '10px' }}>
        <span style={{ color: textMuted }}>Perfis Cortados:</span>{' '}
        <strong style={{ color: textPrimary }}>{stats.totalProfilePieces} peças</strong>
      </div>
      <div style={{ background: cardAltBg, border: cardBorder, padding: '5px 8px', borderRadius: '5px', fontSize: '10px' }}>
        <span style={{ color: textMuted }}>Metragem Linear:</span>{' '}
        <strong style={{ color: cyanAccent }}>{stats.totalLinearMeters} m</strong>
      </div>
      <div style={{ background: cardAltBg, border: cardBorder, padding: '5px 8px', borderRadius: '5px', fontSize: '10px' }}>
        <span style={{ color: textMuted }}>Peso Perfis Alum.:</span>{' '}
        <strong style={{ color: amberAccent }}>{stats.profilesWeightKg} kg</strong>
      </div>
      <div style={{ background: cardAltBg, border: cardBorder, padding: '5px 8px', borderRadius: '5px', fontSize: '10px' }}>
        <span style={{ color: textMuted }}>Ferragens & Mancais:</span>{' '}
        <strong style={{ color: purpleAccent }}>{stats.fittingsWeightKg} kg</strong>
      </div>
      <div style={{ background: cardAltBg, border: cardBorder, padding: '5px 8px', borderRadius: '5px', fontSize: '10px' }}>
        <span style={{ color: textMuted }}>Peso Total Toldo:</span>{' '}
        <strong style={{ color: greenAccent }}>{stats.totalAwningWeightKg} kg</strong>
      </div>
    </div>
  </div>
);
