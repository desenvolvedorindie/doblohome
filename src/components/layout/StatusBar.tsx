import React from 'react';
import { useSolar } from '../../context/SolarContext';
import { useRackWeightAndHeight } from '../rightpanel/useRackWeightAndHeight';
import { SyncBadge } from '../auth/SyncBadge';
import { ViewMode } from '../../types';

const WORKSPACE_NAMES: Record<ViewMode, string> = {
  internal_boxes: '1. Módulos',
  assembled: '2. Doblò + Estrutura',
  bars_lineup: '3. Peças & Corte',
  technical_drawing: '4. Prancha Técnica',
  electrical_planar: '5. Elétrica 2D',
  hydraulic_planar: '6. Hidráulica 2D',
  weights: '7. Pesos & Cargas',
};

export const StatusBar: React.FC = () => {
  const {
    viewMode,
    b2bCharger,
    toggleB2BEngine,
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
        <button
          type="button"
          className={`ide-statusbar-btn statusbar-b2b ${b2bCharger.isEngineRunning ? 'on' : 'off'}`}
          onClick={toggleB2BEngine}
          title={`Alternar Ignição / Alternador Doblò (B2B ${activeB2bPreset.chargingAmps}A)`}
        >
          <span>{b2bCharger.isEngineRunning ? `🚗⚡ Motor Ligado (+${activeB2bPreset.chargingAmps}A)` : '🚗 Motor Desligado'}</span>
        </button>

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
          onClick={() => openModal('loads')}
          title="Abrir Editor de Consumo Diário"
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

        <button
          type="button"
          className={`ide-statusbar-btn statusbar-bom ${
            rackWeightStats.pctDynamic > 100
              ? 'status-alert'
              : rackWeightStats.pctDynamic > 80
                ? 'status-warn'
                : 'status-normal'
          }`}
          onClick={() => openModal('bom')}
          title="Abrir Lista de Materiais (BOM)"
        >
          <span>⚖️ Rack {rackWeightStats.activeTotal}kg ({rackWeightStats.pctDynamic}%)</span>
        </button>

        <div className="ide-statusbar-divider" />

        <SyncBadge />
      </div>
    </footer>
  );
};
