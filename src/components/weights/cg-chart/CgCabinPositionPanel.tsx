import React from 'react';
import { CabinCargoItem } from '../../../types';
import { resolveCabinCargoCoordsM } from '../../../utils/installedItemsWeightCalculator';
import { ActiveCgView } from './cgAxesChartTypes';

interface CgCabinPositionPanelProps {
  cabinCargoItems: CabinCargoItem[];
  activeView: ActiveCgView;
  effectiveSelectedId: string | null;
  activeSelectedCabinItem: CabinCargoItem | null;
  setSelectedCabinItemId: (id: string) => void;
  onUpdateCabinCargoItem: (id: string, updates: Partial<CabinCargoItem>) => void;
  onOpenCabinItemsModal?: () => void;
}

export const CgCabinPositionPanel: React.FC<CgCabinPositionPanelProps> = ({
  cabinCargoItems,
  activeView,
  effectiveSelectedId,
  activeSelectedCabinItem,
  setSelectedCabinItemId,
  onUpdateCabinCargoItem,
  onOpenCabinItemsModal,
}) => (
  <div
    style={{
      background: '#090f1d',
      border: '1px solid rgba(249, 115, 22, 0.32)',
      borderRadius: '8px',
      padding: '10px 12px',
      display: 'flex',
      flexDirection: 'column',
      gap: '8px',
    }}
  >
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11.5px', fontWeight: 700, color: '#fb923c' }}>
        <span>🚐</span>
        <span>Posicionamento dos Itens do Interior nos Eixos (X, Z, Y)</span>
        {cabinCargoItems.length > 0 && (activeView === 'side' || activeView === 'top') && (
          <span style={{ fontSize: '10px', fontWeight: 500, color: '#94a3b8' }}>
            • Dica: clique direto no gráfico acima ou ajuste os controles abaixo
          </span>
        )}
      </div>
      {onOpenCabinItemsModal && (
        <button
          type="button"
          className="btn-compact"
          onClick={onOpenCabinItemsModal}
          style={{
            fontSize: '10.5px',
            padding: '3px 9px',
            fontWeight: 700,
            background: 'rgba(249, 115, 22, 0.18)',
            borderColor: 'rgba(249, 115, 22, 0.45)',
            color: '#fed7aa',
            cursor: 'pointer',
          }}
        >
          🛵 Cadastrar / Editar Itens
        </button>
      )}
    </div>

    {cabinCargoItems.length === 0 ? (
      <div style={{ fontSize: '11px', color: '#94a3b8' }}>
        Nenhum item cadastrado no interior ainda. Clique em <strong>Cadastrar / Editar Itens</strong> para adicionar a Honda Pop 100 ou outras cargas e posicioná-las sobre os eixos.
      </div>
    ) : (
      <>
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {cabinCargoItems.map((it) => {
            const isSel = it.id === effectiveSelectedId;
            const isEnabled = it.enabled !== false;
            return (
              <div
                key={it.id}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '3px 9px',
                  borderRadius: '999px',
                  fontSize: '10.5px',
                  fontWeight: 700,
                  border: `1px solid ${isSel ? '#f97316' : '#334155'}`,
                  background: isSel ? 'rgba(249, 115, 22, 0.22)' : '#0f172a',
                  color: isSel ? '#ffedd5' : '#94a3b8',
                  opacity: isEnabled ? 1 : 0.55,
                }}
              >
                <button
                  type="button"
                  role="switch"
                  aria-checked={isEnabled}
                  onClick={() => onUpdateCabinCargoItem(it.id, { enabled: !isEnabled })}
                  title={isEnabled ? 'Desativar item do cálculo de peso e CG' : 'Ativar item no cálculo de peso e CG'}
                  style={{
                    width: '26px',
                    height: '14px',
                    borderRadius: '999px',
                    border: `1px solid ${isEnabled ? '#f97316' : '#475569'}`,
                    background: isEnabled ? '#f97316' : '#1e293b',
                    position: 'relative',
                    cursor: 'pointer',
                    padding: 0,
                    flexShrink: 0,
                  }}
                >
                  <span
                    style={{
                      position: 'absolute',
                      top: '1px',
                      left: isEnabled ? '13px' : '1px',
                      width: '10px',
                      height: '10px',
                      borderRadius: '50%',
                      background: '#ffffff',
                      transition: 'left 0.15s ease',
                    }}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCabinItemId(it.id)}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: 'inherit',
                    font: 'inherit',
                    padding: 0,
                    cursor: 'pointer',
                    textDecoration: isEnabled ? 'none' : 'line-through',
                  }}
                >
                  {it.name} ({+(it.weightKg * Math.max(1, it.quantity || 1)).toFixed(1)} kg)
                </button>
              </div>
            );
          })}
        </div>

        {activeSelectedCabinItem &&
          (() => {
            const c = resolveCabinCargoCoordsM(activeSelectedCabinItem);
            const xMm = Math.round(c.x * 1000);
            const zMm = Math.round(c.z * 1000);
            const yMm = Math.round(c.y * 1000);
            return (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '10px', alignItems: 'center' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10.5px', color: '#cbd5e1' }}>
                    <span>Eixo Z (Traseira ↔ Dianteira):</span>
                    <strong style={{ color: '#fb923c', fontFamily: 'var(--font-mono)' }}>{zMm >= 0 ? `+${zMm}` : zMm} mm</strong>
                  </div>
                  <input
                    type="range"
                    min={-1400}
                    max={350}
                    step={25}
                    value={zMm}
                    onChange={(e) => onUpdateCabinCargoItem(activeSelectedCabinItem.id, { posZMm: Number(e.target.value) })}
                    style={{ width: '100%', accentColor: '#f97316' }}
                  />
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10.5px', color: '#cbd5e1' }}>
                    <span>Eixo X (Motorista ↔ Passageiro):</span>
                    <strong style={{ color: '#a78bfa', fontFamily: 'var(--font-mono)' }}>
                      {xMm === 0 ? '0 mm' : `${xMm > 0 ? `+${xMm}` : xMm} mm`}
                    </strong>
                  </div>
                  <input
                    type="range"
                    min={-600}
                    max={600}
                    step={25}
                    value={xMm}
                    onChange={(e) => onUpdateCabinCargoItem(activeSelectedCabinItem.id, { posXMm: Number(e.target.value) })}
                    style={{ width: '100%', accentColor: '#a78bfa' }}
                  />
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10.5px', color: '#cbd5e1' }}>
                    <span>Eixo Y (Altura CG do solo):</span>
                    <strong style={{ color: '#38bdf8', fontFamily: 'var(--font-mono)' }}>{yMm} mm</strong>
                  </div>
                  <input
                    type="range"
                    min={520}
                    max={1450}
                    step={20}
                    value={yMm}
                    onChange={(e) => onUpdateCabinCargoItem(activeSelectedCabinItem.id, { posYMm: Number(e.target.value) })}
                    style={{ width: '100%', accentColor: '#38bdf8' }}
                  />
                </div>
              </div>
            );
          })()}
      </>
    )}
  </div>
);
