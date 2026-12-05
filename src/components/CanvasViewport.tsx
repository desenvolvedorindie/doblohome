import React, { useEffect, useRef } from 'react';
import { useSolar } from '../context/SolarContext';
import { SceneManager } from '../three/SceneManager';
import { InternalRulerHUD } from './planner/InternalRulerHUD';

export const CanvasViewport: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const {
    sceneManager,
    setSceneManager,
    isolatedBoxId,
    setIsolatedBoxId,
    selectedBoxId,
    setSelectedBoxId,
    viewMode,
    internalBoxes,
    isQuadView,
    setQuadView,
    activeCameraPreset,
    setCameraPreset,
    soloBar,
    clearSoloBar
  } = useSolar();

  useEffect(() => {
    if (!containerRef.current) return;

    const manager = new SceneManager(containerRef.current);
    setSceneManager(manager);

    return () => {
      manager.dispose();
      setSceneManager(null);
    };
  }, [SceneManager]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (soloBar) {
          clearSoloBar();
        } else if (isolatedBoxId) {
          setIsolatedBoxId(null);
        } else if (activeCameraPreset === 'driver') {
          setCameraPreset('iso');
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [soloBar, clearSoloBar, isolatedBoxId, setIsolatedBoxId, activeCameraPreset, setCameraPreset]);

  const activeModuleId = viewMode !== 'bars_lineup'
    ? (isolatedBoxId || (viewMode === 'internal_boxes' ? selectedBoxId : null))
    : null;
  const activeModuleBox = activeModuleId ? internalBoxes.find((b) => b.id === activeModuleId) : null;

  return (
    <div
      style={{
        position: 'relative',
        flex: 1,
        width: '100%',
        height: '100%',
        minWidth: 0,
        minHeight: 0,
        overflow: 'hidden',
      }}
    >
      <div
        id="canvas-container"
        ref={containerRef}
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          zIndex: 0,
          overflow: 'hidden',
        }}
      />

      {/* ── Seletor Rápido de Visão: Perspectiva Única vs Grid de 4 Visões Técnicas ── */}
      <div
        style={{
          position: 'absolute',
          top: '14px',
          right: '14px',
          zIndex: 35,
          display: 'flex',
          alignItems: 'center',
          gap: '4px',
          background: 'rgba(15, 23, 42, 0.92)',
          backdropFilter: 'blur(10px)',
          border: '1px solid rgba(56, 189, 248, 0.4)',
          borderRadius: '10px',
          padding: '4px 6px',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.5), 0 0 14px rgba(56, 189, 248, 0.15)'
        }}
      >
        <button
          type="button"
          onClick={() => {
            setQuadView(false);
            if (activeCameraPreset === 'driver') {
              setCameraPreset('iso');
            }
          }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            background: !isQuadView && activeCameraPreset !== 'driver' ? 'linear-gradient(135deg, #0ea5e9, #0284c7)' : 'transparent',
            color: !isQuadView && activeCameraPreset !== 'driver' ? '#ffffff' : '#94a3b8',
            border: 'none',
            borderRadius: '7px',
            padding: '6px 12px',
            fontSize: '11.5px',
            fontWeight: 800,
            cursor: 'pointer',
            boxShadow: !isQuadView && activeCameraPreset !== 'driver' ? '0 2px 8px rgba(14, 165, 233, 0.4)' : 'none',
            transition: 'all 0.15s ease'
          }}
          title="Alternar para visualização Perspectiva única (tela cheia 3D livre)"
        >
          <span>🎥</span> Perspectiva
        </button>
        <button
          type="button"
          onClick={() => {
            setQuadView(false);
            setCameraPreset('driver');
          }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            background: !isQuadView && activeCameraPreset === 'driver' ? 'linear-gradient(135deg, #f59e0b, #d97706)' : 'transparent',
            color: !isQuadView && activeCameraPreset === 'driver' ? '#ffffff' : '#94a3b8',
            border: 'none',
            borderRadius: '7px',
            padding: '6px 12px',
            fontSize: '11.5px',
            fontWeight: 800,
            cursor: 'pointer',
            boxShadow: !isQuadView && activeCameraPreset === 'driver' ? '0 2px 8px rgba(245, 158, 11, 0.45)' : 'none',
            transition: 'all 0.15s ease'
          }}
          title="Visão fixa sentado no banco do motorista (arraste para olhar ao redor dentro da Doblò)"
        >
          <span>🪑</span> Motorista
        </button>
        <button
          type="button"
          onClick={() => {
            if (activeCameraPreset === 'driver') setCameraPreset('iso');
            setQuadView(true);
          }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            background: isQuadView ? 'linear-gradient(135deg, #0ea5e9, #0284c7)' : 'transparent',
            color: isQuadView ? '#ffffff' : '#94a3b8',
            border: 'none',
            borderRadius: '7px',
            padding: '6px 12px',
            fontSize: '11.5px',
            fontWeight: 800,
            cursor: 'pointer',
            boxShadow: isQuadView ? '0 2px 8px rgba(14, 165, 233, 0.4)' : 'none',
            transition: 'all 0.15s ease'
          }}
          title="Subdividir em Grid de 4 Visões (Perspectiva, Planta, Elevação e Perfil)"
        >
          <span>🔲</span> 4 Visões (Grid)
        </button>
      </div>

      {/* ── Overlay do Grid de 4 Visões Técnicas (Quad View CAD) ── */}
      {isQuadView && (
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 10 }}>
          {/* Divisores Centrais em Cruz */}
          <div
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: '50%',
              width: '1px',
              background: 'rgba(56, 189, 248, 0.35)',
              boxShadow: '0 0 8px rgba(56, 189, 248, 0.25)'
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: '50%',
              height: '1px',
              background: 'rgba(56, 189, 248, 0.35)',
              boxShadow: '0 0 8px rgba(56, 189, 248, 0.25)'
            }}
          />

          {/* 1. Quadrante Superior Esquerdo: Visão Perspectiva */}
          <div style={{ ...quadrantCardStyle, top: '14px', left: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '13px' }}>🎥</span>
                <span style={{ fontWeight: 800, fontSize: '12px', color: '#f8fafc' }}>Visão Perspectiva</span>
                <span style={{ fontSize: '10px', color: '#38bdf8', fontWeight: 600 }}>(3D Livre)</span>
              </div>
              <button
                type="button"
                onClick={() => { setCameraPreset('iso'); setQuadView(false); }}
                style={maximizeBtnStyle}
                title="Maximizar Visão Perspectiva"
              >
                ⛶
              </button>
            </div>
            <div style={quadrantDescStyle}>
              Visão tridimensional livre com órbita, rotação e aproximação
            </div>
          </div>
        </div>
      )}

      {isolatedBoxId && activeModuleBox && (
        <div
          style={{
            position: 'absolute',
            top: '14px',
            left: '14px',
            zIndex: 40,
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            animation: 'fadeIn 0.2s ease-out',
          }}
        >
          <button
            onClick={() => {
              setIsolatedBoxId(null);
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
              color: '#ffffff',
              border: '1.5px solid #38bdf8',
              borderRadius: '10px',
              padding: '10px 18px',
              fontSize: '13px',
              fontWeight: 800,
              cursor: 'pointer',
              boxShadow: '0 8px 24px rgba(2, 132, 199, 0.45), 0 2px 6px rgba(0,0,0,0.4)',
              backdropFilter: 'blur(8px)',
              transition: 'all 0.15s ease'
            }}
            title="Voltar para exibir todos os módulos (ou pressione ESC)"
          >
            <span style={{ fontSize: '18px', lineHeight: 1 }}>←</span> Voltar (Exibir todos os módulos)
          </button>

          <div
            style={{
              background: 'rgba(15, 23, 42, 0.88)',
              border: '1px solid rgba(56, 189, 248, 0.4)',
              borderRadius: '10px',
              padding: '8px 14px',
              color: '#f8fafc',
              fontSize: '12px',
              backdropFilter: 'blur(8px)',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.4)',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <span style={{ color: '#38bdf8', fontWeight: 800 }}>
              🎯 Visualização Isolada:
            </span>
            <span>{activeModuleBox.name}</span>
            <span style={{ color: '#94a3b8', fontSize: '11px', marginLeft: '6px' }}>
              (passe o mouse nas peças de madeira)
            </span>
          </div>
        </div>
      )}

      {soloBar && (
        <div
          style={{
            position: 'absolute',
            top: '14px',
            left: '14px',
            zIndex: 40,
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            animation: 'fadeIn 0.2s ease-out',
          }}
        >
          <button
            onClick={() => {
              clearSoloBar();
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
              color: '#ffffff',
              border: '1.5px solid #38bdf8',
              borderRadius: '10px',
              padding: '10px 18px',
              fontSize: '13px',
              fontWeight: 800,
              cursor: 'pointer',
              boxShadow: '0 8px 24px rgba(2, 132, 199, 0.45), 0 2px 6px rgba(0,0,0,0.4)',
              backdropFilter: 'blur(8px)',
              transition: 'all 0.15s ease'
            }}
            title="Voltar para exibir todo o rack (ou pressione ESC / clique fora)"
          >
            <span style={{ fontSize: '18px', lineHeight: 1 }}>←</span> Voltar (Exibir todo o rack)
          </button>

          <div
            style={{
              background: 'rgba(15, 23, 42, 0.90)',
              border: '1px solid rgba(56, 189, 248, 0.4)',
              borderRadius: '10px',
              padding: '8px 14px',
              color: '#f8fafc',
              fontSize: '12px',
              backdropFilter: 'blur(8px)',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.4)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <span style={{ color: '#38bdf8', fontWeight: 800 }}>
              🔍 Barra Isolada (Solo):
            </span>
            <span style={{ fontWeight: 700, color: '#ffffff' }}>
              {soloBar.name}
            </span>
            {soloBar.barLength !== undefined && (
              <span style={{ color: '#38bdf8', fontWeight: 600 }}>
                • {(soloBar.barLength * 1000).toFixed(0)} mm
              </span>
            )}
            {soloBar.barProfile && (
              <span style={{ color: '#94a3b8' }}>
                ({soloBar.barProfile})
              </span>
            )}
          </div>
        </div>
      )}

      {/* ── Grupo Inferior Centralizado: Visão do Motorista + Régua 3D ── */}
      <div
        style={{
          position: 'absolute',
          bottom: '16px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 45,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-end',
          justifyContent: 'center',
          gap: '10px',
          maxWidth: 'calc(100% - 24px)',
          pointerEvents: 'none',
        }}
      >
        {!isQuadView && activeCameraPreset === 'driver' && (
          <div
            style={{
              pointerEvents: 'auto',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              flexWrap: 'wrap',
              justifyContent: 'center',
              background: 'rgba(15, 23, 42, 0.94)',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(245, 158, 11, 0.55)',
              borderRadius: '12px',
              padding: '7px 12px',
              boxShadow: '0 8px 28px rgba(0, 0, 0, 0.55), 0 0 16px rgba(245, 158, 11, 0.18)',
            }}
          >
            <span style={{ fontSize: '11px', fontWeight: 800, color: '#fde68a', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <span>🪑</span> Visão Fixa do Motorista
            </span>
            <span style={{ fontSize: '10px', color: '#94a3b8' }}>
              (arraste para girar a cabeça)
            </span>
            <button
              type="button"
              onClick={() => sceneManager?.setDriverLookDirection?.('rear')}
              style={{
                background: 'rgba(56, 189, 248, 0.16)',
                border: '1px solid rgba(56, 189, 248, 0.45)',
                color: '#7dd3fc',
                borderRadius: '7px',
                padding: '4px 9px',
                fontSize: '10.5px',
                fontWeight: 800,
                cursor: 'pointer'
              }}
              title="Olhar para trás: retrovisor, módulos internos e portas traseiras"
            >
              🪞 Olhar p/ Trás
            </button>
            <button
              type="button"
              onClick={() => sceneManager?.setDriverLookDirection?.('front')}
              style={{
                background: 'rgba(56, 189, 248, 0.16)',
                border: '1px solid rgba(56, 189, 248, 0.45)',
                color: '#7dd3fc',
                borderRadius: '7px',
                padding: '4px 9px',
                fontSize: '10.5px',
                fontWeight: 800,
                cursor: 'pointer'
              }}
              title="Olhar para frente: para-brisa e estrada"
            >
              🛣️ Olhar p/ Frente
            </button>
            <button
              type="button"
              onClick={() => setCameraPreset('iso')}
              style={{
                background: 'rgba(239, 68, 68, 0.16)',
                border: '1px solid rgba(248, 113, 113, 0.45)',
                color: '#fca5a5',
                borderRadius: '7px',
                padding: '4px 9px',
                fontSize: '10.5px',
                fontWeight: 800,
                cursor: 'pointer'
              }}
              title="Voltar para a câmera 3D livre (Esc)"
            >
              ↩️ Sair (Livre)
            </button>
          </div>
        )}

        <InternalRulerHUD embedded />
      </div>
    </div>
  );
};

const quadrantCardStyle: React.CSSProperties = {
  position: 'absolute',
  pointerEvents: 'auto',
  background: 'rgba(15, 23, 42, 0.88)',
  backdropFilter: 'blur(10px)',
  border: '1px solid rgba(56, 189, 248, 0.35)',
  borderRadius: '8px',
  padding: '6px 10px',
  boxShadow: '0 4px 16px rgba(0, 0, 0, 0.45)',
  minWidth: '220px',
  maxWidth: '300px'
};

const maximizeBtnStyle: React.CSSProperties = {
  background: 'rgba(56, 189, 248, 0.12)',
  border: '1px solid rgba(56, 189, 248, 0.35)',
  color: '#38bdf8',
  borderRadius: '5px',
  width: '22px',
  height: '22px',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: '13px',
  cursor: 'pointer',
  padding: 0
};

const quadrantDescStyle: React.CSSProperties = {
  fontSize: '10px',
  color: '#94a3b8',
  marginTop: '2px',
  lineHeight: 1.3
};
