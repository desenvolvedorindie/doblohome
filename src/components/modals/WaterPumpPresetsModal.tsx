import React from 'react';
import { useSolar } from '../../context/SolarContext';

export const WaterPumpPresetsModal: React.FC = () => {
  const {
    activeModal,
    closeModal,
    waterPumpPresets,
    activeWaterPumpPresetId,
    selectWaterPumpPreset
  } = useSolar();

  if (activeModal !== 'water-pump-presets') return null;

  return (
    <div className="modal-overlay open" onClick={closeModal}>
      <div
        className="modal-window glass-panel"
        style={{ maxWidth: '820px', maxHeight: '90vh', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <div className="modal-title">⚙️ Modelos de Bombas d&apos;Água (Presets)</div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
              Selecione um modelo predefinido para atualizar dimensões 3D, peso e Elétrica 2D
            </div>
          </div>
          <button className="modal-close-btn" onClick={closeModal}>
            &times;
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '10px' }}>
          {waterPumpPresets.map((p) => {
            const isActive = p.id === activeWaterPumpPresetId;
            return (
              <div
                key={p.id}
                onClick={() => selectWaterPumpPreset(p.id)}
                style={{
                  cursor: 'pointer',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  background: isActive ? 'rgba(234, 88, 12, 0.16)' : 'rgba(15, 23, 42, 0.65)',
                  border: isActive ? '1.5px solid #fb923c' : '1px solid rgba(148, 163, 184, 0.25)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px'
                }}
              >
                <div>
                  <div style={{ fontSize: '12px', fontWeight: 800, color: isActive ? '#fdba74' : '#f8fafc' }}>
                    {isActive ? '✓ ' : ''}
                    {p.name}
                  </div>
                  <div style={{ fontSize: '10px', color: '#94a3b8' }}>
                    {p.brand} · {p.model}
                  </div>
                </div>

                <div style={{ fontSize: '10px', color: '#cbd5e1', fontFamily: 'var(--font-mono)', lineHeight: 1.45 }}>
                  <div>💧 {p.flowLpm} L/min · {p.pressurePsi} PSI</div>
                  <div>⚡ {p.voltage}V · {p.watts}W · {p.nominalAmps}A (máx {p.maxAmps}A)</div>
                  <div>📐 {p.dimensionsMm.width}×{p.dimensionsMm.height}×{p.dimensionsMm.depth} mm · {p.weightKg} kg</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
