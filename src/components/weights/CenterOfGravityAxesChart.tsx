import React, { useState, useMemo } from 'react';
import { WeightBalanceSummary, InstalledWeightItem, WeightCategory } from '../../utils/weightCalculator';
import { CabinCargoItem, InternalBoxItem, InternalGridConfig } from '../../types';
import { resolveCabinCargoCoordsM } from '../../utils/installedItemsWeightCalculator';
import { getInternalLayoutPlanMm, InternalBoxPlanRectMm } from '../../utils/furnitureWeightCalculator';
import { SsfRiskDetailModal } from './SsfRiskDetailModal';

const CATEGORY_STYLE: Record<WeightCategory, { label: string; color: string; icon: string }> = {
  roof: { label: 'Teto & Rack', color: '#f59e0b', icon: '🏗️' },
  furniture: { label: 'Móveis', color: '#38bdf8', icon: '🗄️' },
  electrical: { label: 'Elétrica', color: '#10b981', icon: '⚡' },
  appliances: { label: 'Eletros', color: '#a78bfa', icon: '❄️' },
  water: { label: 'Água', color: '#06b6d4', icon: '💧' },
  occupants: { label: 'Ocupantes', color: '#ec4899', icon: '👥' },
  cabin_cargo: { label: 'Interior', color: '#f97316', icon: '🚐' },
  hitch: { label: 'Engate & Reboque', color: '#f59e0b', icon: '🪝' },
};

const ALL_CATEGORIES: WeightCategory[] = [
  'roof',
  'furniture',
  'electrical',
  'appliances',
  'water',
  'occupants',
  'cabin_cargo',
  'hitch',
];

const VEHICLE_BASE_CG = { x: 0.0, y: 0.62, z: 0.12, massKg: 1250 };

function getItemDotRadius(weightKg: number): number {
  return Math.max(4.2, Math.min(12.5, 3.6 + Math.sqrt(Math.max(0.1, weightKg)) * 0.9));
}

function computeItemDeltaYMm(
  item: InstalledWeightItem,
  activeTotalKg: number,
  combinedYM: number
): number {
  if (!item.coords || item.totalWeightKg <= 0) return 0;
  const totalMass = VEHICLE_BASE_CG.massKg + activeTotalKg;
  const massWithout = Math.max(1, totalMass - item.totalWeightKg);
  const yWithout = (totalMass * combinedYM - item.totalWeightKg * item.coords.y) / massWithout;
  return Math.round((combinedYM - yWithout) * 1000);
}

interface CenterOfGravityAxesChartProps {
  summary: WeightBalanceSummary;
  onOpenSsfDetail?: () => void;
  cabinCargoItems?: CabinCargoItem[];
  onUpdateCabinCargoItem?: (id: string, updates: Partial<CabinCargoItem>) => void;
  onOpenCabinItemsModal?: () => void;
  internalGrid?: InternalGridConfig;
  internalBoxes?: InternalBoxItem[];
}

