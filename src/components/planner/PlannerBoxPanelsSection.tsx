import React, { useEffect, useState } from 'react';
import { useSolar } from '../../context/SolarContext';
import {
  InternalBoxItem,
  BoxPanelsConfig,
  BoxPanelThicknessConfig,
  BoxPanelFaceKey,
  BoxPanelTrimsConfig,
  BoxSlideDirection,
  PanelEdgeTrimMm,
  BoxJointStyle,
  BackPanelCoverMode,
  getAvailableSlideDirections,
  getBoxEffectiveDimensionsMm
} from '../../types';

interface PlannerBoxPanelsSectionProps {
  selectedBox: InternalBoxItem;
}

type FaceAvailability = 'active' | 'omitted' | 'open_mechanism';

function resolveEffectiveSlideDirection(box: InternalBoxItem, allBoxes: InternalBoxItem[]): BoxSlideDirection {
  if (box.slideDirection) return box.slideDirection;
  if (allBoxes.length > 0) {
    const firstFree = getAvailableSlideDirections(box, allBoxes).find((d) => d.isAvailable)?.direction;
    if (firstFree) return firstFree;
  }
  return 'rear';
}

function getFaceAvailability(
  box: InternalBoxItem,
  face: BoxPanelFaceKey,
  allBoxes: InternalBoxItem[]
): { status: FaceAvailability; reason?: string } {
  if (box.type === 'drawer' || box.type === 'slide_tray') {
    const slideDir = resolveEffectiveSlideDirection(box, allBoxes);
    if (face === slideDir) {
      return { status: 'open_mechanism', reason: 'Abertura da corrediça/gaveta (carcaça vazada nesta face)' };
    }
  } else if (box.type === 'slat_bed' && box.bedMode !== 'hinged') {
    const dir = box.slatBedDirection || 'left';
    if (face === dir) {
      return { status: 'open_mechanism', reason: 'Lado de abertura da cama retrátil (base vazada nesta face)' };
    }
    if (face === 'top') {
      return { status: 'open_mechanism', reason: 'Estrado superior composto por ripas intercaladas' };
    }
  }

  const defaultPresent =
    face === 'bottom'
      ? false
      : face === 'top'
        ? box.type !== 'open'
        : face === 'rear'
          ? box.type !== 'drawer'
          : true;

  const isPresent = box.panels?.[face] ?? defaultPresent;
  return isPresent
    ? { status: 'active' }
    : { status: 'omitted', reason: 'Face desativada (✗ SEM) no tamponamento' };
}

