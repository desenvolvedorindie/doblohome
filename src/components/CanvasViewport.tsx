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
    isTechnicalDrawing,
    toggleTechnicalDrawing,
    rackLayerMask,
    setRackLayerMask,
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
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (soloBar) {
          clearSoloBar();
        } else if (isolatedBoxId) {
          setIsolatedBoxId(null);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [soloBar, clearSoloBar, isolatedBoxId, setIsolatedBoxId]);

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
          onClick={() => setQuadView(false)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            background: !isQuadView ? 'linear-gradient(135deg, #0ea5e9, #0284c7)' : 'transparent',
            color: !isQuadView ? '#ffffff' : '#94a3b8',
            border: 'none',
            borderRadius: '7px',
            padding: '6px 12px',
            fontSize: '11.5px',
            fontWeight: 800,
            cursor: 'pointer',
            boxShadow: !isQuadView ? '0 2px 8px rgba(14, 165, 233, 0.4)' : 'none',
            transition: 'all 0.15s ease'
          }}
          title="Alternar para visualização Perspectiva única (tela cheia 3D livre)"
        >
          <span>🎥</span> Perspectiva
        </button>
        <button
          type="button"
          onClick={() => setQuadView(true)}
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

        <div style={{ width: '1px', height: '18px', background: 'rgba(100, 116, 139, 0.35)', margin: '0 2px' }} />

        <button
          type="button"
          onClick={toggleTechnicalDrawing}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            background: isTechnicalDrawing ? 'linear-gradient(135deg, #0ea5e9, #0284c7)' : 'transparent',
            color: isTechnicalDrawing ? '#ffffff' : '#94a3b8',
            border: 'none',
            borderRadius: '7px',
            padding: '6px 12px',
            fontSize: '11.5px',
            fontWeight: 800,
            cursor: 'pointer',
            boxShadow: isTechnicalDrawing ? '0 2px 8px rgba(14, 165, 233, 0.4)' : 'none',
            transition: 'all 0.15s ease'
          }}
          title="Alternar modo Desenho Técnico CAD (contornos limpos das caixas sem diagonais)"
        >
          <span>📐</span> Desenho Técnico
        </button>

        <div style={{ width: '1px', height: '18px', background: 'rgba(100, 116, 139, 0.35)', margin: '0 2px' }} />

        {/* ── Fatiamento / Máscara de Camadas do Rack ── */}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            background: 'rgba(2, 6, 23, 0.55)',
            border: '1px solid rgba(56, 189, 248, 0.25)',
            borderRadius: '7px',
            padding: '2px',
            gap: '2px'
          }}
          title="Fatiamento do Rack: Escolha visualizar a estrutura completa ou isolar a camada inferior (base) / superior (solar)"
        >
          <button
            type="button"
            onClick={() => setRackLayerMask('all')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              background: rackLayerMask === 'all' ? 'linear-gradient(135deg, #0284c7, #0369a1)' : 'transparent',
              color: rackLayerMask === 'all' ? '#ffffff' : '#94a3b8',
              border: 'none',
              borderRadius: '5px',
              padding: '4px 8px',
              fontSize: '11px',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: rackLayerMask === 'all' ? '0 1px 6px rgba(2, 132, 199, 0.4)' : 'none',
              transition: 'all 0.15s ease'
            }}
            title="Estrutura Completa: Exibe tanto o rack base inferior quanto os painéis solares superiores"
          >
            <span>🏢</span> Tudo
          </button>
          <button
            type="button"
            onClick={() => setRackLayerMask('lower')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              background: rackLayerMask === 'lower' ? 'linear-gradient(135deg, #10b981, #059669)' : 'transparent',
              color: rackLayerMask === 'lower' ? '#ffffff' : '#94a3b8',
              border: 'none',
              borderRadius: '5px',
              padding: '4px 8px',
              fontSize: '11px',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: rackLayerMask === 'lower' ? '0 1px 6px rgba(16, 185, 129, 0.4)' : 'none',
              transition: 'all 0.15s ease'
            }}
            title="Inferior (Base): Isola as longarinas 40x40, travessas de fixação, sapatas na calha do teto e pilares verticais (oculta os painéis solares para visualizar a estrutura)"
          >
            <span>⬇️</span> Base (Inferior)
          </button>
          <button
            type="button"
            onClick={() => setRackLayerMask('upper')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              background: rackLayerMask === 'upper' ? 'linear-gradient(135deg, #f59e0b, #d97706)' : 'transparent',
              color: rackLayerMask === 'upper' ? '#ffffff' : '#94a3b8',
              border: 'none',
              borderRadius: '5px',
              padding: '4px 8px',
              fontSize: '11px',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: rackLayerMask === 'upper' ? '0 1px 6px rgba(245, 158, 11, 0.4)' : 'none',
              transition: 'all 0.15s ease'
            }}
            title="Superior (Solar): Isola os painéis solares, bandejas e trilhos de correr telescópicos (oculta o rack base inferior)"
          >
            <span>⬆️</span> Solar (Superior)
          </button>
        </div>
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

      <InternalRulerHUD />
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