type ActiveView = 'side' | 'top' | 'front' | 'summary';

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
  const effectiveRollover = cg.effectiveRolloverAngleDeg ?? cg.rolloverAngleDeg;

  const furniturePlan = useMemo(
    () => (internalGrid ? getInternalLayoutPlanMm(internalGrid, internalBoxes) : null),
    [internalGrid, internalBoxes]
  );

  const allPlottableItems = useMemo(
    () =>
      summary.items
        .filter((it) => it.totalWeightKg > 0 && Boolean(it.coords))
        // Desenha os maiores atrás e os menores na frente para facilitar clique/hover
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
        background: '#111827',
        border: '1px solid #1f2937',
        borderRadius: '12px',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
        boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
      }}
    >
      {/* ── Cabeçalho do Card com Seletor de Vistas ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '13px', fontWeight: 800, color: '#f1f5f9', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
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
            title="Clique para ver o detalhamento completo do Fator de Estabilidade Estática (SSF)"
          >
            <span>
              {cg.stabilityRating === 'excellent'
                ? '● Excelente Estabilidade'
                : cg.stabilityRating === 'good'
                ? '● Boa Estabilidade'
                : cg.stabilityRating === 'warning'
                ? '▲ Atenção Vento Lateral'
                : '⚠️ Alto Risco Tombamento'}
            </span>
            <span style={{ fontSize: '9px', opacity: 0.85 }}>🔍</span>
          </button>
        </div>

        {/* Abas / Modos de visualização */}
        <div
          style={{
            display: 'flex',
            background: '#0f172a',
            padding: '3px',
            borderRadius: '8px',
            border: '1px solid #1e293b',
            gap: '2px',
          }}
        >
          <button
            type="button"
            onClick={() => setActiveView('side')}
            style={{
              border: 'none',
              background: activeView === 'side' ? '#2563eb' : 'transparent',
              color: activeView === 'side' ? '#fff' : '#94a3b8',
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
            title="Vista Lateral: Eixo Z (Longitudinal) × Eixo Y (Vertical/Altura)"
          >
            <span>📐</span> Vista Lateral (Z × Y)
          </button>
          <button
            type="button"
            onClick={() => setActiveView('top')}
            style={{
              border: 'none',
              background: activeView === 'top' ? '#2563eb' : 'transparent',
              color: activeView === 'top' ? '#fff' : '#94a3b8',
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
            title="Vista Superior: Eixo X (Lateral) × Eixo Z (Longitudinal)"
          >
            <span>🧭</span> Vista Superior (X × Z)
          </button>
          <button
            type="button"
            onClick={() => setActiveView('front')}
            style={{
              border: 'none',
              background: activeView === 'front' ? '#2563eb' : 'transparent',
              color: activeView === 'front' ? '#fff' : '#94a3b8',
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
            title="Vista Frontal / Rolagem: Eixo X (Lateral) × Eixo Y (Altura)"
          >
            <span>🛞</span> Tombamento (X × Y)
          </button>
          <button
            type="button"
            onClick={() => setActiveView('summary')}
            style={{
              border: 'none',
              background: activeView === 'summary' ? '#2563eb' : 'transparent',
              color: activeView === 'summary' ? '#fff' : '#94a3b8',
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
            <span>📊</span> Cotas dos 3 Eixos
          </button>
        </div>
      </div>

      {/* ── Painel de Indicadores Rápidos (Resumo) ── */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
          gap: '8px',
          background: '#090d16',
          padding: '10px 14px',
          borderRadius: '8px',
          border: '1px solid #1e293b',
        }}
      >
        <div>
          <div style={{ fontSize: '10.5px', color: '#64748b' }}>Eixo Y (Altura Solo)</div>
          <div style={{ fontSize: '15px', fontWeight: 800, color: statusColor }}>
            {combined.yMm} mm <span style={{ fontSize: '11px', fontWeight: 500, color: '#94a3b8' }}>({combined.yM.toFixed(2)}m)</span>
          </div>
          <div style={{ fontSize: '10px', color: '#94a3b8', marginTop: '2px' }}>
            Piso: <strong style={{ color: '#38bdf8' }}>{floorSharePct}%</strong> | Teto: <strong style={{ color: roofSharePct > 30 ? '#f59e0b' : '#34d399' }}>{roofSharePct}%</strong>
          </div>
        </div>

        <div>
          <div style={{ fontSize: '10.5px', color: '#64748b' }}>Eixo X (Balanço Lateral)</div>
          <div style={{ fontSize: '15px', fontWeight: 800, color: Math.abs(combined.xMm) < 25 ? '#34d399' : '#f59e0b' }}>
            {combined.xMm === 0 ? '0 mm (Simétrico)' : `${Math.abs(combined.xMm)} mm ${combined.xMm > 0 ? 'Dir (Pass.)' : 'Esq (Mot.)'}`}
          </div>
          <div style={{ fontSize: '10px', color: '#94a3b8', marginTop: '2px' }}>
            Esq: <strong>{cg.leftSidePct}%</strong> | Dir: <strong>{cg.rightSidePct}%</strong>
          </div>
        </div>

        <div>
          <div style={{ fontSize: '10.5px', color: '#64748b' }}>Eixo Z (Entre-Eixos)</div>
          <div style={{ fontSize: '15px', fontWeight: 800, color: '#38bdf8' }}>
            {combined.zMm > 0 ? `+${combined.zMm} mm (Frente)` : `${combined.zMm} mm (Trás)`}
          </div>
          <div style={{ fontSize: '10px', color: '#94a3b8', marginTop: '2px' }}>
            Diant: <strong>{cg.frontAxlePct}%</strong> | Tras: <strong>{cg.rearAxlePct}%</strong>
          </div>
        </div>

        <div>
          <div style={{ fontSize: '10.5px', color: '#64748b' }}>Ângulo Tombamento (SSF)</div>
          <div style={{ fontSize: '15px', fontWeight: 800, color: effectiveRollover >= 49 ? '#34d399' : effectiveRollover >= 45 ? '#38bdf8' : '#f59e0b' }}>
            {effectiveRollover}° <span style={{ fontSize: '11px', fontWeight: 500, color: '#94a3b8' }}>(SSF {effectiveSsf}{effectiveSsf < cg.staticStabilityFactor ? ` / nom. ${cg.staticStabilityFactor}` : ''})</span>
          </div>
          <div style={{ fontSize: '10px', color: '#94a3b8', marginTop: '2px' }}>
            Padrão SAE J670 / NHTSA
          </div>
        </div>
      </div>

      {/* ── Barra de Camadas: Visualização do CG de Todos os Itens ── */}
      {activeView !== 'summary' && (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            background: '#090d16',
            padding: '8px 12px',
            borderRadius: '8px',
            border: '1px solid #1e293b',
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
                  border: `1px solid ${showAllItemsCg ? '#38bdf8' : '#334155'}`,
                  background: showAllItemsCg ? 'rgba(56, 189, 248, 0.2)' : '#0f172a',
                  color: showAllItemsCg ? '#bae6fd' : '#94a3b8',
                }}
                title="Exibir ou ocultar o ponto de Centro de Gravidade de todos os itens do veículo"
              >
                📍 CG de Todos os Itens ({visiblePlotItems.length}/{allPlottableItems.length})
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
                  border: `1px solid ${showVehicleBaseCg ? '#94a3b8' : '#334155'}`,
                  background: showVehicleBaseCg ? 'rgba(148, 163, 184, 0.16)' : '#0f172a',
                  color: showVehicleBaseCg ? '#e2e8f0' : '#64748b',
                }}
                title="Mostrar ponto do CG original de fábrica da Doblò vazia (1.250 kg)"
              >
                🚗 Tara Doblò (1250kg)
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
                        border: `1px solid ${active ? `${meta.color}88` : '#1e293b'}`,
                        background: active ? `${meta.color}22` : '#0b1120',
                        color: active ? '#f1f5f9' : '#64748b',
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
            <span style={{ fontSize: '10px', color: '#64748b' }}>
              Tamanho do ponto = massa • Passe o mouse ou clique para inspecionar
            </span>
          </div>
        </div>
      )}

      {/* ── ÁREA PRINCIPAL DO GRÁFICO DE EIXOS (SVG) ── */}
      <div
        style={{
          background: '#070b12',
          border: '1px solid #1e293b',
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
          <SideAxesChart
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
          <TopAxesChart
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
          <FrontRolloverChart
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
          <ThreeAxesDetailedTable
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

      {/* ── Barra de Inspeção do Item Focado (Fixa abaixo do gráfico, sem mover a tela) ── */}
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
                      X:{xMm >= 0 ? `+${xMm}` : xMm} • Y:{yMm} • Z:{zMm >= 0 ? `+${zMm}` : zMm} mm
                    </span>
                    <strong
                      style={{
                        color: deltaY > 0 ? '#f87171' : deltaY < 0 ? '#34d399' : '#94a3b8',
                      }}
                    >
                      ΔY CG: {deltaY > 0 ? `+${deltaY} mm ▲` : deltaY < 0 ? `${deltaY} mm ▼` : '0 mm'}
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
                        title="Limpar seleção"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </>
              );
            })()
          ) : (
            <span style={{ color: '#64748b', fontSize: '11px' }}>
              🔍 Passe o mouse ou clique em qualquer ponto no gráfico acima para inspecionar peso, coordenadas X / Y / Z e impacto ΔY no CG.
            </span>
          )}
        </div>
      )}

      {/* ── Posicionamento Interativo dos Itens no Interior da Doblò nos Eixos ── */}
      {onUpdateCabinCargoItem && (
        <div
          style={{
            background: '#090f1d',
            border: '1px solid rgba(249, 115, 22, 0.32)',
            borderRadius: '8px',
            padding: '10px 12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11.5px', fontWeight: 700, color: '#fb923c' }}>
              <span>🚐</span>
              <span>Posicionamento dos Itens do Interior nos Eixos (X, Z, Y)</span>
              {cabinCargoItems.length > 0 && (activeView === 'side' || activeView === 'top') && (
                <span style={{ fontSize: '10px', fontWeight: 500, color: '#94a3b8' }}>
                  • Dica: clique direto no gráfico acima ou ajuste os controles abaixo
                </span>
              )}
            </div>
            {onOpenCabinItemsModal && (
              <button
                type="button"
                className="btn-compact"
                onClick={onOpenCabinItemsModal}
                style={{
                  fontSize: '10.5px',
                  padding: '3px 9px',
                  fontWeight: 700,
                  background: 'rgba(249, 115, 22, 0.18)',
                  borderColor: 'rgba(249, 115, 22, 0.45)',
                  color: '#fed7aa',
                  cursor: 'pointer',
                }}
              >
                🛵 Cadastrar / Editar Itens
              </button>
            )}
          </div>

          {cabinCargoItems.length === 0 ? (
            <div style={{ fontSize: '11px', color: '#94a3b8' }}>
              Nenhum item cadastrado no interior ainda. Clique em <strong>Cadastrar / Editar Itens</strong> para adicionar a Honda Pop 100 ou outras cargas e posicioná-las sobre os eixos.
            </div>
          ) : (
            <>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {cabinCargoItems.map((it) => {
                  const isSel = it.id === effectiveSelectedId;
                  const isEnabled = it.enabled !== false;
                  return (
                    <div
                      key={it.id}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '3px 9px',
                        borderRadius: '999px',
                        fontSize: '10.5px',
                        fontWeight: 700,
                        border: `1px solid ${isSel ? '#f97316' : '#334155'}`,
                        background: isSel ? 'rgba(249, 115, 22, 0.22)' : '#0f172a',
                        color: isSel ? '#ffedd5' : '#94a3b8',
                        opacity: isEnabled ? 1 : 0.55,
                      }}
                    >
                      <button
                        type="button"
                        role="switch"
                        aria-checked={isEnabled}
                        onClick={() => onUpdateCabinCargoItem(it.id, { enabled: !isEnabled })}
                        title={isEnabled ? 'Desativar item do cálculo de peso e CG' : 'Ativar item no cálculo de peso e CG'}
                        style={{
                          width: '26px',
                          height: '14px',
                          borderRadius: '999px',
                          border: `1px solid ${isEnabled ? '#f97316' : '#475569'}`,
                          background: isEnabled ? '#f97316' : '#1e293b',
                          position: 'relative',
                          cursor: 'pointer',
                          padding: 0,
                          flexShrink: 0,
                        }}
                      >
                        <span
                          style={{
                            position: 'absolute',
                            top: '1px',
                            left: isEnabled ? '13px' : '1px',
                            width: '10px',
                            height: '10px',
                            borderRadius: '50%',
                            background: '#ffffff',
                            transition: 'left 0.15s ease',
                          }}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedCabinItemId(it.id)}
                        style={{
                          border: 'none',
                          background: 'transparent',
                          color: 'inherit',
                          font: 'inherit',
                          padding: 0,
                          cursor: 'pointer',
                          textDecoration: isEnabled ? 'none' : 'line-through',
                        }}
                      >
                        {it.name} ({+(it.weightKg * Math.max(1, it.quantity || 1)).toFixed(1)} kg)
                      </button>
                    </div>
                  );
                })}
              </div>

              {activeSelectedCabinItem && (() => {
                const c = resolveCabinCargoCoordsM(activeSelectedCabinItem);
                const xMm = Math.round(c.x * 1000);
                const zMm = Math.round(c.z * 1000);
                const yMm = Math.round(c.y * 1000);
                return (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '10px', alignItems: 'center' }}>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10.5px', color: '#cbd5e1' }}>
                        <span>Eixo Z (Traseira ↔ Dianteira):</span>
                        <strong style={{ color: '#fb923c', fontFamily: 'var(--font-mono)' }}>
                          {zMm >= 0 ? `+${zMm}` : zMm} mm
                        </strong>
                      </div>
                      <input
                        type="range"
                        min={-1400}
                        max={350}
                        step={25}
                        value={zMm}
                        onChange={(e) => onUpdateCabinCargoItem(activeSelectedCabinItem.id, { posZMm: Number(e.target.value) })}
                        style={{ width: '100%', accentColor: '#f97316' }}
                      />
                    </div>

                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10.5px', color: '#cbd5e1' }}>
                        <span>Eixo X (Motorista ↔ Passageiro):</span>
                        <strong style={{ color: '#a78bfa', fontFamily: 'var(--font-mono)' }}>
                          {xMm === 0 ? '0 mm' : `${xMm > 0 ? `+${xMm}` : xMm} mm`}
                        </strong>
                      </div>
                      <input
                        type="range"
                        min={-600}
                        max={600}
                        step={25}
                        value={xMm}
                        onChange={(e) => onUpdateCabinCargoItem(activeSelectedCabinItem.id, { posXMm: Number(e.target.value) })}
                        style={{ width: '100%', accentColor: '#a78bfa' }}
                      />
                    </div>

                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10.5px', color: '#cbd5e1' }}>
                        <span>Eixo Y (Altura CG do solo):</span>
                        <strong style={{ color: '#38bdf8', fontFamily: 'var(--font-mono)' }}>
                          {yMm} mm
                        </strong>
                      </div>
                      <input
                        type="range"
                        min={520}
                        max={1450}
                        step={20}
                        value={yMm}
                        onChange={(e) => onUpdateCabinCargoItem(activeSelectedCabinItem.id, { posYMm: Number(e.target.value) })}
                        style={{ width: '100%', accentColor: '#38bdf8' }}
                      />
                    </div>
                  </div>
                );
              })()}
            </>
          )}
        </div>
      )}

      {/* ── Nota Técnica e Recomendações ── */}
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
            {cg.stabilityRating === 'excellent' ? '🛡️' : cg.stabilityRating === 'good' ? 'ℹ️' : '⚠️'}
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
          title="Ver detalhamento completo do Fator de Estabilidade Estática (SSF)"
        >
          <span>🔍</span>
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

