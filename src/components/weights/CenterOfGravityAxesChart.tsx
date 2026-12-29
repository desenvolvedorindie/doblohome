import React, { useState, useMemo } from 'react';
import { WeightBalanceSummary, WeightCategory } from '../../utils/weightCalculator';
import { CabinCargoItem, InternalBoxItem, InternalGridConfig } from '../../types';
import { getInternalLayoutPlanMm } from '../../utils/furnitureWeightCalculator';
import { SsfRiskDetailModal } from './SsfRiskDetailModal';
import { useIsLightTheme } from '../../hooks/useAppTheme';
import {
  ActiveCgView,
  ALL_CATEGORIES,
  CATEGORY_STYLE,
  computeItemDeltaYMm,
} from './cg-chart/cgAxesChartTypes';
import { CgSideAxesChart } from './cg-chart/CgSideAxesChart';
import { CgTopAxesChart } from './cg-chart/CgTopAxesChart';
import { CgFrontRolloverChart } from './cg-chart/CgFrontRolloverChart';
import { CgThreeAxesDetailedTable } from './cg-chart/CgThreeAxesDetailedTable';
import { CgCabinPositionPanel } from './cg-chart/CgCabinPositionPanel';

interface CenterOfGravityAxesChartProps {
  summary: WeightBalanceSummary;
  onOpenSsfDetail?: () => void;
  cabinCargoItems?: CabinCargoItem[];
  onUpdateCabinCargoItem?: (id: string, updates: Partial<CabinCargoItem>) => void;
  onOpenCabinItemsModal?: () => void;
  internalGrid?: InternalGridConfig;
  internalBoxes?: InternalBoxItem[];
}

type ActiveView = ActiveCgView;