export const PlannerBoxPanelsSection: React.FC<PlannerBoxPanelsSectionProps> = ({ selectedBox }) => {
  const { updateInternalBox, internalGrid, internalBoxes, sceneManager } = useSolar();
  const [showPerFaceThickness, setShowPerFaceThickness] = useState<boolean>(() => {
    const pt = selectedBox.panelThickness;
    if (!pt) return false;
    return Boolean(pt.rear || pt.front || pt.left || pt.right || pt.bottom || pt.cabinet || pt.slat || pt.shelf);
  });
  const [activeTrimFace, setActiveTrimFace] = useState<BoxPanelFaceKey>('left');
  const [activeTrimEdge, setActiveTrimEdge] = useState<keyof PanelEdgeTrimMm>('topMm');

  const panelTrims = selectedBox.panelTrims || {};
  const hasAnyTrim = (Object.values(panelTrims) as Array<PanelEdgeTrimMm | undefined>).some(
    (tr) => tr && ((tr.topMm || 0) > 0 || (tr.bottomMm || 0) > 0 || (tr.leftMm || 0) > 0 || (tr.rightMm || 0) > 0)
  );
  const effectiveDims = getBoxEffectiveDimensionsMm(selectedBox, internalGrid);

  // Ao trocar de módulo, seleciona automaticamente uma face ativa (priorizando faces já recortadas)
  useEffect(() => {
    const orderedFaces: BoxPanelFaceKey[] = ['left', 'right', 'front', 'rear', 'top', 'bottom'];
    const trimmedActive = orderedFaces.find((f) => {
      const tr = selectedBox.panelTrims?.[f];
      const hasT = Boolean(tr && ((tr.topMm || 0) > 0 || (tr.bottomMm || 0) > 0 || (tr.leftMm || 0) > 0 || (tr.rightMm || 0) > 0));
      return hasT && getFaceAvailability(selectedBox, f, internalBoxes).status === 'active';
    });
    if (trimmedActive) {
      setActiveTrimFace(trimmedActive);
      return;
    }
    const firstActive = orderedFaces.find((f) => getFaceAvailability(selectedBox, f, internalBoxes).status === 'active');
    if (firstActive) {
      setActiveTrimFace(firstActive);
    }
  }, [selectedBox.id]);

  // Limpa destaque 3D ao desmontar
  useEffect(() => {
    return () => {
      sceneManager?.highlightBoxPanelFace?.(selectedBox.id, null);
    };
  }, [sceneManager, selectedBox.id]);

  const highlightFaceIn3D = (face: BoxPanelFaceKey | null) => {
    sceneManager?.highlightBoxPanelFace?.(selectedBox.id, face);
  };

  const setFaceTrim = (face: BoxPanelFaceKey, edge: keyof PanelEdgeTrimMm, valMm: number) => {
    const clean = Math.max(0, Math.round(Number.isFinite(valMm) ? valMm : 0));
    const currentFace: PanelEdgeTrimMm = { ...(panelTrims[face] || {}) };
    if (clean === 0) {
      delete currentFace[edge];
    } else {
      currentFace[edge] = clean;
    }
    const nextTrims: BoxPanelTrimsConfig = { ...panelTrims };
    if (Object.keys(currentFace).length === 0) {
      delete nextTrims[face];
    } else {
      nextTrims[face] = currentFace;
    }
    updateInternalBox(selectedBox.id, { panelTrims: nextTrims });
  };

  const resetFaceTrim = (face: BoxPanelFaceKey) => {
    const nextTrims: BoxPanelTrimsConfig = { ...panelTrims };
    delete nextTrims[face];
    updateInternalBox(selectedBox.id, { panelTrims: nextTrims });
  };

  const enablePanelFace = (face: BoxPanelFaceKey) => {
    const currentPanels: BoxPanelsConfig = {
      front: selectedBox.panels?.front ?? true,
      rear: selectedBox.panels?.rear ?? (selectedBox.type !== 'drawer'),
      left: selectedBox.panels?.left ?? true,
      right: selectedBox.panels?.right ?? true,
      top: selectedBox.panels?.top ?? (selectedBox.type !== 'open'),
      bottom: selectedBox.panels?.bottom ?? false,
      ...selectedBox.panels
    };
    updateInternalBox(selectedBox.id, {
      panels: {
        ...currentPanels,
        [face]: true
      }
    });
  };

  const baseThicknessMm = selectedBox.thicknessMm || 15;
  const pt = selectedBox.panelThickness || {};
  const hasCustomPartThickness = Object.values(pt).some((v) => v !== undefined);

  const setPartThickness = (key: keyof BoxPanelThicknessConfig, val: number | undefined) => {
    const next: BoxPanelThicknessConfig = { ...(selectedBox.panelThickness || {}) };
    if (val === undefined) {
      delete next[key];
    } else {
      next[key] = val;
    }
    updateInternalBox(selectedBox.id, { panelThickness: next });
  };

  return (
    <>
      {/* Espessura das Chapas, Porta e Bandeja Corrediça */}
      <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px solid rgba(148, 163, 184, 0.2)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', gap: '6px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '11px', color: '#38bdf8', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            🪵 Espessura de Cada Parte do Módulo
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '9.5px', color: '#94a3b8', fontFamily: 'var(--font-mono)' }}>
              Padrão: {baseThicknessMm} mm
            </span>
            {hasCustomPartThickness && (
              <button
                type="button"
                className="btn-compact"
                onClick={() => updateInternalBox(selectedBox.id, { panelThickness: {} })}
                style={{ fontSize: '9px', padding: '2px 6px', color: '#f87171', borderColor: 'rgba(239,68,68,0.35)' }}
                title="Voltar todas as partes para a espessura padrão do corpo"
              >
                ↺ Igualar Tudo ({baseThicknessMm}mm)
              </button>
            )}
          </div>
        </div>

        <div
          style={{
            padding: '10px',
            background: 'rgba(15, 23, 42, 0.6)',
            border: '1px solid rgba(56, 189, 248, 0.25)',
            borderRadius: '8px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
          }}
        >
          {/* 1. Espessura Geral (Padrão do Corpo do Módulo) */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
              <span style={{ fontSize: '10px', fontWeight: 700, color: '#e2e8f0' }}>
                📦 Espessura Base (Padrão do Módulo):
              </span>
              <span style={{ fontSize: '10px', fontWeight: 800, color: '#38bdf8', fontFamily: 'var(--font-mono)' }}>
                {baseThicknessMm} mm
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '4px' }}>
              {[6, 9, 12, 15, 18, 20].map((mmVal) => {
                const isAct = baseThicknessMm === mmVal;
                return (
                  <button
                    key={mmVal}
                    type="button"
                    className={`btn-compact ${isAct ? 'active' : ''}`}
                    onClick={() => updateInternalBox(selectedBox.id, { thicknessMm: mmVal })}
                    style={{ fontSize: '10px', padding: '4px 2px', fontWeight: 700 }}
                  >
                    {mmVal}mm
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Espessura do Fundo Traseiro (ex: 6mm compensado fino p/ fechar fundo) */}
          <div style={{ borderTop: '1px solid rgba(148, 163, 184, 0.15)', paddingTop: '6px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
              <span style={{ fontSize: '10px', fontWeight: 700, color: '#a78bfa' }}>
                ⬇️ Fundo Traseiro (Parede Porta-Malas):
              </span>
              <span style={{ fontSize: '10px', fontWeight: 800, color: '#a78bfa', fontFamily: 'var(--font-mono)' }}>
                {pt.rear ?? baseThicknessMm} mm {pt.rear === undefined ? '(padrão)' : ''}
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px' }}>
              {[4, 6, 9, 12, 15, 18, 20].map((mmVal) => {
                const currentRearMm = pt.rear ?? baseThicknessMm;
                const isAct = currentRearMm === mmVal;
                return (
                  <button
                    key={mmVal}
                    type="button"
                    className={`btn-compact ${isAct ? 'active' : ''}`}
                    onClick={() => setPartThickness('rear', mmVal)}
                    style={{
                      fontSize: '10px',
                      padding: '4px 2px',
                      fontWeight: 700,
                      borderColor: isAct ? '#8b5cf6' : undefined,
                      color: isAct ? '#c4b5fd' : undefined
                    }}
                    title={`Definir espessura do fundo traseiro em ${mmVal} mm`}
                  >
                    {mmVal}mm
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Espessura do Fundo Inferior (Base / Piso do Módulo) */}
          <div style={{ borderTop: '1px solid rgba(148, 163, 184, 0.15)', paddingTop: '6px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
              <span style={{ fontSize: '10px', fontWeight: 700, color: '#38bdf8' }}>
                ⏹️ Fundo da Base (Piso Inferior):
              </span>
              <span style={{ fontSize: '10px', fontWeight: 800, color: '#38bdf8', fontFamily: 'var(--font-mono)' }}>
                {pt.bottom ?? baseThicknessMm} mm {pt.bottom === undefined ? '(padrão)' : ''}
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px' }}>
              {[4, 6, 9, 12, 15, 18, 20].map((mmVal) => {
                const currentBottomMm = pt.bottom ?? baseThicknessMm;
                const isAct = currentBottomMm === mmVal;
                return (
                  <button
                    key={mmVal}
                    type="button"
                    className={`btn-compact ${isAct ? 'active' : ''}`}
                    onClick={() => setPartThickness('bottom', mmVal)}
                    style={{ fontSize: '10px', padding: '4px 2px', fontWeight: 700 }}
                    title={`Definir espessura da base inferior em ${mmVal} mm`}
                  >
                    {mmVal}mm
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Espessura do Tampo Superior / Tampa Basculante */}
          <div style={{ borderTop: '1px solid rgba(148, 163, 184, 0.15)', paddingTop: '6px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
              <span style={{ fontSize: '10px', fontWeight: 700, color: '#cbd5e1' }}>
                🔝 Tampo / Tampa Superior:
              </span>
              <span style={{ fontSize: '10px', fontWeight: 800, color: '#38bdf8', fontFamily: 'var(--font-mono)' }}>
                {pt.top ?? baseThicknessMm} mm {pt.top === undefined ? '(padrão)' : ''}
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '4px' }}>
              {[6, 9, 12, 15, 18, 25].map((mmVal) => {
                const currentTopMm = pt.top ?? baseThicknessMm;
                const isAct = currentTopMm === mmVal;
                return (
                  <button
                    key={mmVal}
                    type="button"
                    className={`btn-compact ${isAct ? 'active' : ''}`}
                    onClick={() => setPartThickness('top', mmVal)}
                    style={{ fontSize: '10px', padding: '4px 2px', fontWeight: 700 }}
                  >
                    {mmVal}mm
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5. Espessura da Porta (Armário Aéreo, Porta Basculante ou Frente de Gaveta) */}
          <div style={{ borderTop: '1px solid rgba(148, 163, 184, 0.15)', paddingTop: '6px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
              <span style={{ fontSize: '10px', fontWeight: 700, color: '#fbbf24' }}>
                🚪 Porta / Frente Externa:
              </span>
              <span style={{ fontSize: '10px', fontWeight: 800, color: '#fbbf24', fontFamily: 'var(--font-mono)' }}>
                {pt.door ?? (selectedBox.upperCabinet && (selectedBox.upperCabinetClosure ?? 'sliding_doors') === 'sliding_doors' ? 6 : baseThicknessMm)} mm
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px' }}>
              {[4, 6, 9, 12, 15, 18, 20].map((mmVal) => {
                const currentDoorMm =
                  pt.door ??
                  (selectedBox.upperCabinet && (selectedBox.upperCabinetClosure ?? 'sliding_doors') === 'sliding_doors'
                    ? 6
                    : baseThicknessMm);
                const isAct = currentDoorMm === mmVal;
                return (
                  <button
                    key={mmVal}
                    type="button"
                    className={`btn-compact ${isAct ? 'active' : ''}`}
                    onClick={() => setPartThickness('door', mmVal)}
                    style={{
                      fontSize: '10px',
                      padding: '4px 2px',
                      fontWeight: 700,
                      borderColor: isAct ? '#f59e0b' : undefined,
                      color: isAct ? '#fbbf24' : undefined
                    }}
                    title={`Definir espessura da porta/frente em ${mmVal} mm`}
                  >
                    {mmVal}mm
                  </button>
                );
              })}
            </div>
          </div>

          {/* 6. Espessura da Bandeja Corrediça / Gaveta Interna */}
          <div style={{ borderTop: '1px solid rgba(148, 163, 184, 0.15)', paddingTop: '6px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
              <span style={{ fontSize: '10px', fontWeight: 700, color: '#34d399' }}>
                🛝 Bandeja Corrediça / Gaveta Interna:
              </span>
              <span style={{ fontSize: '10px', fontWeight: 800, color: '#34d399', fontFamily: 'var(--font-mono)' }}>
                {pt.tray ?? baseThicknessMm} mm {pt.tray === undefined ? '(padrão)' : ''}
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '4px' }}>
              {[6, 9, 12, 15, 18, 20].map((mmVal) => {
                const currentTrayMm = pt.tray ?? baseThicknessMm;
                const isAct = currentTrayMm === mmVal;
                return (
                  <button
                    key={mmVal}
                    type="button"
                    className={`btn-compact ${isAct ? 'active' : ''}`}
                    onClick={() => setPartThickness('tray', mmVal)}
                    style={{
                      fontSize: '10px',
                      padding: '4px 2px',
                      fontWeight: 700,
                      borderColor: isAct ? '#10b981' : undefined,
                      color: isAct ? '#34d399' : undefined
                    }}
                    title={`Definir espessura da bandeja corrediça/gaveta em ${mmVal} mm`}
                  >
                    {mmVal}mm
                  </button>
                );
              })}
            </div>
          </div>

          {/* Botão para expandir Laterais, Frente, Armário Aéreo, Ripas e Mesa */}
          <button
            type="button"
            className="btn-compact"
            onClick={() => setShowPerFaceThickness(!showPerFaceThickness)}
            style={{
              marginTop: '2px',
              fontSize: '10px',
              padding: '5px 8px',
              background: showPerFaceThickness ? 'rgba(56, 189, 248, 0.15)' : 'rgba(30, 41, 59, 0.5)',
              border: '1px dashed rgba(56, 189, 248, 0.4)',
              borderRadius: '6px',
              color: '#cbd5e1',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontWeight: 700
            }}
          >
            <span>⚙️ Customizar Frente, Laterais, Aéreo, Ripas e Mesa Individualmente</span>
            <span>{showPerFaceThickness ? '▲ Recolher' : '▼ Expandir'}</span>
          </button>

          {showPerFaceThickness && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '7px',
                padding: '8px',
                background: 'rgba(2, 6, 23, 0.55)',
                borderRadius: '6px',
                borderLeft: '2px solid #38bdf8'
              }}
            >
              {(
                [
                  {
                    key: 'front' as keyof BoxPanelThicknessConfig,
                    label: '⬆️ Parede Frontal (Bancos)',
                    options: [4, 6, 9, 12, 15, 18, 20],
                    fallback: baseThicknessMm
                  },
                  {
                    key: 'left' as keyof BoxPanelThicknessConfig,
                    label: '⬅️ Lateral Esquerda (Motorista)',
                    options: [6, 9, 12, 15, 18, 20, 25],
                    fallback: baseThicknessMm
                  },
                  {
                    key: 'right' as keyof BoxPanelThicknessConfig,
                    label: '➡️ Lateral Direita (Passageiro)',
                    options: [6, 9, 12, 15, 18, 20, 25],
                    fallback: baseThicknessMm
                  },
                  {
                    key: 'cabinet' as keyof BoxPanelThicknessConfig,
                    label: '🗄️ Corpo do Armário Aéreo',
                    options: [6, 9, 12, 15, 18, 20],
                    fallback: baseThicknessMm
                  },
                  {
                    key: 'slat' as keyof BoxPanelThicknessConfig,
                    label: '🛏️ Ripas da Cama Retrátil',
                    options: [9, 12, 15, 18, 20, 25],
                    fallback: baseThicknessMm
                  },
                  {
                    key: 'shelf' as keyof BoxPanelThicknessConfig,
                    label: '🪵 Mesa / Prateleira Traseira',
                    options: [12, 15, 18, 20, 25],
                    fallback: 18
                  }
                ]
              ).map((part) => {
                const currentVal = pt[part.key] ?? part.fallback;
                const isCustom = pt[part.key] !== undefined;
                return (
                  <div key={part.key}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3px' }}>
                      <span style={{ fontSize: '9.5px', fontWeight: 700, color: isCustom ? '#38bdf8' : '#cbd5e1' }}>
                        {part.label}:
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <span style={{ fontSize: '9.5px', fontWeight: 800, color: isCustom ? '#38bdf8' : '#94a3b8', fontFamily: 'var(--font-mono)' }}>
                          {currentVal} mm {!isCustom ? '(auto)' : ''}
                        </span>
                        {isCustom && (
                          <button
                            type="button"
                            onClick={() => setPartThickness(part.key, undefined)}
                            style={{
                              background: 'transparent',
                              border: 'none',
                              color: '#94a3b8',
                              cursor: 'pointer',
                              fontSize: '9px',
                              padding: '0 2px'
                            }}
                            title="Restaurar padrão"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${part.options.length}, 1fr)`, gap: '3px' }}>
                      {part.options.map((mmVal) => {
                        const isAct = currentVal === mmVal;
                        return (
                          <button
                            key={mmVal}
                            type="button"
                            className={`btn-compact ${isAct ? 'active' : ''}`}
                            onClick={() => setPartThickness(part.key, mmVal)}
                            style={{ fontSize: '9.5px', padding: '3px 2px', fontWeight: 700 }}
                          >
                            {mmVal}mm
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Tamponamento & Fechamento de Chapas (15mm) */}
      <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px solid rgba(148, 163, 184, 0.2)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
          <span style={{ fontSize: '11px', color: '#f59e0b', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            📐 Tamponamento das Faces (15mm)
          </span>
          <span style={{ fontSize: '9px', color: 'var(--text-muted)' }}>
            Ativar / Omitir Chapas
          </span>
        </div>
        <p style={{ fontSize: '9.5px', color: 'var(--text-muted)', margin: '0 0 8px 0', lineHeight: 1.35 }}>
          Omita chapas em módulos contíguos para evitar paredes duplas (30mm) ou abrir comunicação entre caixas:
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '6px' }}>
          {[
            {
              key: 'front' as keyof BoxPanelsConfig,
              label: '⬆️ Frente (Bancos)',
              val: selectedBox.panels?.front ?? true,
              desc: 'Parede dianteira (+Z)'
            },
            {
              key: 'rear' as keyof BoxPanelsConfig,
              label: '⬇️ Fundo (Porta-malas)',
              val: selectedBox.panels?.rear ?? (selectedBox.type !== 'drawer'),
              desc: 'Parede traseira (-Z)'
            },
            {
              key: 'left' as keyof BoxPanelsConfig,
              label: '⬅️ Lateral Esquerda',
              val: selectedBox.panels?.left ?? true,
              desc: 'Lado motorista (+X)'
            },
            {
              key: 'right' as keyof BoxPanelsConfig,
              label: '➡️ Lateral Direita',
              val: selectedBox.panels?.right ?? true,
              desc: 'Lado passageiro (-X)'
            },
            {
              key: 'top' as keyof BoxPanelsConfig,
              label: selectedBox.type === 'chest' ? '🔝 Tampa Basculante' : selectedBox.type === 'vertical_lift' ? '🔝 Tampo Elevatório' : selectedBox.type === 'slat_bed' ? '🔝 Estrado de Ripas' : '🔝 Tampo Superior',
              val: selectedBox.panels?.top ?? (selectedBox.type !== 'open'),
              desc: 'Fechamento superior (+Y)'
            },
            {
              key: 'bottom' as keyof BoxPanelsConfig,
              label: '⏹️ Tampo de Baixo (Fundo)',
              val: selectedBox.panels?.bottom ?? false,
              desc: 'Chapa de fundo do módulo (-Y)'
            }
          ].map((panel) => {
            const isActive = panel.val;
            return (
              <button
                key={panel.key}
                type="button"
                onClick={() => {
                  const currentPanels: BoxPanelsConfig = {
                    front: selectedBox.panels?.front ?? true,
                    rear: selectedBox.panels?.rear ?? (selectedBox.type !== 'drawer'),
                    left: selectedBox.panels?.left ?? true,
                    right: selectedBox.panels?.right ?? true,
                    top: selectedBox.panels?.top ?? (selectedBox.type !== 'open'),
                    bottom: selectedBox.panels?.bottom ?? false,
                    ...selectedBox.panels
                  };
                  updateInternalBox(selectedBox.id, {
                    panels: {
                      ...currentPanels,
                      [panel.key]: !isActive
                    }
                  });
                }}
                style={{
                  background: isActive ? 'rgba(16, 185, 129, 0.15)' : 'rgba(15, 23, 42, 0.6)',
                  border: isActive ? '1px solid #10b981' : '1px dashed rgba(148, 163, 184, 0.3)',
                  borderRadius: '6px',
                  padding: '6px 8px',
                  textAlign: 'left',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '2px',
                  transition: 'all 0.15s ease'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '10px', fontWeight: 700, color: isActive ? 'var(--text-main)' : 'var(--text-muted)' }}>
                    {panel.label}
                  </span>
                  <span
                    style={{
                      fontSize: '8.5px',
                      fontWeight: 800,
                      color: isActive ? '#34d399' : '#f87171',
                      background: isActive ? 'rgba(52, 211, 153, 0.15)' : 'rgba(248, 113, 113, 0.15)',
                      padding: '1px 4px',
                      borderRadius: '3px'
                    }}
                  >
                    {isActive ? '✓ COM' : '✗ SEM'}
                  </span>
                </div>
                <span style={{ fontSize: '8px', color: '#64748b' }}>
                  {panel.desc}
                </span>
              </button>
            );
          })}
        </div>

        {/* ✂️ Recortar / Tirar Pedaço das Bordas de um Tampo ou Parede (Visual Interativo + Destaque 3D) */}
        {(() => {
          const boxHMm = selectedBox.heightMm ?? internalGrid.heightMm ?? 400;
          const boxWMm = effectiveDims.widthMm;
          const boxLMm = effectiveDims.lengthMm;
          const tTopMm = pt.top ?? baseThicknessMm;
          const tBottomMm = pt.bottom ?? baseThicknessMm;
          const tLeftMm = pt.left ?? baseThicknessMm;
          const tRightMm = pt.right ?? baseThicknessMm;
          const tRearMm = pt.rear ?? baseThicknessMm;
          const hasTopAct = getFaceAvailability(selectedBox, 'top', internalBoxes).status === 'active';
          const hasBotAct = getFaceAvailability(selectedBox, 'bottom', internalBoxes).status === 'active';
          const hasLeftAct = getFaceAvailability(selectedBox, 'left', internalBoxes).status === 'active';
          const hasRightAct = getFaceAvailability(selectedBox, 'right', internalBoxes).status === 'active';
          const hasRearAct = getFaceAvailability(selectedBox, 'rear', internalBoxes).status === 'active';

          const isSidesOutside = (selectedBox.boxJointStyle || 'top_bottom_cap') === 'sides_outside';
          const isBackOverlay = hasRearAct && ((selectedBox.boxBackCoverMode || 'inset') === 'overlay_all' || selectedBox.boxJointStyle === 'back_over_all');
          const usableLMm = Math.max(40, boxLMm - (isBackOverlay ? tRearMm : 0));
          const wallHMm = isSidesOutside
            ? Math.max(40, boxHMm - (hasBotAct ? tBottomMm : 0))
            : Math.max(40, boxHMm - (hasTopAct ? tTopMm : 0) - (hasBotAct ? tBottomMm : 0));
          const innerWMm = Math.max(40, boxWMm - (hasLeftAct ? tLeftMm : 0) - (hasRightAct ? tRightMm : 0));
          const frontRearHMm = Math.max(40, boxHMm - (hasTopAct ? tTopMm : 0) - (hasBotAct ? tBottomMm : 0));
          const topBotWMm = isSidesOutside ? innerWMm : boxWMm;

          const trimFaces: Array<{
            key: BoxPanelFaceKey;
            shortLabel: string;
            fullLabel: string;
            origHorizMm: number;
            origVertMm: number;
            edgeLabels: {
              topMm: { short: string; full: string };
              bottomMm: { short: string; full: string };
              leftMm: { short: string; full: string };
              rightMm: { short: string; full: string };
            };
          }> = [
            {
              key: 'left',
              shortLabel: '⬅️ Lat. Esq.',
              fullLabel: 'Lateral Esquerda (Motorista)',
              origHorizMm: usableLMm,
              origVertMm: wallHMm,
              edgeLabels: {
                topMm: { short: '⬆️ Cima', full: 'Cima (Topo da Parede)' },
                bottomMm: { short: '⬇️ Baixo', full: 'Baixo (Junto ao Chão)' },
                leftMm: { short: '⬅️ Frente', full: 'Lado Frente (Bancos)' },
                rightMm: { short: '➡️ Trás', full: 'Lado Trás (Porta-malas)' }
              }
            },
            {
              key: 'right',
              shortLabel: '➡️ Lat. Dir.',
              fullLabel: 'Lateral Direita (Passageiro)',
              origHorizMm: usableLMm,
              origVertMm: wallHMm,
              edgeLabels: {
                topMm: { short: '⬆️ Cima', full: 'Cima (Topo da Parede)' },
                bottomMm: { short: '⬇️ Baixo', full: 'Baixo (Junto ao Chão)' },
                leftMm: { short: '⬅️ Frente', full: 'Lado Frente (Bancos)' },
                rightMm: { short: '➡️ Trás', full: 'Lado Trás (Porta-malas)' }
              }
            },
            {
              key: 'front',
              shortLabel: '⬆️ Frente',
              fullLabel: 'Parede Frontal (Bancos)',
              origHorizMm: innerWMm,
              origVertMm: frontRearHMm,
              edgeLabels: {
                topMm: { short: '⬆️ Cima', full: 'Cima (Topo da Parede)' },
                bottomMm: { short: '⬇️ Baixo', full: 'Baixo (Junto ao Chão)' },
                leftMm: { short: '⬅️ Esq.', full: 'Lateral Esquerda (Motorista)' },
                rightMm: { short: '➡️ Dir.', full: 'Lateral Direita (Passageiro)' }
              }
            },
            {
              key: 'rear',
              shortLabel: '⬇️ Traseira',
              fullLabel: 'Parede Traseira (Porta-malas)',
              origHorizMm: isBackOverlay ? boxWMm : innerWMm,
              origVertMm: isBackOverlay ? boxHMm : frontRearHMm,
              edgeLabels: {
                topMm: { short: '⬆️ Cima', full: 'Cima (Topo da Parede)' },
                bottomMm: { short: '⬇️ Baixo', full: 'Baixo (Junto ao Chão)' },
                leftMm: { short: '⬅️ Esq.', full: 'Lateral Esquerda (Motorista)' },
                rightMm: { short: '➡️ Dir.', full: 'Lateral Direita (Passageiro)' }
              }
            },
            {
              key: 'top',
              shortLabel: '🔝 Tampo',
              fullLabel: 'Tampo Superior',
              origHorizMm: topBotWMm,
              origVertMm: usableLMm,
              edgeLabels: {
                topMm: { short: '⬆️ Frente', full: 'Borda Frente (Bancos)' },
                bottomMm: { short: '⬇️ Trás', full: 'Borda Traseira (Porta-malas)' },
                leftMm: { short: '⬅️ Esq.', full: 'Lateral Esquerda (Motorista)' },
                rightMm: { short: '➡️ Dir.', full: 'Lateral Direita (Passageiro)' }
              }
            },
            {
              key: 'bottom',
              shortLabel: '⏹️ Base',
              fullLabel: 'Base Inferior (Fundo)',
              origHorizMm: topBotWMm,
              origVertMm: usableLMm,
              edgeLabels: {
                topMm: { short: '⬆️ Frente', full: 'Borda Frente (Bancos)' },
                bottomMm: { short: '⬇️ Trás', full: 'Borda Traseira (Porta-malas)' },
                leftMm: { short: '⬅️ Esq.', full: 'Lateral Esquerda (Motorista)' },
                rightMm: { short: '➡️ Dir.', full: 'Lateral Direita (Passageiro)' }
              }
            }
          ];

          const activeMeta = trimFaces.find((f) => f.key === activeTrimFace) || trimFaces[0];
          const activeAvail = getFaceAvailability(selectedBox, activeTrimFace, internalBoxes);
          const curTrim = panelTrims[activeTrimFace] || {};

          // Espelha o clamp do motor 3D (mínimo 20mm restante em cada eixo)
          const clampPair = (total: number, a: number, b: number): [number, number] => {
            const maxCut = Math.max(0, total - 20);
            const sum = a + b;
            if (sum <= maxCut || sum === 0) return [a, b];
            const scale = maxCut / sum;
            return [Math.round(a * scale), Math.round(b * scale)];
          };

          const [effTop, effBottom] = clampPair(activeMeta.origVertMm, curTrim.topMm || 0, curTrim.bottomMm || 0);
          const [effLeft, effRight] = clampPair(activeMeta.origHorizMm, curTrim.leftMm || 0, curTrim.rightMm || 0);
          const finalHorizMm = Math.max(20, activeMeta.origHorizMm - effLeft - effRight);
          const finalVertMm = Math.max(20, activeMeta.origVertMm - effTop - effBottom);

          const faceHasTrim = effTop > 0 || effBottom > 0 || effLeft > 0 || effRight > 0;

          const topPct = Math.min(82, (effTop / Math.max(1, activeMeta.origVertMm)) * 100);
          const botPct = Math.min(82, (effBottom / Math.max(1, activeMeta.origVertMm)) * 100);
          const leftPct = Math.min(82, (effLeft / Math.max(1, activeMeta.origHorizMm)) * 100);
          const rightPct = Math.min(82, (effRight / Math.max(1, activeMeta.origHorizMm)) * 100);

          const getEdgeMaxMm = (edge: keyof PanelEdgeTrimMm): number => {
            if (edge === 'topMm') return Math.max(20, activeMeta.origVertMm - (curTrim.bottomMm || 0) - 20);
            if (edge === 'bottomMm') return Math.max(20, activeMeta.origVertMm - (curTrim.topMm || 0) - 20);
            if (edge === 'leftMm') return Math.max(20, activeMeta.origHorizMm - (curTrim.rightMm || 0) - 20);
            return Math.max(20, activeMeta.origHorizMm - (curTrim.leftMm || 0) - 20);
          };

          const activeEdgeVal = curTrim[activeTrimEdge] || 0;
          const activeEdgeMax = getEdgeMaxMm(activeTrimEdge);
          const activeEdgeLabel = activeMeta.edgeLabels[activeTrimEdge];

          const renderEdgeButton = (edge: keyof PanelEdgeTrimMm, compact?: boolean) => {
            const v = curTrim[edge] || 0;
            const isSelEdge = activeTrimEdge === edge;
            const lbl = activeMeta.edgeLabels[edge];
            return (
              <button
                type="button"
                onClick={() => setActiveTrimEdge(edge)}
                style={{
                  background: isSelEdge
                    ? 'linear-gradient(135deg, rgba(245, 158, 11, 0.35), rgba(217, 119, 6, 0.22))'
                    : v > 0
                      ? 'rgba(239, 68, 68, 0.16)'
                      : 'rgba(30, 41, 59, 0.78)',
                  border: isSelEdge
                    ? '1.5px solid #fbbf24'
                    : v > 0
                      ? '1px solid rgba(248, 113, 113, 0.55)'
                      : '1px solid rgba(148, 163, 184, 0.28)',
                  borderRadius: '6px',
                  padding: compact ? '5px 4px' : '4px 10px',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: compact ? 'column' : 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: compact ? '2px' : '6px',
                  minWidth: compact ? '66px' : '118px',
                  transition: 'all 0.14s ease',
                  boxShadow: isSelEdge ? '0 0 10px rgba(245, 158, 11, 0.25)' : 'none'
                }}
                title={`Clique para cortar a borda: ${lbl.full}`}
              >
                <span style={{ fontSize: '9px', fontWeight: 800, color: isSelEdge ? 'var(--text-main)' : 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                  {lbl.short}
                </span>
                <span
                  style={{
                    fontSize: '9.5px',
                    fontWeight: 800,
                    fontFamily: 'var(--font-mono)',
                    color: v > 0 ? '#dc2626' : 'var(--text-muted)',
                    background: v > 0 ? 'rgba(239, 68, 68, 0.22)' : 'var(--bg-surface)',
                    padding: '1px 5px',
                    borderRadius: '4px'
                  }}
                >
                  {v > 0 ? `-${v}mm` : '0mm'}
                </span>
              </button>
            );
          };

          const quickPresets = [0, 30, 50, 100, 150, 200].filter((p) => p <= activeEdgeMax);

          return (
            <div
              onMouseLeave={() => highlightFaceIn3D(null)}
              style={{
                marginTop: '10px',
                padding: '10px',
                background: hasAnyTrim ? 'rgba(245, 158, 11, 0.08)' : 'rgba(15, 23, 42, 0.6)',
                border: `1px solid ${hasAnyTrim ? 'rgba(245, 158, 11, 0.45)' : 'rgba(56, 189, 248, 0.28)'}`,
                borderRadius: '8px',
                display: 'flex',
                flexDirection: 'column',
                gap: '9px'
              }}
            >
              {/* Cabeçalho */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                <div>
                  <div style={{ fontSize: '10.5px', fontWeight: 800, color: 'var(--accent-solar)' }}>
                    ✂️ Tirar Pedaço de um Tampo / Parede
                  </div>
                  <div style={{ fontSize: '8.5px', color: 'var(--text-muted)', marginTop: '1px' }}>
                    1. Escolha a chapa (brilha no 3D) • 2. Clique na borda e corte
                  </div>
                </div>
                {hasAnyTrim && (
                  <button
                    type="button"
                    className="btn-compact"
                    onClick={() => updateInternalBox(selectedBox.id, { panelTrims: {} })}
                    style={{ fontSize: '8.8px', padding: '2px 7px', color: '#dc2626', borderColor: 'rgba(239,68,68,0.35)' }}
                    title="Remover todos os recortes de todas as faces deste módulo"
                  >
                    ↺ Zerar Tudo
                  </button>
                )}
              </div>

              {/* Passo 1: Seletor de Face com status real e destaque 3D */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '4px' }}>
                {trimFaces.map((f) => {
                  const avail = getFaceAvailability(selectedBox, f.key, internalBoxes);
                  const fTr = panelTrims[f.key];
                  const fModified = Boolean(
                    fTr && ((fTr.topMm || 0) > 0 || (fTr.bottomMm || 0) > 0 || (fTr.leftMm || 0) > 0 || (fTr.rightMm || 0) > 0)
                  );
                  const isSel = activeTrimFace === f.key;
                  const isInactive = avail.status !== 'active';
                  return (
                    <button
                      key={f.key}
                      type="button"
                      onMouseEnter={() => avail.status === 'active' && highlightFaceIn3D(f.key)}
                      onClick={() => {
                        setActiveTrimFace(f.key);
                        if (avail.status === 'active') {
                          highlightFaceIn3D(f.key);
                        } else {
                          highlightFaceIn3D(null);
                        }
                      }}
                      style={{
                        padding: '5px 4px',
                        fontSize: '9.2px',
                        fontWeight: 700,
                        borderRadius: '6px',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '2px',
                        opacity: isInactive && !isSel ? 0.55 : 1,
                        background: isSel
                          ? 'rgba(245, 158, 11, 0.25)'
                          : fModified
                            ? 'rgba(245, 158, 11, 0.12)'
                            : 'rgba(30, 41, 59, 0.65)',
                        border: isSel
                          ? '1.5px solid #f59e0b'
                          : fModified
                            ? '1px solid rgba(245, 158, 11, 0.45)'
                            : isInactive
                              ? '1px dashed rgba(148, 163, 184, 0.28)'
                              : '1px solid rgba(148, 163, 184, 0.28)',
                        color: isSel ? 'var(--text-main)' : fModified ? 'var(--accent-solar)' : 'var(--text-muted)',
                        transition: 'all 0.12s ease'
                      }}
                      title={avail.reason || `Selecionar ${f.fullLabel} (destaca no 3D)`}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                        <span>{f.shortLabel}</span>
                        {fModified && <span style={{ fontSize: '7.5px', color: '#dc2626' }}>✂️</span>}
                      </span>
                      <span
                        style={{
                          fontSize: '7.5px',
                          fontWeight: 800,
                          color: avail.status === 'active' ? '#059669' : avail.status === 'omitted' ? '#dc2626' : 'var(--text-muted)'
                        }}
                      >
                        {avail.status === 'active' ? '✓ ativa' : avail.status === 'omitted' ? '✗ sem chapa' : '⊘ vazada'}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Aviso claro quando a face escolhida não está visível no 3D */}
              {activeAvail.status !== 'active' ? (
                <div
                  style={{
                    padding: '10px',
                    borderRadius: '7px',
                    background: 'rgba(239, 68, 68, 0.1)',
                    border: '1px dashed rgba(248, 113, 113, 0.45)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '7px',
                    textAlign: 'center'
                  }}
                >
                  <span style={{ fontSize: '10px', fontWeight: 700, color: '#fca5a5' }}>
                    ⚠️ {activeMeta.fullLabel}: {activeAvail.reason}
                  </span>
                  {activeAvail.status === 'omitted' ? (
                    <button
                      type="button"
                      className="btn-compact"
                      onClick={() => {
                        enablePanelFace(activeTrimFace);
                        setTimeout(() => highlightFaceIn3D(activeTrimFace), 60);
                      }}
                      style={{
                        fontSize: '10px',
                        padding: '5px 12px',
                        fontWeight: 800,
                        background: 'rgba(16, 185, 129, 0.22)',
                        borderColor: '#10b981',
                        color: '#6ee7b7'
                      }}
                    >
                      ✓ Ativar esta chapa para recortar
                    </button>
                  ) : (
                    <span style={{ fontSize: '9px', color: '#94a3b8' }}>
                      Selecione outra face marcada como <strong style={{ color: '#34d399' }}>✓ ativa</strong> acima.
                    </span>
                  )}
                </div>
              ) : (
                <>
                  {/* Passo 2: Diagrama Visual 2D da Chapa com as 4 Bordas Clicáveis ao Redor */}
                  <div
                    style={{
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-color)',
                      borderRadius: '8px',
                      padding: '8px 6px',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    {/* Borda Superior */}
                    {renderEdgeButton('topMm')}

                    {/* Linha do Meio: Borda Esquerda + Prévia Escalonada da Chapa + Borda Direita */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', width: '100%' }}>
                      {renderEdgeButton('leftMm', true)}

                      {/* Retângulo Visual da Chapa (Original tracejado + Madeira sólida + Zonas vermelhas removidas) */}
                      <div
                        style={{
                          position: 'relative',
                          flex: 1,
                          maxWidth: '175px',
                          height: '92px',
                          border: '1.5px dashed rgba(148, 163, 184, 0.45)',
                          borderRadius: '4px',
                          background:
                            'repeating-linear-gradient(45deg, rgba(239, 68, 68, 0.14), rgba(239, 68, 68, 0.14) 5px, rgba(15, 23, 42, 0.45) 5px, rgba(15, 23, 42, 0.45) 10px)',
                          overflow: 'hidden'
                        }}
                        title={`${activeMeta.fullLabel}: ${finalHorizMm} × ${finalVertMm} mm (Original: ${activeMeta.origHorizMm} × ${activeMeta.origVertMm} mm)`}
                      >
                        {/* Peça restante de madeira */}
                        <div
                          style={{
                            position: 'absolute',
                            top: `${topPct}%`,
                            bottom: `${botPct}%`,
                            left: `${leftPct}%`,
                            right: `${rightPct}%`,
                            background: 'linear-gradient(135deg, rgba(217, 119, 6, 0.72), rgba(180, 83, 9, 0.62))',
                            border: '1.5px solid #fbbf24',
                            borderTopColor: activeTrimEdge === 'topMm' ? '#38bdf8' : '#fbbf24',
                            borderBottomColor: activeTrimEdge === 'bottomMm' ? '#38bdf8' : '#fbbf24',
                            borderLeftColor: activeTrimEdge === 'leftMm' ? '#38bdf8' : '#fbbf24',
                            borderRightColor: activeTrimEdge === 'rightMm' ? '#38bdf8' : '#fbbf24',
                            borderTopWidth: activeTrimEdge === 'topMm' ? '3px' : '1.5px',
                            borderBottomWidth: activeTrimEdge === 'bottomMm' ? '3px' : '1.5px',
                            borderLeftWidth: activeTrimEdge === 'leftMm' ? '3px' : '1.5px',
                            borderRightWidth: activeTrimEdge === 'rightMm' ? '3px' : '1.5px',
                            borderRadius: '2px',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            transition: 'all 0.12s ease',
                            padding: '2px'
                          }}
                        >
                          <span
                            style={{
                              fontSize: '10px',
                              fontWeight: 900,
                              fontFamily: 'var(--font-mono)',
                              color: '#fefce8',
                              textShadow: '0 1px 3px rgba(0,0,0,0.85)',
                              lineHeight: 1.1
                            }}
                          >
                            {finalHorizMm}×{finalVertMm}
                          </span>
                          <span
                            style={{
                              fontSize: '7.5px',
                              fontWeight: 700,
                              color: '#fde68a',
                              textShadow: '0 1px 2px rgba(0,0,0,0.85)'
                            }}
                          >
                            mm {faceHasTrim ? '(cortado)' : '(inteiro)'}
                          </span>
                        </div>
                      </div>

                      {renderEdgeButton('rightMm', true)}
                    </div>

                    {/* Borda Inferior */}
                    {renderEdgeButton('bottomMm')}
                  </div>

                  {/* Passo 3: Controle Amplo e Direto da Borda Selecionada */}
                  <div
                    style={{
                      background: 'rgba(15, 23, 42, 0.8)',
                      border: '1px solid rgba(245, 158, 11, 0.45)',
                      borderRadius: '7px',
                      padding: '8px 9px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '7px'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                      <span style={{ fontSize: '10px', fontWeight: 800, color: 'var(--text-main)' }}>
                        ✂️ Tirar de: <span style={{ color: '#0284c7' }}>{activeEdgeLabel.full}</span>
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                        <button
                          type="button"
                          onClick={() => setFaceTrim(activeTrimFace, activeTrimEdge, Math.max(0, activeEdgeVal - 10))}
                          style={{
                            width: '22px',
                            height: '22px',
                            borderRadius: '4px',
                            border: '1px solid var(--border-color)',
                            background: 'var(--bg-surface)',
                            color: 'var(--text-main)',
                            fontWeight: 900,
                            cursor: 'pointer',
                            fontSize: '12px',
                            lineHeight: 1
                          }}
                          title="Diminuir 10 mm"
                        >
                          −
                        </button>
                        <input
                          type="number"
                          min={0}
                          max={activeEdgeMax}
                          step={5}
                          value={activeEdgeVal}
                          onChange={(e) => setFaceTrim(activeTrimFace, activeTrimEdge, parseInt(e.target.value, 10) || 0)}
                          style={{
                            width: '54px',
                            padding: '3px 5px',
                            fontSize: '11px',
                            fontWeight: 800,
                            fontFamily: 'var(--font-mono)',
                            textAlign: 'right',
                            background: 'var(--bg-surface)',
                            border: '1px solid rgba(245, 158, 11, 0.45)',
                            borderRadius: '4px',
                            color: activeEdgeVal > 0 ? 'var(--accent-solar)' : 'var(--text-main)'
                          }}
                        />
                        <span style={{ fontSize: '9px', color: 'var(--text-muted)' }}>mm</span>
                        <button
                          type="button"
                          onClick={() => setFaceTrim(activeTrimFace, activeTrimEdge, Math.min(activeEdgeMax, activeEdgeVal + 10))}
                          style={{
                            width: '22px',
                            height: '22px',
                            borderRadius: '4px',
                            border: '1px solid var(--border-color)',
                            background: 'var(--bg-surface)',
                            color: 'var(--text-main)',
                            fontWeight: 900,
                            cursor: 'pointer',
                            fontSize: '12px',
                            lineHeight: 1
                          }}
                          title="Aumentar 10 mm"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <input
                      type="range"
                      className="custom-slider"
                      min={0}
                      max={activeEdgeMax}
                      step={5}
                      value={Math.min(activeEdgeMax, activeEdgeVal)}
                      onChange={(e) => setFaceTrim(activeTrimFace, activeTrimEdge, parseInt(e.target.value, 10))}
                    />

                    {/* Atalhos rápidos de medida */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '4px', flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                        {quickPresets.map((mm) => {
                          const isCur = activeEdgeVal === mm;
                          return (
                            <button
                              key={mm}
                              type="button"
                              onClick={() => setFaceTrim(activeTrimFace, activeTrimEdge, mm)}
                              style={{
                                fontSize: '8.8px',
                                fontWeight: 700,
                                fontFamily: 'var(--font-mono)',
                                padding: '2px 6px',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                background: isCur ? 'rgba(245, 158, 11, 0.3)' : 'rgba(30, 41, 59, 0.75)',
                                border: isCur ? '1px solid #f59e0b' : '1px solid rgba(148, 163, 184, 0.25)',
                                color: isCur ? 'var(--text-main)' : 'var(--text-muted)'
                              }}
                            >
                              {mm === 0 ? '0 (Inteiro)' : `-${mm}mm`}
                            </button>
                          );
                        })}
                      </div>
                      {faceHasTrim && (
                        <button
                          type="button"
                          className="btn-compact"
                          onClick={() => resetFaceTrim(activeTrimFace)}
                          style={{ fontSize: '8.5px', padding: '2px 7px', color: '#dc2626', borderColor: 'rgba(248,113,113,0.35)' }}
                        >
                          ↺ Zerar Face
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Resumo da Medida Final vs Original */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: '9px',
                      color: faceHasTrim ? 'var(--text-main)' : 'var(--text-muted)',
                      padding: '0 2px'
                    }}
                  >
                    <span>
                      Original: <strong style={{ fontFamily: 'var(--font-mono)' }}>{activeMeta.origHorizMm}×{activeMeta.origVertMm} mm</strong>
                    </span>
                    <span>
                      Final: <strong style={{ fontFamily: 'var(--font-mono)', color: faceHasTrim ? '#059669' : 'var(--text-main)' }}>{finalHorizMm}×{finalVertMm} mm</strong>
                    </span>
                  </div>
                </>
              )}
            </div>
          );
        })()}

        {/* Modo de Encaixe & Fechamento do Tampo Traseiro do Módulo */}
        <div
          style={{
            marginTop: '10px',
            padding: '9px 10px',
            background: 'rgba(15, 23, 42, 0.55)',
            border: '1px solid rgba(56, 189, 248, 0.25)',
            borderRadius: '7px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
          }}
        >
          {/* 1. Fechamento do Tampo de Fundo (4 partes em volta vs Tampo fechando as 5 partes) */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
              <span style={{ fontSize: '10px', fontWeight: 700, color: '#10b981' }}>
                🧱 Fechamento do Tampo Traseiro (Fundo):
              </span>
              <span style={{ fontSize: '8.5px', color: '#94a3b8' }}>
                {(selectedBox.boxBackCoverMode || 'inset') === 'overlay_all'
                  ? 'Tampo Fecha as 5 Partes (Maior)'
                  : '4 Partes em Volta do Tampo'}
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px' }}>
              {[
                {
                  val: 'inset' as BackPanelCoverMode,
                  label: '🔲 4 Partes em Volta do Tampo',
                  desc: 'Fundo embutido dentro das laterais/base'
                },
                {
                  val: 'overlay_all' as BackPanelCoverMode,
                  label: '⬛ Tampo Traseiro Maior (Cobre Tudo)',
                  desc: 'Fundo inteiro fechando as 5 partes por trás'
                }
              ].map((opt) => {
                const currentBack = selectedBox.boxBackCoverMode || 'inset';
                const isActive = currentBack === opt.val;
                return (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => updateInternalBox(selectedBox.id, { boxBackCoverMode: opt.val })}
                    style={{
                      background: isActive
                        ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.25), rgba(5, 150, 105, 0.2))'
                        : 'rgba(30, 41, 59, 0.6)',
                      border: isActive ? '1px solid #10b981' : '1px solid rgba(148, 163, 184, 0.25)',
                      borderRadius: '5px',
                      padding: '5px 6px',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '1px',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <span style={{ fontSize: '9.5px', fontWeight: 700, color: isActive ? '#34d399' : '#cbd5e1' }}>
                      {opt.label}
                    </span>
                    <span style={{ fontSize: '7.5px', color: isActive ? '#6ee7b7' : '#64748b', textAlign: 'center', lineHeight: 1.2 }}>
                      {opt.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Encaixe entre Cima/Baixo e Laterais */}
          <div style={{ borderTop: '1px solid rgba(148, 163, 184, 0.15)', paddingTop: '6px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
              <span style={{ fontSize: '10px', fontWeight: 700, color: '#38bdf8' }}>
                🪚 Encaixe Cima/Baixo vs Laterais:
              </span>
              <span style={{ fontSize: '8.5px', color: '#94a3b8' }}>
                {(selectedBox.boxJointStyle || 'top_bottom_cap') === 'sides_outside'
                  ? 'Laterais Maiores (Por Fora)'
                  : 'Cima/Baixo Maiores'}
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px' }}>
              {[
                {
                  val: 'top_bottom_cap' as BoxJointStyle,
                  label: '⬆️⬇️ Cima e Baixo Maiores',
                  desc: 'Tampo e base cobrem as laterais'
                },
                {
                  val: 'sides_outside' as BoxJointStyle,
                  label: '📐 Laterais Maiores',
                  desc: 'Laterais inteiras por fora; base no meio'
                }
              ].map((opt) => {
                const currentJoint = selectedBox.boxJointStyle || 'top_bottom_cap';
                const isActive = currentJoint === opt.val;
                return (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => updateInternalBox(selectedBox.id, { boxJointStyle: opt.val })}
                    style={{
                      background: isActive
                        ? 'linear-gradient(135deg, rgba(56, 189, 248, 0.25), rgba(37, 99, 235, 0.2))'
                        : 'rgba(30, 41, 59, 0.6)',
                      border: isActive ? '1px solid #38bdf8' : '1px solid rgba(148, 163, 184, 0.25)',
                      borderRadius: '5px',
                      padding: '5px 6px',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '1px',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <span style={{ fontSize: '9.5px', fontWeight: 700, color: isActive ? '#38bdf8' : '#cbd5e1' }}>
                      {opt.label}
                    </span>
                    <span style={{ fontSize: '7.5px', color: isActive ? '#7dd3fc' : '#64748b', textAlign: 'center', lineHeight: 1.2 }}>
                      {opt.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Opção de Furos CNC / Vazados em qualquer lado do módulo (Alívio de Peso e Ventilação) */}
      {(() => {
        const isSlattedTop =
          selectedBox.type === 'slat_bed' &&
          (selectedBox.bedMode !== 'hinged' || selectedBox.hingedBedSurface === 'slatted');
        const faceExists = {
          top: !isSlattedTop && getFaceAvailability(selectedBox, 'top', internalBoxes).status === 'active',
          bottom: getFaceAvailability(selectedBox, 'bottom', internalBoxes).status === 'active',
          left: getFaceAvailability(selectedBox, 'left', internalBoxes).status === 'active',
          right: getFaceAvailability(selectedBox, 'right', internalBoxes).status === 'active',
          front: getFaceAvailability(selectedBox, 'front', internalBoxes).status === 'active',
          rear: getFaceAvailability(selectedBox, 'rear', internalBoxes).status === 'active',
        };
        const currentSides = {
          top: faceExists.top && Boolean(selectedBox.perforatedSides?.top ?? selectedBox.topPerforated),
          bottom: faceExists.bottom && Boolean(selectedBox.perforatedSides?.bottom),
          left: faceExists.left && Boolean(selectedBox.perforatedSides?.left),
          right: faceExists.right && Boolean(selectedBox.perforatedSides?.right),
          front: faceExists.front && Boolean(selectedBox.perforatedSides?.front),
          rear: faceExists.rear && Boolean(selectedBox.perforatedSides?.rear),
        };
        const activeCount = Object.values(currentSides).filter(Boolean).length;
        const hasAnyPerforated = activeCount > 0;
        const allSideOptions: Array<{ key: 'top' | 'bottom' | 'left' | 'right' | 'front' | 'rear'; label: string }> = [
          { key: 'top', label: '⬆️ Topo' },
          { key: 'left', label: '⬅️ Lat. Esq.' },
          { key: 'right', label: '➡️ Lat. Dir.' },
          { key: 'front', label: '🔼 Frente' },
          { key: 'rear', label: '🔽 Traseira' },
          { key: 'bottom', label: '⬇️ Fundo' },
        ];
        const sideOptions = allSideOptions.filter((s) => faceExists[s.key]);
        const toggleSide = (sideKey: 'top' | 'bottom' | 'left' | 'right' | 'front' | 'rear') => {
          if (!faceExists[sideKey]) return;
          const nextSides = { ...currentSides, [sideKey]: !currentSides[sideKey] };
          updateInternalBox(selectedBox.id, {
            perforatedSides: nextSides,
            ...(sideKey === 'top' ? { topPerforated: nextSides.top } : {}),
          });
        };
        const setAllSides = (enabled: boolean) => {
          const nextSides = {
            top: faceExists.top && enabled,
            bottom: faceExists.bottom && enabled,
            left: faceExists.left && enabled,
            right: faceExists.right && enabled,
            front: faceExists.front && enabled,
            rear: faceExists.rear && enabled,
          };
          updateInternalBox(selectedBox.id, {
            perforatedSides: nextSides,
            topPerforated: nextSides.top,
          });
        };

        return (
          <div
            style={{
              marginTop: '12px',
              padding: '10px 12px',
              background: hasAnyPerforated
                ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.15), rgba(5, 150, 105, 0.08))'
                : 'rgba(30, 41, 59, 0.45)',
              border: hasAnyPerforated
                ? '1px solid rgba(16, 185, 129, 0.5)'
                : '1px solid rgba(148, 163, 184, 0.2)',
              borderRadius: '8px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              transition: 'all 0.2s ease'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '12px', fontWeight: 800, color: hasAnyPerforated ? '#059669' : 'var(--text-main)' }}>
                  🕳️ Furos CNC / Ventilação (Usinagem)
                </span>
                <span
                  style={{
                    fontSize: '8.5px',
                    fontWeight: 800,
                    color: hasAnyPerforated ? '#059669' : 'var(--text-muted)',
                    background: hasAnyPerforated ? 'rgba(16, 185, 129, 0.2)' : 'rgba(148, 163, 184, 0.15)',
                    padding: '1px 6px',
                    borderRadius: '4px'
                  }}
                >
                  {hasAnyPerforated ? `🍃 ${activeCount} ${activeCount === 1 ? 'LADO VAZADO' : 'LADOS VAZADOS'}` : 'SÓLIDO (Padrão)'}
                </span>
              </div>
              <div style={{ display: 'flex', gap: '4px' }}>
                <button
                  type="button"
                  onClick={() => setAllSides(true)}
                  className="btn-compact"
                  style={{ fontSize: '10px', fontWeight: 700, padding: '3px 8px' }}
                >
                  Todos os Lados
                </button>
                {hasAnyPerforated && (
                  <button
                    type="button"
                    onClick={() => setAllSides(false)}
                    className="btn-compact"
                    style={{ fontSize: '10px', fontWeight: 700, padding: '3px 8px' }}
                  >
                    Limpar
                  </button>
                )}
              </div>
            </div>

            <div style={{ fontSize: '9.5px', color: 'var(--text-muted)', lineHeight: 1.35 }}>
              Escolha os lados com grade de furos passantes para <strong>alívio de peso (~35%)</strong> e <strong>ventilação</strong> (elétrica, baterias, colchão e armários).
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '5px' }}>
              {sideOptions.map((s) => {
                const isOn = currentSides[s.key];
                return (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => toggleSide(s.key)}
                    style={{
                      padding: '5px 6px',
                      borderRadius: '6px',
                      fontSize: '10px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      border: isOn ? '1.5px solid #34d399' : '1px solid rgba(148, 163, 184, 0.25)',
                      background: isOn ? 'rgba(16, 185, 129, 0.22)' : 'rgba(15, 23, 42, 0.6)',
                      color: isOn ? '#34d399' : '#94a3b8',
                    }}
                  >
                    {isOn ? '✓ ' : ''}{s.label}
                  </button>
                );
              })}
            </div>

            {(() => {
              const holeDiam = Math.max(15, Math.min(85, selectedBox.perforationHoleDiameterMm ?? 40));
              const minSpacing = Math.min(180, holeDiam + 12);
              const holeSpacing = Math.max(minSpacing, Math.min(180, selectedBox.perforationSpacingMm ?? 85));
              return (
                <div
                  style={{
                    marginTop: '2px',
                    paddingTop: '8px',
                    borderTop: '1px solid rgba(148, 163, 184, 0.18)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                    <span style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-main)' }}>
                      ⭕ Diâmetro do Furo (Serra Copo / CNC):
                    </span>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <input
                        type="number"
                        min={15}
                        max={85}
                        value={holeDiam}
                        onChange={(e) => {
                          const nextD = Math.max(15, Math.min(85, Number(e.target.value) || 40));
                          const nextSp = Math.max(nextD + 12, holeSpacing);
                          updateInternalBox(selectedBox.id, {
                            perforationHoleDiameterMm: nextD,
                            perforationSpacingMm: nextSp,
                          });
                        }}
                        style={{
                          width: '54px',
                          padding: '2px 5px',
                          borderRadius: '4px',
                          border: '1px solid rgba(148, 163, 184, 0.35)',
                          background: 'rgba(15, 23, 42, 0.8)',
                          color: '#34d399',
                          fontSize: '10.5px',
                          fontWeight: 700,
                          textAlign: 'right',
                        }}
                      />
                      <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>mm</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                    {[25, 35, 40, 50, 60, 75].map((dVal) => {
                      const activeD = holeDiam === dVal;
                      return (
                        <button
                          key={dVal}
                          type="button"
                          onClick={() => {
                            const nextSp = Math.max(dVal + 12, holeSpacing);
                            updateInternalBox(selectedBox.id, {
                              perforationHoleDiameterMm: dVal,
                              perforationSpacingMm: nextSp,
                            });
                          }}
                          style={{
                            flex: 1,
                            minWidth: '38px',
                            padding: '3px 4px',
                            borderRadius: '4px',
                            fontSize: '9.5px',
                            fontWeight: 700,
                            cursor: 'pointer',
                            border: activeD ? '1px solid #34d399' : '1px solid rgba(148, 163, 184, 0.25)',
                            background: activeD ? 'rgba(16, 185, 129, 0.22)' : 'rgba(15, 23, 42, 0.6)',
                            color: activeD ? '#34d399' : '#94a3b8',
                          }}
                        >
                          Ø{dVal}mm
                        </button>
                      );
                    })}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                    <span style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-main)' }}>
                      ↔️ Espaçamento entre Centros:
                    </span>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flex: 1, maxWidth: '185px' }}>
                      <input
                        type="range"
                        min={minSpacing}
                        max={180}
                        value={holeSpacing}
                        onChange={(e) =>
                          updateInternalBox(selectedBox.id, {
                            perforationSpacingMm: Math.max(minSpacing, Math.min(180, Number(e.target.value) || 85)),
                          })
                        }
                        style={{ flex: 1 }}
                      />
                      <span style={{ fontSize: '10px', fontWeight: 700, color: '#38bdf8', minWidth: '40px', textAlign: 'right' }}>
                        {holeSpacing} mm
                      </span>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        );
      })()}
    </>
  );
};
