import React from 'react';
import { useSolar } from '../../context/SolarContext';

export const SidebarCargoBoxSection: React.FC = () => {
  const {
    cargoBox,
    setCargoBoxEnabled,
    setCargoBoxDimensions,
    setCargoBoxVerticalLift,
    setCargoBoxTelescopic,
    setCargoBoxHingeSide,
    openModal,
    cargoBoxPresets,
    activeCargoBoxPreset,
    selectCargoBoxPreset,
    isCargoBoxVisible,
    toggleCargoBoxVisibility,
  } = useSolar();

  const cargoItems = cargoBox.items || [];
  const totalItemsWeight = cargoItems.reduce((sum, it) => sum + (it.weightKg * (it.quantity || 1)), 0);
  const maxLoadKg = activeCargoBoxPreset?.maxLoadKg ?? 50;
  const isOverloaded = totalItemsWeight > maxLoadKg;

  return (
      <div className="panel-section">
        <div className="section-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px' }}>
          <span>🧰 BAÚ DE TETO / BAGAGEIRO</span>
          <div style={{ display: 'flex', gap: '4px' }}>
            <button
              className="btn-compact"
              onClick={() => openModal('cargo-items')}
              style={{ fontSize: '10px', padding: '3px 7px', color: '#38bdf8', borderColor: 'rgba(56, 189, 248, 0.45)' }}
              title="Cadastrar e gerenciar peso dos itens guardados no baú de teto"
            >
              🎒 Itens ({cargoItems.length})
            </button>
            <button
              className="btn-compact"
              onClick={() => openModal('cargo-presets')}
              style={{ fontSize: '10px', padding: '3px 7px', color: '#fbbf24', borderColor: 'rgba(245, 158, 11, 0.45)' }}
              title="Gerenciar e cadastrar presets de baú de teto"
            >
              📦 Presets
            </button>
            {cargoBox.enabled && (
              <button
                className={`btn-compact ${isCargoBoxVisible ? 'secondary' : 'warning'}`}
                onClick={toggleCargoBoxVisibility}
                style={{ fontSize: '10px', padding: '3px 7px' }}
                title={isCargoBoxVisible ? "Ocultar baú 3D (para inspecionar teto/rack)" : "Exibir baú 3D"}
              >
                {isCargoBoxVisible ? '👁️ Ocultar' : '👁️ Exibir'}
              </button>
            )}
            <button
              className={`btn-compact ${cargoBox.enabled ? 'primary active' : ''}`}
              onClick={() => setCargoBoxEnabled(!cargoBox.enabled)}
              style={{ fontSize: '10px', padding: '3px 7px' }}
            >
              {cargoBox.enabled ? '✅ Ativado' : '❌ Desativado'}
            </button>
          </div>
        </div>

        {cargoBox.enabled && (
          <>
            {/* Seletor Rápido de Presets de Baú */}
            <div style={{ marginBottom: '6px' }}>
              <select
                value={activeCargoBoxPreset.id}
                onChange={(e) => selectCargoBoxPreset(e.target.value)}
                className="panel-preset-select"
              >
                {cargoBoxPresets.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.length}×{b.width}×{b.height}mm)
                  </option>
                ))}
              </select>
            </div>

            {/* Ficha Técnica Rápida */}
            <div className="panel-spec-badge" style={{ borderColor: 'rgba(245, 158, 11, 0.4)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ color: '#fbbf24' }}>{activeCargoBoxPreset.name}</strong>
                <span style={{ color: '#10b981', fontWeight: 800, fontSize: '11px' }}>
                  {activeCargoBoxPreset.weightKg} kg / {activeCargoBoxPreset.maxLoadKg} kg útil
                </span>
              </div>
              <div className="panel-spec-grid">
                <span>📐 Medidas: {cargoBox.length} × {cargoBox.width} × {cargoBox.height} mm</span>
                <span>🛡️ {activeCargoBoxPreset.volumeLiters} Litros</span>
                <span>⛓️ Dobradiças e torres inox</span>
                <span>💨 Amortecedores a gás (65°)</span>
              </div>
            </div>

            {/* Carga & Itens Cadastrados no Baú */}
            <div
              style={{
                marginTop: '8px',
                padding: '8px 10px',
                background: isOverloaded ? 'rgba(239, 68, 68, 0.15)' : 'rgba(15, 23, 42, 0.7)',
                border: `1px solid ${isOverloaded ? 'rgba(239, 68, 68, 0.45)' : 'rgba(56, 189, 248, 0.3)'}`,
                borderRadius: '8px',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '11px', fontWeight: 800, color: isOverloaded ? '#f87171' : '#38bdf8', display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <span>🎒</span>
                  <span>Carga Cadastrada no Baú:</span>
                </span>
                <span style={{ fontSize: '11px', fontWeight: 900, color: isOverloaded ? '#f87171' : '#f8fafc', fontFamily: 'var(--font-mono)' }}>
                  {totalItemsWeight.toFixed(1)} kg <small style={{ color: '#94a3b8', fontSize: '9.5px' }}>/ {maxLoadKg} kg</small>
                </span>
              </div>

              {/* Barra de Carga */}
              <div style={{ width: '100%', height: '6px', background: 'rgba(30, 41, 59, 0.8)', borderRadius: '3px', overflow: 'hidden' }}>
                <div
                  style={{
                    height: '100%',
                    width: `${Math.min(100, (totalItemsWeight / (maxLoadKg || 50)) * 100)}%`,
                    background: isOverloaded ? '#ef4444' : totalItemsWeight / (maxLoadKg || 50) > 0.8 ? '#f59e0b' : '#10b981',
                    borderRadius: '3px',
                    transition: 'width 0.3s ease'
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '10px', color: '#94a3b8' }}>
                  {cargoItems.length} {cargoItems.length === 1 ? 'item cadastrado' : 'itens cadastrados'}
                </span>
                <button
                  type="button"
                  className="btn-compact primary"
                  onClick={() => openModal('cargo-items')}
                  style={{ fontSize: '10px', padding: '3px 8px', fontWeight: 700 }}
                >
                  🎒 Gerenciar Itens &rarr;
                </button>
              </div>
            </div>

            {/* Lado da Articulação / Dobradiça */}
            <div className="config-group" style={{ marginTop: '8px' }}>
              <div className="config-group-header">
                <span>LADO DA DOBRADIÇA (BASCULAMENTO):</span>
              </div>
              <div className="config-btn-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
                <button
                  className={`cfg-btn ${cargoBox.hingeSide === 'driver' ? 'active' : ''}`}
                  onClick={() => setCargoBoxHingeSide('driver')}
                >
                  <span>🚗 Motorista</span>
                  <small>Abre para Calçada (Recomendado)</small>
                </button>
                <button
                  className={`cfg-btn ${cargoBox.hingeSide === 'passenger' ? 'active' : ''}`}
                  onClick={() => setCargoBoxHingeSide('passenger')}
                >
                  <span>🚶 Passageiro</span>
                  <small>Abre para Rua</small>
                </button>
              </div>
            </div>

            {/* Dimensões Paramétricas do Baú */}
            <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-muted)' }}>
                  <span>Comprimento:</span>
                  <strong style={{ color: 'var(--primary)' }}>{cargoBox.length} mm</strong>
                </div>
                <input
                  type="range"
                  className="custom-slider"
                  min="1200"
                  max="2000"
                  step="50"
                  value={cargoBox.length}
                  onChange={(e) => setCargoBoxDimensions(parseFloat(e.target.value), cargoBox.width, cargoBox.height)}
                />
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-muted)' }}>
                  <span>Largura:</span>
                  <strong style={{ color: 'var(--primary)' }}>{cargoBox.width} mm</strong>
                </div>
                <input
                  type="range"
                  className="custom-slider"
                  min="800"
                  max="1200"
                  step="25"
                  value={cargoBox.width}
                  onChange={(e) => setCargoBoxDimensions(cargoBox.length, parseFloat(e.target.value), cargoBox.height)}
                />
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-muted)' }}>
                  <span>Altura do Baú:</span>
                  <strong style={{ color: 'var(--primary)' }}>{cargoBox.height} mm</strong>
                </div>
                <input
                  type="range"
                  className="custom-slider"
                  min="200"
                  max="600"
                  step="10"
                  value={cargoBox.height}
                  onChange={(e) => setCargoBoxDimensions(cargoBox.length, cargoBox.width, parseFloat(e.target.value))}
                />
              </div>

              {/* Checkbox Torres Telescópicas vs Fixas */}
              <div
                className="sub-item-card"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '6px 8px',
                  borderRadius: '6px',
                  marginBottom: '8px',
                }}
              >
                <label style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  cursor: 'pointer',
                  fontSize: '11px',
                  fontWeight: 600,
                  color: 'inherit',
                  userSelect: 'none'
                }}>
                  <input
                    type="checkbox"
                    checked={cargoBox.isTelescopic !== false}
                    onChange={(e) => setCargoBoxTelescopic(e.target.checked)}
                    style={{ accentColor: '#38bdf8', width: '15px', height: '15px', cursor: 'pointer' }}
                  />
                  <span>Torres Telescópicas (Subir/Descer)</span>
                </label>
                <span style={{
                  fontSize: '9.5px',
                  padding: '2px 6px',
                  borderRadius: '4px',
                  background: cargoBox.isTelescopic !== false ? 'rgba(56, 189, 248, 0.15)' : 'rgba(148, 163, 184, 0.12)',
                  color: cargoBox.isTelescopic !== false ? '#38bdf8' : '#94a3b8',
                  fontWeight: 700
                }}>
                  {cargoBox.isTelescopic !== false ? '↕ Telescópica' : '🔒 Fixa (Mín. Altura)'}
                </span>
              </div>

              {cargoBox.isTelescopic !== false ? (
                (() => {
                  const maxLiftMm = Math.max(60, Math.floor(((cargoBox.height || 330) - 100) / 10) * 10);
                  const curLiftMm = Math.min(maxLiftMm, cargoBox.verticalLiftMm || 0);
                  return (
                    <div
                      style={{
                        background: 'rgba(14, 165, 233, 0.08)',
                        border: '1px solid rgba(56, 189, 248, 0.3)',
                        borderRadius: '6px',
                        padding: '8px'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#38bdf8', fontWeight: 700 }}>
                        <span>↕ Abertura Vertical (Torres Telescópicas):</span>
                        <strong>+{curLiftMm} / {maxLiftMm} mm</strong>
                      </div>
                      <div style={{ fontSize: '9.5px', color: 'var(--text-muted)', marginBottom: '4px' }}>
                        Curso real da barra 30×30 ({cargoBox.height + 20}mm c/ 90mm engaste mín. na base 40×40) • Vão livre: {cargoBox.height + curLiftMm + 8} mm
                      </div>
                      <input
                        type="range"
                        className="custom-slider"
                        min="0"
                        max={maxLiftMm}
                        step="10"
                        value={curLiftMm}
                        onChange={(e) => setCargoBoxVerticalLift(parseFloat(e.target.value))}
                      />
                      <div className="slider-actions" style={{ marginTop: '4px' }}>
                        <button
                          className={`btn-compact ${curLiftMm === 0 ? 'active' : ''}`}
                          onClick={() => setCargoBoxVerticalLift(0)}
                        >
                          ⬇ Baixar (0 mm)
                        </button>
                        <button
                          className={`btn-compact ${curLiftMm >= maxLiftMm ? 'active' : ''}`}
                          onClick={() => setCargoBoxVerticalLift(maxLiftMm)}
                        >
                          ⬆ Curso Máx. (+{maxLiftMm} mm)
                        </button>
                      </div>
                    </div>
                  );
                })()
              ) : (
                <div style={{
                  fontSize: '10px',
                  color: '#94a3b8',
                  background: 'rgba(15, 23, 42, 0.5)',
                  padding: '6px 8px',
                  borderRadius: '4px',
                  borderLeft: '3px solid #38bdf8'
                }}>
                  🔒 <strong>Torres Fixas Selecionadas:</strong> Perfil monobloco fixo no limite mínimo de altura (vão livre rente de 8mm sobre a tampa do baú). Economiza peso e garante a menor altura do conjunto.
                </div>
              )}
            </div>
          </>
        )}
      </div>

  );
};
