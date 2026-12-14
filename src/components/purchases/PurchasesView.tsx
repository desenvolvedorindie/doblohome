import React, { useEffect, useMemo, useState } from 'react';
import {
  ShoppingCart,
  Plus,
  Trash2,
  Search,
  Download,
  ExternalLink,
  RotateCcw,
} from 'lucide-react';
import { useSolar } from '../../context/SolarContext';
import { useProject } from '../../context/ProjectContext';
import { calculateWeightBalance } from '../../utils/weightCalculator';
import {
  PURCHASE_CATEGORIES,
  PurchaseCategory,
  PurchaseItem,
  PurchasesSavedState,
} from '../../types/purchases';
import {
  exportPurchasesToCsv,
  getEffectivePurchasedQty,
  loadPurchasesState,
  savePurchasesState,
  syncProjectItemsToPurchases,
} from '../../data/purchasesData';
import { dbGet } from '../../data/db';
import { STORAGE_KEY_DIAGRAM } from '../electrical/planar/planarNodeNormalizers';
import { ElectricalBomSummary, calculateElectricalBom } from '../../utils/electrical/bomAndFuseSync';
import {
  HydraulicBomSummary,
  calculateHydraulicBom,
  recalculateHydraulicEdges,
} from '../../utils/hydraulicCalculations';
import { extractWoodCutGroups, groupWoodCutPieces, extractBarStats, extractUpholsteryStats, extractModuleSummaries } from '../../utils/woodUtils';
import { extractPvcCutStats } from '../../utils/pvcUtils';
import { extractAwningHardwareStats } from '../../utils/awningHardwareUtils';

const formatBRL = (value: number): string =>
  new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(Number.isFinite(value) ? value : 0);

