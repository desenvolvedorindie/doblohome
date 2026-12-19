import React from 'react';
import { useSolar } from '../../context/SolarContext';

export const B2bPresetsModal: React.FC = () => {
  const {
    activeModal,
    closeModal,
    b2bPresets,
    activeB2bPreset,
    selectB2bPreset
  } = useSolar();

  if (activeModal !== 'b2b-presets') return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0,0,0,0.75)',
        backdropFilter: 'blur(4px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px'
      }}
      onClick={closeModal}
    >
      <div
        style={{
          backgroundColor: '#0f172a',
          border: '1px solid #38bdf8',
          borderRadius: '16px',
          width: '100%',
          maxWidth: '780px',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 20px 50px rgba(0,0,0,0.6)',
          overflow: 'hidden'
        }}
        onClick={e => e.stopPropagation()}
      >
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid #1e293b',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'linear-gradient(135deg, rgba(56,189,248,0.14) 0%, rgba(15,23,42,0.85) 100%)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '24px' }}>🚗⚡</span>
            <div>
              <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: '#f8fafc' }}>
                Modelos de Carregador DC-DC B2B
              </h2>
              <p style={{ margin: 0, fontSize: '12px', color: '#94a3b8' }}>
                Selecione um modelo predefinido (alternador → bateria de serviço)
              </p>
            </div>
          </div>
          <button
            onClick={closeModal}
            style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: '22px', cursor: 'pointer', lineHeight: 1, padding: '4px' }}
            title="Fechar modal"
          >
            ✕
          </button>
        </div>

        <div style={{ padding: '20px', overflowY: 'auto', flex: 1 }}>
          <div style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '16px' }}>
            Disponíveis: <strong style={{ color: '#38bdf8' }}>{b2bPresets.length} modelos</strong>
            {' • '}Ativo: <strong style={{ color: '#7dd3fc' }}>{activeB2bPreset?.name}</strong>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {b2bPresets.map(p => {
              const isActive = p.id === activeB2bPreset?.id;
              return (
                <div
                  key={p.id}
                  style={{
                    background: isActive ? 'rgba(56,189,248,0.1)' : 'rgba(15,23,42,0.6)',
                    border: `1px solid ${isActive ? '#38bdf8' : '#1e293b'}`,
                    borderRadius: '10px',
                    padding: '14px 16px',
                    display: 'flex',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    gap: '12px',
                    flexWrap: 'wrap'
                  }}
                >
                  <div style={{ flex: 1, minWidth: '240px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                      <span style={{ fontWeight: 700, color: '#f1f5f9', fontSize: '14px' }}>{p.name}</span>
                      {isActive && (
                        <span style={{ background: '#0284c7', color: '#fff', fontSize: '10px', fontWeight: 700, padding: '2px 7px', borderRadius: '20px' }}>
                          ✓ Ativo
                        </span>
                      )}
                      <span style={{ background: '#1e3a5f', color: '#7dd3fc', fontSize: '10px', padding: '2px 7px', borderRadius: '20px' }}>
                        Predefinido
                      </span>
                    </div>
                    <div style={{ fontSize: '11px', color: '#94a3b8' }}>{p.brand} · {p.model}</div>
                    <div style={{ fontSize: '11px', color: '#cbd5e1', marginTop: '6px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                      <span>⚡ {p.chargingAmps}A · {p.voltageIn}V→{p.voltageOut}V</span>
                      <span>📐 {p.dimensionsMm.width}×{p.dimensionsMm.height}×{p.dimensionsMm.depth} mm</span>
                      <span>⚖️ {p.weightKg} kg</span>
                    </div>
                    {p.description && (
                      <p style={{ margin: '8px 0 0', fontSize: '11px', color: '#94a3b8', lineHeight: 1.45 }}>{p.description}</p>
                    )}
                  </div>
                  <button
                    onClick={() => selectB2bPreset(p.id)}
                    style={{
                      background: isActive ? 'rgba(56,189,248,0.25)' : 'rgba(56,189,248,0.12)',
                      color: '#7dd3fc',
                      border: '1px solid #38bdf8',
                      padding: '6px 14px',
                      borderRadius: '6px',
                      fontSize: '12px',
                      cursor: 'pointer',
                      fontWeight: isActive ? 700 : 500
                    }}
                  >
                    {isActive ? '✓ Usando' : 'Usar'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
