import React, { useState, useEffect } from 'react';
import { useSolar } from '../../context/SolarContext';

interface PlannerActionBarProps {
  onRequestClear?: () => void;
  hasUpperCabinets: boolean;
}

export const PlannerActionBar: React.FC<PlannerActionBarProps> = ({
  onRequestClear,
  hasUpperCabinets
}) => {
  const {
    sceneManager,
    internalGrid,
    setInternalGrid,
    internalBoxes,
    setInternalBoxes,
    isolatedBoxId,
    setIsolatedBoxId,
    setIsOpenPreview,
    setIsCabinetsOpenPreview,
    toggleCabinetsOpenPreview,
    updateInternalBox,
    toggleCeiling3D,
    toggleFloor3D,
    showMattress,
    setShowMattress,
  } = useSolar();

  const [wallsGhost, setWallsGhost] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('doblo_view_walls_ghost_v1');
      if (saved === 'true') return true;
      if (saved === 'false') return false;
    } catch { }
    return Boolean(sceneManager?.internalBoxesBuilder?.ghostWalls);
  });

  useEffect(() => {
    sceneManager?.setModuleWallsGhost(wallsGhost);
  }, [sceneManager, wallsGhost]);

  const toggleWallsGhost = () => {
    const next = !wallsGhost;
    setWallsGhost(next);
    try {
      localStorage.setItem('doblo_view_walls_ghost_v1', String(next));
    } catch { }
    sceneManager?.setModuleWallsGhost(next);
  };

  const isolatedBox = internalBoxes.find(b => b.id === isolatedBoxId);
  const isLedVisible = internalGrid.ledVisibleIn3D !== false;
  const isWiresVisible = internalGrid.wiresVisibleIn3D !== false;

  const getToggleButtonStyle = (isActive: boolean): React.CSSProperties => ({
    width: '100%',
    fontSize: '11.5px',
    padding: '8px 12px',
    fontWeight: 700,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    background: isActive
      ? 'linear-gradient(135deg, rgba(245, 158, 11, 0.25), rgba(217, 119, 6, 0.35))'
      : 'rgba(30, 41, 59, 0.6)',
    borderColor: isActive ? '#f59e0b' : 'rgba(148, 163, 184, 0.3)',
    color: isActive ? '#fbbf24' : '#94a3b8'
  });

  return (
    <>
      {/* 1. Barra de Ações Rápidas */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          padding: '12px',
          background: 'rgba(15, 23, 42, 0.75)',
          borderRadius: '10px',
          border: '1px solid rgba(56, 189, 248, 0.25)'
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%' }}>
          {/* Iluminação LED Geral (Teto, Módulos e Rodapé) */}
          <button
            type="button"
            onClick={() => {
              const nextVisible = !isLedVisible;
              setInternalGrid(prev => ({
                ...prev,
                ledVisibleIn3D: nextVisible,
                ledBaseboard: {
                  enabled: nextVisible,
                  color: prev.ledBaseboard?.color || '#fef3c7',
                  brightness: prev.ledBaseboard?.brightness ?? 85
                }
              }));
            }}
            className="btn-compact"
            style={getToggleButtonStyle(isLedVisible)}
            title="Ocultar ou apresentar toda a iluminação LED no 3D (teto, módulos e rodapé)"
          >
            <span>{isLedVisible ? '💡' : '🙈'}</span>
            <span>LEDs (Geral): {isLedVisible ? 'Visível' : 'Oculto'}</span>
          </button>

          {/* Fios / Cabos 3D */}
          <button
            type="button"
            onClick={() => setInternalGrid(prev => ({ ...prev, wiresVisibleIn3D: !(prev.wiresVisibleIn3D !== false) }))}
            className="btn-compact"
            style={getToggleButtonStyle(isWiresVisible)}
            title="Ocultar ou apresentar todos os fios/cabos dos módulos e armários aéreos no 3D"
          >
            <span>{isWiresVisible ? '🔌' : '🙈'}</span>
            <span>Fios: {isWiresVisible ? 'Visíveis' : 'Ocultos'}</span>
          </button>

          {/* Botão Mestre: Expandir Tudo / Recolher Tudo */}
          {(() => {
            const hasExpandable = internalBoxes.some(
              (b) =>
                b.type === 'slat_bed' ||
                b.hasBed ||
                b.rearFoldShelf ||
                b.type === 'drawer' ||
                b.type === 'slide_tray' ||
                b.type === 'chest' ||
                b.type === 'vertical_lift' ||
                b.upperCabinet
            );
            if (!hasExpandable) return null;

            const isAnyExpanded = internalBoxes.some(
              (b) =>
                Boolean(b.isBedOpen) ||
                Boolean(b.isRearShelfOpen) ||
                Boolean(b.isUpperCabinetOpen) ||
                ((b.type === 'slat_bed' || b.type === 'drawer' || b.type === 'slide_tray' || b.type === 'chest' || b.type === 'vertical_lift') && Boolean(b.isOpen))
            );
            const hasAnyBed = internalBoxes.some((b) => b.type === 'slat_bed' || b.hasBed);

            return (
              <button
                type="button"
                onClick={() => {
                  const nextOpen = !isAnyExpanded;
                  setIsOpenPreview(false);
                  setIsCabinetsOpenPreview(false);
                  setInternalBoxes((prev) =>
                    prev.map((b) => {
                      const updated = { ...b };
                      if (b.type === 'slat_bed' || b.hasBed) {
                        updated.isBedOpen = nextOpen;
                        if (b.type === 'slat_bed') updated.isOpen = nextOpen;
                        if (nextOpen) {
                          updated.slatExtensionPercent = 100;
                          if (b.mattressParts === 1) updated.mattressParts = 2;
                        }
                      }
                      if (b.rearFoldShelf) {
                        updated.isRearShelfOpen = nextOpen;
                      }
                      if (b.type === 'drawer' || b.type === 'slide_tray' || b.type === 'chest') {
                        updated.isOpen = nextOpen;
                        if (b.slideTrayTopHinged) {
                          updated.isSlideTrayLidOpen = nextOpen;
                        }
                      }
                      if (b.type === 'vertical_lift') {
                        // Se houver cama e estiver abrindo tudo, elevatório fica recolhido pela regra da cama
                        updated.isOpen = nextOpen && !hasAnyBed;
                      }
                      if (b.upperCabinet) {
                        updated.isUpperCabinetOpen = nextOpen;
                        updated.upperCabinetSlidingSide = nextOpen
                          ? (b.upperCabinetSlidingSide && b.upperCabinetSlidingSide !== 'closed' ? b.upperCabinetSlidingSide : 'right')
                          : 'closed';
                      }
                      return updated;
                    })
                  );
                }}
                className="btn-compact"
                style={{
                  width: '100%',
                  fontSize: '11.5px',
                  padding: '8px 12px',
                  fontWeight: 800,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  background: isAnyExpanded
                    ? 'linear-gradient(135deg, #059669, #047857)'
                    : 'linear-gradient(135deg, #0284c7, #1d4ed8)',
                  borderColor: isAnyExpanded ? '#34d399' : '#38bdf8',
                  color: '#ffffff'
                }}
                title={isAnyExpanded ? 'Recolher/fechar todos os módulos expansíveis de uma vez' : 'Expandir/abrir todos os módulos expansíveis de uma vez'}
              >
                <span>{isAnyExpanded ? '🔒' : '🔓'}</span>
                <span>{isAnyExpanded ? 'Recolher / Fechar Tudo' : 'Expandir / Abrir Tudo'}</span>
              </button>
            );
          })()}

          {(() => {
            const slatBeds = internalBoxes.filter((b) => b.type === 'slat_bed' || b.hasBed);
            if (slatBeds.length === 0) return null;
            const isBedOpen = slatBeds.every((b) => Boolean(b.isBedOpen ?? (b.type === 'slat_bed' ? b.isOpen : false)));
            return (
              <button
                type="button"
                onClick={() => {
                  const next = !isBedOpen;
                  setIsOpenPreview(false);
                  setInternalBoxes((prev) =>
                    prev.map((b) => {
                      if (b.type === 'slat_bed' || b.hasBed) {
                        const nextParts = next && b.mattressParts === 1 ? 2 : b.mattressParts;
                        return {
                          ...b,
                          ...(b.type === 'slat_bed' ? { isOpen: next } : {}),
                          isBedOpen: next,
                          slatExtensionPercent: 100,
                          ...(nextParts !== undefined ? { mattressParts: nextParts } : {})
                        };
                      }
                      // Ao abrir a cama, oculta/recolhe automaticamente os elevatórios verticais
                      if (next && b.type === 'vertical_lift' && b.isOpen) {
                        return { ...b, isOpen: false };
                      }
                      return b;
                    })
                  );
                }}
                className="btn-compact primary"
                style={{
                  width: '100%',
                  fontSize: '11.5px',
                  padding: '8px 12px',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  color: '#ffffff',
                  background: isBedOpen
                    ? 'linear-gradient(135deg, #10b981, #059669)'
                    : 'linear-gradient(135deg, #0284c7, #2563eb)'
                }}
                title="Estende ou recolhe todas as camas retráteis (recolhe os elevatórios automaticamente ao abrir)"
              >
                {isBedOpen ? '🛋️ Modo Sofá / Fechar Cama' : '🛌 Abrir Toda a Cama (100%)'}
              </button>
            );
          })()}

          {(() => {
            const liftableBeds = internalBoxes.filter(
              (b) => (b.type === 'slat_bed' || b.hasBed) && b.bedMode !== 'hinged' && ((b.slatBedDirection || 'left') === 'left' || b.slatBedDirection === 'right')
            );
            const hingedTrays = internalBoxes.filter(
              (b) => (b.type === 'slide_tray' || b.drawerMode === 'slide_tray') && Boolean(b.slideTrayTopHinged)
            );
            if (liftableBeds.length === 0 && hingedTrays.length === 0) return null;
            const isLifted =
              liftableBeds.some((b) => Boolean(b.isSlatLiftOpen)) ||
              hingedTrays.some((b) => Boolean(b.isSlideTrayLidOpen));
            return (
              <button
                type="button"
                onClick={() => {
                  const next = !isLifted;
                  setInternalBoxes((prev) =>
                    prev.map((b) => {
                      const isLiftBed = (b.type === 'slat_bed' || b.hasBed) && b.bedMode !== 'hinged';
                      const isHingedTray = (b.type === 'slide_tray' || b.drawerMode === 'slide_tray') && Boolean(b.slideTrayTopHinged);
                      if (!isLiftBed && !isHingedTray) return b;
                      return {
                        ...b,
                        ...(isLiftBed ? { isSlatLiftOpen: next } : {}),
                        ...(isHingedTray ? { isSlideTrayLidOpen: next } : {})
                      };
                    })
                  );
                }}
                className="btn-compact"
                style={{
                  width: '100%',
                  fontSize: '11px',
                  padding: '6px 10px',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  color: isLifted ? '#fbbf24' : '#cbd5e1',
                  background: isLifted ? 'rgba(245, 158, 11, 0.18)' : 'rgba(30, 41, 59, 0.85)',
                  borderColor: isLifted ? 'rgba(245, 158, 11, 0.55)' : 'rgba(148, 163, 184, 0.3)',
                }}
                title="Levanta ou abaixa as ripas fixas e os tampos com dobradiça das bandejas rasas"
              >
                {isLifted ? '⬇️ Fechar Dobradiças (Ripas / Tampos)' : '⬆️ Abrir Dobradiças (Ripas / Tampos)'}
              </button>
            );
          })()}

          {(() => {
            const tableBoxes = internalBoxes.filter((b) => b.rearFoldShelf);
            if (tableBoxes.length === 0) return null;
            const allOpen = tableBoxes.every((b) => Boolean(b.isRearShelfOpen));
            return (
              <button
                type="button"
                onClick={() => {
                  const next = !allOpen;
                  setInternalBoxes((prev) =>
                    prev.map((b) => (b.rearFoldShelf ? { ...b, isRearShelfOpen: next } : b))
                  );
                }}
                className="btn-compact"
                style={{
                  width: '100%',
                  fontSize: '11.5px',
                  padding: '8px 12px',
                  fontWeight: 700,
                  background: allOpen
                    ? 'linear-gradient(135deg, #10b981, #059669)'
                    : 'linear-gradient(135deg, #0284c7, #2563eb)',
                  borderColor: allOpen ? '#34d399' : '#38bdf8',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px'
                }}
                title="Levantar ou rebater todas as mesas traseiras"
              >
                <span>🪵</span>
                <span>{allOpen ? 'Mesas: Abertas (Fechar Todas)' : 'Abrir Todas as Mesas'}</span>
              </button>
            );
          })()}

          {(() => {
            const slideBoxes = internalBoxes.filter((b) => b.type === 'drawer' || b.type === 'slide_tray');
            if (slideBoxes.length === 0) return null;
            const allOpen = slideBoxes.every((b) => Boolean(b.isOpen));
            return (
              <button
                type="button"
                onClick={() => {
                  const next = !allOpen;
                  setInternalBoxes((prev) =>
                    prev.map((b) => (b.type === 'drawer' || b.type === 'slide_tray' ? { ...b, isOpen: next } : b))
                  );
                }}
                className="btn-compact"
                style={{
                  width: '100%',
                  fontSize: '11.5px',
                  padding: '8px 12px',
                  fontWeight: 700,
                  background: allOpen
                    ? 'linear-gradient(135deg, #10b981, #059669)'
                    : 'linear-gradient(135deg, #0284c7, #2563eb)',
                  borderColor: allOpen ? '#34d399' : '#38bdf8',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px'
                }}
                title="Deslizar ou fechar todas as corrediças (gavetas e bandejas)"
              >
                <span>{allOpen ? '🔓' : '🛝'}</span>
                <span>{allOpen ? 'Corrediças: Abertas (Fechar Todas)' : 'Abrir Todas as Corrediças'}</span>
              </button>
            );
          })()}

          {(() => {
            const chestBoxes = internalBoxes.filter((b) => b.type === 'chest');
            if (chestBoxes.length === 0) return null;
            const allOpen = chestBoxes.every((b) => Boolean(b.isOpen));
            return (
              <button
                type="button"
                onClick={() => {
                  const next = !allOpen;
                  setInternalBoxes((prev) =>
                    prev.map((b) => (b.type === 'chest' ? { ...b, isOpen: next } : b))
                  );
                }}
                className="btn-compact"
                style={{
                  width: '100%',
                  fontSize: '11.5px',
                  padding: '8px 12px',
                  fontWeight: 700,
                  background: allOpen
                    ? 'linear-gradient(135deg, #10b981, #059669)'
                    : 'linear-gradient(135deg, #0284c7, #2563eb)',
                  borderColor: allOpen ? '#34d399' : '#38bdf8',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px'
                }}
                title="Abrir ou fechar as tampas de todos os baús"
              >
                <span>{allOpen ? '🔓' : '🧰'}</span>
                <span>{allOpen ? 'Baús: Abertos (Fechar Todos)' : 'Abrir Todos os Baús'}</span>
              </button>
            );
          })()}

          {(() => {
            const liftBoxes = internalBoxes.filter((b) => b.type === 'vertical_lift');
            if (liftBoxes.length === 0) return null;
            const allOpen = liftBoxes.every((b) => Boolean(b.isOpen));
            return (
              <button
                type="button"
                onClick={() => {
                  const next = !allOpen;
                  setIsOpenPreview(false);
                  setInternalBoxes((prev) =>
                    prev.map((b) => {
                      if (b.type === 'vertical_lift') {
                        return { ...b, isOpen: next };
                      }
                      // Ao elevar os módulos verticais, recolhe eventuais camas abertas
                      if (next && (b.type === 'slat_bed' || b.hasBed)) {
                        return {
                          ...b,
                          isBedOpen: false,
                          ...(b.type === 'slat_bed' ? { isOpen: false } : {})
                        };
                      }
                      return b;
                    })
                  );
                }}
                className="btn-compact"
                style={{
                  width: '100%',
                  fontSize: '11.5px',
                  padding: '8px 12px',
                  fontWeight: 700,
                  background: allOpen
                    ? 'linear-gradient(135deg, #10b981, #059669)'
                    : 'linear-gradient(135deg, #0284c7, #2563eb)',
                  borderColor: allOpen ? '#34d399' : '#38bdf8',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px'
                }}
                title="Elevar ou recolher todos os módulos elevatórios verticais"
              >
                <span>{allOpen ? '⬇️' : '🏗️'}</span>
                <span>{allOpen ? 'Elevatórios: Elevados (Recolher)' : 'Elevar Módulos Verticais'}</span>
              </button>
            );
          })()}

          {hasUpperCabinets && (() => {
            const cabinetBoxes = internalBoxes.filter((b) => b.upperCabinet);
            const allCabinetsOpen = cabinetBoxes.length > 0 && cabinetBoxes.every((b) => Boolean(b.isUpperCabinetOpen));
            return (
              <button
                type="button"
                onClick={() => toggleCabinetsOpenPreview(!allCabinetsOpen)}
                className="btn-compact"
                style={{
                  width: '100%',
                  fontSize: '11.5px',
                  padding: '8px 12px',
                  fontWeight: 700,
                  background: allCabinetsOpen
                    ? 'linear-gradient(135deg, #10b981, #059669)'
                    : 'linear-gradient(135deg, #0284c7, #2563eb)',
                  borderColor: allCabinetsOpen ? '#34d399' : '#38bdf8',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px'
                }}
                title="Abrir ou fechar as portas de todos os armários aéreos no modelo 3D"
              >
                <span>{allCabinetsOpen ? '🔓' : '🚪'}</span>
                <span>{allCabinetsOpen ? 'Aéreos: Abertos (Fechar Todos)' : 'Abrir Armários Aéreos'}</span>
              </button>
            );
          })()}

          {internalBoxes.some((b) => b.type === 'slat_bed' || b.hasBed) && (
            <button
              type="button"
              onClick={() => setShowMattress(!showMattress)}
              className="btn-compact"
              style={getToggleButtonStyle(showMattress)}
              title={showMattress ? 'Ocultar o colchão no 3D para ver a estrutura da cama' : 'Exibir o colchão no 3D'}
            >
              <span>{showMattress ? '🛏️' : '🙈'}</span>
              <span>{showMattress ? 'Colchão: Visível' : 'Colchão: Oculto'}</span>
            </button>
          )}

          {internalGrid.ceiling?.enabled !== false && (
            <button
              type="button"
              onClick={toggleCeiling3D}
              className="btn-compact"
              style={getToggleButtonStyle(internalGrid.ceiling?.visibleIn3D !== false)}
              title={
                internalGrid.ceiling?.visibleIn3D !== false
                  ? 'Ocultar teto no 3D para visualizar o interior dos móveis por cima (as peças continuam no plano de corte)'
                  : 'Exibir teto no 3D'
              }
            >
              <span>{internalGrid.ceiling?.visibleIn3D !== false ? '👁️' : '🙈'}</span>
              <span>
                {internalGrid.ceiling?.visibleIn3D !== false
                  ? `Teto 3D: Visível (${internalGrid.ceiling?.type === 'slatted' ? 'Ripado' : 'Chapa'})`
                  : 'Teto 3D: Oculto'}
              </span>
            </button>
          )}

          {/* Botão de Alternar / Tirar Tampo de Baixo (Assoalho Base da Van) */}
          <button
            type="button"
            onClick={toggleFloor3D}
            className="btn-compact"
            style={getToggleButtonStyle(internalGrid.floorVisibleIn3D !== false)}
            title={
              internalGrid.floorVisibleIn3D !== false
                ? 'Tirar / Ocultar o tampo de baixo (assoalho base de compensado naval) no 3D para ver por baixo ou trabalhar sem piso'
                : 'Exibir o tampo de baixo (assoalho base de compensado naval) no 3D'
            }
          >
            <span>{internalGrid.floorVisibleIn3D !== false ? '🪵' : '🙈'}</span>
            <span>
              {internalGrid.floorVisibleIn3D !== false
                ? 'Tampo de Baixo (Assoalho): Visível'
                : 'Tampo de Baixo: Oculto (Sem Assoalho)'}
            </span>
          </button>

          {/* Botão para Tirar Tampo de Baixo dos Módulos (se algum tiver fundo ativo) */}
          {internalBoxes.some((b) => b.panels?.bottom) && (
            <button
              type="button"
              onClick={() => {
                internalBoxes.forEach((b) => {
                  if (b.panels?.bottom) {
                    updateInternalBox(b.id, {
                      panels: { ...b.panels, bottom: false }
                    });
                  }
                });
              }}
              className="btn-compact"
              style={{
                width: '100%',
                fontSize: '11.5px',
                padding: '8px 12px',
                fontWeight: 700,
                background: 'rgba(239, 68, 68, 0.15)',
                borderColor: 'rgba(239, 68, 68, 0.4)',
                color: '#f87171',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px'
              }}
              title="Remove a chapa inferior/fundo de todas as caixas, deixando-as vazadas no fundo"
            >
              <span>⏹️</span>
              <span>Tirar Tampo de Baixo das Caixas</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleWallsGhost}
            disabled={!sceneManager}
            className="btn-compact"
            style={getToggleButtonStyle(!wallsGhost)}
            title="Deixa as paredes dos módulos translúcidas no 3D para visualizar e inspecionar apenas os componentes internos"
          >
            <span>{wallsGhost ? '👻' : '👁️'}</span>
            <span>
              {wallsGhost ? 'Paredes Translúcidas: ON (Ver Tudo)' : 'Ocultar Paredes (Ver Só Componentes)'}
            </span>
          </button>

          {onRequestClear && (
            <button
              onClick={onRequestClear}
              className="btn-compact"
              style={{
                width: '100%',
                fontSize: '11.5px',
                padding: '8px 12px',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                color: '#f87171',
                borderColor: 'rgba(239, 68, 68, 0.3)',
                background: 'rgba(239, 68, 68, 0.08)'
              }}
              title="Remover todas as caixas"
            >
              🧹 Limpar
            </button>
          )}
        </div>
      </div>

      {/* Banner de Modo de Foco Isolado */}
      {isolatedBox && (
        <div
          style={{
            background: 'linear-gradient(135deg, rgba(2, 132, 199, 0.25) 0%, rgba(15, 23, 42, 0.95) 100%)',
            border: '1.5px solid #38bdf8',
            borderRadius: '12px',
            padding: '12px 16px',
            marginBottom: '16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            boxShadow: '0 4px 20px rgba(56, 189, 248, 0.25)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              onClick={() => setIsolatedBoxId(null)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                color: '#ffffff',
                border: '1px solid #7dd3fc',
                borderRadius: '8px',
                padding: '8px 16px',
                fontWeight: 800,
                fontSize: '13px',
                cursor: 'pointer',
                boxShadow: '0 2px 10px rgba(2, 132, 199, 0.4)',
                transition: 'all 0.15s ease'
              }}
              title="Voltar para visualizar e editar todos os demais baús"
            >
              <span style={{ fontSize: '18px', lineHeight: 1 }}>←</span> Voltar
            </button>
            <div>
              <div style={{ fontSize: '10px', textTransform: 'uppercase', color: '#7dd3fc', fontWeight: 800, letterSpacing: '0.05em' }}>
                Modo de Visualização Isolada
              </div>
              <div style={{ fontSize: '14px', fontWeight: 800, color: '#f8fafc' }}>
                Visualizando apenas: <span style={{ color: '#38bdf8' }}>{isolatedBox.name}</span>
              </div>
            </div>
          </div>
          <div style={{ fontSize: '11px', color: '#94a3b8', textAlign: 'right' }}>
            Demais baús transparentes no 3D<br />
            <span style={{ color: '#64748b', fontSize: '10px' }}>Clique na setinha ou dê duplo clique no fundo para voltar</span>
          </div>
        </div>
      )}

    </>
  );
};
