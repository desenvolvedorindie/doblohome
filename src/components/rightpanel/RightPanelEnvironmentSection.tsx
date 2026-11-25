import React from 'react';
import { useSolar } from '../../context/SolarContext';
import { CameraPreset } from '../../types';

export const RightPanelEnvironmentSection: React.FC = () => {
  const {
    sunHour,
    setSunHour,
    isVehicleVisible,
    toggleVehicle,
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

      <div className="expansion-widget-subheader">🔍 VISIBILIDADE</div>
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
        >
          <span className="toggle-label">{isSoundEnabled ? 'Som: Ativado' : 'Som: Mudo'}</span>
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
