import React from 'react';
import { useSolar } from '../../context/SolarContext';
import { AC_LOAD_APPLIANCE_ID } from '../../types';
import { extractAirConditionerCutStats } from '../../utils/airConditionerCuttingUtils';

export const SidebarAirConditionerSection: React.FC = () => {
  const {
    airConditioner,
    setAirConditioner,
    toggleAirConditionerRunning,
    isAirConditionerVisible,
    toggleAirConditionerVisibility,
    isAirConditionerStructureVisible,
    toggleAirConditionerStructureVisibility,
    appliances,
    addAppliance,
    updateAppliance,
    removeAppliance,
    openModal,
    setViewMode,
    flashToast,
  } = useSolar();

  const existingAcLoad = appliances.find(
    (a) =>
      a.id === AC_LOAD_APPLIANCE_ID ||
      a.name.toLowerCase().includes('ar condicionado') ||
      a.name.toLowerCase().includes('12000 btu')
  );

  const dailyWh = Math.round((airConditioner.powerWatts || 800) * (airConditioner.dailyHours || 4));
  const dailyAh = +(dailyWh / (airConditioner.voltage || 12.8)).toFixed(1);
  const nominalAmps = +((airConditioner.powerWatts || 800) / (airConditioner.voltage || 12.8)).toFixed(1);
  const ampsRangeText = `${airConditioner.currentMinA}–${airConditioner.currentMaxA}A`;
  const acCutStats = extractAirConditionerCutStats(airConditioner);
  const totalWeightKg = +(
    (airConditioner.externalWeightKg || 16.5) +
    (airConditioner.internalWeightKg || 6.5) +
    acCutStats.totalStructureWeightKg
  ).toFixed(1);

  const handleSyncWithLoads = () => {
    const loadName = `Ar Condicionado ${airConditioner.brand} ${airConditioner.btu} BTU 12V`;
    if (existingAcLoad) {
      updateAppliance(existingAcLoad.id, {
        name: loadName,
        watts: airConditioner.powerWatts,
        hours: airConditioner.dailyHours,
        qty: 1,
        enabled: true,
      });
      flashToast(`⚡ Carga do Ar Condicionado atualizada (${airConditioner.powerWatts}W · ${nominalAmps}A · ${airConditioner.dailyHours}h/dia)`);
    } else {
      addAppliance(loadName, airConditioner.powerWatts, airConditioner.dailyHours, 1);
      flashToast(`❄️ Ar Condicionado adicionado às Cargas Elétricas (${dailyWh} Wh/dia · ${nominalAmps}A)`);
    }
  };

  const handleDailyHoursChange = (hours: number) => {
    const clamped = Math.max(0.5, Math.min(24, Math.round(hours * 2) / 2));
    setAirConditioner({ dailyHours: clamped });
    if (existingAcLoad) {
      updateAppliance(existingAcLoad.id, { hours: clamped, watts: airConditioner.powerWatts });
    }
  };

  return (
    <div className="panel-section">
      <div
        className="section-label"
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
      >
        <span>❄️ AR CONDICIONADO 12V · 12.000 BTU</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {airConditioner.enabled && (
            <>
              <button
                type="button"
                className={`btn-compact ${isAirConditionerVisible ? 'secondary' : 'warning'}`}
                onClick={toggleAirConditionerVisibility}
                style={{ fontSize: '10px', padding: '2px 6px' }}
                title={isAirConditionerVisible ? 'Ocultar unidades do ar condicionado no 3D' : 'Exibir unidades do ar condicionado no 3D'}
              >
                {isAirConditionerVisible ? '👁️ Ocultar AC' : '👁️ Exibir AC'}
              </button>
              <button
                type="button"
                className={`btn-compact ${isAirConditionerStructureVisible ? 'secondary' : 'warning'}`}
                onClick={toggleAirConditionerStructureVisibility}
                style={{ fontSize: '10px', padding: '2px 6px' }}
                title={isAirConditionerStructureVisible ? 'Ocultar estrutura metalon do ar condicionado no 3D' : 'Exibir estrutura metalon do ar condicionado no 3D'}
              >
                {isAirConditionerStructureVisible ? '🔩 Ocultar Estrut.' : '🔩 Exibir Estrut.'}
              </button>
            </>
          )}
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '10.5px',
              fontWeight: 800,
              color: airConditioner.enabled ? '#38bdf8' : 'var(--text-muted)',
            }}
          >
            {airConditioner.enabled ? `${airConditioner.powerWatts}W · ${ampsRangeText}` : 'Desativado'}
          </span>
        </div>
      </div>

      {/* Toggle Principal */}
      <label
        className="checkbox-custom"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          cursor: 'pointer',
          padding: '8px 10px',
          borderRadius: '7px',
          background: airConditioner.enabled ? 'rgba(14, 165, 233, 0.14)' : 'rgba(15, 23, 42, 0.5)',
          border: `1px solid ${airConditioner.enabled ? 'rgba(56, 189, 248, 0.5)' : 'rgba(100, 116, 139, 0.3)'}`,
          marginBottom: airConditioner.enabled ? '10px' : '0',
          transition: 'all 0.2s ease',
        }}
      >
        <input
          type="checkbox"
          checked={airConditioner.enabled}
          onChange={(e) => setAirConditioner({ enabled: e.target.checked })}
          style={{ width: '15px', height: '15px', cursor: 'pointer', accentColor: '#38bdf8' }}
        />
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1px' }}>
          <span style={{ fontSize: '11.5px', fontWeight: 700, color: airConditioner.enabled ? '#f8fafc' : '#94a3b8' }}>
            ❄️ {airConditioner.brand} 12000 BTU · Porta Direita Traseira
          </span>
          <small style={{ fontSize: '9.8px', color: 'var(--text-muted)' }}>
            Split 12V CC · {ampsRangeText} ({airConditioner.powerWatts}W) · Condensadora + Evaporadora na porta
          </small>
        </div>
      </label>

      {airConditioner.enabled && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
          {/* Controle Operacional (Ventoinha + LED + Temperatura) */}
          <div
            style={{
              background: airConditioner.isRunning ? 'rgba(14, 165, 233, 0.12)' : 'rgba(15, 23, 42, 0.55)',
              border: `1px solid ${airConditioner.isRunning ? 'rgba(56, 189, 248, 0.4)' : 'rgba(100, 116, 139, 0.25)'}`,
              borderRadius: '7px',
              padding: '8px 9px',
              display: 'flex',
              flexDirection: 'column',
              gap: '7px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
              <button
                type="button"
                className={`btn-compact ${airConditioner.isRunning ? 'active' : ''}`}
                onClick={toggleAirConditionerRunning}
                style={{
                  flex: 1,
                  fontSize: '10.5px',
                  fontWeight: 700,
                  padding: '5px 8px',
                }}
              >
                {airConditioner.isRunning ? `❄️ Ligado (${ampsRangeText})` : '⏸️ Standby (Desligado)'}
              </button>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  background: 'rgba(15, 23, 42, 0.8)',
                  border: '1px solid rgba(56, 189, 248, 0.35)',
                  borderRadius: '6px',
                  padding: '3px 6px',
                }}
              >
                <button
                  type="button"
                  onClick={() => setAirConditioner({ targetTempC: Math.max(16, (airConditioner.targetTempC || 18) - 1) })}
                  style={{ background: 'none', border: 'none', color: '#38bdf8', cursor: 'pointer', fontWeight: 900, fontSize: '12px' }}
                  title="Diminuir temperatura"
                >
                  −
                </button>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', fontWeight: 800, color: '#e0f2fe', minWidth: '32px', textAlign: 'center' }}>
                  {airConditioner.targetTempC || 18}°C
                </span>
                <button
                  type="button"
                  onClick={() => setAirConditioner({ targetTempC: Math.min(28, (airConditioner.targetTempC || 18) + 1) })}
                  style={{ background: 'none', border: 'none', color: '#38bdf8', cursor: 'pointer', fontWeight: 900, fontSize: '12px' }}
                  title="Aumentar temperatura"
                >
                  +
                </button>
              </div>
            </div>

            {/* Horas de Uso Diário & Impacto na Bateria */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', marginBottom: '3px' }}>
                <span style={{ color: '#94a3b8', fontWeight: 600 }}>⏱️ Uso diário estimado:</span>
                <span style={{ fontFamily: 'var(--font-mono)', color: '#38bdf8', fontWeight: 800 }}>
                  {airConditioner.dailyHours.toFixed(1)} h/dia ({dailyWh} Wh · {dailyAh} Ah)
                </span>
              </div>
              <input
                type="range"
                className="custom-slider"
                min="0.5"
                max="16"
                step="0.5"
                value={airConditioner.dailyHours}
                onChange={(e) => handleDailyHoursChange(parseFloat(e.target.value))}
              />
            </div>

            {/* Ações Elétricas / Eletrônicos */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '5px' }}>
              <button
                type="button"
                className="btn-compact primary"
                onClick={handleSyncWithLoads}
                style={{ fontSize: '10px', padding: '5px 7px', fontWeight: 700 }}
                title="Incluir ou atualizar o consumo do Ar Condicionado na Calculadora de Cargas Elétricas"
              >
                {existingAcLoad
                  ? `🔄 Atualizar nas Cargas (${airConditioner.powerWatts}W · ${nominalAmps}A)`
                  : `➕ Adicionar às Cargas (${airConditioner.powerWatts}W · ${nominalAmps}A)`}
              </button>
              {existingAcLoad && (
                <button
                  type="button"
                  className="btn-compact"
                  onClick={() => removeAppliance(existingAcLoad.id)}
                  style={{ fontSize: '10px', padding: '5px 7px', color: '#f87171', borderColor: 'rgba(239,68,68,0.4)' }}
                  title="Remover das cargas elétricas"
                >
                  🗑️
                </button>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px' }}>
              <button
                type="button"
                className="btn-compact"
                onClick={() => setViewMode('electrical_planar')}
                style={{ fontSize: '10px', padding: '4px 6px' }}
                title="Abrir diagrama Elétrica 2D com o Ar Condicionado 12V (cabo 12mm²)"
              >
                ⚡ Abrir Elétrica 2D
              </button>
              <button
                type="button"
                className="btn-compact"
                onClick={() => openModal('loads')}
                style={{ fontSize: '10px', padding: '4px 6px' }}
                title="Abrir calculadora completa de cargas e autonomia"
              >
                🔋 Ver Cargas
              </button>
            </div>
          </div>

          {/* Ajuste Fino na Porta Direita Traseira */}
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.45)',
              border: '1px solid rgba(148, 163, 184, 0.2)',
              borderRadius: '7px',
              padding: '8px 9px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '10px', fontWeight: 700, color: '#cbd5e1' }}>
                📍 Posição na Porta Direita Traseira
              </span>
              {(airConditioner.offsetXMm !== 0 || airConditioner.offsetYMm !== 0) && (
                <button
                  type="button"
                  onClick={() => setAirConditioner({ offsetXMm: 0, offsetYMm: 0 })}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#38bdf8',
                    fontSize: '9.5px',
                    cursor: 'pointer',
                    fontWeight: 700,
                  }}
                >
                  Resetar
                </button>
              )}
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9.5px', color: '#94a3b8' }}>
                <span>Deslocamento Lateral (X):</span>
                <span style={{ fontFamily: 'var(--font-mono)', color: '#e2e8f0' }}>
                  {airConditioner.offsetXMm > 0 ? `+${airConditioner.offsetXMm}` : airConditioner.offsetXMm} mm
                </span>
              </div>
              <input
                type="range"
                className="custom-slider"
                min="-80"
                max="80"
                step="5"
                value={airConditioner.offsetXMm}
                onChange={(e) => setAirConditioner({ offsetXMm: parseInt(e.target.value, 10) })}
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9.5px', color: '#94a3b8' }}>
                <span>Altura na Porta (Y):</span>
                <span style={{ fontFamily: 'var(--font-mono)', color: '#e2e8f0' }}>
                  {airConditioner.offsetYMm > 0 ? `+${airConditioner.offsetYMm}` : airConditioner.offsetYMm} mm
                </span>
              </div>
              <input
                type="range"
                className="custom-slider"
                min="-180"
                max="120"
                step="10"
                value={airConditioner.offsetYMm}
                onChange={(e) => setAirConditioner({ offsetYMm: parseInt(e.target.value, 10) })}
              />
            </div>

            <div style={{ borderTop: '1px solid rgba(148, 163, 184, 0.16)', paddingTop: '6px', marginTop: '2px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '9.5px', color: '#cbd5e1' }}>
                <span style={{ fontWeight: 700 }}>📐 Perfil do Metalon (Alumínio):</span>
                <div style={{ display: 'inline-grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
                  {([10, 20] as const).map((sizeMm) => {
                    const isSelected = (airConditioner.frameProfileSizeMm ?? 10) === sizeMm;
                    return (
                      <button
                        key={sizeMm}
                        type="button"
                        className={`btn-compact ${isSelected ? 'active primary' : ''}`}
                        onClick={() => setAirConditioner({ frameProfileSizeMm: sizeMm })}
                        style={{
                          fontSize: '9.5px',
                          padding: '2px 8px',
                          fontWeight: 800,
                          minWidth: '52px',
                        }}
                        title={`Usar tubo quadrado de alumínio ${sizeMm}×${sizeMm} mm`}
                      >
                        {sizeMm}×{sizeMm}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '9.5px', color: '#cbd5e1' }}>
                <span style={{ fontWeight: 700 }}>📦 Caixa Metalon {acCutStats.profileSizeMm}×{acCutStats.profileSizeMm} (Profundidade Fios):</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 800, color: '#38bdf8' }}>
                  {airConditioner.frameBoxDepthMm ?? 80} mm
                </span>
              </div>
              <input
                type="range"
                className="custom-slider"
                min="40"
                max="150"
                step="5"
                value={airConditioner.frameBoxDepthMm ?? 80}
                onChange={(e) => setAirConditioner({ frameBoxDepthMm: parseInt(e.target.value, 10) })}
                title={`Profundidade da caixa em metalon ${acCutStats.profileSizeMm}×${acCutStats.profileSizeMm} mm entre o ACM e a condensadora para abrigar fios e mangueiras`}
              />
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '9.5px', color: '#cbd5e1', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={Boolean(airConditioner.frameBoxSidePanels)}
                  onChange={(e) => setAirConditioner({ frameBoxSidePanels: e.target.checked })}
                  style={{ accentColor: '#38bdf8' }}
                />
                <span>Fechar laterais da caixa com ACM 6mm</span>
              </label>
            </div>
          </div>

          {/* Ficha Técnica Compacta */}
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.6)',
              border: '1px solid rgba(56, 189, 248, 0.2)',
              borderRadius: '7px',
              padding: '8px 9px',
              fontSize: '10px',
              color: '#94a3b8',
              lineHeight: 1.5,
            }}
          >
            <div style={{ fontWeight: 800, color: '#38bdf8', marginBottom: '4px', fontSize: '10px' }}>
              📋 ESPECIFICAÇÕES TÉCNICAS (12V CC)
            </div>
            <div>• <strong>Refrigeração:</strong> {airConditioner.btu} BTU ({airConditioner.coolingPowerMinW}–{airConditioner.coolingPowerMaxW}W)</div>
            <div>• <strong>Elétrica:</strong> {airConditioner.powerWatts}W · {ampsRangeText} (nominal ~{nominalAmps}A @ {airConditioner.voltage}V) · Cabo {airConditioner.wireGaugeMm2} mm² cobre</div>
            <div>• <strong>Proteção:</strong> Baixa tensão c/ partida suave + Controle remoto</div>
            <div>• <strong>Externa:</strong> {airConditioner.externalHeightMm} × {airConditioner.externalWidthMm} × {airConditioner.externalDepthMm} mm ({airConditioner.externalWeightKg} kg)</div>
            <div>• <strong>Interna:</strong> {airConditioner.internalWidthMm} × {airConditioner.internalHeightMm} × {airConditioner.internalDepthMm} mm ({airConditioner.internalWeightKg} kg)</div>
            <div>• <strong>Estrutura Alumínio {acCutStats.profileSizeMm}×{acCutStats.profileSizeMm} + ACM:</strong> {acCutStats.totalMetalonLinearM.toFixed(2)} m ({acCutStats.metalonWeightKg.toFixed(2)} kg) + ACM ({acCutStats.acmWeightKg.toFixed(2)} kg) + Ferragens ({acCutStats.hardwareWeightKg.toFixed(2)} kg) = <strong>{acCutStats.totalStructureWeightKg.toFixed(2)} kg</strong></div>
            <div>• <strong>Gás / Peso Total:</strong> {airConditioner.refrigerant} · <strong>{totalWeightKg} kg</strong></div>
          </div>
        </div>
      )}
    </div>
  );
};