/* ─────────────────────────────────────────────────────────────
 * 1. VISTA LATERAL (EIXO Z × EIXO Y)
 * ───────────────────────────────────────────────────────────── */
interface ViewProps {
  combined: { xMm: number; yMm: number; zMm: number; xM: number; yM: number; zM: number };
  payload: { xMm: number; yMm: number; zMm: number; xM: number; yM: number; zM: number };
  cg: WeightBalanceSummary['cg'];
  roofSharePct?: number;
  plotItems?: InstalledWeightItem[];
  furnitureBoxes?: InternalBoxPlanRectMm[];
  furniturePlan?: ReturnType<typeof getInternalLayoutPlanMm> | null;
  showVehicleBaseCg?: boolean;
  selectedCabinItemId?: string | null;
  activeInspectedId?: string | null;
  onHoverItem?: (id: string | null) => void;
  onSelectItem?: (id: string) => void;
  onClickPlace?: (zMm: number, secondMm: number) => void;
}

const SideAxesChart: React.FC<ViewProps> = ({
  combined,
  payload,
  cg,
  roofSharePct = 0,
  plotItems = [],
  furnitureBoxes = [],
  showVehicleBaseCg = true,
  selectedCabinItemId,
  activeInspectedId,
  onHoverItem,
  onSelectItem,
  onClickPlace,
}) => {
  // Coordenadas SVG:
  // ViewBox: 0 0 680 280
  // Solo (Y=0): y = 230
  // Teto (Y=1.84m): y = 75
  // Rack (Y=2.05m): y = 55
  // Escala Y: (230 - 75) / 1.84 = 84.2 px/m => y_svg = 230 - (y_m * 84.2)
  // Eixo Dianteiro (Z=+1.283m): x = 460
  // Ponto Médio (Z=0): x = 320
  // Eixo Traseiro (Z=-1.283m): x = 180
  // Escala Z: (460 - 180) / 2.566 = 109.1 px/m => x_svg = 320 + (z_m * 109.1)

  const groundY = 230;
  const scaleY = 84.2;
  const midX = 320;
  const scaleZ = 109.1;

  // Posição SVG do CG Combinado (Veículo + Carga)
  const cgSvgX = midX + combined.zM * scaleZ;
  const cgSvgY = groundY - combined.yM * scaleY;

  // Posição SVG do CG da Carga Isolada
  const payloadSvgX = midX + payload.zM * scaleZ;
  const payloadSvgY = groundY - payload.yM * scaleY;

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!onClickPlace || !selectedCabinItemId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const svgX = ((e.clientX - rect.left) / rect.width) * 680;
    const svgY = ((e.clientY - rect.top) / rect.height) * 270;
    const zMm = Math.round((((svgX - midX) / scaleZ) * 1000) / 25) * 25;
    const yMm = Math.round((((groundY - svgY) / scaleY) * 1000) / 20) * 20;
    onClickPlace(zMm, yMm);
  };

  return (
    <svg
      viewBox="0 0 680 270"
      onClick={handleSvgClick}
      style={{ width: '100%', height: 'auto', display: 'block', cursor: selectedCabinItemId && onClickPlace ? 'crosshair' : 'default' }}
    >
      <defs>
        {/* Grade de fundo milimetrada */}
        <pattern id="gridSide" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#172033" strokeWidth="0.8" />
        </pattern>
        {/* Gradiente da zona de estabilidade vertical */}
        <linearGradient id="safetyGradientSide" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#10b981" stopOpacity="0.12" />
          <stop offset="60%" stopColor="#38bdf8" stopOpacity="0.08" />
          <stop offset="85%" stopColor="#f59e0b" stopOpacity="0.10" />
          <stop offset="100%" stopColor="#f43f5e" stopOpacity="0.18" />
        </linearGradient>
      </defs>

      {/* Grade de fundo */}
      <rect x="0" y="0" width="680" height="270" fill="url(#gridSide)" />

      {/* ── Zona de Altura de Segurança (0 a 0.85m) ── */}
      <rect x="40" y={groundY - 0.72 * scaleY} width="600" height={0.72 * scaleY} fill="#10b981" fillOpacity="0.06" />
      <rect x="40" y={groundY - 0.85 * scaleY} width="600" height={0.13 * scaleY} fill="#f59e0b" fillOpacity="0.08" />
      <line x1="40" y1={groundY - 0.72 * scaleY} x2="640" y2={groundY - 0.72 * scaleY} stroke="#10b981" strokeWidth="1" strokeDasharray="3 3" />
      <text x="645" y={groundY - 0.72 * scaleY + 3} fill="#10b981" fontSize="9" fontWeight="600">Max Ideal (720mm)</text>

      {/* ── Linha do Solo (Y = 0) ── */}
      <line x1="30" y1={groundY} x2="650" y2={groundY} stroke="#334155" strokeWidth="2.5" />
      <text x="655" y={groundY + 4} fill="#64748b" fontSize="10" fontWeight="700">Y=0 (Solo)</text>
      {/* Hachuras do solo */}
      {Array.from({ length: 30 }).map((_, i) => (
        <line key={i} x1={40 + i * 20} y1={groundY} x2={30 + i * 20} y2={groundY + 8} stroke="#1e293b" strokeWidth="1.2" />
      ))}

      {/* ── Silhueta Técnica da Fiat Doblò (Perfil Lateral) ── */}
      {/* Carroceria principal */}
      <path
        d="M 100 215 
           L 100 120 
           Q 105 85 140 85 
           L 440 85 
           L 490 125 
           L 540 145 
           L 550 200 
           L 540 215 
           Z"
        fill="#1e293b"
        fillOpacity="0.45"
        stroke="#475569"
        strokeWidth="1.8"
      />

      {/* Linha do Assoalho da Doblò (Y = 0.55m = 550mm) */}
      <line x1="100" y1={groundY - 0.55 * scaleY} x2="450" y2={groundY - 0.55 * scaleY} stroke="#0284c7" strokeWidth="1.2" strokeDasharray="4 2" />
      <text x="50" y={groundY - 0.55 * scaleY + 3} fill="#38bdf8" fontSize="9.5" fontWeight="600">Assoalho (550mm)</text>

      {/* Silhueta / divisórias dos móveis internos na vista lateral (Z × Y) */}
      {furnitureBoxes.map((b) => {
        const bx = midX + (b.zMinMm / 1000) * scaleZ;
        const bw = Math.max(4, ((b.zMaxMm - b.zMinMm) / 1000) * scaleZ);
        const by = groundY - (b.yMaxMm / 1000) * scaleY;
        const bh = Math.max(4, ((b.yMaxMm - b.yMinMm) / 1000) * scaleY);
        return (
          <rect
            key={`side_box_${b.id}`}
            x={bx}
            y={by}
            width={bw}
            height={bh}
            rx="2"
            fill={`${b.color}1e`}
            stroke={b.color}
            strokeOpacity="0.65"
            strokeWidth="1"
            strokeDasharray="3 2"
          />
        );
      })}

      {/* Linha do Teto Original (Y = 1.84m) */}
      <line x1="140" y1={groundY - 1.84 * scaleY} x2="440" y2={groundY - 1.84 * scaleY} stroke="#64748b" strokeWidth="1.2" strokeDasharray="3 3" />
      <text x="50" y={groundY - 1.84 * scaleY + 3} fill="#94a3b8" fontSize="9.5">Teto (1840mm)</text>

      {/* Rack de Teto & Painéis Solares (Y = 1.95m ~ 2.10m) */}
      <rect x="135" y={groundY - 2.05 * scaleY} width="310" height="12" rx="2" fill="#0369a1" fillOpacity="0.6" stroke="#38bdf8" strokeWidth="1.2" />
      <text x="455" y={groundY - 2.05 * scaleY + 9} fill="#38bdf8" fontSize="9.5" fontWeight="700">Rack & Solar ({roofSharePct}% peso)</text>

      {/* Rodas da Doblò (Pneus com aro) */}
      {/* Roda Traseira (Z = -1.283m => x = 180) */}
      <g transform="translate(180, 215)">
        <circle cx="0" cy="0" r="26" fill="#0f172a" stroke="#64748b" strokeWidth="3" />
        <circle cx="0" cy="0" r="14" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.5" />
        <circle cx="0" cy="0" r="4" fill="#38bdf8" />
        <line x1="0" y1="26" x2="0" y2="-26" stroke="#475569" strokeWidth="0.8" />
        <line x1="-26" y1="0" x2="26" y2="0" stroke="#475569" strokeWidth="0.8" />
      </g>
      {/* Roda Dianteira (Z = +1.283m => x = 460) */}
      <g transform="translate(460, 215)">
        <circle cx="0" cy="0" r="26" fill="#0f172a" stroke="#64748b" strokeWidth="3" />
        <circle cx="0" cy="0" r="14" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.5" />
        <circle cx="0" cy="0" r="4" fill="#38bdf8" />
        <line x1="0" y1="26" x2="0" y2="-26" stroke="#475569" strokeWidth="0.8" />
        <line x1="-26" y1="0" x2="26" y2="0" stroke="#475569" strokeWidth="0.8" />
      </g>

      {/* Linhas verticais dos eixos com cotas */}
      <line x1="180" y1="60" x2="180" y2="245" stroke="#475569" strokeWidth="1" strokeDasharray="4 4" />
      <text x="180" y="258" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontWeight="600">Eixo Tras ({cg.rearAxlePct}%)</text>

      <line x1="460" y1="60" x2="460" y2="245" stroke="#475569" strokeWidth="1" strokeDasharray="4 4" />
      <text x="460" y="258" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontWeight="600">Eixo Diant ({cg.frontAxlePct}%)</text>

      {/* Linha central do entre-eixos (Z = 0) */}
      <line x1={midX} y1="40" x2={midX} y2="245" stroke="#334155" strokeWidth="1" strokeDasharray="2 2" />
      <text x={midX} y="35" textAnchor="middle" fill="#64748b" fontSize="9">Z=0 (Centro)</text>

      {/* Cota do Entre-Eixos (2566 mm) */}
      <line x1="180" y1="238" x2="460" y2="238" stroke="#64748b" strokeWidth="1" />
      <polygon points="180,238 186,235 186,241" fill="#64748b" />
      <polygon points="460,238 454,235 454,241" fill="#64748b" />
      <text x={midX} y="247" textAnchor="middle" fill="#cbd5e1" fontSize="9" fontWeight="600">Entre-eixos L = 2.566 mm</text>

      {/* ── COTA DO CG COMBINADO AO SOLO (EIXO Y) ── */}
      <line x1={cgSvgX} y1={cgSvgY} x2={cgSvgX} y2={groundY} stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="3 2" />
      <line x1={cgSvgX - 8} y1={groundY} x2={cgSvgX + 8} y2={groundY} stroke="#38bdf8" strokeWidth="1.5" />

      {/* ── PONTO DA TARA BASE DO VEÍCULO (1250 kg) ── */}
      {showVehicleBaseCg && (
        <g transform={`translate(${midX + VEHICLE_BASE_CG.z * scaleZ}, ${groundY - VEHICLE_BASE_CG.y * scaleY})`}>
          <circle cx="0" cy="0" r="9" fill="rgba(148, 163, 184, 0.16)" stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="2 2" />
          <circle cx="0" cy="0" r="3" fill="#cbd5e1" />
          <text x="11" y="3" fill="#94a3b8" fontSize="8" fontWeight="600">Tara Doblò (1250kg)</text>
        </g>
      )}

      {/* ── CG INDIVIDUAL DE TODOS OS ITENS DO CARRO (Z × Y) ── */}
      {plotItems.map((item) => {
        if (!item.coords) return null;
        const ix = midX + item.coords.z * scaleZ;
        const iy = groundY - item.coords.y * scaleY;
        const meta = CATEGORY_STYLE[item.category];
        const r = getItemDotRadius(item.totalWeightKg);
        const isCabinSel = selectedCabinItemId && item.id === `cabin_item_${selectedCabinItemId}`;
        const isInspected = activeInspectedId === item.id;
        const showLabel = isInspected || isCabinSel || item.totalWeightKg >= 40;
        const shortName = item.name.length > 18 ? `${item.name.slice(0, 17)}…` : item.name;
        return (
          <g
            key={item.id}
            style={{ cursor: 'pointer' }}
            onMouseEnter={() => onHoverItem?.(item.id)}
            onMouseLeave={() => onHoverItem?.(null)}
            onClick={(e) => {
              e.stopPropagation();
              onSelectItem?.(item.id);
            }}
          >
            {isInspected && (
              <line
                x1={ix}
                y1={iy}
                x2={cgSvgX}
                y2={cgSvgY}
                stroke={meta.color}
                strokeWidth="1.4"
                strokeDasharray="3 2"
                strokeOpacity="0.85"
              />
            )}
            <g transform={`translate(${ix}, ${iy})`}>
              {(isInspected || isCabinSel) && (
                <circle
                  cx="0"
                  cy="0"
                  r={r + 5}
                  fill={`${meta.color}28`}
                  stroke={meta.color}
                  strokeWidth="1.2"
                  strokeDasharray="3 2"
                />
              )}
              <circle
                cx="0"
                cy="0"
                r={r}
                fill={`${meta.color}44`}
                stroke={meta.color}
                strokeWidth={isInspected || isCabinSel ? 2 : 1.3}
              />
              {r >= 7 && (
                <text x="0" y="3" textAnchor="middle" fontSize={r >= 9.5 ? '9' : '7.5'} style={{ pointerEvents: 'none' }}>
                  {item.icon || meta.icon}
                </text>
              )}
              {showLabel && (
                <text
                  x="0"
                  y={-(r + 4)}
                  textAnchor="middle"
                  fill={isInspected ? '#ffffff' : '#e2e8f0'}
                  fontSize="7.8"
                  fontWeight={isInspected ? 800 : 600}
                  style={{ pointerEvents: 'none', textShadow: '0 1px 2px #000' }}
                >
                  {shortName} ({item.totalWeightKg}kg)
                </text>
              )}
              <title>{`${item.name} — ${item.totalWeightKg} kg (X:${Math.round(item.coords.x * 1000)} Y:${Math.round(item.coords.y * 1000)} Z:${Math.round(item.coords.z * 1000)}mm)`}</title>
            </g>
          </g>
        );
      })}

      {/* ── PONTO DO CG DA CARGA ISOLADA (PAYLOAD CG) ── */}
      <g transform={`translate(${payloadSvgX}, ${payloadSvgY})`}>
        <circle cx="0" cy="0" r="5" fill="#f59e0b" fillOpacity="0.4" stroke="#f59e0b" strokeWidth="1" />
        <circle cx="0" cy="0" r="1.5" fill="#f59e0b" />
        <text x="8" y="3" fill="#f59e0b" fontSize="8.5" fontWeight="600">CG Carga ({payload.yMm}mm)</text>
      </g>

      {/* ── PONTO DO CENTRO DE GRAVIDADE COMBINADO (TARGET) ── */}
      <g transform={`translate(${cgSvgX}, ${cgSvgY})`}>
        {/* Anel de radar pulsante */}
        <circle cx="0" cy="0" r="16" fill="none" stroke="#38bdf8" strokeWidth="1" strokeOpacity="0.35" />
        <circle cx="0" cy="0" r="10" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
        {/* Alvo padrão SAE (quadrantes alternados) */}
        <path d="M 0 0 L 10 0 A 10 10 0 0 1 0 10 Z" fill="#38bdf8" />
        <path d="M 0 0 L -10 0 A 10 10 0 0 1 0 -10 Z" fill="#38bdf8" />
        {/* Cruz de eixos */}
        <line x1="-14" y1="0" x2="14" y2="0" stroke="#f8fafc" strokeWidth="1.2" />
        <line x1="0" y1="-14" x2="0" y2="14" stroke="#f8fafc" strokeWidth="1.2" />
      </g>

      {/* Callout de texto para o CG Principal */}
      <g transform={`translate(${cgSvgX + 18}, ${cgSvgY - 14})`}>
        <rect x="0" y="-12" width="145" height="26" rx="4" fill="#0f172a" fillOpacity="0.9" stroke="#38bdf8" strokeWidth="1" />
        <text x="6" y="2" fill="#f8fafc" fontSize="10" fontWeight="700">
          CG Total: Y={combined.yMm} mm
        </text>
        <text x="6" y="11" fill="#94a3b8" fontSize="8.5">
          Z = {combined.zMm > 0 ? `+${combined.zMm}` : combined.zMm} mm (da linha central)
        </text>
      </g>

      {/* Indicador de convenção de eixos no canto */}
      <g transform="translate(620, 35)">
        <line x1="0" y1="0" x2="0" y2="-24" stroke="#38bdf8" strokeWidth="1.5" />
        <polygon points="0,-24 -3,-18 3,-18" fill="#38bdf8" />
        <text x="5" y="-14" fill="#38bdf8" fontSize="9" fontWeight="700">+Y (Altura)</text>

        <line x1="0" y1="0" x2="-24" y2="0" stroke="#f59e0b" strokeWidth="1.5" />
        <polygon points="-24,0 -18,-3 -18,3" fill="#f59e0b" />
        <text x="-26" y="11" textAnchor="end" fill="#f59e0b" fontSize="9" fontWeight="700">-Z (Traseira)</text>
      </g>
    </svg>
  );
};

