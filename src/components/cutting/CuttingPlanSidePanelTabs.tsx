import React from 'react';
import type { CuttingTabId } from './CuttingPlanSidePanel';

interface CuttingPlanSidePanelTabsProps {
  activeTab: CuttingTabId;
  onSelectTab: (tab: CuttingTabId) => void;
  isLight: boolean;
  woodCount: number;
  upholsteryCount: number;
  barCount: number;
  waterTankEnabled: boolean;
  pvcCount: number;
  awningEnabled: boolean;
  awningCount: number;
  showerTentEnabled: boolean;
  showerTentCount: number;
  airConditionerEnabled: boolean;
  acCount: number;
  trailerEnabled: boolean;
  trailerCount: number;
  trailerRailLengthMm: number;
  corkCount: number;
}

export const CuttingPlanSidePanelTabs: React.FC<CuttingPlanSidePanelTabsProps> = ({
  activeTab,
  onSelectTab,
  isLight,
  woodCount,
  upholsteryCount,
  barCount,
  waterTankEnabled,
  pvcCount,
  awningEnabled,
  awningCount,
  showerTentEnabled,
  showerTentCount,
  airConditionerEnabled,
  acCount,
  trailerEnabled,
  trailerCount,
  trailerRailLengthMm,
  corkCount
}) => {
  const rowStyle: React.CSSProperties = {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    fontSize: '11px',
    padding: '6px 10px',
    fontWeight: 700,
    borderRadius: '6px'
  };
  const badgeStyle: React.CSSProperties = {
    fontSize: '9.5px',
    opacity: 0.9,
    background: 'rgba(0, 0, 0, 0.25)',
    padding: '1px 6px',
    borderRadius: '10px'
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
        background: isLight ? '#f1f5f9' : 'rgba(15, 23, 42, 0.7)',
        border: isLight ? '1px solid #cbd5e1' : 'none',
        padding: '5px',
        borderRadius: '8px'
      }}
    >
      <button
        className={`btn-compact ${activeTab === 'cutting_plan' ? 'active primary' : ''}`}
        onClick={() => onSelectTab('cutting_plan')}
        style={rowStyle}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <span>🧩</span>
          <span>Otimizador 2D</span>
        </span>
        <span style={badgeStyle}>Plano de Chapas</span>
      </button>

      <button
        className={`btn-compact ${activeTab === 'wood_pieces' ? 'active primary' : ''}`}
        onClick={() => onSelectTab('wood_pieces')}
        style={rowStyle}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <span>🪵</span>
          <span>Madeira ({woodCount})</span>
        </span>
        <span style={badgeStyle}>Módulos / Móveis</span>
      </button>

      <button
        className={`btn-compact ${activeTab === 'upholstery_pieces' ? 'active primary' : ''}`}
        onClick={() => onSelectTab('upholstery_pieces')}
        style={rowStyle}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <span>🛏️</span>
          <span>Colchão ({upholsteryCount})</span>
        </span>
        <span style={badgeStyle}>Espumas D33</span>
      </button>

      <button
        className={`btn-compact ${activeTab === 'metal_bars' ? 'active primary' : ''}`}
        onClick={() => onSelectTab('metal_bars')}
        style={rowStyle}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <span>🔩</span>
          <span>Rack ({barCount})</span>
        </span>
        <span style={badgeStyle}>Perfis Metálicos</span>
      </button>

      {waterTankEnabled && (
        <button
          className={`btn-compact ${activeTab === 'pvc_pipes' ? 'active primary' : ''}`}
          onClick={() => onSelectTab('pvc_pipes')}
          style={rowStyle}
          title="Lista de corte dos tubos PVC e conexões hidráulicas da caixa d'água em U"
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span>💧</span>
            <span>Canos PVC ({pvcCount})</span>
          </span>
          <span style={badgeStyle}>Caixa d&apos;Água U</span>
        </button>
      )}

      {awningEnabled && (
        <button
          className={`btn-compact ${activeTab === 'awning_hardware' ? 'active accent-amber' : ''}`}
          onClick={() => onSelectTab('awning_hardware')}
          style={{
            ...rowStyle,
            borderColor: activeTab === 'awning_hardware' ? '#f59e0b' : undefined,
            color: activeTab === 'awning_hardware' ? '#fbbf24' : undefined
          }}
          title="Plano de corte e cálculo separado da ferragem do toldo retrátil overland"
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span>⛺</span>
            <span>Toldo ({awningCount})</span>
          </span>
          <span style={badgeStyle}>Overland 270°</span>
        </button>
      )}

      {showerTentEnabled && (
        <button
          className={`btn-compact ${activeTab === 'shower_tent' ? 'active primary' : ''}`}
          onClick={() => onSelectTab('shower_tent')}
          style={{
            ...rowStyle,
            borderColor: activeTab === 'shower_tent' ? '#38bdf8' : undefined,
            color: activeTab === 'shower_tent' ? '#7dd3fc' : undefined
          }}
          title="Peças, perfis, cortina e bolsa do banheiro dobrável (lado oposto ao toldo)"
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span>🚿</span>
            <span>Banheiro ({showerTentCount})</span>
          </span>
          <span style={badgeStyle}>Lado Oposto</span>
        </button>
      )}

      {airConditionerEnabled && (
        <button
          className={`btn-compact ${activeTab === 'air_conditioner' ? 'active primary' : ''}`}
          onClick={() => onSelectTab('air_conditioner')}
          style={rowStyle}
          title="Plano de corte da caixa em Metalon Alumínio 10×10 mm e chapas de ACM 6 mm do Ar Condicionado"
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span>❄️</span>
            <span>Ar Condicionado ({acCount})</span>
          </span>
          <span style={badgeStyle}>Alum. 10×10 + ACM</span>
        </button>
      )}

      {trailerEnabled && (
        <button
          className={`btn-compact ${activeTab === 'trailer_pieces' ? 'active primary' : ''}`}
          onClick={() => onSelectTab('trailer_pieces')}
          style={rowStyle}
          title="Lista de corte e peças da estrutura do reboque misto (quadriciclo + moto no centro)"
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span>🏍️</span>
            <span>Reboque Misto ({trailerCount})</span>
          </span>
          <span style={badgeStyle}>Calha {trailerRailLengthMm}mm</span>
        </button>
      )}

      <button
        className={`btn-compact ${activeTab === 'cork_pieces' ? 'active accent-amber' : ''}`}
        onClick={() => onSelectTab('cork_pieces')}
        style={{
          ...rowStyle,
          borderColor: activeTab === 'cork_pieces' ? '#f59e0b' : undefined,
          color: activeTab === 'cork_pieces' ? '#fbbf24' : undefined
        }}
        title="Lista executiva de fitas e filetes de cortiça emborrachada 1mm para assentamento e vedação"
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <span>🪵</span>
          <span>Cortiça ({corkCount})</span>
        </span>
        <span style={badgeStyle}>Filetes 1mm</span>
      </button>
    </div>
  );
};
