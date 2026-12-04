import React from 'react';
import { useSolar } from '../../context/SolarContext';
import { CameraPreset } from '../../types';

export const RightPanelEnvironmentSection: React.FC = () => {
  const {
    sunHour,
    setSunHour,
    isVehicleVisible,
    toggleVehicle,
    isPanelsVisible,
    togglePanels,
    isCargoBoxVisible,
    toggleCargoBoxVisibility,
    isWaterTankVisible,
    toggleWaterTankVisibility,
    isBaseRackVisible,
    toggleBaseRackVisibility,
    isTraysVisible,
    toggleTraysVisibility,
    isRailsVisible,
    toggleRailsVisibility,
    isAwningVisible,
    toggleAwningVisibility,
    isAirConditionerVisible,
    toggleAirConditionerVisibility,
    isCorkVisible,
    toggleCorkVisibility,
    isDimensionsVisible,
    toggleDimensions,
    isTransparent,
    toggleTransparency,
    isSoundEnabled,
    toggleSound,
    activeCameraPreset,
    setCameraPreset,
    isQuadView,
    setQuadView,
    isWireframe,
    toggleWireframe,
    rulerState,
    toggleRuler,
    showWeldBeads,
    toggleWeldBeads,
  } = useSolar();

  const formatSunTime = (hour: number) => {
    const h = Math.floor(hour);
    const m = Math.floor((hour - h) * 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}h`;
  };

  return (
    <>
      {/* Simulação do Sol & Horário */}
      <div className="expansion-widget-header" style={{ marginTop: '2px' }}>
        <span className="expansion-widget-subheader">☀️ SIMULAÇÃO DO SOL &amp; SOMBRAS</span>
        <span
          id="sun-time-val"
          style={{ color: 'var(--primary)', fontFamily: 'var(--font-mono)', fontSize: '11px', fontWeight: 700 }}
        >
          {formatSunTime(sunHour)}
        </span>
      </div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: '9px',
          color: 'var(--text-muted)',
          marginBottom: '1px',
        }}
      >
        <span>🌅 08h (Manhã)</span>
        <span>☀️ 12h (Zênite)</span>
        <span>🌇 18h (Tarde)</span>
      </div>
      <input
        type="range"
        id="sun-slider"
        className="custom-slider"
        min="8"
        max="18"
        step="0.5"
        value={sunHour}
        onChange={(e) => setSunHour(parseFloat(e.target.value))}
      />

      <div className="expansion-widget-divider"></div>

      <div className="expansion-widget-subheader">🔍 PAINEL DE VISIBILIDADE DO RACK</div>

      {/* Grupo 1: Componentes Estruturais do Rack e Equipamentos */}
      <div style={{ fontSize: '10px', fontWeight: 700, color: '#38bdf8', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
        <span>⚡ Rack &amp; Equipamentos</span>
      </div>
      <div className="toggles-grid" style={{ marginBottom: '8px' }}>
        <button
          className={`toggle-btn ${isPanelsVisible ? 'active' : ''}`}
          id="toggle-panels"
          onClick={togglePanels}
          title="Exibir ou ocultar as placas solares fotovoltaicas (inspeção das bandejas)"
        >
          <span>☀️ Placas Solares</span>
          <div className="toggle-indicator"></div>
        </button>
        <button
          className={`toggle-btn ${isCargoBoxVisible ? 'active' : ''}`}
          id="toggle-cargo-box"
          onClick={toggleCargoBoxVisibility}
          title="Exibir ou ocultar a carcaça do baú de teto aerodinâmico"
        >
          <span>📦 Baú de Teto</span>
          <div className="toggle-indicator"></div>
        </button>
        <button
          className={`toggle-btn ${isWaterTankVisible ? 'active' : ''}`}
          id="toggle-water-tank"
          onClick={toggleWaterTankVisibility}
          title="Exibir ou ocultar a caixa d'água e tubulação PVC"
        >
          <span>💧 Canos / Água</span>
          <div className="toggle-indicator"></div>
        </button>
        <button
          className={`toggle-btn ${isBaseRackVisible ? 'active' : ''}`}
          id="toggle-base-rack"
          onClick={toggleBaseRackVisibility}
          title="Exibir ou ocultar o rack base, travessas transversais e subchassi"
        >
          <span>🔩 Rack Base</span>
          <div className="toggle-indicator"></div>
        </button>
        <button
          className={`toggle-btn ${isTraysVisible ? 'active' : ''}`}
          id="toggle-trays"
          onClick={toggleTraysVisibility}
          title="Exibir ou ocultar as bandejas solares (Níveis 1 e 2)"
        >
          <span>🗄️ Bandejas</span>
          <div className="toggle-indicator"></div>
        </button>
        <button
          className={`toggle-btn ${isRailsVisible ? 'active' : ''}`}
          id="toggle-rails"
          onClick={toggleRailsVisibility}
          title="Exibir ou ocultar os trilhos telescópicos, perfis guia, roldanas e corrediças"
        >
          <span>🛤️ Trilhos / Guias</span>
          <div className="toggle-indicator"></div>
        </button>
        <button
          className={`toggle-btn ${isAwningVisible ? 'active' : ''}`}
          id="toggle-awning"
          onClick={toggleAwningVisibility}
          title="Exibir ou ocultar o toldo retrátil 270° / lateral"
        >
          <span>⛺ Toldo</span>
          <div className="toggle-indicator"></div>
        </button>
        <button
          className={`toggle-btn ${isAirConditionerVisible ? 'active' : ''}`}
          id="toggle-air-conditioner"
          onClick={toggleAirConditionerVisibility}
          title="Exibir ou ocultar o Ar Condicionado 12V 12000 BTU na porta direita traseira"
        >
          <span>❄️ Ar Condic.</span>
          <div className="toggle-indicator"></div>
        </button>
        <button
          className={`toggle-btn ${isCorkVisible ? 'active' : ''}`}
          id="toggle-cork"
          onClick={toggleCorkVisibility}
          title="Exibir ou ocultar as fitas e filetes de cortiça emborrachada"
        >
          <span>🪵 Cortiça</span>
          <div className="toggle-indicator"></div>
        </button>
      </div>

      {/* Grupo 2: Veículo e Recursos de Inspeção Técnica */}
      <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
        <span>🚐 Veículo &amp; Modos Técnicos</span>
      </div>
      <div className="toggles-grid">
        <button
          className={`toggle-btn ${isVehicleVisible ? 'active' : ''}`}
          id="toggle-vehicle"
          onClick={toggleVehicle}
        >
          <span>Fiat Doblò</span>
          <div className="toggle-indicator"></div>
        </button>
        <button
          className={`toggle-btn ${showWeldBeads ? 'active' : ''}`}
          id="toggle-weld-beads"
          onClick={toggleWeldBeads}
          title="Alternar visibilidade dos cordões de solda 3D"
        >
          <span>Cordões de Solda</span>
          <div className="toggle-indicator"></div>
        </button>
        <button
          className={`toggle-btn ${isDimensionsVisible ? 'active' : ''}`}
          id="toggle-dimensions"
          onClick={toggleDimensions}
        >
          <span>Labels / Cotas 3D</span>
          <div className="toggle-indicator"></div>
        </button>
        <button
          className={`toggle-btn ${isTransparent ? 'active' : ''}`}
          id="toggle-transparent"
          onClick={toggleTransparency}
        >
          <span>Raio-X (Topo)</span>
          <div className="toggle-indicator"></div>
        </button>
        <button
          className={`toggle-btn ${rulerState?.isActive ? 'active' : ''}`}
          id="toggle-ruler"
          onClick={toggleRuler}
          title="Alternar régua 3D para medições de cotas e distâncias (Atalho: T)"
        >
          <span>📏 Régua 3D (T)</span>
          <div className="toggle-indicator"></div>
        </button>
        <button
          className={`toggle-btn ${isWireframe ? 'active' : ''}`}
          id="toggle-wireframe"
          onClick={toggleWireframe}
          title="Alternar entre modo Sólido e modo Wireframe (Aramado técnico)"
        >
          <span>Aramado (Wireframe)</span>
          <div className="toggle-indicator"></div>
        </button>
        <button
          className={`toggle-btn ${isSoundEnabled ? 'active' : ''}`}
          id="toggle-sound"
          onClick={toggleSound}
          style={{ gridColumn: 'span 2' }}
        >
          <span className="toggle-label">{isSoundEnabled ? '🔊 Som: Ativado' : '🔇 Som: Mudo'}</span>
          <div className="toggle-indicator"></div>
        </button>
      </div>

      <div className="expansion-widget-divider"></div>

      <div className="expansion-widget-subheader">🎥 CÂMERAS & VISÕES CAD</div>

      {/* Alternador de Modo de Viewport: Perspectiva Única vs Grid de 4 Visões */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', marginBottom: '8px' }}>
        <button
          type="button"
          className={`cam-btn ${!isQuadView ? 'active' : ''}`}
          onClick={() => setQuadView(false)}
          style={{
            fontSize: '11px',
            padding: '6px',
            background: !isQuadView ? 'linear-gradient(135deg, #0ea5e9, #0284c7)' : undefined,
            color: !isQuadView ? '#ffffff' : undefined,
            fontWeight: !isQuadView ? 800 : 600
          }}
          title="Exibir apenas uma visão perspectiva em tela cheia"
        >
          🎥 Perspectiva
        </button>
        <button
          type="button"
          className={`cam-btn ${isQuadView ? 'active' : ''}`}
          onClick={() => setQuadView(true)}
          style={{
            fontSize: '11px',
            padding: '6px',
            background: isQuadView ? 'linear-gradient(135deg, #0ea5e9, #0284c7)' : undefined,
            color: isQuadView ? '#ffffff' : undefined,
            fontWeight: isQuadView ? 800 : 600
          }}
          title="Subdividir em Grid de 4 Visões (Perspectiva, Planta, Elevação e Perfil)"
        >
          🔲 4 Visões (Grid)
        </button>
      </div>

      <div className="cam-grid">
        <button
          className={`cam-btn ${activeCameraPreset === 'iso' ? 'active' : ''}`}
          onClick={() => { setCameraPreset('iso'); setQuadView(false); }}
          title="Visão isométrica perspectiva tridimensional livre"
        >
          🔍 Isométrica
        </button>
        <button
          className={`cam-btn ${activeCameraPreset === 'top' ? 'active' : ''}`}
          onClick={() => { setCameraPreset('top'); setQuadView(false); }}
          title="Vista superior (ou planta): mostra a peça vista de cima"
        >
          📐 Topo (Planta)
        </button>
        <button
          className={`cam-btn ${activeCameraPreset === 'front' ? 'active' : ''}`}
          onClick={() => { setCameraPreset('front'); setQuadView(false); }}
          title="Vista frontal (ou elevação): mostra a frente da peça"
        >
          🚗 Frente (Elevação)
        </button>
        <button
          className={`cam-btn ${activeCameraPreset === 'left' || activeCameraPreset === 'side' ? 'active' : ''}`}
          onClick={() => { setCameraPreset('left'); setQuadView(false); }}
          title="Vista lateral esquerda (ou perfil): mostra a peça vista pela lateral esquerda"
        >
          📏 Perfil Esquerdo
        </button>
        <button
          className={`cam-btn ${activeCameraPreset === 'driver' ? 'active' : ''}`}
          onClick={() => { setCameraPreset('driver'); setQuadView(false); }}
          style={{
            gridColumn: 'span 4',
            background: activeCameraPreset === 'driver' ? 'rgba(245, 158, 11, 0.25)' : 'rgba(245, 158, 11, 0.12)',
            borderColor: 'rgba(245, 158, 11, 0.45)',
            color: '#fbbf24',
            fontWeight: 800,
          }}
          title="Câmera fixa na posição dos olhos do motorista dentro da Doblò (arraste para olhar ao redor)"
        >
          🪑 Visão Fixa do Motorista (Banco Dianteiro)
        </button>
        <button
          className={`cam-btn ${activeCameraPreset === 'panels' ? 'active' : ''}`}
          onClick={() => { setCameraPreset('panels'); setQuadView(false); }}
          style={{
            gridColumn: 'span 4',
            background: 'rgba(56, 189, 248, 0.12)',
            borderColor: 'rgba(56, 189, 248, 0.35)',
            color: '#38bdf8',
          }}
        >
          🔬 Inspecionar Perfil T-Slot 40x40
        </button>
      </div>

      <div className="expansion-widget-divider" style={{ margin: '14px 0 8px 0' }} />
    </>
  );
};