export const CenterOfGravityAxesChart: React.FC<CenterOfGravityAxesChartProps> = ({
  summary,
  onOpenSsfDetail,
  cabinCargoItems = [],
  onUpdateCabinCargoItem,
  onOpenCabinItemsModal,
  internalGrid,
  internalBoxes = [],
}) => {
  const [activeView, setActiveView] = useState<ActiveView>('side');
  const [localSsfModalOpen, setLocalSsfModalOpen] = useState(false);
  const [selectedCabinItemId, setSelectedCabinItemId] = useState<string | null>(null);
  const [showAllItemsCg, setShowAllItemsCg] = useState<boolean>(true);
  const [showVehicleBaseCg, setShowVehicleBaseCg] = useState<boolean>(true);
  const [enabledCategories, setEnabledCategories] = useState<Record<WeightCategory, boolean>>({
    roof: true,
    furniture: true,
    electrical: true,
    appliances: true,
    water: true,
    occupants: true,
    cabin_cargo: true,
    hitch: true,
  });
  const [inspectedItemId, setInspectedItemId] = useState<string | null>(null);
  const [hoveredItemId, setHoveredItemId] = useState<string | null>(null);

  const handleOpenModal = onOpenSsfDetail || (() => setLocalSsfModalOpen(true));
  const { cg, floorSharePct, roofSharePct } = summary;
  const effectiveSelectedId =
    selectedCabinItemId && cabinCargoItems.some((it) => it.id === selectedCabinItemId)
      ? selectedCabinItemId
      : cabinCargoItems[0]?.id ?? null;
  const activeSelectedCabinItem = cabinCargoItems.find((it) => it.id === effectiveSelectedId) || null;
  const effectiveSsf = cg.effectiveLateralSsf ?? cg.staticStabilityFactor;
  const isLight = useIsLightTheme();
  const effectiveRollover = cg.effectiveRolloverAngleDeg ?? cg.rolloverAngleDeg;

  const furniturePlan = useMemo(
    () => (internalGrid ? getInternalLayoutPlanMm(internalGrid, internalBoxes) : null),
    [internalGrid, internalBoxes]
  );

  const allPlottableItems = useMemo(
    () =>
      summary.items
        .filter((it) => it.totalWeightKg > 0 && Boolean(it.coords))
        // Desenha os maiores atrÃ¡s e os menores na frente para facilitar clique/hover
        .sort((a, b) => b.totalWeightKg - a.totalWeightKg),
    [summary.items]
  );

  const visiblePlotItems = useMemo(() => {
    if (!showAllItemsCg) {
      return allPlottableItems.filter((it) => it.category === 'cabin_cargo');
    }
    return allPlottableItems.filter((it) => enabledCategories[it.category]);
  }, [allPlottableItems, showAllItemsCg, enabledCategories]);

  const activeInspectedId = hoveredItemId || inspectedItemId;
  const inspectedItem = useMemo(
    () => allPlottableItems.find((it) => it.id === activeInspectedId) || null,
    [allPlottableItems, activeInspectedId]
  );

  const toggleCategory = (cat: WeightCategory) => {
    setEnabledCategories((prev) => ({ ...prev, [cat]: !prev[cat] }));
  };

  const combined = cg.combinedCg;
  const payload = cg.payloadCg;

  // Cor do status de estabilidade
  const statusColor =
    cg.stabilityRating === 'excellent'
      ? '#34d399'
      : cg.stabilityRating === 'good'
      ? '#38bdf8'
      : cg.stabilityRating === 'warning'
      ? '#f59e0b'
      : '#f87171';

  return (
    <div
      style={{
        background: isLight ? '#ffffff' : '#111827',
        border: isLight ? '1px solid #cbd5e1' : '1px solid #1f2937',
        borderRadius: '12px',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
        boxShadow: isLight ? '0 4px 16px rgba(15, 23, 42, 0.08)' : '0 4px 16px rgba(0,0,0,0.3)',
      }}
    >
      {/* â”€â”€ CabeÃ§alho do Card com Seletor de Vistas â”€â”€ */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '13px', fontWeight: 800, color: isLight ? '#0f172a' : '#f1f5f9', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Centro de Gravidade &amp; Massa
          </span>
          <button
            type="button"
            onClick={handleOpenModal}
            style={{
              fontSize: '10.5px',
              fontWeight: 700,
              padding: '2px 8px',
              borderRadius: '999px',
              background: `${statusColor}22`,
              color: statusColor,
              border: `1px solid ${statusColor}55`,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px'
            }}
            title="Clique para ver o detalhamento completo do Fator de Estabilidade EstÃ¡tica (SSF)"
          >
            <span>
              {cg.stabilityRating === 'excellent'
                ? 'â— Excelente Estabilidade'
                : cg.stabilityRating === 'good'
                ? 'â— Boa Estabilidade'
                : cg.stabilityRating === 'warning'
                ? 'â–² AtenÃ§Ã£o Vento Lateral'
                : 'âš ï¸ Alto Risco Tombamento'}
            </span>
            <span style={{ fontSize: '9px', opacity: 0.85 }}>ðŸ”</span>
          </button>
        </div>

        {/* Abas / Modos de visualizaÃ§Ã£o */}
        <div
          style={{
            display: 'flex',
            background: isLight ? '#f1f5f9' : '#0f172a',
            padding: '3px',
            borderRadius: '8px',
            border: isLight ? '1px solid #cbd5e1' : '1px solid #1e293b',
            gap: '2px',
          }}
        >
          <button
            type="button"
            onClick={() => setActiveView('side')}
            style={{
              border: 'none',
              background: activeView === 'side' ? '#2563eb' : 'transparent',
              color: activeView === 'side' ? '#fff' : (isLight ? '#475569' : '#94a3b8'),
              padding: '4px 10px',
              fontSize: '11px',
              fontWeight: 600,
              borderRadius: '6px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              transition: 'all 0.15s ease',
            }}
            title="Vista Lateral: Eixo Z (Longitudinal) Ã— Eixo Y (Vertical/Altura)"
          >
            <span>ðŸ“</span> Vista Lateral (Z Ã— Y)
          </button>
          <button
            type="button"
            onClick={() => setActiveView('top')}
            style={{
              border: 'none',
              background: activeView === 'top' ? '#2563eb' : 'transparent',
              color: activeView === 'top' ? '#fff' : (isLight ? '#475569' : '#94a3b8'),
              padding: '4px 10px',
              fontSize: '11px',
              fontWeight: 600,
              borderRadius: '6px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              transition: 'all 0.15s ease',
            }}
            title="Vista Superior: Eixo X (Lateral) Ã— Eixo Z (Longitudinal)"
          >
            <span>ðŸ§­</span> Vista Superior (X Ã— Z)
          </button>
          <button
            type="button"
            onClick={() => setActiveView('front')}
            style={{
              border: 'none',
              background: activeView === 'front' ? '#2563eb' : 'transparent',
              color: activeView === 'front' ? '#fff' : (isLight ? '#475569' : '#94a3b8'),
              padding: '4px 10px',
              fontSize: '11px',
              fontWeight: 600,
              borderRadius: '6px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              transition: 'all 0.15s ease',
            }}
            title="Vista Frontal / Rolagem: Eixo X (Lateral) Ã— Eixo Y (Altura)"
          >
            <span>ðŸ›ž</span> Tombamento (X Ã— Y)
          </button>
          <button
            type="button"
            onClick={() => setActiveView('summary')}
            style={{
              border: 'none',
              background: activeView === 'summary' ? '#2563eb' : 'transparent',
              color: activeView === 'summary' ? '#fff' : (isLight ? '#475569' : '#94a3b8'),
              padding: '4px 10px',
              fontSize: '11px',
              fontWeight: 600,
              borderRadius: '6px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              transition: 'all 0.15s ease',
            }}
            title="Tabela de Cotas e Resumo dos 3 Eixos"
          >
            <span>ðŸ“Š</span> Cotas dos 3 Eixos
          </button>
        </div>
      </div>

      {/* â”€â”€ Painel de Indicadores RÃ¡pidos (Resumo) â”€â”€ */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
          gap: '8px',
          background: isLight ? '#f8fafc' : '#090d16',
          padding: '10px 14px',
          borderRadius: '8px',
          border: isLight ? '1px solid #e2e8f0' : '1px solid #1e293b',
        }}
      >
        <div>
          <div style={{ fontSize: '10.5px', color: isLight ? '#475569' : '#64748b' }}>Eixo Y (Altura Solo)</div>
          <div style={{ fontSize: '15px', fontWeight: 800, color: statusColor }}>
            {combined.yMm} mm <span style={{ fontSize: '11px', fontWeight: 500, color: isLight ? '#475569' : '#94a3b8' }}>({combined.yM.toFixed(2)}m)</span>
          </div>
          <div style={{ fontSize: '10px', color: isLight ? '#334155' : '#94a3b8', marginTop: '2px' }}>
            Piso: <strong style={{ color: isLight ? '#0284c7' : '#38bdf8' }}>{floorSharePct}%</strong> | Teto: <strong style={{ color: roofSharePct > 30 ? '#d97706' : (isLight ? '#059669' : '#34d399') }}>{roofSharePct}%</strong>
          </div>
        </div>

        <div>
          <div style={{ fontSize: '10.5px', color: isLight ? '#475569' : '#64748b' }}>Eixo X (BalanÃ§o Lateral)</div>
          <div style={{ fontSize: '15px', fontWeight: 800, color: Math.abs(combined.xMm) < 25 ? (isLight ? '#059669' : '#34d399') : '#d97706' }}>
            {combined.xMm === 0 ? '0 mm (SimÃ©trico)' : `${Math.abs(combined.xMm)} mm ${combined.xMm > 0 ? 'Dir (Pass.)' : 'Esq (Mot.)'}`}
          </div>
          <div style={{ fontSize: '10px', color: isLight ? '#334155' : '#94a3b8', marginTop: '2px' }}>
            Esq: <strong>{cg.leftSidePct}%</strong> | Dir: <strong>{cg.rightSidePct}%</strong>
          </div>
        </div>

        <div>
          <div style={{ fontSize: '10.5px', color: isLight ? '#475569' : '#64748b' }}>Eixo Z (Entre-Eixos)</div>
          <div style={{ fontSize: '15px', fontWeight: 800, color: isLight ? '#0284c7' : '#38bdf8' }}>
            {combined.zMm > 0 ? `+${combined.zMm} mm (Frente)` : `${combined.zMm} mm (TrÃ¡s)`}
          </div>
          <div style={{ fontSize: '10px', color: isLight ? '#334155' : '#94a3b8', marginTop: '2px' }}>
            Diant: <strong>{cg.frontAxlePct}%</strong> | Tras: <strong>{cg.rearAxlePct}%</strong>
          </div>
        </div>

        <div>
          <div style={{ fontSize: '10.5px', color: isLight ? '#475569' : '#64748b' }}>Ã‚ngulo Tombamento (SSF)</div>
          <div style={{ fontSize: '15px', fontWeight: 800, color: effectiveRollover >= 49 ? (isLight ? '#059669' : '#34d399') : effectiveRollover >= 45 ? (isLight ? '#0284c7' : '#38bdf8') : '#d97706' }}>
            {effectiveRollover}Â° <span style={{ fontSize: '11px', fontWeight: 500, color: isLight ? '#475569' : '#94a3b8' }}>(SSF {effectiveSsf}{effectiveSsf < cg.staticStabilityFactor ? ` / nom. ${cg.staticStabilityFactor}` : ''})</span>
          </div>
          <div style={{ fontSize: '10px', color: isLight ? '#334155' : '#94a3b8', marginTop: '2px' }}>
            PadrÃ£o SAE J670 / NHTSA
          </div>
        </div>
      </div>

      {/* â”€â”€ Barra de Camadas: VisualizaÃ§Ã£o do CG de Todos os Itens â”€â”€ */}
      {activeView !== 'summary' && (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            background: isLight ? '#f8fafc' : '#090d16',
            padding: '8px 12px',
            borderRadius: '8px',
            border: isLight ? '1px solid #e2e8f0' : '1px solid #1e293b',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setShowAllItemsCg((v) => !v)}
                style={{
                  padding: '3px 9px',
                  borderRadius: '999px',
                  fontSize: '10.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  border: `1px solid ${showAllItemsCg ? '#0284c7' : (isLight ? '#cbd5e1' : '#334155')}`,
                  background: showAllItemsCg ? (isLight ? 'rgba(14, 165, 233, 0.14)' : 'rgba(56, 189, 248, 0.2)') : (isLight ? '#ffffff' : '#0f172a'),
                  color: showAllItemsCg ? (isLight ? '#0369a1' : '#bae6fd') : (isLight ? '#475569' : '#94a3b8'),
                }}
                title="Exibir ou ocultar o ponto de Centro de Gravidade de todos os itens do veÃ­culo"
              >
                ðŸ“ CG de Todos os Itens ({visiblePlotItems.length}/{allPlottableItems.length})
              </button>

              <button
                type="button"
                onClick={() => setShowVehicleBaseCg((v) => !v)}
                style={{
                  padding: '3px 8px',
                  borderRadius: '999px',
                  fontSize: '10px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  border: `1px solid ${showVehicleBaseCg ? '#94a3b8' : (isLight ? '#cbd5e1' : '#334155')}`,
                  background: showVehicleBaseCg ? (isLight ? 'rgba(148, 163, 184, 0.22)' : 'rgba(148, 163, 184, 0.16)') : (isLight ? '#ffffff' : '#0f172a'),
                  color: showVehicleBaseCg ? (isLight ? '#0f172a' : '#e2e8f0') : '#64748b',
                }}
                title="Mostrar ponto do CG original de fÃ¡brica da DoblÃ² vazia (1.250 kg)"
              >
                ðŸš— Tara DoblÃ² (1250kg)
              </button>

              {showAllItemsCg &&
                ALL_CATEGORIES.map((cat) => {
                  const count = allPlottableItems.filter((it) => it.category === cat).length;
                  if (count === 0) return null;
                  const meta = CATEGORY_STYLE[cat];
                  const active = enabledCategories[cat];
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleCategory(cat)}
                      style={{
                        padding: '2px 8px',
                        borderRadius: '999px',
                        fontSize: '10px',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        border: `1px solid ${active ? `${meta.color}88` : (isLight ? '#cbd5e1' : '#1e293b')}`,
                        background: active ? `${meta.color}22` : (isLight ? '#ffffff' : '#0b1120'),
                        color: active ? (isLight ? '#0f172a' : '#f1f5f9') : '#64748b',
                        opacity: active ? 1 : 0.65,
                      }}
                      title={`Alternar visibilidade dos itens da categoria ${meta.label}`}
                    >
                      <span
                        style={{
                          width: '7px',
                          height: '7px',
                          borderRadius: '50%',
                          background: meta.color,
                          display: 'inline-block',
                        }}
                      />
                      <span>{meta.label}</span>
                      <span style={{ opacity: 0.75 }}>({count})</span>
                    </button>
                  );
                })}
            </div>
            <span style={{ fontSize: '10px', color: isLight ? '#475569' : '#64748b' }}>
              Tamanho do ponto = massa â€¢ Passe o mouse ou clique para inspecionar
            </span>
          </div>
        </div>
      )}

      {/* â”€â”€ ÃREA PRINCIPAL DO GRÃFICO DE EIXOS (SVG) â”€â”€ */}
      <div
        style={{
          background: isLight ? '#f8fafc' : '#070b12',
          border: isLight ? '1px solid #cbd5e1' : '1px solid #1e293b',
          borderRadius: '10px',
          padding: '12px',
          position: 'relative',
          overflow: 'hidden',
          minHeight: '260px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
        }}
      >
        {activeView === 'side' && (
          <CgSideAxesChart
            combined={combined}
            payload={payload}
            cg={cg}
            roofSharePct={roofSharePct}
            plotItems={visiblePlotItems}
            furnitureBoxes={furniturePlan?.boxes}
            showVehicleBaseCg={showVehicleBaseCg}
            selectedCabinItemId={effectiveSelectedId}
            activeInspectedId={activeInspectedId}
            onHoverItem={setHoveredItemId}
            onSelectItem={(id) => {
              setInspectedItemId((prev) => (prev === id ? null : id));
              if (id.startsWith('cabin_item_')) {
                setSelectedCabinItemId(id.replace('cabin_item_', ''));
              }
            }}
            onClickPlace={(zMm, yMm) => {
              if (activeSelectedCabinItem && onUpdateCabinCargoItem) {
                onUpdateCabinCargoItem(activeSelectedCabinItem.id, {
                  posZMm: Math.max(-1400, Math.min(350, zMm)),
                  posYMm: Math.max(520, Math.min(1450, yMm)),
                });
              }
            }}
          />
        )}

        {activeView === 'top' && (
          <CgTopAxesChart
            combined={combined}
            payload={payload}
            cg={cg}
            plotItems={visiblePlotItems}
            furniturePlan={furniturePlan}
            showVehicleBaseCg={showVehicleBaseCg}
            selectedCabinItemId={effectiveSelectedId}
            activeInspectedId={activeInspectedId}
            onHoverItem={setHoveredItemId}
            onSelectItem={(id) => {
              setInspectedItemId((prev) => (prev === id ? null : id));
              if (id.startsWith('cabin_item_')) {
                setSelectedCabinItemId(id.replace('cabin_item_', ''));
              }
            }}
            onClickPlace={(zMm, xMm) => {
              if (activeSelectedCabinItem && onUpdateCabinCargoItem) {
                onUpdateCabinCargoItem(activeSelectedCabinItem.id, {
                  posZMm: Math.max(-1400, Math.min(350, zMm)),
                  posXMm: Math.max(-600, Math.min(600, xMm)),
                });
              }
            }}
          />
        )}

        {activeView === 'front' && (
          <CgFrontRolloverChart
            combined={combined}
            cg={cg}
            plotItems={visiblePlotItems}
            showVehicleBaseCg={showVehicleBaseCg}
            selectedCabinItemId={effectiveSelectedId}
            activeInspectedId={activeInspectedId}
            onHoverItem={setHoveredItemId}
            onSelectItem={(id) => {
              setInspectedItemId((prev) => (prev === id ? null : id));
              if (id.startsWith('cabin_item_')) {
                setSelectedCabinItemId(id.replace('cabin_item_', ''));
              }
            }}
          />
        )}

        {activeView === 'summary' && (
          <CgThreeAxesDetailedTable
            combined={combined}
            payload={payload}
            cg={cg}
            roofSharePct={roofSharePct}
            floorSharePct={floorSharePct}
            allItems={allPlottableItems}
            activeTotalKg={summary.activeTotalKg}
          />
        )}
      </div>

      {/* â”€â”€ Barra de InspeÃ§Ã£o do Item Focado (Fixa abaixo do grÃ¡fico, sem mover a tela) â”€â”€ */}
      {activeView !== 'summary' && (
        <div
          style={{
            minHeight: '38px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
            padding: '6px 12px',
            borderRadius: '8px',
            background: '#090d16',
            border: `1px solid ${
              inspectedItem ? `${CATEGORY_STYLE[inspectedItem.category].color}66` : '#1e293b'
            }`,
            fontSize: '11px',
            boxSizing: 'border-box',
          }}
        >
          {inspectedItem && inspectedItem.coords ? (
            (() => {
              const meta = CATEGORY_STYLE[inspectedItem.category];
              const deltaY = computeItemDeltaYMm(inspectedItem, summary.activeTotalKg, combined.yM);
              const sharePct =
                summary.activeTotalKg > 0
                  ? (inspectedItem.totalWeightKg / summary.activeTotalKg) * 100
                  : 0;
              const xMm = Math.round(inspectedItem.coords.x * 1000);
              const yMm = Math.round(inspectedItem.coords.y * 1000);
              const zMm = Math.round(inspectedItem.coords.z * 1000);
              return (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '14px' }}>{inspectedItem.icon || meta.icon}</span>
                    <strong style={{ color: '#f8fafc' }}>{inspectedItem.name}</strong>
                    <span
                      style={{
                        fontSize: '9.5px',
                        fontWeight: 700,
                        padding: '1px 6px',
                        borderRadius: '4px',
                        background: `${meta.color}25`,
                        color: meta.color,
                      }}
                    >
                      {meta.label}
                    </span>
                    <span style={{ color: '#94a3b8' }}>{inspectedItem.location}</span>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '10.5px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <strong style={{ color: '#38bdf8' }}>
                      {inspectedItem.totalWeightKg} kg ({sharePct.toFixed(1)}%)
                    </strong>
                    <span style={{ color: '#cbd5e1' }}>
                      X:{xMm >= 0 ? `+${xMm}` : xMm} â€¢ Y:{yMm} â€¢ Z:{zMm >= 0 ? `+${zMm}` : zMm} mm
                    </span>
                    <strong
                      style={{
                        color: deltaY > 0 ? '#f87171' : deltaY < 0 ? '#34d399' : '#94a3b8',
                      }}
                    >
                      Î”Y CG: {deltaY > 0 ? `+${deltaY} mm â–²` : deltaY < 0 ? `${deltaY} mm â–¼` : '0 mm'}
                    </strong>
                    {inspectedItemId && (
                      <button
                        type="button"
                        onClick={() => setInspectedItemId(null)}
                        style={{
                          border: 'none',
                          background: 'transparent',
                          color: '#94a3b8',
                          cursor: 'pointer',
                          fontSize: '11px',
                          padding: '0 2px',
                        }}
                        title="Limpar seleÃ§Ã£o"
                      >
                        âœ•
                      </button>
                    )}
                  </div>
                </>
              );
            })()
          ) : (
            <span style={{ color: '#64748b', fontSize: '11px' }}>
              ðŸ” Passe o mouse ou clique em qualquer ponto no grÃ¡fico acima para inspecionar peso, coordenadas X / Y / Z e impacto Î”Y no CG.
            </span>
          )}
        </div>
      )}

      {/* â”€â”€ Posicionamento Interativo dos Itens no Interior da DoblÃ² nos Eixos â”€â”€ */}
      {onUpdateCabinCargoItem && (
        <CgCabinPositionPanel
          cabinCargoItems={cabinCargoItems}
          activeView={activeView}
          effectiveSelectedId={effectiveSelectedId}
          activeSelectedCabinItem={activeSelectedCabinItem}
          setSelectedCabinItemId={setSelectedCabinItemId}
          onUpdateCabinCargoItem={onUpdateCabinCargoItem}
          onOpenCabinItemsModal={onOpenCabinItemsModal}
        />
      )}

      {/* â”€â”€ Nota TÃ©cnica e RecomendaÃ§Ãµes â”€â”€ */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '8px',
          fontSize: '11px',
          color: '#94a3b8',
          background: '#0b1120',
          padding: '8px 12px',
          borderRadius: '6px',
          border: '1px solid #1e293b',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: '260px' }}>
          <span style={{ fontSize: '14px' }}>
            {cg.stabilityRating === 'excellent' ? 'ðŸ›¡ï¸' : cg.stabilityRating === 'good' ? 'â„¹ï¸' : 'âš ï¸'}
          </span>
          <span style={{ lineHeight: '1.4' }}>
            {cg.stabilityMessage} {roofSharePct > 25 && 'Recomenda-se manter o peso do teto abaixo de 25% do total para maior estabilidade contra ventos cruzados.'}
          </span>
        </div>

        <button
          type="button"
          className="welcome-btn"
          onClick={handleOpenModal}
          style={{
            padding: '4px 10px',
            fontSize: '10.5px',
            fontWeight: 800,
            background: cg.stabilityRating === 'critical' ? 'rgba(239, 68, 68, 0.25)' : 'rgba(56, 189, 248, 0.15)',
            borderColor: cg.stabilityRating === 'critical' ? '#ef4444' : '#38bdf8',
            color: cg.stabilityRating === 'critical' ? '#fca5a5' : '#38bdf8',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            minWidth: 'auto',
            height: '28px'
          }}
          title="Ver detalhamento completo do Fator de Estabilidade EstÃ¡tica (SSF)"
        >
          <span>ðŸ”</span>
          <span>Detalhamento SSF &amp; Risco</span>
        </button>
      </div>

      <SsfRiskDetailModal
        isOpen={localSsfModalOpen}
        onClose={() => setLocalSsfModalOpen(false)}
        summary={summary}
      />
    </div>
  );
};
