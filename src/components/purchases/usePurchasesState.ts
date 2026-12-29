import { useEffect, useMemo, useState } from 'react';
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
import {
  STORAGE_KEY_DIAGRAM,
  normalizeBusbarNode,
  normalizeSwitchNode,
} from '../electrical/planar/planarNodeNormalizers';
import {
  ElectricalBomSummary,
  calculateElectricalBom,
  syncElectricalProtectionNodes,
} from '../../utils/electrical/bomAndFuseSync';
import { recalculateDiagramEdges } from '../../utils/electrical/topologyPropagation';
import {
  HydraulicBomSummary,
  calculateHydraulicBom,
  recalculateHydraulicEdges,
} from '../../utils/hydraulicCalculations';
import {
  extractWoodCutGroups,
  groupWoodCutPieces,
  extractBarStats,
  extractUpholsteryStats,
  extractModuleSummaries,
} from '../../utils/woodUtils';
import { extractPvcCutStats } from '../../utils/pvcUtils';
import { extractAwningHardwareStats } from '../../utils/awningHardwareUtils';

export type PurchaseSortField =
  | 'name'
  | 'purchased'
  | 'essential'
  | 'weight'
  | 'quantity'
  | 'unitPrice'
  | 'total';

export function usePurchasesState() {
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

  const [savedState, setSavedState] = useState<PurchasesSavedState>(() => loadPurchasesState(projectId));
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
          const normalizedNodes = diagram.nodes.map((n: any) =>
            normalizeSwitchNode(normalizeBusbarNode(n, diagram.edges))
          );
          const recalcEdges = recalculateDiagramEdges(normalizedNodes, diagram.edges);
          const syncedNodes = syncElectricalProtectionNodes(normalizedNodes, recalcEdges);
          setElectricalBom(calculateElectricalBom(syncedNodes, recalcEdges));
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
  }, [
    savedState,
    currentProject,
    weightSummary.items,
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
    activePanelPreset?.name,
  ]);

  const persistItems = (nextItems: PurchaseItem[], nextHidden?: string[]) => {
    const nextSourceIds = new Set(nextItems.map((it) => it.sourceId).filter(Boolean));
    // Preserva itens sincronizados que já tiveram preço ou compra marcada mesmo se estiverem
    // temporariamente ausentes (ex: carregamento assíncrono do diagrama ou item removido/alterado)
    const preservedOrphanSynced = savedState.items.filter(
      (it) =>
        it.sourceId &&
        !nextSourceIds.has(it.sourceId) &&
        (it.purchased || (it.purchasedQty ?? 0) > 0 || (it.unitPrice ?? 0) > 0)
    );
    const nextState: PurchasesSavedState = {
      items: [...nextItems, ...preservedOrphanSynced],
      hiddenSourceIds: nextHidden ?? savedState.hiddenSourceIds,
      updatedAt: new Date().toISOString(),
    };
    setSavedState(nextState);
    savePurchasesState(projectId, nextState);
  };

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<PurchaseCategory | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'essential' | 'optional'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'purchased' | 'pending'>('all');
  const [sortField, setSortField] = useState<PurchaseSortField>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const handleToggleSort = (field: PurchaseSortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'name' || field === 'purchased' || field === 'essential' ? 'asc' : 'desc');
    }
  };
  const [chartIncludeCar, setChartIncludeCar] = useState(false);
  const [hoveredCatId, setHoveredCatId] = useState<string | null>(null);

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
    const weight = newWeight.trim() ? Math.max(0, parseFloat(newWeight.replace(',', '.')) || 0) : undefined;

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

      if (it.sourceId === 'project_vehicle') {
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

    return {
      totalAll,
      withoutCar: Math.max(0, totalAll - vehicleTotal),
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

  const groupedCategories = useMemo(() => {
    const dir = sortDir === 'asc' ? 1 : -1;
    const compareItems = (a: PurchaseItem, b: PurchaseItem): number => {
      let cmp = 0;
      switch (sortField) {
        case 'purchased':
          cmp = Number(a.purchased) - Number(b.purchased);
          break;
        case 'essential':
          cmp = Number(b.essential) - Number(a.essential);
          break;
        case 'weight':
          cmp = (a.weightKg ?? 0) - (b.weightKg ?? 0);
          break;
        case 'quantity':
          cmp = (a.quantity || 0) - (b.quantity || 0);
          break;
        case 'unitPrice':
          cmp = (a.unitPrice || 0) - (b.unitPrice || 0);
          break;
        case 'total':
          cmp = (a.quantity || 0) * (a.unitPrice || 0) - (b.quantity || 0) * (b.unitPrice || 0);
          break;
        case 'name':
        default:
          cmp = (a.name || '').localeCompare(b.name || '', 'pt-BR', { sensitivity: 'base', numeric: true });
          break;
      }
      if (cmp !== 0) return cmp * dir;
      return (a.name || '').localeCompare(b.name || '', 'pt-BR', { sensitivity: 'base', numeric: true });
    };

    return PURCHASE_CATEGORIES.map((cat) => {
      const catItems = filteredItems.filter((it) => it.category === cat.id).sort(compareItems);
      const catTotal = catItems.reduce((acc, it) => acc + (it.quantity || 0) * (it.unitPrice || 0), 0);
      const catPurchased = catItems.reduce((acc, it) => acc + getEffectivePurchasedQty(it) * (it.unitPrice || 0), 0);
      return { meta: cat, items: catItems, total: catTotal, purchased: catPurchased };
    }).filter((g) => g.items.length > 0);
  }, [filteredItems, sortField, sortDir]);

  const buildChartData = (onlyPurchased: boolean) => {
    const raw = PURCHASE_CATEGORIES.map((cat) => {
      const catTotal = items
        .filter((it) => it.category === cat.id && (chartIncludeCar || it.sourceId !== 'project_vehicle'))
        .reduce(
          (acc, it) =>
            acc + (onlyPurchased ? getEffectivePurchasedQty(it) : it.quantity || 0) * (it.unitPrice || 0),
          0
        );
      return { id: cat.id, label: cat.label, color: cat.color, total: catTotal };
    }).filter((c) => c.total > 0);

    const grandTotal = raw.reduce((s, c) => s + c.total, 0);
    const radius = 52;
    const circumference = 2 * Math.PI * radius;
    let offsetAcc = 0;

    const slices = raw.map((c) => {
      const pct = grandTotal > 0 ? (c.total / grandTotal) * 100 : 0;
      const dashLen = (pct / 100) * circumference;
      const dashOffset = -offsetAcc;
      offsetAcc += dashLen;
      return { ...c, pct, dashLen, dashOffset, circumference, radius };
    });

    return { slices, grandTotal };
  };

  const chartData = useMemo(() => buildChartData(false), [items, chartIncludeCar]);
  const purchasedChartData = useMemo(() => buildChartData(true), [items, chartIncludeCar]);

  return {
    savedState,
    search,
    setSearch,
    categoryFilter,
    setCategoryFilter,
    typeFilter,
    setTypeFilter,
    statusFilter,
    setStatusFilter,
    sortField,
    setSortField,
    sortDir,
    setSortDir,
    handleToggleSort,
    chartIncludeCar,
    setChartIncludeCar,
    hoveredCatId,
    setHoveredCatId,
    showAddForm,
    setShowAddForm,
    newName,
    setNewName,
    newCategory,
    setNewCategory,
    newEssential,
    setNewEssential,
    newWeight,
    setNewWeight,
    newQty,
    setNewQty,
    newPrice,
    setNewPrice,
    newNotes,
    setNewNotes,
    handleUpdateItem,
    handleDeleteItem,
    handleRestoreHidden,
    handleAddItem,
    handleExportCsv,
    totals,
    groupedCategories,
    chartData,
    purchasedChartData,
  };
}
