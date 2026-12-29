import React from 'react';
import { mapSchematicNodeToComponentId } from '../../utils/autoWireRouter';
import { useIsLightTheme } from '../../hooks/useAppTheme';
import { SidebarResizer } from '../layout/SidebarResizer';
import { Module3DPreview } from './Module3DPreview';
import { ModuleWiringCanvas2D } from './ModuleWiringCanvas2D';
import { PALETTE_SECTIONS } from './moduleWiringGeometry';
import { ModuleWiringInspector } from './ModuleWiringInspector';
import { ModuleWiringPalette } from './ModuleWiringPalette';
import { getModuleWiringTheme } from './moduleWiringTypes';
import { useModuleWiringState } from './useModuleWiringState';

export { mapSchematicNodeToComponentId };

export const ModuleWiringView: React.FC = () => {
  const isLight = useIsLightTheme();
  const t = getModuleWiringTheme(isLight);
  const s = useModuleWiringState();

  if (s.viewMode !== 'module_wiring') return null;

  const totalAutoWires =
    s.lowerAutoWireRoutes.length + s.upperAutoWireRoutes.length + s.crossLevelRoutes.length;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        height: '100%',
        background: t.rootBg,
        color: t.rootText,
        overflow: 'hidden',
      }}
    >
      {/* ─── TOP BAR: MÓDULO + CONTROLES DO EDITOR 2D/3D ─── */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '8px',
          padding: '8px 14px',
          background: t.panelHeaderBg,
          borderBottom: `1px solid ${t.border}`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <strong style={{ fontSize: '13px', color: t.accent }}>
            🔩 Montagem Elétrica nas Paredes
          </strong>

          {s.selectedBox && (
            <span
              style={{
                fontSize: '11.5px',
                fontWeight: 700,
                color: t.text,
                background: t.cardAltBg,
                border: `1px solid ${t.border}`,
                borderRadius: '6px',
                padding: '3px 9px',
              }}
            >
              {s.selectedBox.id.startsWith('upper::') ? '🗄️ ' : '📦 '}
              {s.selectedBox.name}
            </span>
          )}

          {s.selectedBox && (
            <span style={{ fontSize: '11px', color: t.textMuted }}>
              Interno:{' '}
              <strong style={{ color: t.textSecondary }}>
                {s.boxDims.wInMm} × {s.boxDims.lInMm} × {s.boxDims.hInMm} mm
              </strong>
            </span>
          )}
        </div>

        {/* Status da Fiação Automática (6. Elétrica) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span
            style={{
              padding: '5px 10px',
              borderRadius: '6px',
              border: `1px solid ${t.activeBorder}`,
              background: t.activeBg,
              color: t.activeText,
              fontSize: '11px',
              fontWeight: 700,
            }}
            title="Os fios são roteados automaticamente conforme as ligações de 6. Elétrica pelo menor caminho na parede, partindo dos bornes reais e evitando cruzamentos (apenas bateria usa rota direta)"
          >
            ⚡ Fiação Automática · {totalAutoWires} {totalAutoWires === 1 ? 'cabo' : 'cabos'}
          </span>
        </div>
      </div>

      {/* ─── CORPO PRINCIPAL: PALETA ESQ | 2D PLANIFICADO | 3D AO VIVO | INSPETOR DIR ─── */}
      {!s.selectedBox || !s.baseBox ? (
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: t.textMuted }}>
          Nenhum módulo cadastrado na aba 2. Módulos.
        </div>
      ) : (
        <div style={{ flex: 1, minHeight: 0, display: 'flex', overflow: 'hidden' }}>
          <ModuleWiringPalette
            t={t}
            isLight={isLight}
            leftPanelWidth={s.leftPanelWidth}
            setLeftPanelWidth={s.setLeftPanelWidth}
            internalBoxes={s.internalBoxes}
            baseBox={s.baseBox}
            isUpperSelected={s.isUpperSelected}
            focusedFace={s.focusedFace}
            activeFaceForAdd={s.activeFaceForAdd}
            setActiveFaceForAdd={s.setActiveFaceForAdd}
            setSelectedBoxId={s.setSelectedBoxId}
            setActivePart={s.setActivePart}
            setSelectedKey={s.setSelectedKey}
            paletteSections={PALETTE_SECTIONS}
            electricalPaletteEntries={s.electricalPaletteEntries}
            globalUsedByConfig={s.globalUsedByConfig}
            handleAddComponent={s.handleAddComponent}
          />

          <ModuleWiringCanvas2D
            t={t}
            svgRef={s.svgRef}
            baseBox={s.baseBox}
            selectedBox={s.selectedBox}
            lowerBox={s.lowerBox}
            upperVirtualBox={s.upperVirtualBox}
            isUpperSelected={s.isUpperSelected}
            lowerDims={s.lowerDims}
            upperDims={s.upperDims}
            unfoldedLayout={s.unfoldedLayout}
            unfoldedBoxes={s.unfoldedBoxes}
            lowerAutoWireRoutes={s.lowerAutoWireRoutes}
            upperAutoWireRoutes={s.upperAutoWireRoutes}
            crossLevelRoutes={s.crossLevelRoutes}
            focusedFace={s.focusedFace}
            setFocusedFace={s.setFocusedFace}
            setActiveFaceForAdd={s.setActiveFaceForAdd}
            setActivePart={s.setActivePart}
            selectedKey={s.selectedKey}
            setSelectedKey={s.setSelectedKey}
            hoveredKey={s.hoveredKey}
            setHoveredKey={s.setHoveredKey}
            hoveredWireId={s.hoveredWireId}
            setHoveredWireId={s.setHoveredWireId}
            zoom2d={s.zoom2d}
            pan2d={s.pan2d}
            panning2d={s.panning2d}
            setPanning2d={s.setPanning2d}
            dragging={s.dragging}
            setDragging={s.setDragging}
            apply2dZoom={s.apply2dZoom}
            reset2dView={s.reset2dView}
            handleSvgPointerMove={s.handleSvgPointerMove}
            handleSvgPointerUp={s.handleSvgPointerUp}
            clientToSvgMm={s.clientToSvgMm}
            resolveItemUV={s.resolveItemUV}
            getItemDimsMm={s.getItemDimsMm}
            setHoverInfo={s.setHoverInfo}
            activeMpptPresetId={s.activeMpptPresetId}
            activeB2bPresetId={s.activeB2bPresetId}
            inverterPresets={s.inverterPresets}
            activeInverterPresetId={s.activeInverterPresetId}
          />

          <div
            style={{
              position: 'relative',
              width: `${s.preview3dWidth}px`,
              flexShrink: 0,
              minWidth: '220px',
              minHeight: 0,
              borderRight: `1px solid ${t.border}`,
            }}
          >
            <SidebarResizer
              side="right"
              width={s.preview3dWidth}
              setWidth={s.setPreview3dWidth}
              minWidth={220}
              maxWidth={900}
            />
            <Module3DPreview
              key={s.baseBox.id}
              box={s.baseBox}
              boxWMm={s.boxDims.baseWMm}
              boxLMm={s.boxDims.baseLMm}
              boxHMm={s.boxDims.baseHMm}
              internalGrid={s.internalGrid}
              selectedKey={s.selectedKey}
            />
          </div>

          <ModuleWiringInspector
            t={t}
            isLight={isLight}
            rightPanelWidth={s.rightPanelWidth}
            setRightPanelWidth={s.setRightPanelWidth}
            selectedItem={s.selectedItem}
            selectedMeta={s.selectedMeta}
            selectedUV={s.selectedUV}
            selectedKey={s.selectedKey}
            setSelectedKey={s.setSelectedKey}
            selectedBox={s.selectedBox}
            baseBox={s.baseBox}
            lowerBox={s.lowerBox ?? undefined}
            upperVirtualBox={s.upperVirtualBox ?? undefined}
            isUpperSelected={s.isUpperSelected}
            inverterPresets={s.inverterPresets}
            activeInverterPresetId={s.activeInverterPresetId}
            selectInverterPreset={s.selectInverterPreset}
            mpptPresets={s.mpptPresets}
            activeMpptPresetId={s.activeMpptPresetId}
            selectMpptPreset={s.selectMpptPreset}
            b2bPresets={s.b2bPresets}
            activeB2bPresetId={s.activeB2bPresetId}
            selectB2bPreset={s.selectB2bPreset}
            autoWireRoutes={s.autoWireRoutes}
            handleRemoveItem={s.handleRemoveItem}
            handleUpdateItem={s.handleUpdateItem}
            handleReorderAttachedBreaker={s.handleReorderAttachedBreaker}
            handleTransferItemPart={s.handleTransferItemPart}
            getItemWiringSummary={s.getItemWiringSummary}
            setInternalBoxes={s.setInternalBoxes}
            electricalPaletteEntries={s.electricalPaletteEntries}
            globalUsedByConfig={s.globalUsedByConfig}
            handleAddComponent={s.handleAddComponent}
          />
        </div>
      )}
    </div>
  );
};
