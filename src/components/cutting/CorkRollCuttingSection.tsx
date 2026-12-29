import React from 'react';
import { CorkRollOptimizationResult } from '../../utils/corkUtils';

interface CorkRollCuttingSectionProps {
  rollLengthM: number;
  rollPlan: CorkRollOptimizationResult;
  selectedPieceId: string | null;
  onChangeRollLengthM: (m: number) => void;
  onSelectPieceId: (id: string | null) => void;
}

export const CorkRollCuttingSection: React.FC<CorkRollCuttingSectionProps> = ({
  rollLengthM,
  rollPlan,
  selectedPieceId,
  onChangeRollLengthM,
  onSelectPieceId,
}) => (
  <>
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '4px' }}>
      <span style={{ fontSize: '9.5px', color: '#94a3b8' }}>Capacidade do Rolo:</span>
      {[
        { m: 10, label: '10m (Padrão Comercial)' },
        { m: 5, label: '5m' },
        { m: 15, label: '15m' },
      ].map((opt) => (
        <button
          key={opt.m}
          type="button"
          className={`btn-compact ${rollLengthM === opt.m ? 'primary' : 'secondary'}`}
          style={{
            fontSize: '9.5px',
            padding: '2px 8px',
            fontWeight: rollLengthM === opt.m ? 800 : 500,
            background: rollLengthM === opt.m ? 'linear-gradient(135deg, #d97706, #b45309)' : undefined,
            borderColor: rollLengthM === opt.m ? '#f59e0b' : undefined,
          }}
          onClick={() => onChangeRollLengthM(opt.m)}
        >
          {opt.label}
        </button>
      ))}
    </div>

    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
        gap: '6px',
        background: 'rgba(2, 6, 23, 0.5)',
        padding: '8px 10px',
        borderRadius: '6px',
        fontSize: '10px',
      }}
    >
      <div>
        <span style={{ color: '#94a3b8', display: 'block', fontSize: '9px' }}>ROLOS NECESSÁRIOS</span>
        <strong style={{ color: '#f59e0b', fontSize: '13px' }}>
          {rollPlan.totalRolls}× Rolos de {rollLengthM}m
        </strong>
      </div>
      <div>
        <span style={{ color: '#94a3b8', display: 'block', fontSize: '9px' }}>METRAGEM COMPRADA</span>
        <strong style={{ color: '#cbd5e1', fontSize: '13px' }}>{rollPlan.totalRolledM} m</strong>
      </div>
      <div>
        <span style={{ color: '#94a3b8', display: 'block', fontSize: '9px' }}>METRAGEM UTILIZADA</span>
        <strong style={{ color: '#38bdf8', fontSize: '13px' }}>{rollPlan.totalLengthNeededM} m</strong>
      </div>
      <div>
        <span style={{ color: '#94a3b8', display: 'block', fontSize: '9px' }}>SOBRA TOTAL (RESIDUAL)</span>
        <strong style={{ color: '#34d399', fontSize: '13px' }}>
          {rollPlan.totalLeftoverM} m ({(100 - rollPlan.overallEfficiencyPct).toFixed(1)}%)
        </strong>
      </div>
      <div>
        <span style={{ color: '#94a3b8', display: 'block', fontSize: '9px' }}>APROVEITAMENTO MÉDIO</span>
        <strong style={{ color: '#fbbf24', fontSize: '13px' }}>{rollPlan.overallEfficiencyPct}%</strong>
      </div>
    </div>

    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '4px' }}>
      {rollPlan.rolls.map((roll) => {
        let accumulatedMm = 0;
        return (
          <div
            key={`cork-roll-${roll.rollIndex}`}
            style={{
              background: 'rgba(15, 23, 42, 0.75)',
              border: '1px solid rgba(148, 163, 184, 0.2)',
              borderRadius: '6px',
              padding: '8px 10px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10.5px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <strong style={{ color: '#fbbf24' }}>
                  Rolo #{roll.rollIndex} ({rollLengthM}.0 m)
                </strong>
                <span style={{ color: '#94a3b8', fontSize: '9.5px' }}>
                  • {roll.cutsCount} cortes • {(roll.usedMm / 1000).toFixed(2)} m úteis
                </span>
              </div>
              <div style={{ display: 'flex', gap: '8px', fontSize: '9.5px' }}>
                <span style={{ color: '#34d399', fontWeight: 700 }}>
                  Aproveitamento: {roll.efficiencyPct}%
                </span>
                <span style={{ color: roll.wasteMm > 0 ? '#94a3b8' : '#34d399' }}>
                  Sobra: {(roll.wasteMm / 1000).toFixed(2)} m ({roll.wasteMm} mm)
                </span>
              </div>
            </div>

            <div
              style={{
                height: '26px',
                width: '100%',
                background: '#090d16',
                borderRadius: '4px',
                border: '1px solid rgba(217, 119, 6, 0.35)',
                display: 'flex',
                overflow: 'hidden',
                position: 'relative',
              }}
              title={`Rolo #${roll.rollIndex}: ${(roll.usedMm / 1000).toFixed(2)}m utilizados de ${rollLengthM}m`}
            >
              {roll.segments.map((seg, sIdx) => {
                const isSelected = selectedPieceId === seg.pieceId;
                return (
                  <div
                    key={seg.pieceId || sIdx}
                    onClick={() => onSelectPieceId(isSelected ? null : seg.pieceId)}
                    style={{
                      width: `${seg.pct}%`,
                      height: '100%',
                      background: isSelected ? '#38bdf8' : seg.color,
                      borderRight: '1.5px solid #0f172a',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '8.5px',
                      fontWeight: 800,
                      color: '#090d16',
                      cursor: 'pointer',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      padding: '0 2px',
                      transition: 'all 0.15s ease',
                    }}
                    title={`${seg.label}\nComprimento: ${seg.lengthMm} mm (${(seg.lengthMm / 1000).toFixed(3)} m)\nLargura: ${seg.widthMm} mm\nFinalidade: ${seg.purpose}`}
                  >
                    {seg.pct >= 6 ? `${seg.lengthMm}mm` : seg.pct >= 3 ? '•' : ''}
                  </div>
                );
              })}

              {roll.wasteMm > 0 && (
                <div
                  style={{
                    width: `${+((roll.wasteMm / roll.rollLengthMm) * 100).toFixed(2)}%`,
                    height: '100%',
                    background:
                      'repeating-linear-gradient(45deg, rgba(30, 41, 59, 0.7), rgba(30, 41, 59, 0.7) 6px, rgba(51, 65, 85, 0.7) 6px, rgba(51, 65, 85, 0.7) 12px)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '8.5px',
                    color: '#94a3b8',
                    padding: '0 4px',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                  }}
                  title={`Sobra de ponta do rolo: ${roll.wasteMm} mm (${(roll.wasteMm / 1000).toFixed(2)} m)`}
                >
                  {roll.wasteMm >= 500 ? `Sobra ${roll.wasteMm}mm` : ''}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '2px' }}>
              {roll.segments.map((seg, sIdx) => {
                const startMm = accumulatedMm;
                accumulatedMm += seg.lengthMm;
                const endMm = accumulatedMm;
                const isSelected = selectedPieceId === seg.pieceId;
                return (
                  <span
                    key={`badge-${seg.pieceId || sIdx}`}
                    onClick={() => onSelectPieceId(isSelected ? null : seg.pieceId)}
                    style={{
                      fontSize: '8.5px',
                      padding: '2px 5px',
                      borderRadius: '3px',
                      background: isSelected ? 'rgba(56, 189, 248, 0.25)' : 'rgba(15, 23, 42, 0.9)',
                      border: isSelected ? '1px solid #38bdf8' : '1px solid rgba(148, 163, 184, 0.25)',
                      color: isSelected ? '#38bdf8' : '#cbd5e1',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '3px',
                    }}
                    title={`${seg.label}\nCorte: ${startMm}mm até ${endMm}mm`}
                  >
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: seg.color }} />
                    <strong>#{sIdx + 1}:</strong> {seg.lengthMm}mm
                    <span style={{ color: '#64748b', fontSize: '8px' }}>({startMm}→{endMm}mm)</span>
                  </span>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>

    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        flexWrap: 'wrap',
        fontSize: '9px',
        color: '#94a3b8',
        paddingTop: '4px',
        borderTop: '1px solid rgba(148, 163, 184, 0.15)',
      }}
    >
      <span style={{ fontWeight: 700, color: '#f8fafc' }}>Legenda de Cortes:</span>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
        <span style={{ width: '8px', height: '8px', borderRadius: '2px', background: '#f59e0b' }} />
        Assentamento da Moldura
      </span>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
        <span style={{ width: '8px', height: '8px', borderRadius: '2px', background: '#38bdf8' }} />
        Juntas Entre Placas
      </span>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
        <span style={{ width: '8px', height: '8px', borderRadius: '2px', background: '#34d399' }} />
        Perímetro Placa-Estrutura
      </span>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
        <span
          style={{
            width: '8px',
            height: '8px',
            borderRadius: '2px',
            background:
              'repeating-linear-gradient(45deg, #1e293b, #1e293b 3px, #475569 3px, #475569 6px)',
          }}
        />
        Sobra do Rolo
      </span>
    </div>
  </>
);
