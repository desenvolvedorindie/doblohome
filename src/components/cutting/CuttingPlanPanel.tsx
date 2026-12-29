import React, { useMemo, useState } from 'react';
import { CuttingPlanPanelProps } from './types';
import { useCuttingPlan } from './useCuttingPlan';
import { CuttingToolbar, CuttingElementLegend, CuttingElementCategory } from './CuttingToolbar';
import { CuttingSheetNav } from './CuttingSheetNav';
import { CuttingSvgCanvas } from './CuttingSvgCanvas';
import { CuttingPieceInspector } from './CuttingPieceInspector';
import { printCuttingPlan } from '../../utils/printCuttingPlan';
import { optimizeLinearBarCuts, LinearBarCutSegment } from '../../utils/woodUtils';
import { computeDobloExposedPaintAreaM2 } from '../../utils/paintAreaUtils';
import { useIsLightTheme } from '../../hooks/useAppTheme';

type BarFaceView = 'all' | 'front' | 'back' | 'top' | 'bottom';
const BAR_FACE_ITEMS: Array<{ id: BarFaceView; label: string }> = [
  { id: 'all', label: 'Todas (4)' },
  { id: 'front', label: 'Frente' },
  { id: 'back', label: 'Trás' },
  { id: 'top', label: 'Topo' },
  { id: 'bottom', label: 'Base' }
];

const BAR_SEGMENT_COLORS = [
  '#d97706',
  '#b45309',
  '#0284c7',
  '#059669',
  '#7c3aed',
  '#db2777',
  '#0d9488',
  '#ca8a04'
];