const isUrl = (text?: string): boolean =>
  Boolean(text && /^https?:\/\//i.test(text.trim()));

export const PurchasesView: React.FC = () => {
  const {
    sceneManager,
    structureMaterial,
    steelProfileUnit,
    metalonThickness40,
    metalonThickness30,
    stackLevels,
    level1,
    level2,
    energyStats,
    activePanelPreset,
    cargoBox,
    cabinCargoItems,
    activeCargoBoxPreset,
    waterTank,
    underbodyWaterTank,
    awning,
    airConditioner,
    internalGrid,
    internalBoxes,
    activeBatteryPreset,
    activeMpptPreset,
    activeB2bPreset,
    activeFridgePreset,
    activePortaPottiPreset,
    activeStovePreset,
    activeSinkPreset,
    batteryPresets,
    mpptPresets,
    b2bPresets,
    fridgePresets,
    portaPottiPresets,
    stovePresets,
    sinkPresets,
    b2bCharger,
    usinaCharger,
    slideRailType,
    rackJointType,
    isWaterWeightFull,
    isUnderbodyWaterWeightFull,
    isPortaPottiWeightFull,
    isCargoBoxWeightFull,
    appliances,
    flashToast,
  } = useSolar();

  const { currentProject, updateCurrentProjectMetadata } = useProject();
  const projectId = currentProject?.id || 'default';

  const [savedState, setSavedState] = useState<PurchasesSavedState>(() =>
    loadPurchasesState(projectId)
  );
  const [electricalBom, setElectricalBom] = useState<ElectricalBomSummary | null>(null);
  const [hydraulicBom, setHydraulicBom] = useState<HydraulicBomSummary | null>(null);

  useEffect(() => {
    setSavedState(loadPurchasesState(projectId));
  }, [projectId]);

  useEffect(() => {
    let active = true;
    dbGet<{ nodes?: any[]; edges?: any[] }>(STORAGE_KEY_DIAGRAM)
      .then((diagram) => {
        if (!active) return;
        if (diagram && Array.isArray(diagram.nodes) && Array.isArray(diagram.edges)) {
          setElectricalBom(calculateElectricalBom(diagram.nodes, diagram.edges));
        } else {
          setElectricalBom(null);
        }
      })
      .catch(() => {
        if (active) setElectricalBom(null);
      });

    dbGet<{ nodes?: any[]; edges?: any[] }>('doblo_hydraulic_planar_v1')
      .then((diagram) => {
        if (!active) return;
        if (diagram && Array.isArray(diagram.nodes) && Array.isArray(diagram.edges)) {
          const recalcEdges = recalculateHydraulicEdges(diagram.nodes, diagram.edges);
          setHydraulicBom(calculateHydraulicBom(diagram.nodes, recalcEdges));
        } else {
          setHydraulicBom(null);
        }
      })
      .catch(() => {
        if (active) setHydraulicBom(null);
      });

    return () => {
      active = false;
    };
  }, [projectId]);

  const weightSummary = useMemo(() => {
    return calculateWeightBalance({
      structureMaterial,
      metalonThickness40,
      metalonThickness30,
      stackLevels,
      panelCount: energyStats.panelCount || 4,
      level1,
      level2,
      activePanelPreset,
      cargoBox,
      activeCargoBoxPreset,
      waterTank,
      underbodyWaterTank,
      awning,
      airConditioner,
      internalGrid,
      internalBoxes,
      activeBatteryPreset,
      activeMpptPreset,
      activeB2bPreset,
      activeFridgePreset,
      activePortaPottiPreset,
      activeStovePreset,
      activeSinkPreset,
      batteryPresets,
      mpptPresets,
      b2bPresets,
      fridgePresets,
      portaPottiPresets,
      stovePresets,
      sinkPresets,
      b2bCharger,
      usinaCharger,
      cabinCargoItems,
      humanFigures: [],
      slideRailType,
      rackJointType,
      includeOccupants: false,
      isWaterFull: isWaterWeightFull,
      isUnderbodyWaterFull: isUnderbodyWaterWeightFull,
      isPortaPottiFull: isPortaPottiWeightFull,
      isCargoBoxFull: isCargoBoxWeightFull,
      electricalBom,
    });
  }, [
    structureMaterial,
    metalonThickness40,
    metalonThickness30,
    stackLevels,
    energyStats.panelCount,
    level1,
    level2,
    activePanelPreset,
    cargoBox,
    activeCargoBoxPreset,
    waterTank,
    underbodyWaterTank,
    awning,
    airConditioner,
    internalGrid,
    internalBoxes,
    activeBatteryPreset,
    activeMpptPreset,
    activeB2bPreset,
    activeFridgePreset,
    activePortaPottiPreset,
    activeStovePreset,
    activeSinkPreset,
    batteryPresets,
    mpptPresets,
    b2bPresets,
    fridgePresets,
    portaPottiPresets,
    stovePresets,
    sinkPresets,
    b2bCharger,
    usinaCharger,
    cabinCargoItems,
    slideRailType,
    rackJointType,
    isWaterWeightFull,
    isUnderbodyWaterWeightFull,
    isPortaPottiWeightFull,
    isCargoBoxWeightFull,
    electricalBom,
  ]);

  const woodGroups = useMemo(() => {
    if (!sceneManager) return [];
    const { cutGroups } = extractWoodCutGroups(sceneManager);
    return groupWoodCutPieces(cutGroups);
  }, [sceneManager, internalBoxes, internalGrid]);

  const upholsteryStats = useMemo(() => {
    if (!sceneManager) return null;
    const { cutGroups } = extractWoodCutGroups(sceneManager);
    return extractUpholsteryStats(cutGroups);
  }, [sceneManager, internalBoxes, internalGrid]);

  const moduleSummaries = useMemo(() => {
    if (!sceneManager) return [];
    const { cutGroups } = extractWoodCutGroups(sceneManager);
    return extractModuleSummaries(cutGroups, internalBoxes, internalGrid).modules;
  }, [sceneManager, internalBoxes, internalGrid]);

  const barProfiles = useMemo(() => {
    if (!sceneManager) return [];
    const { profileSummaries } = extractBarStats(sceneManager);
    return profileSummaries;
  }, [
    sceneManager,
    structureMaterial,
    steelProfileUnit,
    metalonThickness40,
    metalonThickness30,
    stackLevels,
    level1,
    level2,
    cargoBox,
    slideRailType,
    rackJointType,
  ]);

  const pvcTankPlan = useMemo(() => {
    if (!waterTank?.enabled) return null;
    return extractPvcCutStats({
      ...waterTank,
      subchassisWidthMm: cargoBox?.enabled ? cargoBox.width : undefined,
    });
  }, [waterTank, cargoBox]);

  const awningStats = useMemo(() => {
    if (!awning?.enabled) return null;
    return extractAwningHardwareStats(awning);
  }, [awning]);

  const items = useMemo(() => {
    return syncProjectItemsToPurchases({
      savedState,
      currentProject,
      weightItems: weightSummary.items,
      appliances,
      internalBoxes,
      internalGrid,
      electricalBom,
      hydraulicBom,
      woodGroups,
      upholsteryStats,
      moduleSummaries,
      barProfiles,
      pvcTankPlan,
      awningStats,
      activePanelPresetName: activePanelPreset?.name,
    });
  }, [savedState, currentProject, weightSummary.items, appliances, internalBoxes, internalGrid, electricalBom, hydraulicBom, woodGroups, upholsteryStats, moduleSummaries, barProfiles, pvcTankPlan, awningStats, activePanelPreset?.name]);

  const persistItems = (nextItems: PurchaseItem[], nextHidden?: string[]) => {
    const nextState: PurchasesSavedState = {
      items: nextItems,
      hiddenSourceIds: nextHidden ?? savedState.hiddenSourceIds,
      updatedAt: new Date().toISOString(),
    };
    setSavedState(nextState);
    savePurchasesState(projectId, nextState);
  };

  // Filtros
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<PurchaseCategory | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'essential' | 'optional'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'purchased' | 'pending'>('all');
  const [chartIncludeCar, setChartIncludeCar] = useState(false);
  const [hoveredCatId, setHoveredCatId] = useState<string | null>(null);

  // Novo item
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<PurchaseCategory>('eletrica');
  const [newEssential, setNewEssential] = useState(true);
  const [newWeight, setNewWeight] = useState('');
  const [newQty, setNewQty] = useState('1');
  const [newPrice, setNewPrice] = useState('');
  const [newNotes, setNewNotes] = useState('');

  const handleUpdateItem = (id: string, patch: Partial<PurchaseItem>) => {
    const target = items.find((it) => it.id === id);
    if (!target) return;

    let safePatch: Partial<PurchaseItem> = { ...patch };
    if (target.sourceId === 'project_vehicle') {
      const { essential: _e, weightKg: _w, quantity: _q, category: _c, ...rest } = safePatch;
      safePatch = rest;
    } else if (target.isAutoSynced) {
      const { weightKg: _w, quantity: _q, category: _c, ...rest } = safePatch;
      safePatch = rest;
    }

    const nextQty = safePatch.quantity ?? target.quantity;
    if (safePatch.purchasedQty !== undefined) {
      const clamped = Math.min(nextQty, Math.max(0, +safePatch.purchasedQty.toFixed(2)));
      safePatch.purchasedQty = clamped;
      safePatch.purchased = nextQty > 0 && clamped >= nextQty;
    } else if (safePatch.purchased !== undefined) {
      safePatch.purchasedQty = safePatch.purchased ? nextQty : 0;
    } else if (safePatch.quantity !== undefined) {
      const prevBought = getEffectivePurchasedQty(target);
      const clamped = Math.min(nextQty, prevBought);
      safePatch.purchasedQty = clamped;
      safePatch.purchased = nextQty > 0 && clamped >= nextQty;
    }

    const next = items.map((it) => (it.id === id ? { ...it, ...safePatch } : it));
    persistItems(next);
    if (target.sourceId === 'project_vehicle' && safePatch.unitPrice !== undefined) {
      updateCurrentProjectMetadata({ vehicleValue: safePatch.unitPrice });
    }
  };

  const handleDeleteItem = (item: PurchaseItem) => {
    if (item.isAutoSynced || item.sourceId) return;
    const nextItems = items.filter((it) => it.id !== item.id);
    persistItems(nextItems);
    flashToast(`Item "${item.name}" removido da lista de compras.`);
  };

  const handleRestoreHidden = () => {
    persistItems(items, []);
    flashToast('Itens automáticos do projeto restaurados.');
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) {
      flashToast('Informe a descrição do item.');
      return;
    }
    const qty = Math.max(1, parseInt(newQty, 10) || 1);
    const price = Math.max(0, parseFloat(newPrice.replace(',', '.')) || 0);
    const weight = newWeight.trim()
      ? Math.max(0, parseFloat(newWeight.replace(',', '.')) || 0)
      : undefined;

    const created: PurchaseItem = {
      id: `pur_manual_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      isAutoSynced: false,
      name: trimmed,
      category: newCategory,
      essential: newEssential,
      weightKg: weight,
      purchased: false,
      quantity: qty,
      unitPrice: price,
      notes: newNotes.trim() || undefined,
    };

    persistItems([...items, created]);
    setNewName('');
    setNewWeight('');
    setNewQty('1');
    setNewPrice('');
    setNewNotes('');
    setShowAddForm(false);
    flashToast(`"${trimmed}" adicionado em Compras.`);
  };

  const handleExportCsv = () => {
    const csv = exportPurchasesToCsv(items);
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `compras_${(currentProject?.name || 'doblo').replace(/[^a-zA-Z0-9_-]/g, '_')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    flashToast('Planilha CSV exportada!');
  };

  // Filtragem
  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((it) => {
      if (categoryFilter !== 'all' && it.category !== categoryFilter) return false;
      if (typeFilter === 'essential' && !it.essential) return false;
      if (typeFilter === 'optional' && it.essential) return false;
      if (statusFilter === 'purchased' && !it.purchased) return false;
      if (statusFilter === 'pending' && it.purchased) return false;
      if (q) {
        const hay = `${it.name} ${it.notes || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, search, categoryFilter, typeFilter, statusFilter]);

  // Resumo financeiro (Total, Sem o carro, Comprado, Falta + Não Essencial)
  const totals = useMemo(() => {
    let totalAll = 0;
    let vehicleTotal = 0;
    let essentialPurchasedWithoutCar = 0;
    let essentialRemainingWithoutCar = 0;
    let nonEssentialTotal = 0;
    let nonEssentialPurchased = 0;
    let nonEssentialRemaining = 0;
    let purchasedCount = 0;
    let totalWeightKg = 0;

    for (const it of items) {
      const lineTotal = (it.quantity || 0) * (it.unitPrice || 0);
      const boughtQty = getEffectivePurchasedQty(it);
      const linePurchased = boughtQty * (it.unitPrice || 0);
      const lineRemaining = Math.max(0, lineTotal - linePurchased);

      totalAll += lineTotal;
      if (it.purchased) purchasedCount += 1;
      if (it.weightKg) totalWeightKg += it.weightKg;

      // Apenas o veículo base (ex.: Fiat Doblò) fica fora de "Sem o carro";
      // acessórios/peças cadastrados na categoria Veículo (molas, multimídia, etc.) contabilizam normalmente.
      const isBaseVehicle = it.sourceId === 'project_vehicle';
      if (isBaseVehicle) {
        vehicleTotal += lineTotal;
        continue;
      }

      if (it.essential) {
        essentialPurchasedWithoutCar += linePurchased;
        essentialRemainingWithoutCar += lineRemaining;
      } else {
        nonEssentialTotal += lineTotal;
        nonEssentialPurchased += linePurchased;
        nonEssentialRemaining += lineRemaining;
      }
    }

    const withoutCar = Math.max(0, totalAll - vehicleTotal);

    return {
      totalAll,
      withoutCar,
      essentialPurchasedWithoutCar,
      essentialRemainingWithoutCar,
      nonEssentialTotal,
      nonEssentialPurchased,
      nonEssentialRemaining,
      purchasedCount,
      totalCount: items.length,
      totalWeightKg,
    };
  }, [items]);

  // Agrupamento por categoria
  const groupedCategories = useMemo(() => {
    return PURCHASE_CATEGORIES.map((cat) => {
      const catItems = filteredItems.filter((it) => it.category === cat.id);
      const catTotal = catItems.reduce(
        (acc, it) => acc + (it.quantity || 0) * (it.unitPrice || 0),
        0
      );
      const catPurchased = catItems.reduce(
        (acc, it) => acc + getEffectivePurchasedQty(it) * (it.unitPrice || 0),
        0
      );
      return {
        meta: cat,
        items: catItems,
        total: catTotal,
        purchased: catPurchased,
      };
    }).filter((g) => g.items.length > 0);
  }, [filteredItems]);

  const buildChartData = (onlyPurchased: boolean) => {
    const raw = PURCHASE_CATEGORIES
      .map((cat) => {
        const catTotal = items
          .filter((it) => it.category === cat.id && (chartIncludeCar || it.sourceId !== 'project_vehicle'))
          .reduce(
            (acc, it) =>
              acc +
              (onlyPurchased ? getEffectivePurchasedQty(it) : it.quantity || 0) *
                (it.unitPrice || 0),
            0
          );
        return {
          id: cat.id,
          label: cat.label,
          color: cat.color,
          total: catTotal,
        };
      })
      .filter((c) => c.total > 0);

    const grandTotal = raw.reduce((s, c) => s + c.total, 0);
    const radius = 52;
    const circumference = 2 * Math.PI * radius;
    let offsetAcc = 0;

    const slices = raw.map((c) => {
      const pct = grandTotal > 0 ? (c.total / grandTotal) * 100 : 0;
      const dashLen = (pct / 100) * circumference;
      const dashOffset = -offsetAcc;
      offsetAcc += dashLen;
      return {
        ...c,
        pct,
        dashLen,
        dashOffset,
        circumference,
        radius,
      };
    });

    return { slices, grandTotal };
  };

  const chartData = useMemo(() => buildChartData(false), [items, chartIncludeCar]);
  const purchasedChartData = useMemo(() => buildChartData(true), [items, chartIncludeCar]);

  return (
    <div
      style={{
        flex: 1,
        height: '100%',
        overflowY: 'auto',
        background: 'var(--bg-primary)',
        color: 'var(--text-main)',
        padding: '20px 24px 40px',
      }}
    >
      <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Cabeçalho */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            paddingBottom: 14,
            borderBottom: '1px solid rgba(148, 163, 184, 0.16)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 10,
                background: 'rgba(16, 185, 129, 0.14)',
                border: '1px solid rgba(16, 185, 129, 0.35)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#10b981',
              }}
            >
              <ShoppingCart size={20} />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: 19, fontWeight: 700 }}>
                Lista de Compras do Projeto
              </h1>
              <p style={{ margin: '2px 0 0', fontSize: 12.5, color: 'var(--text-muted)' }}>
                Itens adicionados no projeto (veículo, elétrica, hidráulica, módulos e equipamentos) sincronizados automaticamente por categoria.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {savedState.hiddenSourceIds.length > 0 && (
              <button
                type="button"
                onClick={handleRestoreHidden}
                style={secondaryBtnStyle}
                title="Restaurar itens do projeto que foram removidos desta lista"
              >
                <RotateCcw size={14} />
                <span>Restaurar ({savedState.hiddenSourceIds.length})</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleExportCsv}
              style={secondaryBtnStyle}
              title="Exportar lista de compras em CSV (Excel / Google Sheets)"
            >
              <Download size={14} />
              <span>Exportar CSV</span>
            </button>

            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 14px',
                borderRadius: 8,
                border: '1px solid rgba(16, 185, 129, 0.5)',
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                color: '#06281e',
                fontWeight: 700,
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              <Plus size={15} />
              <span>{showAddForm ? 'Fechar Formulário' : 'Adicionar Item'}</span>
            </button>
          </div>
        </div>

        {/* Resumo Financeiro + Gráficos de Pizza (Orçado e Comprado) */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
            gap: 14,
            alignItems: 'stretch',
          }}
        >
          {/* Tabela Resumo (Total, Sem o carro, Comprado, Falta + Não Essencial) */}
          <div
            style={{
              background: 'var(--bg-surface)',
              border: '1px solid rgba(148, 163, 184, 0.22)',
              borderRadius: 10,
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: 13.5,
              }}
            >
              <thead>
                <tr
                  style={{
                    background: 'rgba(15, 23, 42, 0.72)',
                    borderBottom: '1px solid rgba(148, 163, 184, 0.2)',
                    color: 'var(--text-muted)',
                    textAlign: 'left',
                  }}
                >
                  <th style={summaryThStyle}>Total</th>
                  <th style={summaryThStyle}>Sem o carro</th>
                  <th style={summaryThStyle}>Comprado</th>
                  <th style={summaryThStyle}>Falta</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  style={{
                    borderBottom: '1px solid rgba(148, 163, 184, 0.16)',
                    fontFamily: 'var(--font-mono)',
                    fontWeight: 700,
                    fontSize: 15,
                  }}
                >
                  <td style={{ ...summaryTdStyle, color: 'var(--text-main)' }}>
                    {formatBRL(totals.totalAll)}
                  </td>
                  <td style={{ ...summaryTdStyle, color: '#38bdf8' }}>
                    {formatBRL(totals.withoutCar)}
                  </td>
                  <td style={{ ...summaryTdStyle, color: '#34d399' }}>
                    {formatBRL(totals.essentialPurchasedWithoutCar)}
                  </td>
                  <td style={{ ...summaryTdStyle, color: '#fbbf24' }}>
                    {formatBRL(totals.essentialRemainingWithoutCar)}
                  </td>
                </tr>
                <tr
                  style={{
                    background: 'rgba(59, 130, 246, 0.24)',
                    fontFamily: 'var(--font-mono)',
                    fontWeight: 700,
                    fontSize: 14,
                    color: '#dbeafe',
                  }}
                >
                  <td style={{ ...summaryTdStyle, fontFamily: 'inherit' }}>
                    Não Essencial
                  </td>
                  <td style={summaryTdStyle}>
                    {formatBRL(totals.nonEssentialTotal)}
                  </td>
                  <td style={summaryTdStyle}>
                    {formatBRL(totals.nonEssentialPurchased)}
                  </td>
                  <td style={summaryTdStyle}>
                    {formatBRL(totals.nonEssentialRemaining)}
                  </td>
                </tr>
              </tbody>
            </table>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '7px 14px',
                fontSize: 11.5,
                color: 'var(--text-muted)',
                background: 'rgba(15, 23, 42, 0.4)',
                borderTop: '1px solid rgba(148, 163, 184, 0.12)',
              }}
            >
              <span>
                {totals.purchasedCount} de {totals.totalCount} itens comprados
              </span>
              <span>Peso listado: {totals.totalWeightKg.toFixed(1)} kg</span>
            </div>
          </div>

          {[
            {
              key: 'budgeted',
              title: 'Orçado por Categoria',
              emptyMsg: 'Informe os preços dos itens para visualizar o gráfico.',
              data: chartData,
            },
            {
              key: 'purchased',
              title: 'Comprado por Categoria',
              emptyMsg: 'Marque itens comprados com preço para visualizar.',
              data: purchasedChartData,
            },
          ].map((chartCfg) => (
            <div
              key={chartCfg.key}
              style={{
                background: 'var(--bg-surface)',
                border: '1px solid rgba(148, 163, 184, 0.22)',
                borderRadius: 10,
                padding: '10px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                  {chartCfg.title}
                </span>
                <button
                  type="button"
                  onClick={() => setChartIncludeCar((v) => !v)}
                  style={{
                    fontSize: 11,
                    fontWeight: 600,
                    padding: '3px 9px',
                    borderRadius: 999,
                    border: `1px solid ${chartIncludeCar ? 'rgba(245, 158, 11, 0.45)' : 'rgba(56, 189, 248, 0.4)'}`,
                    background: chartIncludeCar ? 'rgba(245, 158, 11, 0.14)' : 'rgba(56, 189, 248, 0.12)',
                    color: chartIncludeCar ? '#fbbf24' : '#7dd3fc',
                    cursor: 'pointer',
                  }}
                >
                  {chartIncludeCar ? 'Com o carro' : 'Sem o carro'}
                </button>
              </div>

              {chartCfg.data.grandTotal <= 0 ? (
                <div
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--text-muted)',
                    fontSize: 12,
                    minHeight: 110,
                  }}
                >
                  {chartCfg.emptyMsg}
                </div>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, flex: 1 }}>
                  <div style={{ position: 'relative', width: 132, height: 132, flexShrink: 0 }}>
                    <svg viewBox="0 0 140 140" width={132} height={132}>
                      <circle
                        cx={70}
                        cy={70}
                        r={52}
                        fill="none"
                        stroke="rgba(148, 163, 184, 0.14)"
                        strokeWidth={22}
                      />
                      <g transform="rotate(-90 70 70)">
                        {chartCfg.data.slices.map((s) => {
                          const isHovered = hoveredCatId === s.id;
                          return (
                            <circle
                              key={s.id}
                              cx={70}
                              cy={70}
                              r={s.radius}
                              fill="none"
                              stroke={s.color}
                              strokeWidth={isHovered ? 26 : 22}
                              strokeDasharray={`${s.dashLen} ${s.circumference}`}
                              strokeDashoffset={s.dashOffset}
                              style={{
                                cursor: 'pointer',
                                transition: 'stroke-width 0.15s ease, opacity 0.15s ease',
                                opacity: hoveredCatId && !isHovered ? 0.45 : 1,
                              }}
                              onMouseEnter={() => setHoveredCatId(s.id)}
                              onMouseLeave={() => setHoveredCatId(null)}
                              onClick={() =>
                                setCategoryFilter((prev) =>
                                  prev === s.id ? 'all' : (s.id as PurchaseCategory)
                                )
                              }
                            />
                          );
                        })}
                      </g>
                    </svg>
                    <div
                      style={{
                        position: 'absolute',
                        inset: 0,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        pointerEvents: 'none',
                        textAlign: 'center',
                        padding: 18,
                      }}
                    >
                      {(() => {
                        const active = hoveredCatId
                          ? chartCfg.data.slices.find((s) => s.id === hoveredCatId)
                          : null;
                        return active ? (
                          <>
                            <span style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 600, lineHeight: 1.1 }}>
                              {active.label}
                            </span>
                            <span style={{ fontSize: 11.5, fontWeight: 700, color: active.color, marginTop: 2 }}>
                              {active.pct.toFixed(1)}%
                            </span>
                          </>
                        ) : (
                          <>
                            <span style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 600 }}>
                              {chartCfg.key === 'purchased' ? 'Comprado' : 'Total'}
                            </span>
                            <span style={{ fontSize: 11, fontWeight: 700, color: chartCfg.key === 'purchased' ? '#34d399' : 'var(--text-main)', marginTop: 2 }}>
                              {formatBRL(chartCfg.data.grandTotal)}
                            </span>
                          </>
                        );
                      })()}
                    </div>
                  </div>

                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
                    {chartCfg.data.slices.map((s) => {
                      const isHovered = hoveredCatId === s.id;
                      return (
                        <div
                          key={s.id}
                          onMouseEnter={() => setHoveredCatId(s.id)}
                          onMouseLeave={() => setHoveredCatId(null)}
                          onClick={() =>
                            setCategoryFilter((prev) =>
                              prev === s.id ? 'all' : (s.id as PurchaseCategory)
                            )
                          }
                          title="Clique para filtrar por esta categoria"
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 8,
                            fontSize: 11.5,
                            padding: '2px 5px',
                            borderRadius: 5,
                            cursor: 'pointer',
                            background: isHovered ? 'rgba(148, 163, 184, 0.14)' : 'transparent',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                            <span
                              style={{
                                width: 8,
                                height: 8,
                                borderRadius: '50%',
                                background: s.color,
                                flexShrink: 0,
                              }}
                            />
                            <span
                              style={{
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                fontWeight: categoryFilter === s.id ? 700 : 500,
                              }}
                            >
                              {s.label}
                            </span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0, fontFamily: 'var(--font-mono)' }}>
                            <span style={{ color: 'var(--text-muted)', fontSize: 10.5 }}>
                              {s.pct.toFixed(0)}%
                            </span>
                            <span style={{ fontWeight: 700, fontSize: 11 }}>
                              {formatBRL(s.total)}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Formulário de Novo Item */}
        {showAddForm && (
          <form
            onSubmit={handleAddItem}
            style={{
              background: 'var(--bg-surface)',
              border: '1px solid rgba(16, 185, 129, 0.35)',
              borderRadius: 10,
              padding: 16,
              display: 'grid',
              gridTemplateColumns: '2fr 1.2fr 1fr 0.7fr 0.6fr 0.9fr 1.5fr auto',
              gap: 10,
              alignItems: 'end',
            }}
          >
            <div>
              <label style={formLabelStyle}>Descrição *</label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Ex: Fita LED 12V 5m"
                style={cellInputStyle}
                autoFocus
              />
            </div>

            <div>
              <label style={formLabelStyle}>Categoria</label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as PurchaseCategory)}
                style={cellInputStyle}
              >
                {PURCHASE_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={formLabelStyle}>Tipo</label>
              <select
                value={newEssential ? 'essential' : 'optional'}
                onChange={(e) => setNewEssential(e.target.value === 'essential')}
                style={cellInputStyle}
              >
                <option value="essential">Essencial</option>
                <option value="optional">Não Essencial</option>
              </select>
            </div>

            <div>
              <label style={formLabelStyle}>Peso (kg)</label>
              <input
                type="number"
                step="0.1"
                min="0"
                value={newWeight}
                onChange={(e) => setNewWeight(e.target.value)}
                placeholder="0.0"
                style={cellInputStyle}
              />
            </div>

            <div>
              <label style={formLabelStyle}>Q.</label>
              <input
                type="number"
                step="1"
                min="1"
                value={newQty}
                onChange={(e) => setNewQty(e.target.value)}
                style={cellInputStyle}
              />
            </div>

            <div>
              <label style={formLabelStyle}>Preço (R$)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                placeholder="0.00"
                style={cellInputStyle}
              />
            </div>

            <div>
              <label style={formLabelStyle}>Obs / Link</label>
              <input
                type="text"
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
                placeholder="https://... ou nota"
                style={cellInputStyle}
              />
            </div>

            <button
              type="submit"
              style={{
                padding: '7px 14px',
                borderRadius: 7,
                border: '1px solid rgba(16, 185, 129, 0.5)',
                background: '#10b981',
                color: '#06281e',
                fontWeight: 700,
                fontSize: 13,
                cursor: 'pointer',
                height: 33,
              }}
            >
              Salvar
            </button>
          </form>
        )}

        {/* Barra de Filtros */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 10,
            alignItems: 'center',
            background: 'var(--bg-surface)',
            border: '1px solid rgba(148, 163, 184, 0.16)',
            borderRadius: 10,
            padding: '10px 14px',
          }}
        >
          <div style={{ position: 'relative', flex: '1 1 240px' }}>
            <Search
              size={14}
              style={{
                position: 'absolute',
                left: 10,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar item ou observação..."
              style={{ ...cellInputStyle, paddingLeft: 30 }}
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as PurchaseCategory | 'all')}
            style={{ ...cellInputStyle, width: 'auto', minWidth: 170 }}
          >
            <option value="all">Todas as Categorias</option>
            {PURCHASE_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | 'essential' | 'optional')}
            style={{ ...cellInputStyle, width: 'auto', minWidth: 150 }}
          >
            <option value="all">Todos os Tipos</option>
            <option value="essential">Essencial</option>
            <option value="optional">Não Essencial</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'purchased' | 'pending')}
            style={{ ...cellInputStyle, width: 'auto', minWidth: 140 }}
          >
            <option value="all">Todos Status</option>
            <option value="pending">Pendentes</option>
            <option value="purchased">Comprados</option>
          </select>
        </div>

        {/* Tabela agrupada por Categoria */}
        {groupedCategories.length === 0 ? (
          <div
            style={{
              background: 'var(--bg-surface)',
              border: '1px dashed rgba(148, 163, 184, 0.25)',
              borderRadius: 10,
              padding: 36,
              textAlign: 'center',
              color: 'var(--text-muted)',
              fontSize: 13.5,
            }}
          >
            Nenhum item encontrado com os filtros atuais.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {groupedCategories.map((group) => (
              <div
                key={group.meta.id}
                style={{
                  background: 'var(--bg-surface)',
                  border: '1px solid rgba(148, 163, 184, 0.18)',
                  borderRadius: 10,
                  overflow: 'hidden',
                }}
              >
                {/* Cabeçalho da Categoria */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 14px',
                    background: 'rgba(15, 23, 42, 0.72)',
                    borderBottom: '1px solid rgba(148, 163, 184, 0.16)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: '50%',
                        background: group.meta.color,
                      }}
                    />
                    <span style={{ fontWeight: 700, fontSize: 14 }}>
                      {group.meta.label}
                    </span>
                    <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                      ({group.items.length} {group.items.length === 1 ? 'item' : 'itens'})
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 12.5 }}>
                    <span style={{ color: '#34d399', fontWeight: 600 }}>
                      Comprado: {formatBRL(group.purchased)}
                    </span>
                    <span style={{ color: 'var(--text-main)', fontWeight: 700 }}>
                      Subtotal: {formatBRL(group.total)}
                    </span>
                  </div>
                </div>

                {/* Tabela */}
                <div style={{ overflowX: 'auto' }}>
                  <table
                    style={{
                      width: '100%',
                      borderCollapse: 'collapse',
                      fontSize: 12.5,
                    }}
                  >
                    <thead>
                      <tr
                        style={{
                          textAlign: 'left',
                          color: 'var(--text-muted)',
                          borderBottom: '1px solid rgba(148, 163, 184, 0.14)',
                          background: 'rgba(15, 23, 42, 0.35)',
                        }}
                      >
                        <th style={{ ...thStyle, width: 112, textAlign: 'center' }}>Comp.</th>
                        <th style={{ ...thStyle, minWidth: 220 }}>Descrição</th>
                        <th style={{ ...thStyle, width: 130 }}>Tipo</th>
                        <th style={{ ...thStyle, width: 85 }}>Peso (kg)</th>
                        <th style={{ ...thStyle, width: 82 }}>Q.</th>
                        <th style={{ ...thStyle, width: 115 }}>Preço (R$)</th>
                        <th style={{ ...thStyle, width: 120, textAlign: 'right' }}>Total</th>
                        <th style={{ ...thStyle, minWidth: 180 }}>Obs / Link</th>
                        <th style={{ ...thStyle, width: 135 }}>Categoria</th>
                        <th style={{ ...thStyle, width: 42 }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {group.items.map((item) => {
                        const lineTotal = (item.quantity || 0) * (item.unitPrice || 0);
                        const boughtQty = getEffectivePurchasedQty(item);
                        const isPartial = !item.purchased && boughtQty > 0;
                        const isVehicle = item.sourceId === 'project_vehicle';
                        const stepAmount = 1;
                        return (
                          <tr
                            key={item.id}
                            className={`purchases-row ${item.purchased ? 'purchased' : ''}`}
                            style={{
                              borderBottom: '1px solid rgba(148, 163, 184, 0.1)',
                            }}
                          >
                            <td style={{ ...tdStyle, textAlign: 'center' }}>
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                                <input
                                  type="checkbox"
                                  checked={item.purchased}
                                  ref={(el) => {
                                    if (el) el.indeterminate = isPartial;
                                  }}
                                  onChange={(e) =>
                                    handleUpdateItem(item.id, { purchased: e.target.checked })
                                  }
                                  style={{ width: 15, height: 15, cursor: 'pointer', accentColor: '#10b981' }}
                                  title={
                                    isPartial
                                      ? `Parcial (${boughtQty}/${item.quantity}) — clique para marcar tudo`
                                      : 'Marcar como comprado'
                                  }
                                />
                                {item.quantity > 1 && (
                                  <div
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: 2,
                                      background: isPartial
                                        ? 'rgba(245, 158, 11, 0.16)'
                                        : item.purchased
                                          ? 'rgba(16, 185, 129, 0.16)'
                                          : 'rgba(15, 23, 42, 0.6)',
                                      border: `1px solid ${
                                        isPartial
                                          ? 'rgba(245, 158, 11, 0.45)'
                                          : item.purchased
                                            ? 'rgba(16, 185, 129, 0.4)'
                                            : 'rgba(148, 163, 184, 0.25)'
                                      }`,
                                      borderRadius: 5,
                                      padding: '1px 3px',
                                    }}
                                  >
                                    <button
                                      type="button"
                                      disabled={boughtQty <= 0}
                                      onClick={() =>
                                        handleUpdateItem(item.id, {
                                          purchasedQty: Math.max(0, +(boughtQty - stepAmount).toFixed(2)),
                                        })
                                      }
                                      title="Diminuir comprado"
                                      style={stepperBtnStyle(boughtQty <= 0)}
                                    >
                                      −
                                    </button>
                                    <span
                                      style={{
                                        fontSize: 10.5,
                                        fontFamily: 'var(--font-mono)',
                                        fontWeight: 700,
                                        minWidth: 32,
                                        textAlign: 'center',
                                        color: isPartial
                                          ? '#fbbf24'
                                          : item.purchased
                                            ? '#34d399'
                                            : 'var(--text-muted)',
                                      }}
                                    >
                                      {boughtQty}/{item.quantity}
                                    </span>
                                    <button
                                      type="button"
                                      disabled={boughtQty >= item.quantity}
                                      onClick={() =>
                                        handleUpdateItem(item.id, {
                                          purchasedQty: Math.min(
                                            item.quantity,
                                            +(boughtQty + stepAmount).toFixed(2)
                                          ),
                                        })
                                      }
                                      title="Incrementar comprado"
                                      style={stepperBtnStyle(boughtQty >= item.quantity)}
                                    >
                                      +
                                    </button>
                                  </div>
                                )}
                              </div>
                            </td>

                            <td style={tdStyle}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                <input
                                  type="text"
                                  value={item.name}
                                  onChange={(e) =>
                                    handleUpdateItem(item.id, { name: e.target.value })
                                  }
                                  style={{
                                    ...inlineInputStyle,
                                    fontWeight: 600,
                                    textDecoration: item.purchased ? 'line-through' : 'none',
                                    color: item.purchased ? 'var(--text-muted)' : 'var(--text-main)',
                                  }}
                                />
                                {item.isAutoSynced && (
                                  <span
                                    title="Sincronizado automaticamente com o projeto"
                                    style={{
                                      fontSize: 9.5,
                                      padding: '1px 5px',
                                      borderRadius: 4,
                                      background: 'rgba(56, 189, 248, 0.14)',
                                      color: '#7dd3fc',
                                      border: '1px solid rgba(56, 189, 248, 0.3)',
                                      flexShrink: 0,
                                    }}
                                  >
                                    Projeto
                                  </span>
                                )}
                              </div>
                            </td>

                            <td style={tdStyle}>
                              <select
                                value={item.essential ? 'essential' : 'optional'}
                                disabled={isVehicle}
                                onChange={(e) =>
                                  handleUpdateItem(item.id, {
                                    essential: e.target.value === 'essential',
                                  })
                                }
                                style={{
                                  padding: '3px 7px',
                                  borderRadius: 999,
                                  fontSize: 11,
                                  fontWeight: 700,
                                  border: item.essential
                                    ? '1px solid rgba(239, 68, 68, 0.45)'
                                    : '1px solid rgba(56, 189, 248, 0.45)',
                                  background: item.essential
                                    ? 'rgba(239, 68, 68, 0.18)'
                                    : 'rgba(56, 189, 248, 0.16)',
                                  color: item.essential ? '#fca5a5' : '#7dd3fc',
                                  cursor: isVehicle ? 'not-allowed' : 'pointer',
                                  opacity: isVehicle ? 0.75 : 1,
                                  width: '100%',
                                }}
                              >
                                <option value="essential" style={{ background: '#0f172a' }}>
                                  Essencial
                                </option>
                                <option value="optional" style={{ background: '#0f172a' }}>
                                  Não Essencial
                                </option>
                              </select>
                            </td>

                            <td style={tdStyle}>
                              <input
                                type="number"
                                step="0.1"
                                min="0"
                                disabled={isVehicle || Boolean(item.isAutoSynced)}
                                title={
                                  isVehicle || item.isAutoSynced
                                    ? 'Peso sincronizado automaticamente com o projeto'
                                    : 'Peso (kg)'
                                }
                                value={item.weightKg ?? ''}
                                placeholder="—"
                                onChange={(e) => {
                                  const raw = e.target.value.trim();
                                  handleUpdateItem(item.id, {
                                    weightKg: raw === '' ? undefined : Math.max(0, parseFloat(raw) || 0),
                                  });
                                }}
                                style={{
                                  ...inlineInputStyle,
                                  textAlign: 'right',
                                  opacity: isVehicle || item.isAutoSynced ? 0.65 : 1,
                                  cursor: isVehicle || item.isAutoSynced ? 'not-allowed' : 'text',
                                }}
                              />
                            </td>

                            <td style={tdStyle}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                <input
                                  type="number"
                                  step={item.unit === 'm' ? '0.1' : '1'}
                                  min={item.unit === 'm' ? '0.1' : '1'}
                                  disabled={isVehicle || Boolean(item.isAutoSynced)}
                                  title={
                                    isVehicle || item.isAutoSynced
                                      ? 'Quantidade sincronizada automaticamente com o projeto'
                                      : 'Quantidade'
                                  }
                                  value={item.quantity}
                                  onChange={(e) =>
                                    handleUpdateItem(item.id, {
                                      quantity: Math.max(1, parseInt(e.target.value, 10) || 1),
                                    })
                                  }
                                  style={{
                                    ...inlineInputStyle,
                                    textAlign: 'center',
                                    opacity: isVehicle || item.isAutoSynced ? 0.65 : 1,
                                    cursor: isVehicle || item.isAutoSynced ? 'not-allowed' : 'text',
                                  }}
                                />
                                {item.unit && (
                                  <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, flexShrink: 0 }}>
                                    {item.unit}
                                  </span>
                                )}
                              </div>
                            </td>

                            <td style={tdStyle}>
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                value={item.unitPrice}
                                onChange={(e) =>
                                  handleUpdateItem(item.id, {
                                    unitPrice: Math.max(0, parseFloat(e.target.value) || 0),
                                  })
                                }
                                style={{ ...inlineInputStyle, textAlign: 'right' }}
                              />
                            </td>

                            <td
                              style={{
                                ...tdStyle,
                                textAlign: 'right',
                                fontWeight: 700,
                                fontFamily: 'var(--font-mono)',
                                color:
                                  item.purchased && lineTotal > 0
                                    ? '#34d399'
                                    : lineTotal > 0
                                    ? 'var(--text-main)'
                                    : 'var(--text-muted)',
                              }}
                            >
                              {formatBRL(lineTotal)}
                            </td>

                            <td style={tdStyle}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                <input
                                  type="text"
                                  value={item.notes || ''}
                                  placeholder="Observação ou link..."
                                  onChange={(e) =>
                                    handleUpdateItem(item.id, { notes: e.target.value })
                                  }
                                  style={inlineInputStyle}
                                />
                                {isUrl(item.notes) && (
                                  <a
                                    href={item.notes!.trim()}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title="Abrir link"
                                    style={{
                                      color: '#38bdf8',
                                      display: 'inline-flex',
                                      padding: 3,
                                      flexShrink: 0,
                                    }}
                                  >
                                    <ExternalLink size={13} />
                                  </a>
                                )}
                              </div>
                            </td>

                            <td style={tdStyle}>
                              <select
                                value={item.category}
                                disabled={isVehicle || Boolean(item.isAutoSynced)}
                                title={
                                  isVehicle || item.isAutoSynced
                                    ? 'Categoria definida automaticamente pelo projeto'
                                    : 'Categoria'
                                }
                                onChange={(e) =>
                                  handleUpdateItem(item.id, {
                                    category: e.target.value as PurchaseCategory,
                                  })
                                }
                                style={{
                                  ...inlineInputStyle,
                                  fontSize: 11.5,
                                  opacity: isVehicle || item.isAutoSynced ? 0.65 : 1,
                                  cursor: isVehicle || item.isAutoSynced ? 'not-allowed' : 'pointer',
                                }}
                              >
                                {PURCHASE_CATEGORIES.map((c) => (
                                  <option key={c.id} value={c.id} style={{ background: '#0f172a' }}>
                                    {c.label}
                                  </option>
                                ))}
                              </select>
                            </td>

                            <td style={{ ...tdStyle, textAlign: 'center' }}>
                              {!item.isAutoSynced && !item.sourceId && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteItem(item)}
                                  title="Remover da lista"
                                  style={{
                                    background: 'transparent',
                                    border: 'none',
                                    color: '#f87171',
                                    cursor: 'pointer',
                                    padding: 4,
                                    opacity: 0.75,
                                  }}
                                >
                                  <Trash2 size={14} />
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const summaryThStyle: React.CSSProperties = {
  padding: '9px 14px',
  fontSize: 12,
  fontWeight: 700,
  letterSpacing: '0.03em',
  borderRight: '1px solid rgba(148, 163, 184, 0.14)',
};

const summaryTdStyle: React.CSSProperties = {
  padding: '10px 14px',
  borderRight: '1px solid rgba(148, 163, 184, 0.14)',
};

const secondaryBtnStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  padding: '7px 12px',
  borderRadius: 8,
  border: '1px solid rgba(148, 163, 184, 0.25)',
  background: 'rgba(15, 23, 42, 0.65)',
  color: 'var(--text-main)',
  fontSize: 12.5,
  fontWeight: 600,
  cursor: 'pointer',
};

const formLabelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 11,
  fontWeight: 600,
  color: 'var(--text-muted)',
  marginBottom: 4,
};

const cellInputStyle: React.CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '6px 9px',
  borderRadius: 6,
  border: '1px solid rgba(148, 163, 184, 0.25)',
  background: 'rgba(15, 23, 42, 0.72)',
  color: 'var(--text-main)',
  fontSize: 12.5,
  outline: 'none',
};

const inlineInputStyle: React.CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '4px 6px',
  borderRadius: 5,
  border: '1px solid transparent',
  background: 'rgba(15, 23, 42, 0.45)',
  color: 'var(--text-main)',
  fontSize: 12.5,
  outline: 'none',
};

const thStyle: React.CSSProperties = {
  padding: '8px 10px',
  fontSize: 11,
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
};

const tdStyle: React.CSSProperties = {
  padding: '6px 8px',
  verticalAlign: 'middle',
};

const stepperBtnStyle = (disabled: boolean): React.CSSProperties => ({
  background: 'transparent',
  border: 'none',
  color: disabled ? 'rgba(148, 163, 184, 0.3)' : 'var(--text-main)',
  fontSize: 12,
  fontWeight: 800,
  width: 16,
  height: 18,
  lineHeight: 1,
  padding: 0,
  cursor: disabled ? 'not-allowed' : 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
});
