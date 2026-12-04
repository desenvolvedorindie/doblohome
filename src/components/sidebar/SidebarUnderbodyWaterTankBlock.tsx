import React from 'react';
import { useSolar } from '../../context/SolarContext';
import {
  UNDERBODY_TANK_LIMITS,
  UNDERBODY_TANK_PRESETS,
  calculateUnderbodyWaterTankStats,
} from '../../utils/underbodyWaterTankUtils';
import { UnderbodyWaterTankMaterial } from '../../types';

export const SidebarUnderbodyWaterTankBlock: React.FC = () => {
  const {
    underbodyWaterTank,
    setUnderbodyWaterTank,
    setUnderbodyWaterTankEnabled,
    isUnderbodyWaterTankVisible,
    toggleUnderbodyWaterTankVisibility,
    focusOnUnderbodyWaterTank,
  } = useSolar();

  const stats = calculateUnderbodyWaterTankStats(underbodyWaterTank);

  return (
    <div className="panel-section">
      <div className="section-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span>🛢️ CAIXA D'ÁGUA DO STEP (SOB O ASSOALHO)</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
          {underbodyWaterTank.enabled && (
            <>
              <button
                type="button"
                className="btn-compact secondary"
                onClick={focusOnUnderbodyWaterTank}
                style={{ fontSize: '10px', padding: '2px 6px' }}
                title="Posicionar câmera por baixo para inspecionar o vão do step"
              >
                🎥 Focar
              </button>
              <button
                type="button"
                className={`btn-compact ${isUnderbodyWaterTankVisible ? 'secondary' : 'warning'}`}
                onClick={toggleUnderbodyWaterTankVisibility}
                style={{ fontSize: '10px', padding: '2px 6px' }}
                title={isUnderbodyWaterTankVisible ? 'Ocultar caixa do step no 3D' : 'Exibir caixa do step no 3D'}
              >
                {isUnderbodyWaterTankVisible ? '👁️ Ocultar' : '👁️ Exibir'}
              </button>
            </>
          )}
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '11px',
              fontWeight: 800,
              color: underbodyWaterTank.enabled ? '#38bdf8' : 'var(--text-muted)',
            }}
          >
            {underbodyWaterTank.enabled ? `${stats.usableLiters.toFixed(1)} L` : 'Desativada'}
          </span>
        </div>
      </div>

      {/* Checkbox principal */}
      <label
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '9px',
          padding: '9px 10px',
          borderRadius: '8px',
          cursor: 'pointer',
          background: underbodyWaterTank.enabled ? 'rgba(14, 165, 233, 0.14)' : 'rgba(15, 23, 42, 0.5)',
          border: `1px solid ${underbodyWaterTank.enabled ? 'rgba(56, 189, 248, 0.5)' : 'rgba(100, 116, 139, 0.3)'}`,
          marginBottom: underbodyWaterTank.enabled ? '10px' : '0',
          transition: 'all 0.2s ease',
        }}
      >
        <input
          type="checkbox"
          checked={underbodyWaterTank.enabled}
          onChange={(e) => setUnderbodyWaterTankEnabled(e.target.checked)}
          style={{
            width: '16px',
            height: '16px',
            accentColor: '#0ea5e9',
            cursor: 'pointer',
            flexShrink: 0,
          }}
        />
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          <span style={{ fontSize: '11.5px', fontWeight: 700, color: underbodyWaterTank.enabled ? '#f8fafc' : '#94a3b8' }}>
            Caixa d'Água no Espaço do Step ({stats.usableLiters.toFixed(0)}L · Sob o Assoalho)
          </span>
          <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
            Aproveita o vão livre do estepe na Doblò Adventure (eixo traseiro) • Mantém o CG baixo
          </span>
        </div>
      </label>

      {underbodyWaterTank.enabled && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {/* Presets rápidos */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', marginBottom: '6px' }}>
              <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Tamanho / Capacidade:</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px', fontWeight: 700, color: '#38bdf8' }}>
                {stats.widthMm} × {stats.lengthMm} × {stats.heightMm} mm
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '5px' }}>
              {UNDERBODY_TANK_PRESETS.map((preset) => {
                const isSelected =
                  stats.widthMm === preset.widthMm &&
                  stats.lengthMm === preset.lengthMm &&
                  stats.heightMm === preset.heightMm;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    className={`btn-compact ${isSelected ? 'active' : ''}`}
                    onClick={() =>
                      setUnderbodyWaterTank({
                        widthMm: preset.widthMm,
                        lengthMm: preset.lengthMm,
                        heightMm: preset.heightMm,
                      })
                    }
                    title={`${preset.description} (${preset.widthMm}×${preset.lengthMm}×${preset.heightMm}mm)`}
                    style={{ fontSize: '11px', padding: '5px 4px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1px' }}
                  >
                    <span style={{ fontWeight: 800 }}>{preset.label}</span>
                    <span style={{ fontSize: '9px', opacity: 0.78 }}>{preset.description}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sliders dimensionais */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10.5px', marginBottom: '3px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Largura (X):</span>
                <strong style={{ fontFamily: 'var(--font-mono)', color: '#f8fafc' }}>{stats.widthMm} mm</strong>
              </div>
              <input
                type="range"
                min={UNDERBODY_TANK_LIMITS.widthMinMm}
                max={UNDERBODY_TANK_LIMITS.widthMaxMm}
                step={10}
                value={stats.widthMm}
                onChange={(e) => setUnderbodyWaterTank({ widthMm: Number(e.target.value) })}
                style={{ width: '100%', accentColor: '#0ea5e9' }}
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10.5px', marginBottom: '3px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Comprim. (Z):</span>
                <strong style={{ fontFamily: 'var(--font-mono)', color: '#f8fafc' }}>{stats.lengthMm} mm</strong>
              </div>
              <input
                type="range"
                min={UNDERBODY_TANK_LIMITS.lengthMinMm}
                max={UNDERBODY_TANK_LIMITS.lengthMaxMm}
                step={10}
                value={stats.lengthMm}
                onChange={(e) => setUnderbodyWaterTank({ lengthMm: Number(e.target.value) })}
                style={{ width: '100%', accentColor: '#0ea5e9' }}
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10.5px', marginBottom: '3px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Altura (Y):</span>
                <strong style={{ fontFamily: 'var(--font-mono)', color: '#f8fafc' }}>{stats.heightMm} mm</strong>
              </div>
              <input
                type="range"
                min={UNDERBODY_TANK_LIMITS.heightMinMm}
                max={UNDERBODY_TANK_LIMITS.heightMaxMm}
                step={5}
                value={stats.heightMm}
                onChange={(e) => setUnderbodyWaterTank({ heightMm: Number(e.target.value) })}
                style={{ width: '100%', accentColor: '#0ea5e9' }}
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10.5px', marginBottom: '3px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Ajuste Z:</span>
                <strong style={{ fontFamily: 'var(--font-mono)', color: '#f8fafc' }}>
                  {stats.offsetZMm > 0 ? `+${stats.offsetZMm}` : stats.offsetZMm} mm
                </strong>
              </div>
              <input
                type="range"
                min={UNDERBODY_TANK_LIMITS.offsetZMinMm}
                max={UNDERBODY_TANK_LIMITS.offsetZMaxMm}
                step={10}
                value={stats.offsetZMm}
                onChange={(e) => setUnderbodyWaterTank({ offsetZMm: Number(e.target.value) })}
                style={{ width: '100%', accentColor: '#0ea5e9' }}
              />
            </div>
          </div>

          {/* Material & Lado do Bocal */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <div>
              <div style={{ fontSize: '10.5px', color: 'var(--text-muted)', marginBottom: '4px', fontWeight: 600 }}>
                Material:
              </div>
              <select
                value={stats.material}
                onChange={(e) => setUnderbodyWaterTank({ material: e.target.value as UnderbodyWaterTankMaterial })}
                style={{
                  width: '100%',
                  background: 'rgba(15, 23, 42, 0.85)',
                  color: '#f8fafc',
                  border: '1px solid rgba(100, 116, 139, 0.45)',
                  borderRadius: '6px',
                  padding: '4px 6px',
                  fontSize: '11px',
                }}
              >
                <option value="polyethylene">PEAD Rotomoldado</option>
                <option value="stainless">Aço Inox 304</option>
                <option value="aluminum">Alumínio Naval</option>
              </select>
            </div>

            <div>
              <div style={{ fontSize: '10.5px', color: 'var(--text-muted)', marginBottom: '4px', fontWeight: 600 }}>
                Bocal Abastec.:
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
                <button
                  type="button"
                  className={`btn-compact ${(underbodyWaterTank.fillSide || 'passenger') === 'passenger' ? 'active' : ''}`}
                  onClick={() => setUnderbodyWaterTank({ fillSide: 'passenger' })}
                  style={{ fontSize: '10.5px', padding: '4px' }}
                >
                  Passageiro
                </button>
                <button
                  type="button"
                  className={`btn-compact ${underbodyWaterTank.fillSide === 'driver' ? 'active' : ''}`}
                  onClick={() => setUnderbodyWaterTank({ fillSide: 'driver' })}
                  style={{ fontSize: '10.5px', padding: '4px' }}
                >
                  Motorista
                </button>
              </div>
            </div>
          </div>

          {/* Resumo técnico */}
          <div
            style={{
              background: 'rgba(14, 165, 233, 0.1)',
              border: '1px solid rgba(56, 189, 248, 0.35)',
              borderRadius: '8px',
              padding: '8px 10px',
              display: 'flex',
              flexDirection: 'column',
              gap: '5px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '10.5px', color: '#bae6fd', fontWeight: 700 }}>
                🛢️ Capacidade Útil (Vão do Step):
              </span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '13.5px', fontWeight: 800, color: '#38bdf8' }}>
                {stats.usableLiters.toFixed(1)} Litros
              </span>
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '4px',
                paddingTop: '5px',
                borderTop: '1px solid rgba(56, 189, 248, 0.2)',
                fontSize: '10px',
              }}
            >
              <div style={{ color: '#94a3b8' }}>
                Vazio (c/ cintas):{' '}
                <strong style={{ color: '#f8fafc', fontFamily: 'var(--font-mono)' }}>{stats.dryWeightKg} kg</strong>
              </div>
              <div style={{ color: '#94a3b8', textAlign: 'right' }}>
                Cheio total:{' '}
                <strong style={{ color: '#fbbf24', fontFamily: 'var(--font-mono)' }}>{stats.fullWeightKg} kg</strong>
              </div>
              <div style={{ color: '#94a3b8' }}>
                Vão livre do solo:{' '}
                <strong style={{ color: stats.groundClearanceMm >= 220 ? '#34d399' : '#fbbf24', fontFamily: 'var(--font-mono)' }}>
                  {stats.groundClearanceMm} mm
                </strong>
              </div>
              <div style={{ color: '#94a3b8', textAlign: 'right' }}>
                Posição:{' '}
                <strong style={{ color: '#34d399', fontFamily: 'var(--font-mono)' }}>CG baixo (chassi)</strong>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
