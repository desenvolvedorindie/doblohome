import React from 'react';
import { useSolar } from '../../context/SolarContext';
import { useRackWeightAndHeight } from '../rightpanel/useRackWeightAndHeight';
import { SyncBadge } from '../auth/SyncBadge';
import { ViewMode } from '../../types';

const WORKSPACE_NAMES: Record<ViewMode, string> = {
  project_config: '1. Configuração',
  internal_boxes: '2. Módulos',
  assembled: '3. Doblò',
  bars_lineup: '4. Peças & Corte',
  technical_drawing: '5. Prancha Técnica',
  electrical_planar: '6. Elétrica',
  consumption: '7. Consumo',
  hydraulic_planar: '8. Hidráulica',
  module_wiring: '9. Montagem',
  weights: '10. Pesos & Cargas',
  purchases: '11. Compras',
  execution_plan: '12. Plano de Execução',
};

export const StatusBar: React.FC = () => {
  const {
    viewMode,
    setViewMode,
    b2bCharger,
    toggleB2BEngine,
    setB2BEngineHours,
    usinaCharger,
    toggleUsinaAC,
    energyStats,
    batteryPerformance,
    loadsSummary,
    structureMaterial,
    expansionProgress,
    internalBoxes,
    selectedBoxId,
    openModal,
    activeBatteryPreset,
    activeB2bPreset,
    airConditioner,
    setAirConditioner,
    toggleAirConditionerRunning,
  } = useSolar();

  const { rackWeightStats } = useRackWeightAndHeight();

  const selectedBox = selectedBoxId
    ? internalBoxes.find((b) => b.id === selectedBoxId) || null
    : null;

  const materialLabel =
    structureMaterial === 'aluminum'
      ? 'Alumínio T-Slot'
      : structureMaterial === 'aluminum_tube'
        ? 'Metalon Alumínio'
        : 'Metalon Aço';

  return (
    <footer className="ide-statusbar">
      {/* Esquerda: Sistema, Workspace e Contexto */}
      <div className="ide-statusbar-section">
        <button
          type="button"
          className="ide-statusbar-btn ide-statusbar-brand"
          onClick={() => openModal('about')}
          title="Sobre o DoblóHome Studio (v1.0.0)"
        >
          <span
            style={{
              width: '7px',
              height: '7px',
              borderRadius: '50%',
              background: '#22c55e',
              boxShadow: '0 0 6px rgba(34, 197, 94, 0.7)',
              display: 'inline-block',
            }}
          />
          <span>DoblóHome Studio</span>
        </button>

        <div className="ide-statusbar-divider" />

        <div className="ide-statusbar-item ide-statusbar-workspace">
          <span>{WORKSPACE_NAMES[viewMode]}</span>
        </div>

        <div className="ide-statusbar-divider" />

        {viewMode === 'internal_boxes' ? (
          <div className="ide-statusbar-item">
            <span>
              Módulos: <strong>{internalBoxes.length}</strong>
              {selectedBox ? ` · Selecionado: ${selectedBox.name}` : ''}
            </span>
          </div>
        ) : (
          <div className="ide-statusbar-item">
            <span>
              {materialLabel} · Expansão: <strong>{Math.round(expansionProgress * 100)}%</strong>
            </span>
          </div>
        )}
      </div>

      {/* Direita: Telemetria do Sistema */}
      <div className="ide-statusbar-section">
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
          <button
            type="button"
            className={`ide-statusbar-btn statusbar-b2b ${b2bCharger.isEngineRunning ? 'on' : 'off'}`}
            onClick={toggleB2BEngine}
            title={`Alternar Ignição / Alternador Doblò (B2B ${activeB2bPreset.chargingAmps}A)`}
          >
            <span>{b2bCharger.isEngineRunning ? `🚗⚡ Motor Ligado (+${activeB2bPreset.chargingAmps}A)` : '🚗 Motor Desligado'}</span>
          </button>
          {b2bCharger.isEngineRunning && (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '2px',
                background: 'rgba(15, 23, 42, 0.8)',
                border: '1px solid rgba(56, 189, 248, 0.35)',
                borderRadius: '4px',
                padding: '0 4px',
                height: '20px',
              }}
              title="Ajustar horas/dia de motor ligado (B2B)"
            >
              <button
                type="button"
                onClick={() =>
                  setB2BEngineHours(Math.max(0.5, +(((b2bCharger.engineHoursPerDay || 1) - 0.5).toFixed(1))))
                }
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#38bdf8',
                  cursor: 'pointer',
                  fontWeight: 900,
                  fontSize: '12px',
                  lineHeight: 1,
                  padding: '0 3px',
                }}
                title="Diminuir horas de B2B"
              >
                −
              </button>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '10px',
                  fontWeight: 800,
                  color: '#e0f2fe',
                  minWidth: '28px',
                  textAlign: 'center',
                }}
              >
                {b2bCharger.engineHoursPerDay || 1}h
              </span>
              <button
                type="button"
                onClick={() =>
                  setB2BEngineHours(Math.min(12, +(((b2bCharger.engineHoursPerDay || 1) + 0.5).toFixed(1))))
                }
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#38bdf8',
                  cursor: 'pointer',
                  fontWeight: 900,
                  fontSize: '12px',
                  lineHeight: 1,
                  padding: '0 3px',
                }}
                title="Aumentar horas de B2B"
              >
                +
              </button>
            </div>
          )}
        </div>

        <div className="ide-statusbar-divider" />

        <button
          type="button"
          className={`ide-statusbar-btn ${usinaCharger.isConnectedAC ? 'active' : ''}`}
          onClick={toggleUsinaAC}
          style={{
            background: usinaCharger.isConnectedAC ? 'rgba(16, 185, 129, 0.22)' : 'rgba(100, 116, 139, 0.16)',
            borderColor: usinaCharger.isConnectedAC ? 'rgba(52, 211, 153, 0.55)' : 'rgba(148, 163, 184, 0.28)',
            color: usinaCharger.isConnectedAC ? '#6ee7b7' : '#94a3b8',
          }}
          title={
            usinaCharger.isConnectedAC
              ? `Desligar Fonte Usina AC (${usinaCharger.chargingAmps}A @ ${usinaCharger.voltageOut}V)`
              : `Ligar Fonte Usina AC na Tomada 220V/110V (${usinaCharger.chargingAmps}A @ ${usinaCharger.voltageOut}V)`
          }
        >
          <span>
            {usinaCharger.isConnectedAC
              ? `🔌⚡ Usina Ligada (+${usinaCharger.chargingAmps}A)`
              : '🔌 Usina Desligada'}
          </span>
        </button>

        <div className="ide-statusbar-divider" />

        {airConditioner.enabled ? (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
            <button
              type="button"
              className="ide-statusbar-btn"
              onClick={toggleAirConditionerRunning}
              style={{
                background: airConditioner.isRunning ? 'rgba(14, 165, 233, 0.22)' : 'rgba(100, 116, 139, 0.16)',
                borderColor: airConditioner.isRunning ? 'rgba(56, 189, 248, 0.55)' : 'rgba(148, 163, 184, 0.28)',
                color: airConditioner.isRunning ? '#7dd3fc' : '#94a3b8',
              }}
              title={
                airConditioner.isRunning
                  ? `Desligar Ar Condicionado 12V (${airConditioner.powerWatts}W · ${airConditioner.currentMinA}–${airConditioner.currentMaxA}A)`
                  : `Ligar Ar Condicionado 12V (${airConditioner.powerWatts}W · ${airConditioner.currentMinA}–${airConditioner.currentMaxA}A)`
              }
            >
              <span>
                {airConditioner.isRunning
                  ? `❄️ AC Ligado (${airConditioner.currentMinA}–${airConditioner.currentMaxA}A)`
                  : '⏸️ AC Standby'}
              </span>
            </button>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '2px',
                background: 'rgba(15, 23, 42, 0.8)',
                border: '1px solid rgba(56, 189, 248, 0.35)',
                borderRadius: '4px',
                padding: '0 4px',
                height: '20px',
              }}
              title="Ajustar temperatura alvo do Ar Condicionado (16°C a 28°C)"
            >
              <button
                type="button"
                onClick={() =>
                  setAirConditioner({ targetTempC: Math.max(16, (airConditioner.targetTempC || 18) - 1) })
                }
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#38bdf8',
                  cursor: 'pointer',
                  fontWeight: 900,
                  fontSize: '12px',
                  lineHeight: 1,
                  padding: '0 3px',
                }}
                title="Diminuir temperatura"
              >
                −
              </button>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '10.5px',
                  fontWeight: 800,
                  color: airConditioner.isRunning ? '#e0f2fe' : '#94a3b8',
                  minWidth: '28px',
                  textAlign: 'center',
                }}
              >
                {airConditioner.targetTempC || 18}°C
              </span>
              <button
                type="button"
                onClick={() =>
                  setAirConditioner({ targetTempC: Math.min(28, (airConditioner.targetTempC || 18) + 1) })
                }
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#38bdf8',
                  cursor: 'pointer',
                  fontWeight: 900,
                  fontSize: '12px',
                  lineHeight: 1,
                  padding: '0 3px',
                }}
                title="Aumentar temperatura"
              >
                +
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            className="ide-statusbar-btn"
            onClick={() => setAirConditioner({ enabled: true })}
            style={{ color: '#94a3b8' }}
            title="Ativar Ar Condicionado 12V na porta direita traseira"
          >
            <span>❄️ AC Desativado</span>
          </button>
        )}

        <div className="ide-statusbar-divider" />

        <button
          type="button"
          className="ide-statusbar-btn statusbar-solar"
          onClick={() => openModal('mppt')}
          title="Detalhes do Arranjo Solar e Controlador MPPT"
        >
          <span>☀️ {energyStats.effectiveWatts}W / {energyStats.nominalPowerW}Wp</span>
        </button>

        <div className="ide-statusbar-divider" />

        <button
          type="button"
          className="ide-statusbar-btn statusbar-loads"
          onClick={() => setViewMode('consumption')}
          title="Abrir Calculadora & Consumo Diário"
        >
          <span>⚡ {loadsSummary.totalKWh} kWh/d</span>
        </button>

        <div className="ide-statusbar-divider" />

        <button
          type="button"
          className="ide-statusbar-btn statusbar-battery"
          onClick={() => openModal('battery')}
          title="Abrir Banco de Baterias (Trocar / Cadastrar)"
        >
          <span>🔋 {activeBatteryPreset.capacityAh}Ah · {batteryPerformance.percent}%</span>
        </button>

        <div className="ide-statusbar-divider" />

        <div
          className={`ide-statusbar-btn statusbar-bom ${
            rackWeightStats.pctDynamic > 100
              ? 'status-alert'
              : rackWeightStats.pctDynamic > 80
                ? 'status-warn'
                : 'status-normal'
          }`}
          title="Peso Total no Rack"
        >
          <span>⚖️ Rack {rackWeightStats.activeTotal}kg ({rackWeightStats.pctDynamic}%)</span>
        </div>

        <div className="ide-statusbar-divider" />

        <SyncBadge />
      </div>
    </footer>
  );
};
