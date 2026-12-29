import React from 'react';
import { CorkSheetOptimizationResult } from '../../utils/corkUtils';

interface CorkSheetCuttingSectionProps {
  sheetLengthMm: number;
  sheetWidthMm: number;
  sheetPlan: CorkSheetOptimizationResult;
  selectedPieceId: string | null;
  onChangeLength: (v: number) => void;
  onChangeWidth: (v: number) => void;
  onSelectPieceId: (id: string | null) => void;
}

export const CorkSheetCuttingSection: React.FC<CorkSheetCuttingSectionProps> = ({
  sheetLengthMm,
  sheetWidthMm,
  sheetPlan,
  selectedPieceId,
  onChangeLength,
  onChangeWidth,
  onSelectPieceId,
}) => (
  <>
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '8px',
        background: 'rgba(2, 6, 23, 0.45)',
        padding: '7px 10px',
        borderRadius: '6px',
        border: '1px solid rgba(217, 119, 6, 0.25)',
        fontSize: '10px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
        <span style={{ color: '#94a3b8', fontWeight: 700 }}>Tamanho da Folha (mm):</span>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#cbd5e1' }}>
          Comp.
          <input
            type="number"
            min={200}
            max={3000}
            step={50}
            value={sheetLengthMm}
            onChange={(e) => onChangeLength(Math.max(200, Math.min(3000, Number(e.target.value) || 1000)))}
            style={{
              width: '68px',
              padding: '2px 6px',
              borderRadius: '4px',
              border: '1px solid rgba(245, 158, 11, 0.45)',
              background: 'rgba(15, 23, 42, 0.9)',
              color: '#fbbf24',
              fontWeight: 700,
              fontSize: '10.5px',
            }}
          />
        </label>
        <span style={{ color: '#64748b' }}>×</span>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#cbd5e1' }}>
          Larg.
          <input
            type="number"
            min={100}
            max={2000}
            step={50}
            value={sheetWidthMm}
            onChange={(e) => onChangeWidth(Math.max(100, Math.min(2000, Number(e.target.value) || 500)))}
            style={{
              width: '64px',
              padding: '2px 6px',
              borderRadius: '4px',
              border: '1px solid rgba(245, 158, 11, 0.45)',
              background: 'rgba(15, 23, 42, 0.9)',
              color: '#fbbf24',
              fontWeight: 700,
              fontSize: '10.5px',
            }}
          />
        </label>
        <span style={{ color: '#64748b' }}>mm</span>
        <button
          type="button"
          className="btn-compact secondary"
          title="Girar a orientação da folha em 90° (inverter comprimento × largura)"
          style={{ fontSize: '9.5px', padding: '2px 8px', fontWeight: 700, marginLeft: '2px' }}
          onClick={() => {
            onChangeLength(sheetWidthMm);
            onChangeWidth(sheetLengthMm);
          }}
        >
          🔄 Girar 90°
        </button>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '9.5px', color: '#94a3b8' }}>Padrões:</span>
        {[
          { l: 900, w: 600, label: '90×60 cm' },
          { l: 1000, w: 500, label: '100×50 cm' },
          { l: 1200, w: 900, label: '120×90 cm' },
        ].map((preset) => {
          const isAct = sheetLengthMm === preset.l && sheetWidthMm === preset.w;
          return (
            <button
              key={preset.label}
              type="button"
              className={`btn-compact ${isAct ? 'primary' : 'secondary'}`}
              style={{
                fontSize: '9.5px',
                padding: '2px 7px',
                fontWeight: isAct ? 800 : 500,
                background: isAct ? 'linear-gradient(135deg, #d97706, #b45309)' : undefined,
                borderColor: isAct ? '#f59e0b' : undefined,
              }}
              onClick={() => {
                onChangeLength(preset.l);
                onChangeWidth(preset.w);
              }}
            >
              {preset.label}
            </button>
          );
        })}
      </div>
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
        <span style={{ color: '#94a3b8', display: 'block', fontSize: '9px' }}>FOLHAS NECESSÁRIAS</span>
        <strong style={{ color: '#f59e0b', fontSize: '13px' }}>
          {sheetPlan.totalSheets}× Folha {sheetPlan.sheetLengthMm}×{sheetPlan.sheetWidthMm}mm
        </strong>
      </div>
      <div>
        <span style={{ color: '#94a3b8', display: 'block', fontSize: '9px' }}>ÁREA COMPRADA</span>
        <strong style={{ color: '#cbd5e1', fontSize: '13px' }}>{sheetPlan.totalSheetAreaM2} m²</strong>
      </div>
      <div>
        <span style={{ color: '#94a3b8', display: 'block', fontSize: '9px' }}>ÁREA UTILIZADA</span>
        <strong style={{ color: '#38bdf8', fontSize: '13px' }}>{sheetPlan.totalAreaNeededM2} m²</strong>
      </div>
      <div>
        <span style={{ color: '#94a3b8', display: 'block', fontSize: '9px' }}>SOBRA DE FOLHA</span>
        <strong style={{ color: '#34d399', fontSize: '13px' }}>
          {sheetPlan.totalWasteAreaM2} m² ({(100 - sheetPlan.overallEfficiencyPct).toFixed(1)}%)
        </strong>
      </div>
      <div>
        <span style={{ color: '#94a3b8', display: 'block', fontSize: '9px' }}>APROVEITAMENTO</span>
        <strong style={{ color: '#fbbf24', fontSize: '13px' }}>{sheetPlan.overallEfficiencyPct}%</strong>
      </div>
    </div>

    {sheetPlan.splicedPiecesCount > 0 && (
      <div
        style={{
          fontSize: '9.5px',
          color: '#fde68a',
          background: 'rgba(245, 158, 11, 0.12)',
          border: '1px solid rgba(245, 158, 11, 0.35)',
          borderRadius: '6px',
          padding: '5px 8px',
        }}
      >
        ℹ️ {sheetPlan.splicedPiecesCount}{' '}
        {sheetPlan.splicedPiecesCount === 1 ? 'filete excede' : 'filetes excedem'} o comprimento da folha ({sheetPlan.sheetLengthMm} mm) e{' '}
        {sheetPlan.splicedPiecesCount === 1 ? 'foi dividido' : 'foram divididos'} automaticamente em trechos para emenda de topo.
      </div>
    )}

    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))',
        gap: '12px',
        marginTop: '4px',
      }}
    >
      {sheetPlan.sheets.map((sh) => (
        <div
          key={`cork-sheet-${sh.sheetIndex}`}
          style={{
            background: 'rgba(15, 23, 42, 0.75)',
            border: '1px solid rgba(148, 163, 184, 0.2)',
            borderRadius: '6px',
            padding: '10px 12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px' }}>
            <strong style={{ color: '#f8fafc' }}>
              Folha #{sh.sheetIndex} ({sh.sheetLengthMm} × {sh.sheetWidthMm} mm)
            </strong>
            <div style={{ display: 'flex', gap: '10px', color: '#94a3b8', fontFamily: 'var(--font-mono)' }}>
              <span>{sh.cutsCount} cortes</span>
              <span>
                Uso: <strong style={{ color: '#38bdf8' }}>{sh.usedAreaM2.toFixed(3)} m²</strong>
              </span>
              <span style={{ color: '#fbbf24', fontWeight: 700 }}>({sh.efficiencyPct}%)</span>
            </div>
          </div>

          <svg
            viewBox={`0 0 ${sh.sheetLengthMm} ${sh.sheetWidthMm}`}
            style={{
              width: '100%',
              height: 'auto',
              maxHeight: '540px',
              display: 'block',
            }}
          >
            <rect
              x={0}
              y={0}
              width={sh.sheetLengthMm}
              height={sh.sheetWidthMm}
              fill="#1c1208"
              stroke="#d97706"
              strokeWidth={3}
            />
            {sh.pieces.map((p) => {
              const isSel = selectedPieceId === p.pieceId;
              const fontSize = Math.max(10, Math.min(18, p.widthMm * 0.55));
              return (
                <g
                  key={p.pieceId}
                  style={{ cursor: 'pointer' }}
                  onClick={() => onSelectPieceId(isSel ? null : p.pieceId)}
                >
                  <rect
                    x={p.xMm}
                    y={p.yMm}
                    width={p.lengthMm}
                    height={p.widthMm}
                    fill={p.color}
                    fillOpacity={isSel ? 0.95 : 0.78}
                    stroke={isSel ? '#ffffff' : '#0f172a'}
                    strokeWidth={isSel ? 3 : 1.5}
                  />
                  {p.lengthMm >= 110 && p.widthMm >= 14 && (
                    <text
                      x={p.xMm + p.lengthMm / 2}
                      y={p.yMm + p.widthMm / 2 + fontSize * 0.35}
                      textAnchor="middle"
                      fill="#0f172a"
                      fontSize={fontSize}
                      fontWeight={800}
                    >
                      {p.lengthMm}×{p.widthMm}
                      {p.partNote ? ` (${p.partNote})` : ''}
                    </text>
                  )}
                  <title>
                    {p.label} — {p.lengthMm}×{p.widthMm}×{p.thicknessMm}mm
                    {p.partNote ? ` (${p.partNote})` : ''}
                  </title>
                </g>
              );
            })}
          </svg>
        </div>
      ))}
    </div>
  </>
);