export const CuttingPlanPanel: React.FC<CuttingPlanPanelProps> = ({
  woodCutGroups,
  selectedPieceKey,
  onSelectPiece,
  activeGroupKey: externalActiveGroupKey,
  onSelectGroupKey: onExternalSelectGroupKey
}) => {
  const isLight = useIsLightTheme();
  const {
    sheetStandard,
    setSheetStandard,
    customSheetW,
    setCustomSheetW,
    customSheetH,
    setCustomSheetH,
    sheetWidthMm,
    sheetHeightMm,
    kerfMm,
    setKerfMm,
    marginMm,
    setMarginMm,
    allowRotation,
    setAllowRotation,
    showMachining,
    setShowMachining,
    showCutLines,
    setShowCutLines,
    visibleElements,
    toggleElement,
    materialGroups,
    activeGroupKey,
    setActiveGroupKey,
    activeGroup,
    currentPlan,
    currentSheet,
    activeSheetIdx,
    setActiveSheetIdx,
    selectedPlacedPieceId,
    selectedPiece,
    svgRef,
    draggingPieceId,
    dragPos,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handleRotateSelectedPiece,
    handleMovePieceToSheet,
    handleReoptimize,
    handleAddBlankSheet,
    getAllPlansForPrint
  } = useCuttingPlan(
    woodCutGroups,
    selectedPieceKey,
    onSelectPiece,
    externalActiveGroupKey,
    onExternalSelectGroupKey
  );

  const isSolidWoodActive = Boolean(activeGroup?.isSolidWood);
  const [faceView, setFaceView] = useState<BarFaceView>('all');

  const paintArea = useMemo(
    () => computeDobloExposedPaintAreaM2(woodCutGroups),
    [woodCutGroups]
  );
  const activeGroupPaintM2 = paintArea.byGroup[activeGroupKey];

  const linearBarPlans = useMemo(() => {
    if (!isSolidWoodActive || !activeGroup) return [];
    const barLengthMm =
      sheetStandard === 'barrote_6000'
        ? 6000
        : sheetStandard === 'barrote_2500'
          ? 2500
          : sheetStandard === 'barrote_2000'
            ? 2000
            : sheetStandard === 'barrote_3000'
              ? 3000
              : activeGroup.isMetalBar
                ? 6000
                : 3000;
    const segments: LinearBarCutSegment[] = activeGroup.pieces.map((p) => ({
      id: p.id,
      pieceId: p.pieceId,
      label: p.label,
      moduleName: p.moduleName,
      lengthMm: Math.round(Math.max(p.lengthMm, p.widthMm)),
      widthMm: Math.round(Math.min(p.lengthMm, p.widthMm))
    }));
    return optimizeLinearBarCuts(segments, barLengthMm, kerfMm);
  }, [isSolidWoodActive, activeGroup, sheetStandard, kerfMm]);

  const linearSummary = useMemo(() => {
    if (linearBarPlans.length === 0) return null;
    const totalUsedMm = linearBarPlans.reduce((acc, b) => acc + b.usedMm, 0);
    const totalBarMm = linearBarPlans.reduce((acc, b) => acc + b.barLengthMm, 0);
    const avgEff = totalBarMm > 0 ? Math.round((totalUsedMm / totalBarMm) * 100) : 0;
    return {
      totalBars: linearBarPlans.length,
      barLengthM: linearBarPlans[0].barLengthMm / 1000,
      totalLinearM: totalUsedMm / 1000,
      avgEff
    };
  }, [linearBarPlans]);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        minHeight: '480px',
        background: isLight ? '#f8fafc' : 'rgba(11, 17, 32, 0.95)',
        borderRadius: '10px',
        border: isLight ? '1px solid #cbd5e1' : '1px solid rgba(245, 158, 11, 0.35)',
        padding: '12px',
        overflow: 'hidden',
        color: isLight ? '#0f172a' : '#f8fafc'
      }}
    >
      <CuttingToolbar
        sheetStandard={sheetStandard}
        onSheetStandardChange={setSheetStandard}
        customSheetW={customSheetW}
        customSheetH={customSheetH}
        onCustomSheetWChange={setCustomSheetW}
        onCustomSheetHChange={setCustomSheetH}
        kerfMm={kerfMm}
        onKerfChange={setKerfMm}
        marginMm={marginMm}
        onMarginChange={setMarginMm}
        allowRotation={allowRotation}
        onAllowRotationChange={setAllowRotation}
        showMachining={showMachining}
        onShowMachiningChange={setShowMachining}
        showCutLines={showCutLines}
        onShowCutLinesChange={setShowCutLines}
        onAddBlankSheet={handleAddBlankSheet}
        onReoptimize={handleReoptimize}
        onPrintPlan={!isSolidWoodActive && currentPlan ? () => printCuttingPlan(currentPlan) : undefined}
        onPrintAllPlans={() => {
          const { sheetPlans, linearGroups } = getAllPlansForPrint();
          printCuttingPlan(sheetPlans[0] ?? null, sheetPlans, linearGroups);
        }}
        materialGroups={materialGroups}
        activeGroupKey={activeGroupKey}
        onSelectGroupKey={(key) => {
          setActiveGroupKey(key);
          setActiveSheetIdx(0);
        }}
        hideMaterialGroups
      />

      {paintArea.totalM2 > 0 && (
        <div
          title="Área externa exposta para pintura/verniz (desconta faces coladas na lataria)"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
            marginBottom: '8px',
            padding: '5px 10px',
            borderRadius: '6px',
            background: isLight ? '#e0f2fe' : 'rgba(56, 189, 248, 0.12)',
            border: isLight ? '1px solid #7dd3fc' : '1px solid rgba(56, 189, 248, 0.35)',
            color: isLight ? '#0369a1' : '#bae6fd',
            fontSize: '11.5px'
          }}
        >
          <span>
            🎨 Área Exposta (Pintura/Verniz):{' '}
            {activeGroupPaintM2 !== undefined && (
              <>
                <strong>{activeGroupPaintM2.toFixed(2)} m²</strong> (grupo) •{' '}
              </>
            )}
            <strong>{paintArea.totalM2.toFixed(2)} m²</strong> total do projeto
          </span>
          <span style={{ fontSize: '10.5px', opacity: 0.85 }}>
            Chapas: {paintArea.sheetM2.toFixed(2)} m² • Maciça: {paintArea.lumberM2.toFixed(2)} m²
          </span>
        </div>
      )}

      {isSolidWoodActive && activeGroup ? (
        <div
          style={{
            flex: 1,
            minHeight: '260px',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            padding: '10px',
            background: isLight ? '#f1f5f9' : 'radial-gradient(ellipse at center, #1e293b 0%, #0f172a 100%)',
            borderRadius: '8px',
            border: isLight ? '1px solid #cbd5e1' : '1px solid rgba(245, 158, 11, 0.3)'
          }}
        >
          {/* Resumo de Barrotes Lineares */}
          {linearSummary && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '8px',
                padding: '8px 10px',
                background: isLight ? '#ffffff' : 'rgba(15, 23, 42, 0.85)',
                borderRadius: '6px',
                border: isLight ? '1px solid #f59e0b' : '1px solid rgba(245, 158, 11, 0.35)',
                fontSize: '11px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <strong style={{ color: isLight ? '#b45309' : '#fbbf24' }}>
                  {activeGroup.isMetalBar ? '🔩' : '🪵 Barrote'} {activeGroup.woodMaterial} {activeGroup.barWidthMm}×{activeGroup.thicknessMm} mm
                </strong>
                <span style={{ color: isLight ? '#334155' : '#cbd5e1' }}>
                  Comprimento Total: <strong style={{ color: isLight ? '#0284c7' : '#38bdf8' }}>{linearSummary.totalLinearM.toFixed(2)} m</strong>
                </span>
                <span style={{ color: isLight ? '#334155' : '#cbd5e1' }}>
                  • <strong>{linearSummary.totalBars}</strong>{' '}
                  {activeGroup.isMetalBar
                    ? (linearSummary.totalBars === 1 ? 'barra' : 'barras')
                    : (linearSummary.totalBars === 1 ? 'barrote' : 'barrotes')}{' '}
                  de {linearSummary.barLengthM.toFixed(2)} m
                </span>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', marginLeft: '6px' }}>
                  <span style={{ color: isLight ? '#475569' : '#94a3b8', fontWeight: 600 }}>Faces:</span>
                  {BAR_FACE_ITEMS.map((fv) => (
                    <button
                      key={fv.id}
                      type="button"
                      className={`btn-compact ${faceView === fv.id ? 'primary active' : ''}`}
                      onClick={() => setFaceView(fv.id)}
                      style={{ padding: '2px 7px', fontSize: '10px' }}
                    >
                      {fv.label}
                    </button>
                  ))}
                </div>
              </div>
              <span
                style={{
                  fontWeight: 800,
                  color: linearSummary.avgEff >= 80 ? (isLight ? '#059669' : '#34d399') : linearSummary.avgEff >= 60 ? (isLight ? '#b45309' : '#fbbf24') : (isLight ? '#dc2626' : '#f87171'),
                  fontFamily: 'var(--font-mono)'
                }}
              >
                Aproveitamento: {linearSummary.avgEff}%
              </span>
            </div>
          )}

          {/* Lista Visual 1D de cada Barrote */}
          {linearBarPlans.map((bar) => (
            <div
              key={bar.barIndex}
              style={{
                background: isLight ? '#ffffff' : 'rgba(15, 23, 42, 0.8)',
                border: isLight ? '1px solid #cbd5e1' : '1px solid rgba(148, 163, 184, 0.25)',
                borderRadius: '8px',
                padding: '8px 10px',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '10.5px' }}>
                <strong style={{ color: isLight ? '#0f172a' : '#f8fafc' }}>
                  Barrote #{bar.barIndex} ({(bar.barLengthMm / 1000).toFixed(2)} m)
                </strong>
                <div style={{ display: 'flex', gap: '10px', color: isLight ? '#475569' : '#94a3b8', fontFamily: 'var(--font-mono)' }}>
                  <span>Usado: <strong style={{ color: isLight ? '#0284c7' : '#38bdf8' }}>{bar.usedMm} mm</strong></span>
                  <span>Sobra: <strong style={{ color: isLight ? '#b45309' : '#fbbf24' }}>{bar.wasteMm} mm</strong></span>
                  <span>({bar.efficiencyPct}%)</span>
                </div>
              </div>

              {/* Barra(s) horizontal(is) proporcional(is) 1D por Face */}
              {(faceView === 'all'
                ? BAR_FACE_ITEMS.filter((f) => f.id !== 'all')
                : BAR_FACE_ITEMS.filter((f) => f.id === faceView)
              ).map((faceItem) => (
                <div key={faceItem.id} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span
                    style={{
                      width: 44,
                      fontSize: '9.5px',
                      fontWeight: 700,
                      color: isLight ? '#475569' : '#94a3b8',
                      textAlign: 'right',
                      flexShrink: 0
                    }}
                  >
                    {faceItem.label}
                  </span>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'stretch',
                      flex: 1,
                      height: faceView === 'all' ? '26px' : '44px',
                      background: 'rgba(2, 6, 23, 0.85)',
                      borderRadius: '6px',
                      border: '1px solid rgba(245, 158, 11, 0.45)',
                      overflow: 'hidden'
                    }}
                  >
                    {bar.segments.map((seg, sIdx) => {
                      const pct = (seg.lengthMm / bar.barLengthMm) * 100;
                      const isSel = selectedPieceKey === seg.pieceId;
                      const bgColor = BAR_SEGMENT_COLORS[sIdx % BAR_SEGMENT_COLORS.length];
                      const shortName = seg.label.includes('•')
                        ? seg.label.split('•').slice(1).join('•').trim().replace(/\s*\(\d+.*?\)$/, '')
                        : seg.label.replace(/\s*\(\d+.*?\)$/, '');
                      return (
                        <button
                          key={`${faceItem.id}-${seg.id}`}
                          type="button"
                          onClick={() => onSelectPiece?.(isSel ? null : seg.pieceId)}
                          title={`${faceItem.label}: ${seg.label} — ${seg.lengthMm} × ${seg.widthMm} × ${activeGroup.thicknessMm} mm`}
                          style={{
                            width: `${pct}%`,
                            minWidth: '22px',
                            background: bgColor,
                            border: isSel ? '2px solid #ffffff' : '1px solid rgba(15, 23, 42, 0.85)',
                            color: '#ffffff',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: '2px 4px',
                            cursor: 'pointer',
                            overflow: 'hidden',
                            boxShadow: isSel ? 'inset 0 0 0 2px #38bdf8' : 'none'
                          }}
                        >
                          <span
                            style={{
                              fontSize: '9.5px',
                              fontWeight: 800,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              maxWidth: '100%'
                            }}
                          >
                            {seg.lengthMm}mm
                          </span>
                          {faceView !== 'all' && pct >= 12 && (
                            <span
                              style={{
                                fontSize: '8.5px',
                                opacity: 0.9,
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                maxWidth: '100%'
                              }}
                            >
                              {shortName}
                            </span>
                          )}
                        </button>
                      );
                    })}
                    {bar.wasteMm > 0 && (
                      <div
                        style={{
                          flex: 1,
                          background:
                            'repeating-linear-gradient(45deg, rgba(148,163,184,0.08), rgba(148,163,184,0.08) 6px, rgba(15,23,42,0.4) 6px, rgba(15,23,42,0.4) 12px)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '9px',
                          color: '#94a3b8',
                          fontFamily: 'var(--font-mono)',
                          padding: '0 4px',
                          overflow: 'hidden'
                        }}
                      >
                        {bar.wasteMm >= 120 ? `Sobra ${bar.wasteMm}mm` : ''}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      ) : (
        <>
          {currentPlan && (
            <CuttingSheetNav
              currentPlan={currentPlan}
              currentSheet={currentSheet}
              activeSheetIdx={activeSheetIdx}
              onSelectSheetIdx={setActiveSheetIdx}
              onAddBlankSheet={handleAddBlankSheet}
            />
          )}

          {showMachining && (
            <CuttingElementLegend
              visibleElements={visibleElements}
              onToggleElement={toggleElement}
            />
          )}

          <CuttingSvgCanvas
            svgRef={svgRef}
            currentSheet={currentSheet}
            sheetWidthMm={sheetWidthMm}
            sheetHeightMm={sheetHeightMm}
            marginMm={marginMm}
            kerfMm={kerfMm}
            selectedPlacedPieceId={selectedPlacedPieceId}
            selectedPieceKey={selectedPieceKey}
            draggingPieceId={draggingPieceId}
            dragPos={dragPos}
            showMachining={showMachining}
            showCutLines={showCutLines}
            visibleElements={visibleElements}
            onPointerDownPiece={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
          />

          <CuttingPieceInspector
            selectedPiece={selectedPiece}
            currentPlan={currentPlan}
            activeSheetIdx={activeSheetIdx}
            kerfMm={kerfMm}
            marginMm={marginMm}
            onRotateSelectedPiece={handleRotateSelectedPiece}
            onMovePieceToSheet={handleMovePieceToSheet}
          />
        </>
      )}
    </div>
  );
};