/* ─────────────────────────────────────────────────────────────
 * 2. VISTA SUPERIOR / PLANTA (EIXO X × EIXO Z)
 * ───────────────────────────────────────────────────────────── */
const TopAxesChart: React.FC<ViewProps> = ({
  combined,
  payload,
  cg,
  plotItems = [],
  furniturePlan,
  showVehicleBaseCg = true,
  selectedCabinItemId,
  activeInspectedId,
  onHoverItem,
  onSelectItem,
  onClickPlace,
}) => {
  // ViewBox: 0 0 680 270
  // Centro longitudinal (Z=0): x = 340
  // Centro transversal (X=0): y = 135
  // Escala X (Lateral): Bitola = 1514 mm. Largura carroceria = 130 px (~1720mm) => ~75.6 px/m
  // Escala Z (Longitudinal): Entre-eixos = 2566 mm. Distância rodas = 240 px => ~93.5 px/m

  const centerX = 340;
  const centerY = 135;
  const scaleZ = 93.5;
  const scaleX = 72.6;

  const cgSvgX = centerX + combined.zM * scaleZ;
  const cgSvgY = centerY + (combined.xM * scaleX * 2); // Exagera ligeiramente o desvio X para leitura visual clara

  const payloadSvgX = centerX + payload.zM * scaleZ;
  const payloadSvgY = centerY + (payload.xM * scaleX * 2);

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!onClickPlace || !selectedCabinItemId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const svgX = ((e.clientX - rect.left) / rect.width) * 680;
    const svgY = ((e.clientY - rect.top) / rect.height) * 270;
    const zMm = Math.round((((svgX - centerX) / scaleZ) * 1000) / 25) * 25;
    const xMm = Math.round((((svgY - centerY) / scaleX) * 1000) / 25) * 25;
    onClickPlace(zMm, xMm);
  };

  return (
    <svg
      viewBox="0 0 680 270"
      onClick={handleSvgClick}
      style={{ width: '100%', height: 'auto', display: 'block', cursor: selectedCabinItemId && onClickPlace ? 'crosshair' : 'default' }}
    >
      <defs>
        <pattern id="gridTop" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#172033" strokeWidth="0.8" />
        </pattern>
      </defs>

      <rect x="0" y="0" width="680" height="270" fill="url(#gridTop)" />

      {/* ── Eixo Longitudinal Central (X = 0) ── */}
      <line x1="60" y1={centerY} x2="620" y2={centerY} stroke="#0284c7" strokeWidth="1.2" strokeDasharray="4 2" />
      <text x="625" y={centerY + 3} fill="#38bdf8" fontSize="9.5" fontWeight="600">X = 0 (Centro)</text>

      {/* ── Eixo Transversal Médio (Z = 0) ── */}
      <line x1={centerX} y1="30" x2={centerX} y2="240" stroke="#334155" strokeWidth="1.2" strokeDasharray="3 3" />
      <text x={centerX} y="25" textAnchor="middle" fill="#64748b" fontSize="9.5">Z = 0 (Entre-Eixos)</text>

      {/* ── Contorno em Planta da Fiat Doblò ── */}
      {/* Dimensões: L ~ 4250mm, W ~ 1720mm */}
      <rect
        x="150"
        y={centerY - 65}
        width="380"
        height="130"
        rx="18"
        fill="#1e293b"
        fillOpacity="0.4"
        stroke="#475569"
        strokeWidth="1.8"
      />
      {/* Para-brisa dianteiro */}
      <path d="M 440 75 Q 460 135 440 195" fill="none" stroke="#334155" strokeWidth="1.5" />
      {/* Tampa traseira */}
      <line x1="160" y1="75" x2="160" y2="195" stroke="#334155" strokeWidth="1.5" />

      {/* ── Planta dos Móveis & Divisórias Internas (X × Z) ── */}
      {furniturePlan && (
        <g>
          {/* Contorno do assoalho / grade de módulos */}
          <rect
            x={centerX + (furniturePlan.gridZMinMm / 1000) * scaleZ}
            y={centerY + (furniturePlan.gridXMinMm / 1000) * scaleX}
            width={((furniturePlan.gridZMaxMm - furniturePlan.gridZMinMm) / 1000) * scaleZ}
            height={((furniturePlan.gridXMaxMm - furniturePlan.gridXMinMm) / 1000) * scaleX}
            rx="3"
            fill="rgba(56, 189, 248, 0.04)"
            stroke="rgba(148, 163, 184, 0.25)"
            strokeWidth="0.9"
            strokeDasharray="3 2"
          />
          {furniturePlan.boxes.map((b) => {
            const rx = centerX + (b.zMinMm / 1000) * scaleZ;
            const ry = centerY + (b.xMinMm / 1000) * scaleX;
            const rw = Math.max(4, ((b.zMaxMm - b.zMinMm) / 1000) * scaleZ);
            const rh = Math.max(4, ((b.xMaxMm - b.xMinMm) / 1000) * scaleX);
            const shortLabel = b.name.length > 12 ? `${b.name.slice(0, 11)}…` : b.name;
            return (
              <g key={`top_box_${b.id}`}>
                <rect
                  x={rx}
                  y={ry}
                  width={rw}
                  height={rh}
                  rx="2"
                  fill={`${b.color}28`}
                  stroke={b.color}
                  strokeOpacity="0.8"
                  strokeWidth="1.2"
                />
                {rw >= 28 && rh >= 14 && (
                  <text
                    x={rx + rw / 2}
                    y={ry + rh / 2 + 2.5}
                    textAnchor="middle"
                    fill="#cbd5e1"
                    fontSize="7"
                    fontWeight="600"
                    style={{ pointerEvents: 'none', opacity: 0.85 }}
                  >
                    {shortLabel}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      )}

      {/* ── 4 Rodas (Pneus) ── */}
      {/* Dianteira Esquerda (DE) */}
      <rect x="440" y={centerY - 75} width="40" height="16" rx="3" fill="#0f172a" stroke="#94a3b8" strokeWidth="1.5" />
      {/* Dianteira Direita (DD) */}
      <rect x="440" y={centerY + 59} width="40" height="16" rx="3" fill="#0f172a" stroke="#94a3b8" strokeWidth="1.5" />
      {/* Traseira Esquerda (TE) */}
      <rect x="200" y={centerY - 75} width="40" height="16" rx="3" fill="#0f172a" stroke="#94a3b8" strokeWidth="1.5" />
      {/* Traseira Direita (TD) */}
      <rect x="200" y={centerY + 59} width="40" height="16" rx="3" fill="#0f172a" stroke="#94a3b8" strokeWidth="1.5" />

      {/* Rótulos dos Lados */}
      <text x="130" y={centerY - 80} fill="#94a3b8" fontSize="10" fontWeight="600">← Motorista / Esq (-X) [{cg.leftSidePct}%]</text>
      <text x="130" y={centerY + 92} fill="#94a3b8" fontSize="10" fontWeight="600">← Passageiro / Dir (+X) [{cg.rightSidePct}%]</text>

      {/* Rótulos Frente / Ré */}
      <text x="545" y={centerY - 10} fill="#cbd5e1" fontSize="10" fontWeight="700">Frente (+Z)</text>
      <text x="110" y={centerY - 10} fill="#cbd5e1" fontSize="10" fontWeight="700">Traseira (-Z)</text>

      {/* ── Ponto da Tara Base (1250 kg) ── */}
      {showVehicleBaseCg && (
        <g transform={`translate(${centerX + VEHICLE_BASE_CG.z * scaleZ}, ${centerY + VEHICLE_BASE_CG.x * scaleX})`}>
          <circle cx="0" cy="0" r="8" fill="rgba(148, 163, 184, 0.16)" stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="2 2" />
          <circle cx="0" cy="0" r="2.8" fill="#cbd5e1" />
          <text x="10" y="-6" fill="#94a3b8" fontSize="7.8" fontWeight="600">Tara (1250kg)</text>
        </g>
      )}

      {/* ── CG Individual de Todos os Itens na Planta (X × Z) ── */}
      {plotItems.map((item) => {
        if (!item.coords) return null;
        const ix = centerX + item.coords.z * scaleZ;
        const iy = centerY + item.coords.x * scaleX;
        const meta = CATEGORY_STYLE[item.category];
        const r = getItemDotRadius(item.totalWeightKg);
        const isCabinSel = selectedCabinItemId && item.id === `cabin_item_${selectedCabinItemId}`;
        const isInspected = activeInspectedId === item.id;
        const showLabel = isInspected || isCabinSel || item.totalWeightKg >= 40;
        const shortName = item.name.length > 16 ? `${item.name.slice(0, 15)}…` : item.name;
        return (
          <g
            key={item.id}
            style={{ cursor: 'pointer' }}
            onMouseEnter={() => onHoverItem?.(item.id)}
            onMouseLeave={() => onHoverItem?.(null)}
            onClick={(e) => {
              e.stopPropagation();
              onSelectItem?.(item.id);
            }}
          >
            {isInspected && (
              <line
                x1={ix}
                y1={iy}
                x2={cgSvgX}
                y2={cgSvgY}
                stroke={meta.color}
                strokeWidth="1.4"
                strokeDasharray="3 2"
                strokeOpacity="0.85"
              />
            )}
            <g transform={`translate(${ix}, ${iy})`}>
              {(isInspected || isCabinSel) && (
                <circle
                  cx="0"
                  cy="0"
                  r={r + 5}
                  fill={`${meta.color}28`}
                  stroke={meta.color}
                  strokeWidth="1.2"
                  strokeDasharray="3 2"
                />
              )}
              <circle
                cx="0"
                cy="0"
                r={r}
                fill={`${meta.color}44`}
                stroke={meta.color}
                strokeWidth={isInspected || isCabinSel ? 2 : 1.3}
              />
              {r >= 7 && (
                <text x="0" y="3" textAnchor="middle" fontSize={r >= 9.5 ? '9' : '7.5'} style={{ pointerEvents: 'none' }}>
                  {item.icon || meta.icon}
                </text>
              )}
              {showLabel && (
                <text
                  x="0"
                  y={-(r + 4)}
                  textAnchor="middle"
                  fill={isInspected ? '#ffffff' : '#e2e8f0'}
                  fontSize="7.8"
                  fontWeight={isInspected ? 800 : 600}
                  style={{ pointerEvents: 'none', textShadow: '0 1px 2px #000' }}
                >
                  {shortName} ({item.totalWeightKg}kg)
                </text>
              )}
              <title>{`${item.name} — ${item.totalWeightKg} kg (X:${Math.round(item.coords.x * 1000)} Y:${Math.round(item.coords.y * 1000)} Z:${Math.round(item.coords.z * 1000)}mm)`}</title>
            </g>
          </g>
        );
      })}

      {/* ── Ponto do CG da Carga Isolada ── */}
      <g transform={`translate(${payloadSvgX}, ${payloadSvgY})`}>
        <circle cx="0" cy="0" r="5" fill="#f59e0b" fillOpacity="0.4" stroke="#f59e0b" strokeWidth="1" />
        <circle cx="0" cy="0" r="1.5" fill="#f59e0b" />
        <text x="8" y="-4" fill="#f59e0b" fontSize="8.5">CG Carga ({payload.xMm}mm)</text>
      </g>

      {/* ── PONTO DO CG COMBINADO ── */}
      {/* Linha de desvio lateral da linha de centro */}
      <line x1={cgSvgX} y1={centerY} x2={cgSvgX} y2={cgSvgY} stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="2 2" />
      <g transform={`translate(${cgSvgX}, ${cgSvgY})`}>
        <circle cx="0" cy="0" r="14" fill="none" stroke="#38bdf8" strokeWidth="1" strokeOpacity="0.35" />
        <circle cx="0" cy="0" r="9" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
        <path d="M 0 0 L 9 0 A 9 9 0 0 1 0 9 Z" fill="#38bdf8" />
        <path d="M 0 0 L -9 0 A 9 9 0 0 1 0 -9 Z" fill="#38bdf8" />
        <line x1="-12" y1="0" x2="12" y2="0" stroke="#f8fafc" strokeWidth="1.2" />
        <line x1="0" y1="-12" x2="0" y2="12" stroke="#f8fafc" strokeWidth="1.2" />
      </g>

      {/* Callout de leitura */}
      <g transform={`translate(${cgSvgX + 16}, ${cgSvgY - 14})`}>
        <rect x="0" y="-12" width="150" height="26" rx="4" fill="#0f172a" fillOpacity="0.9" stroke="#38bdf8" strokeWidth="1" />
        <text x="6" y="2" fill="#f8fafc" fontSize="10" fontWeight="700">
          CG: X = {combined.xMm} mm
        </text>
        <text x="6" y="11" fill="#94a3b8" fontSize="8.5">
          {Math.abs(combined.xMm) < 20 ? 'Equilíbrio Lateral Quase Perfeito' : `${Math.abs(combined.xMm)}mm deslocado`}
        </text>
      </g>

      {/* Rosa dos ventos / Convenção no canto */}
      <g transform="translate(620, 45)">
        <line x1="0" y1="0" x2="20" y2="0" stroke="#38bdf8" strokeWidth="1.5" />
        <polygon points="20,0 15,-3 15,3" fill="#38bdf8" />
        <text x="24" y="3" fill="#38bdf8" fontSize="9" fontWeight="700">+Z</text>

        <line x1="0" y1="0" x2="0" y2="20" stroke="#f59e0b" strokeWidth="1.5" />
        <polygon points="0,20 -3,15 3,15" fill="#f59e0b" />
        <text x="5" y="22" fill="#f59e0b" fontSize="9" fontWeight="700">+X (Dir)</text>
      </g>
    </svg>
  );
};

/* ─────────────────────────────────────────────────────────────
 * 3. VISTA FRONTAL / ESTABILIDADE DE TOMBAMENTO (EIXO X × EIXO Y)
 * ───────────────────────────────────────────────────────────── */
interface FrontProps {
  combined: { xMm: number; yMm: number; zMm: number; xM: number; yM: number; zM: number };
  cg: WeightBalanceSummary['cg'];
  plotItems?: InstalledWeightItem[];
  showVehicleBaseCg?: boolean;
  selectedCabinItemId?: string | null;
  activeInspectedId?: string | null;
  onHoverItem?: (id: string | null) => void;
  onSelectItem?: (id: string) => void;
}

const FrontRolloverChart: React.FC<FrontProps> = ({
  combined,
  cg,
  plotItems = [],
  showVehicleBaseCg = true,
  selectedCabinItemId,
  activeInspectedId,
  onHoverItem,
  onSelectItem,
}) => {
  // ViewBox: 0 0 680 270
  // Solo: y = 220
  // Centro transversal: x = 340
  // Bitola Doblò: 1514 mm. No gráfico: 220 px => x_roda_esq = 340 - 110 = 230, x_roda_dir = 340 + 110 = 450
  // Escala X real da bitola: 110 / (1.514 / 2) = 145.3 px/m
  // Altura: 1.84m ~ 140 px => Teto em y = 220 - 140 = 80

  const groundY = 220;
  const centerX = 340;
  const halfTrackPx = 110;
  const leftWheelX = centerX - halfTrackPx;
  const rightWheelX = centerX + halfTrackPx;
  const scaleX = halfTrackPx / (1.514 / 2);
  const scaleY = 76.0;

  const cgSvgX = centerX + combined.xM * scaleX;
  const cgSvgY = groundY - combined.yM * scaleY;
  const effectiveSsf = cg.effectiveLateralSsf ?? cg.staticStabilityFactor;
  const effectiveRollover = cg.effectiveRolloverAngleDeg ?? cg.rolloverAngleDeg;

  return (
    <svg viewBox="0 0 680 270" style={{ width: '100%', height: 'auto', display: 'block' }}>
      <defs>
        <pattern id="gridFront" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#172033" strokeWidth="0.8" />
        </pattern>
      </defs>

      <rect x="0" y="0" width="680" height="270" fill="url(#gridFront)" />

      {/* Linha do Solo */}
      <line x1="40" y1={groundY} x2="640" y2={groundY} stroke="#334155" strokeWidth="2.5" />
      <text x="645" y={groundY + 4} fill="#64748b" fontSize="10">Solo (Y=0)</text>

      {/* Triângulo de Estabilidade Estática (Linhas do ponto de contato dos pneus até o CG) */}
      <polygon
        points={`${leftWheelX},${groundY} ${cgSvgX},${cgSvgY} ${rightWheelX},${groundY}`}
        fill="#38bdf8"
        fillOpacity="0.08"
        stroke="#0284c7"
        strokeWidth="1.2"
        strokeDasharray="4 2"
      />

      {/* Silhueta Frontal da Doblò */}
      <path
        d={`M ${centerX - 125} ${groundY - 15}
            L ${centerX - 125} 125
            Q ${centerX - 120} 80 ${centerX - 80} 80
            L ${centerX + 80} 80
            Q ${centerX + 120} 80 ${centerX + 125} 125
            L ${centerX + 125} ${groundY - 15}
            Z`}
        fill="#1e293b"
        fillOpacity="0.45"
        stroke="#475569"
        strokeWidth="1.8"
      />

      {/* Rack de Teto com Bagageiro / Painéis */}
      <rect x={centerX - 90} y={groundY - 2.05 * scaleY} width="180" height="12" rx="2" fill="#0369a1" fillOpacity="0.6" stroke="#38bdf8" strokeWidth="1.2" />

      {/* Para-brisa frontal */}
      <path
        d={`M ${centerX - 70} 88 L ${centerX + 70} 88 L ${centerX + 90} 130 L ${centerX - 90} 130 Z`}
        fill="#0f172a"
        fillOpacity="0.6"
        stroke="#334155"
        strokeWidth="1"
      />

      {/* Rodas Frontais */}
      {/* Roda Esquerda */}
      <rect x={leftWheelX - 16} y={groundY - 26} width="32" height="26" rx="4" fill="#0f172a" stroke="#64748b" strokeWidth="2" />
      {/* Roda Direita */}
      <rect x={rightWheelX - 16} y={groundY - 26} width="32" height="26" rx="4" fill="#0f172a" stroke="#64748b" strokeWidth="2" />

      {/* Bitola / Cota Track Width (1514 mm) */}
      <line x1={leftWheelX} y1={groundY + 14} x2={rightWheelX} y2={groundY + 14} stroke="#64748b" strokeWidth="1" />
      <polygon points={`${leftWheelX},${groundY + 14} ${leftWheelX + 6},${groundY + 11} ${leftWheelX + 6},${groundY + 17}`} fill="#64748b" />
      <polygon points={`${rightWheelX},${groundY + 14} ${rightWheelX - 6},${groundY + 11} ${rightWheelX - 6},${groundY + 17}`} fill="#64748b" />
      <text x={centerX} y={groundY + 26} textAnchor="middle" fill="#cbd5e1" fontSize="9.5" fontWeight="600">
        Bitola Média T = 1.514 mm
      </text>

      {/* Linha Central Vertical (X = 0) */}
      <line x1={centerX} y1="40" x2={centerX} y2={groundY} stroke="#334155" strokeWidth="1" strokeDasharray="3 3" />

      {/* Arco do Ângulo Estático de Tombamento (Rollover Angle) */}
      <g transform={`translate(${leftWheelX}, ${groundY})`}>
        <text x="25" y="-10" fill="#34d399" fontSize="10" fontWeight="700">
          θ = {effectiveRollover}°
        </text>
      </g>

      {/* Tara Base (1250 kg) */}
      {showVehicleBaseCg && (
        <g transform={`translate(${centerX + VEHICLE_BASE_CG.x * scaleX}, ${groundY - VEHICLE_BASE_CG.y * scaleY})`}>
          <circle cx="0" cy="0" r="8" fill="rgba(148, 163, 184, 0.16)" stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="2 2" />
          <circle cx="0" cy="0" r="2.8" fill="#cbd5e1" />
        </g>
      )}

      {/* CG individual de todos os itens na vista frontal (X × Y) */}
      {plotItems.map((item) => {
        if (!item.coords) return null;
        const ix = centerX + item.coords.x * scaleX;
        const iy = groundY - item.coords.y * scaleY;
        const meta = CATEGORY_STYLE[item.category];
        const r = getItemDotRadius(item.totalWeightKg);
        const isCabinSel = selectedCabinItemId && item.id === `cabin_item_${selectedCabinItemId}`;
        const isInspected = activeInspectedId === item.id;
        return (
          <g
            key={item.id}
            style={{ cursor: 'pointer' }}
            onMouseEnter={() => onHoverItem?.(item.id)}
            onMouseLeave={() => onHoverItem?.(null)}
            onClick={(e) => {
              e.stopPropagation();
              onSelectItem?.(item.id);
            }}
          >
            {isInspected && (
              <line
                x1={ix}
                y1={iy}
                x2={cgSvgX}
                y2={cgSvgY}
                stroke={meta.color}
                strokeWidth="1.4"
                strokeDasharray="3 2"
                strokeOpacity="0.85"
              />
            )}
            <g transform={`translate(${ix}, ${iy})`}>
              {(isInspected || isCabinSel) && (
                <circle
                  cx="0"
                  cy="0"
                  r={r + 4.5}
                  fill={`${meta.color}28`}
                  stroke={meta.color}
                  strokeWidth="1.2"
                  strokeDasharray="3 2"
                />
              )}
              <circle
                cx="0"
                cy="0"
                r={r}
                fill={`${meta.color}44`}
                stroke={meta.color}
                strokeWidth={isInspected || isCabinSel ? 2 : 1.3}
              />
              {r >= 7.5 && (
                <text x="0" y="3" textAnchor="middle" fontSize="8" style={{ pointerEvents: 'none' }}>
                  {item.icon || meta.icon}
                </text>
              )}
              <title>{`${item.name} — ${item.totalWeightKg} kg (X:${Math.round(item.coords.x * 1000)} Y:${Math.round(item.coords.y * 1000)}mm)`}</title>
            </g>
          </g>
        );
      })}

      {/* ── PONTO DO CG ── */}
      <line x1={cgSvgX} y1={cgSvgY} x2={cgSvgX} y2={groundY} stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="3 2" />
      <g transform={`translate(${cgSvgX}, ${cgSvgY})`}>
        <circle cx="0" cy="0" r="14" fill="none" stroke="#38bdf8" strokeWidth="1" strokeOpacity="0.35" />
        <circle cx="0" cy="0" r="9" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
        <path d="M 0 0 L 9 0 A 9 9 0 0 1 0 9 Z" fill="#38bdf8" />
        <path d="M 0 0 L -9 0 A 9 9 0 0 1 0 -9 Z" fill="#38bdf8" />
        <line x1="-12" y1="0" x2="12" y2="0" stroke="#f8fafc" strokeWidth="1.2" />
        <line x1="0" y1="-12" x2="0" y2="12" stroke="#f8fafc" strokeWidth="1.2" />
      </g>

      {/* Callout de Métricas */}
      <g transform={`translate(${cgSvgX + 18}, ${cgSvgY - 14})`}>
        <rect x="0" y="-14" width="175" height="30" rx="4" fill="#0f172a" fillOpacity="0.9" stroke="#38bdf8" strokeWidth="1" />
        <text x="6" y="0" fill="#f8fafc" fontSize="10" fontWeight="700">
          Altura CG: {combined.yMm} mm
        </text>
        <text x="6" y="11" fill="#34d399" fontSize="8.5" fontWeight="600">
          SSF: {effectiveSsf}{effectiveSsf < cg.staticStabilityFactor ? ` (nom. ${cg.staticStabilityFactor})` : ''} • θ: {effectiveRollover}°
        </text>
      </g>

      {/* Bloco explicativo à esquerda */}
      <g transform="translate(36, 56)">
        <rect x="0" y="0" width="152" height="90" rx="6" fill="#0f172a" stroke="#1e293b" strokeWidth="1" />
        <text x="10" y="18" fill="#38bdf8" fontSize="10" fontWeight="700">Fórmula de Tombamento</text>
        <text x="10" y="33" fill="#94a3b8" fontSize="8.2">SSF = (T/2 − |X|) ÷ H</text>
        <text x="10" y="47" fill="#94a3b8" fontSize="8.2">θ = arctan(SSF efetivo)</text>
        <text x="10" y="65" fill="#cbd5e1" fontSize="8.8" fontWeight="600">Seguro: SSF &ge; 1.15 (&ge;49°)</text>
        <text
          x="10"
          y="79"
          fill={cg.stabilityRating === 'critical' ? '#f87171' : cg.stabilityRating === 'warning' ? '#f59e0b' : '#34d399'}
          fontSize="9"
          fontWeight="700"
        >
          Atual: {effectiveRollover}° (SSF {effectiveSsf})
        </text>
      </g>
    </svg>
  );
};

/* ─────────────────────────────────────────────────────────────
 * 4. TABELA DE COTAS E DETALHAMENTO DOS 3 EIXOS (CAD RESUMO)
 * ───────────────────────────────────────────────────────────── */
interface TableProps {
  combined: { xMm: number; yMm: number; zMm: number; xM: number; yM: number; zM: number };
  payload: { xMm: number; yMm: number; zMm: number; xM: number; yM: number; zM: number };
  cg: WeightBalanceSummary['cg'];
  roofSharePct: number;
  floorSharePct: number;
  allItems: InstalledWeightItem[];
  activeTotalKg: number;
}

const ThreeAxesDetailedTable: React.FC<TableProps> = ({
  combined,
  payload,
  cg,
  roofSharePct,
  floorSharePct,
  allItems,
  activeTotalKg,
}) => {
  const [sortBy, setSortBy] = useState<'weight' | 'y' | 'deltaY'>('weight');
  const [catFilter, setCatFilter] = useState<WeightCategory | 'all'>('all');

  const rows = useMemo(() => {
    return allItems
      .filter((it) => catFilter === 'all' || it.category === catFilter)
      .map((it) => {
        const c = it.coords || { x: 0, y: 0.7, z: -0.5 };
        return {
          item: it,
          xMm: Math.round(c.x * 1000),
          yMm: Math.round(c.y * 1000),
          zMm: Math.round(c.z * 1000),
          deltaYMm: computeItemDeltaYMm(it, activeTotalKg, combined.yM),
        };
      })
      .sort((a, b) => {
        if (sortBy === 'y') return b.yMm - a.yMm;
        if (sortBy === 'deltaY') return b.deltaYMm - a.deltaYMm;
        return b.item.totalWeightKg - a.item.totalWeightKg;
      });
  }, [allItems, catFilter, sortBy, activeTotalKg, combined.yM]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', padding: '6px' }}>
      <div style={{ fontSize: '12px', fontWeight: 700, color: '#e2e8f0', display: 'flex', alignItems: 'center', gap: '6px' }}>
        <span>📐</span> Matriz de Coordenadas de Engenharia (SAE J670)
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', textAlign: 'left' }}>
          <thead>
            <tr style={{ background: '#0f172a', borderBottom: '1px solid #1e293b', color: '#94a3b8' }}>
              <th style={{ padding: '8px 10px' }}>Eixo Cartesiano</th>
              <th style={{ padding: '8px 10px' }}>Sentido Físico</th>
              <th style={{ padding: '8px 10px' }}>CG Carga (Overland)</th>
              <th style={{ padding: '8px 10px' }}>CG Total Combinado</th>
              <th style={{ padding: '8px 10px' }}>Distribuição & Balanço</th>
              <th style={{ padding: '8px 10px' }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {/* Eixo Y */}
            <tr style={{ borderBottom: '1px solid #1e293b' }}>
              <td style={{ padding: '8px 10px', fontWeight: 700, color: '#38bdf8' }}>Eixo Y (Vertical)</td>
              <td style={{ padding: '8px 10px', color: '#cbd5e1' }}>Solo (0mm) → Teto (1840mm) → Rack (2050mm)</td>
              <td style={{ padding: '8px 10px', color: '#f59e0b', fontWeight: 600 }}>{payload.yMm} mm</td>
              <td style={{ padding: '8px 10px', color: '#34d399', fontWeight: 700 }}>{combined.yMm} mm ({combined.yM.toFixed(2)}m)</td>
              <td style={{ padding: '8px 10px', color: '#e2e8f0' }}>
                Assoalho: <strong>{floorSharePct}%</strong> | Teto: <strong>{roofSharePct}%</strong>
              </td>
              <td style={{ padding: '8px 10px' }}>
                <span style={{ color: combined.yMm <= 750 ? '#34d399' : '#f59e0b', fontWeight: 600 }}>
                  {combined.yMm <= 750 ? '● Baixo / Seguro' : '▲ Elevado'}
                </span>
              </td>
            </tr>

            {/* Eixo X */}
            <tr style={{ borderBottom: '1px solid #1e293b' }}>
              <td style={{ padding: '8px 10px', fontWeight: 700, color: '#a78bfa' }}>Eixo X (Transversal)</td>
              <td style={{ padding: '8px 10px', color: '#cbd5e1' }}>Motorista (-X) ↔ Linha Centro (0) ↔ Passageiro (+X)</td>
              <td style={{ padding: '8px 10px', color: '#f59e0b', fontWeight: 600 }}>{payload.xMm} mm</td>
              <td style={{ padding: '8px 10px', color: '#34d399', fontWeight: 700 }}>{combined.xMm} mm</td>
              <td style={{ padding: '8px 10px', color: '#e2e8f0' }}>
                Esq: <strong>{cg.leftSidePct}%</strong> ({cg.leftSideKg}kg) | Dir: <strong>{cg.rightSidePct}%</strong> ({cg.rightSideKg}kg)
              </td>
              <td style={{ padding: '8px 10px' }}>
                <span style={{ color: Math.abs(combined.xMm) < 25 ? '#34d399' : '#f59e0b', fontWeight: 600 }}>
                  {Math.abs(combined.xMm) < 25 ? '● Simétrico' : '▲ Desvio Lateral'}
                </span>
              </td>
            </tr>

            {/* Eixo Z */}
            <tr style={{ borderBottom: '1px solid #1e293b' }}>
              <td style={{ padding: '8px 10px', fontWeight: 700, color: '#f43f5e' }}>Eixo Z (Longitudinal)</td>
              <td style={{ padding: '8px 10px', color: '#cbd5e1' }}>Traseira (-1283mm) ↔ Centro (0) ↔ Dianteira (+1283mm)</td>
              <td style={{ padding: '8px 10px', color: '#f59e0b', fontWeight: 600 }}>{payload.zMm} mm</td>
              <td style={{ padding: '8px 10px', color: '#34d399', fontWeight: 700 }}>{combined.zMm} mm</td>
              <td style={{ padding: '8px 10px', color: '#e2e8f0' }}>
                Diant: <strong>{cg.frontAxlePct}%</strong> ({cg.frontAxleKg}kg) | Tras: <strong>{cg.rearAxlePct}%</strong> ({cg.rearAxleKg}kg)
              </td>
              <td style={{ padding: '8px 10px' }}>
                <span style={{ color: '#34d399', fontWeight: 600 }}>● Tração FWD Ideal</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* ── Tabela de CG Individual de Todos os Itens ── */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '4px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <div style={{ fontSize: '12px', fontWeight: 700, color: '#e2e8f0', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span>📍</span> Centro de Gravidade Individual de Todos os Itens ({rows.length})
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value as any)}
              style={{
                padding: '3px 8px',
                borderRadius: '6px',
                border: '1px solid #334155',
                background: '#0f172a',
                color: '#e2e8f0',
                fontSize: '10.5px',
              }}
            >
              <option value="all">Todas as categorias ({allItems.length})</option>
              {ALL_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_STYLE[cat].icon} {CATEGORY_STYLE[cat].label}
                </option>
              ))}
            </select>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              style={{
                padding: '3px 8px',
                borderRadius: '6px',
                border: '1px solid #334155',
                background: '#0f172a',
                color: '#e2e8f0',
                fontSize: '10.5px',
              }}
            >
              <option value="weight">Ordenar: Maior Peso</option>
              <option value="deltaY">Ordenar: Maior Impacto no CG (ΔY)</option>
              <option value="y">Ordenar: Maior Altura (Y)</option>
            </select>
          </div>
        </div>

        <div style={{ overflowX: 'auto', maxHeight: '300px', overflowY: 'auto', border: '1px solid #1e293b', borderRadius: '8px' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10.5px', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: '#0f172a', borderBottom: '1px solid #1e293b', color: '#94a3b8', position: 'sticky', top: 0 }}>
                <th style={{ padding: '7px 10px' }}>Item / Elemento</th>
                <th style={{ padding: '7px 8px' }}>Categoria</th>
                <th style={{ padding: '7px 8px', textAlign: 'right' }}>Peso</th>
                <th style={{ padding: '7px 8px', textAlign: 'right' }}>X (Lateral)</th>
                <th style={{ padding: '7px 8px', textAlign: 'right' }}>Y (Altura)</th>
                <th style={{ padding: '7px 8px', textAlign: 'right' }}>Z (Eixos)</th>
                <th style={{ padding: '7px 10px', textAlign: 'right' }}>Impacto CG (ΔY)</th>
              </tr>
            </thead>
            <tbody>
              {/* Linha fixa de referência: Tara do Veículo */}
              {catFilter === 'all' && (
                <tr style={{ borderBottom: '1px solid #1e293b', background: 'rgba(148, 163, 184, 0.06)' }}>
                  <td style={{ padding: '6px 10px', fontWeight: 700, color: '#cbd5e1' }}>🚗 Fiat Doblò Base (Tara de Fábrica)</td>
                  <td style={{ padding: '6px 8px', color: '#94a3b8' }}>Veículo Base</td>
                  <td style={{ padding: '6px 8px', textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 700, color: '#cbd5e1' }}>1250.0 kg</td>
                  <td style={{ padding: '6px 8px', textAlign: 'right', fontFamily: 'var(--font-mono)', color: '#94a3b8' }}>0 mm</td>
                  <td style={{ padding: '6px 8px', textAlign: 'right', fontFamily: 'var(--font-mono)', color: '#38bdf8' }}>620 mm</td>
                  <td style={{ padding: '6px 8px', textAlign: 'right', fontFamily: 'var(--font-mono)', color: '#94a3b8' }}>+120 mm</td>
                  <td style={{ padding: '6px 10px', textAlign: 'right', color: '#64748b' }}>Referência</td>
                </tr>
              )}
              {rows.map(({ item, xMm, yMm, zMm, deltaYMm }) => {
                const meta = CATEGORY_STYLE[item.category];
                return (
                  <tr key={item.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                    <td style={{ padding: '6px 10px', color: '#f1f5f9', fontWeight: 600 }}>
                      <span style={{ marginRight: '5px' }}>{item.icon || meta.icon}</span>
                      {item.name}
                    </td>
                    <td style={{ padding: '6px 8px' }}>
                      <span
                        style={{
                          fontSize: '9.5px',
                          fontWeight: 700,
                          padding: '1px 6px',
                          borderRadius: '4px',
                          background: `${meta.color}22`,
                          color: meta.color,
                        }}
                      >
                        {meta.label}
                      </span>
                    </td>
                    <td style={{ padding: '6px 8px', textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 700, color: '#38bdf8' }}>
                      {item.totalWeightKg.toFixed(1)} kg
                    </td>
                    <td style={{ padding: '6px 8px', textAlign: 'right', fontFamily: 'var(--font-mono)', color: Math.abs(xMm) > 250 ? '#fbbf24' : '#cbd5e1' }}>
                      {xMm > 0 ? `+${xMm}` : xMm} mm
                    </td>
                    <td style={{ padding: '6px 8px', textAlign: 'right', fontFamily: 'var(--font-mono)', color: yMm > 1400 ? '#f59e0b' : '#cbd5e1' }}>
                      {yMm} mm
                    </td>
                    <td style={{ padding: '6px 8px', textAlign: 'right', fontFamily: 'var(--font-mono)', color: '#cbd5e1' }}>
                      {zMm > 0 ? `+${zMm}` : zMm} mm
                    </td>
                    <td
                      style={{
                        padding: '6px 10px',
                        textAlign: 'right',
                        fontFamily: 'var(--font-mono)',
                        fontWeight: 700,
                        color: deltaYMm > 0 ? '#f87171' : deltaYMm < 0 ? '#34d399' : '#64748b',
                      }}
                    >
                      {deltaYMm > 0 ? `+${deltaYMm} mm ▲` : deltaYMm < 0 ? `${deltaYMm} mm ▼` : '0 mm'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10.5px', color: '#64748b', marginTop: '4px' }}>
        <span>* Base de cálculo: Tara Doblò 1.250 kg + Carga ativa modelada ({activeTotalKg} kg).</span>
        <span>Entre-eixos: 2.566 mm | Bitola: 1.514 mm</span>
      </div>
    </div>
  );
};
