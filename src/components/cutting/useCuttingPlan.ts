import { useState, useRef, useMemo, useEffect, useCallback } from 'react';
import {
  CutPieceInput,
  PlacedPiece,
  SheetPlan,
  CuttingResult,
  optimizeCuttingPlan,
  recalculateSheetStats,
  checkPiecePlacement,
  computePerforationHoles
} from '../../utils/cuttingOptimizer';
import { dbGet, dbSet } from '../../data/db';
import { SheetStandard, WoodCutGroupInput, MaterialGroup } from './types';
import type { CuttingElementCategory } from './CuttingElementLegend';
import { buildMaterialGroups, resolveSheetDimensions } from './cuttingPlanHelpers';
import { optimizeLinearBarCuts, LinearBarCutSegment } from '../../utils/woodUtils';
import type { LinearBarPrintGroup } from '../../utils/printCuttingPlan';

type VisibleElementsMap = Record<CuttingElementCategory, boolean>;

const DEFAULT_VISIBLE_ELEMENTS: VisibleElementsMap = {
  perforated: true,
  holes: true,
  exclusion: true,
  upholstery: true,
  awning: true,
  rounding: true,
  floor_curves: true,
};

interface GroupCuttingSettings {
  sheetStandard: SheetStandard;
  customSheetW: number;
  customSheetH: number;
  kerfMm: number;
  marginMm: number;
  allowRotation: boolean;
  showMachining?: boolean;
  showCutLines?: boolean;
  visibleElements?: VisibleElementsMap;
  activeSheetIdx?: number;
}

const CUTTING_SETTINGS_KEY = 'doblo_cutting_group_settings';

function readCachedGroupSettings(): Record<string, GroupCuttingSettings> {
  try {
    const raw = localStorage.getItem(CUTTING_SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch { }
  return {};
}

export function useCuttingPlan(
  woodCutGroups: WoodCutGroupInput[],
  selectedPieceKey?: string | null,
  onSelectPiece?: (pieceKey: string | null) => void,
  externalActiveGroupKey?: string,
  onExternalSelectGroupKey?: (key: string) => void
) {
  const settingsByGroupRef = useRef<Record<string, GroupCuttingSettings>>(readCachedGroupSettings());
  const [settingsVersion, setSettingsVersion] = useState(0);

  useEffect(() => {
    dbGet<Record<string, GroupCuttingSettings>>(CUTTING_SETTINGS_KEY).then((saved) => {
      if (saved && typeof saved === 'object') {
        settingsByGroupRef.current = { ...saved, ...settingsByGroupRef.current };
        setSettingsVersion((v) => v + 1);
      }
    });
  }, []);

  // Configurações padrão da chapa
  const [sheetStandard, _setSheetStandard] = useState<SheetStandard>('plywood_2440');
  const [customSheetW, _setCustomSheetW] = useState<number>(2440);
  const [customSheetH, _setCustomSheetH] = useState<number>(1220);
  const [kerfMm, _setKerfMm] = useState<number>(3); // 3mm serra
  const [marginMm, _setMarginMm] = useState<number>(10); // 10mm refilo
  const [allowRotation, _setAllowRotation] = useState<boolean>(true);
  const [showMachining, _setShowMachining] = useState<boolean>(true);
  const [showCutLines, _setShowCutLines] = useState<boolean>(true);
  const [visibleElements, _setVisibleElements] = useState<VisibleElementsMap>(DEFAULT_VISIBLE_ELEMENTS);

  const { sheetWidthMm, sheetHeightMm } = resolveSheetDimensions(
    sheetStandard,
    customSheetW,
    customSheetH
  );

  // 1. Agrupamento de peças por [Material + Espessura]
  const materialGroups = useMemo<MaterialGroup[]>(
    () => buildMaterialGroups(woodCutGroups),
    [woodCutGroups]
  );

  // Grupo ativo
  const [activeGroupKey, setActiveGroupKey] = useState<string>(externalActiveGroupKey || '');

  // Sincroniza com prop externa se informada
  useEffect(() => {
    if (externalActiveGroupKey && externalActiveGroupKey !== activeGroupKey) {
      if (materialGroups.some((g) => g.key === externalActiveGroupKey)) {
        setActiveGroupKey(externalActiveGroupKey);
        setActiveSheetIdx(0);
        setSelectedPlacedPieceId(null);
      }
    }
  }, [externalActiveGroupKey, materialGroups]);

  useEffect(() => {
    if (materialGroups.length > 0 && (!activeGroupKey || !materialGroups.some((g) => g.key === activeGroupKey))) {
      const defaultKey = externalActiveGroupKey && materialGroups.some((g) => g.key === externalActiveGroupKey)
        ? externalActiveGroupKey
        : materialGroups[0].key;
      setActiveGroupKey(defaultKey);
    }
  }, [materialGroups, activeGroupKey, externalActiveGroupKey]);

  const setGroupKey = (key: string) => {
    setActiveGroupKey(key);
    setActiveSheetIdx(0);
    setSelectedPlacedPieceId(null);
    if (onExternalSelectGroupKey) {
      onExternalSelectGroupKey(key);
    }
  };

  const activeGroup = useMemo(() => {
    return materialGroups.find((g) => g.key === activeGroupKey) || materialGroups[0];
  }, [materialGroups, activeGroupKey]);

  // Auto-ajusta ou restaura padrão de chapa e kerf por material/grupo
  useEffect(() => {
    if (!activeGroup) return;
    const saved = settingsByGroupRef.current[activeGroup.key];
    if (saved) {
      _setSheetStandard(saved.sheetStandard);
      _setCustomSheetW(saved.customSheetW);
      _setCustomSheetH(saved.customSheetH);
      _setKerfMm(saved.kerfMm);
      _setMarginMm(saved.marginMm);
      _setAllowRotation(saved.allowRotation);
      _setShowMachining(saved.showMachining ?? true);
      _setShowCutLines(saved.showCutLines ?? true);
      _setVisibleElements(saved.visibleElements ? { ...DEFAULT_VISIBLE_ELEMENTS, ...saved.visibleElements } : DEFAULT_VISIBLE_ELEMENTS);
      if (typeof saved.activeSheetIdx === 'number' && saved.activeSheetIdx >= 0) {
        _setActiveSheetIdx(saved.activeSheetIdx);
      }
      return;
    }

    const isFabric = Boolean(
      activeGroup.woodMaterial?.includes('Tecido') ||
      activeGroup.pieces.some((p) => p.partType === 'awning_fabric')
    );
    const isFoam = Boolean(activeGroup.isUpholstery || activeGroup.woodMaterial?.includes('Espuma'));
    const isMetal = Boolean(activeGroup.isMetalBar);
    const isSolid = Boolean(activeGroup.isSolidWood);

    if (isFabric) {
      _setSheetStandard('fabric_roll');
      _setKerfMm(1);
    } else if (isFoam) {
      _setSheetStandard('foam_1900');
      _setKerfMm(2);
    } else if (isMetal) {
      _setSheetStandard('barrote_6000');
      _setKerfMm(2);
    } else if (isSolid) {
      _setSheetStandard('barrote_3000');
      _setKerfMm(3);
    } else {
      _setSheetStandard('plywood_2440');
      _setKerfMm(3);
    }
    _setCustomSheetW(2440);
    _setCustomSheetH(1220);
    _setMarginMm(10);
    _setAllowRotation(true);
    _setShowMachining(true);
    _setShowCutLines(true);
    _setVisibleElements(DEFAULT_VISIBLE_ELEMENTS);
  }, [activeGroupKey, activeGroup, settingsVersion]);

  const persistCurrentGroup = useCallback(
    (patch: Partial<GroupCuttingSettings>) => {
      if (!activeGroup?.key) return;
      const prev = settingsByGroupRef.current[activeGroup.key] ?? {
        sheetStandard,
        customSheetW,
        customSheetH,
        kerfMm,
        marginMm,
        allowRotation,
        showMachining,
        showCutLines,
        visibleElements,
      };
      const next = { ...prev, ...patch };
      const updatedMap = { ...settingsByGroupRef.current, [activeGroup.key]: next };
      settingsByGroupRef.current = updatedMap;
      void dbSet(CUTTING_SETTINGS_KEY, updatedMap);
      try {
        localStorage.setItem(CUTTING_SETTINGS_KEY, JSON.stringify(updatedMap));
      } catch { }
    },
    [activeGroup?.key, sheetStandard, customSheetW, customSheetH, kerfMm, marginMm, allowRotation, showMachining, showCutLines, visibleElements]
  );

  const setSheetStandard = useCallback(
    (val: SheetStandard) => {
      _setSheetStandard(val);
      persistCurrentGroup({ sheetStandard: val });
    },
    [persistCurrentGroup]
  );
  const setCustomSheetW = useCallback(
    (val: number) => {
      _setCustomSheetW(val);
      persistCurrentGroup({ customSheetW: val });
    },
    [persistCurrentGroup]
  );
  const setCustomSheetH = useCallback(
    (val: number) => {
      _setCustomSheetH(val);
      persistCurrentGroup({ customSheetH: val });
    },
    [persistCurrentGroup]
  );
  const setKerfMm = useCallback(
    (val: number) => {
      _setKerfMm(val);
      persistCurrentGroup({ kerfMm: val });
    },
    [persistCurrentGroup]
  );
  const setMarginMm = useCallback(
    (val: number) => {
      _setMarginMm(val);
      persistCurrentGroup({ marginMm: val });
    },
    [persistCurrentGroup]
  );
  const setAllowRotation = useCallback(
    (val: boolean) => {
      _setAllowRotation(val);
      persistCurrentGroup({ allowRotation: val });
    },
    [persistCurrentGroup]
  );
  const setShowMachining = useCallback(
    (val: boolean) => {
      _setShowMachining(val);
      persistCurrentGroup({ showMachining: val });
    },
    [persistCurrentGroup]
  );
  const setShowCutLines = useCallback(
    (val: boolean) => {
      _setShowCutLines(val);
      persistCurrentGroup({ showCutLines: val });
    },
    [persistCurrentGroup]
  );
  const toggleElement = useCallback(
    (cat: CuttingElementCategory) => {
      const next = { ...visibleElements, [cat]: !visibleElements[cat] };
      _setVisibleElements(next);
      persistCurrentGroup({ visibleElements: next });
    },
    [visibleElements, persistCurrentGroup]
  );

  // 2. Planos de corte otimizados
  const [cuttingPlans, setCuttingPlans] = useState<Record<string, CuttingResult>>({});
  const [activeSheetIdx, _setActiveSheetIdx] = useState<number>(0);
  const [selectedPlacedPieceId, setSelectedPlacedPieceId] = useState<string | null>(null);

  const setActiveSheetIdx = useCallback(
    (idx: number) => {
      _setActiveSheetIdx(idx);
      persistCurrentGroup({ activeSheetIdx: idx });
    },
    [persistCurrentGroup]
  );

  // Executa o otimizador quando o grupo ou peças mudam
  useEffect(() => {
    if (!activeGroup) return;

    const optResult = optimizeCuttingPlan(
      activeGroup.pieces,
      activeGroup.key,
      activeGroup.woodMaterial,
      activeGroup.thicknessMm,
      {
        sheetWidthMm,
        sheetHeightMm,
        kerfMm,
        marginMm,
        allowRotation
      }
    );

    setCuttingPlans((prev) => ({
      ...prev,
      [activeGroup.key]: optResult
    }));
    setActiveSheetIdx(0);
    setSelectedPlacedPieceId(null);
  }, [activeGroup, sheetWidthMm, sheetHeightMm, kerfMm, marginMm, allowRotation]);

  // Quando selectedPieceKey mudar externamente, seleciona a folha e a peça correspondente
  useEffect(() => {
    if (!selectedPieceKey) return;
    for (const group of materialGroups) {
      const pieceMatch = group.pieces.find((p) => p.pieceId === selectedPieceKey);
      if (pieceMatch) {
        if (group.key !== activeGroupKey) {
          setActiveGroupKey(group.key);
          if (onExternalSelectGroupKey) onExternalSelectGroupKey(group.key);
        }
        const plan = cuttingPlans[group.key];
        if (plan) {
          for (let sIdx = 0; sIdx < plan.sheets.length; sIdx++) {
            const placed = plan.sheets[sIdx].placedPieces.find((p) => p.pieceId === selectedPieceKey);
            if (placed) {
              setActiveSheetIdx(sIdx);
              setSelectedPlacedPieceId(placed.id);
              break;
            }
          }
        }
        break;
      }
    }
  }, [selectedPieceKey, materialGroups, cuttingPlans, activeGroupKey, onExternalSelectGroupKey]);

  const currentPlan = activeGroup ? cuttingPlans[activeGroup.key] : null;
  const currentSheet =
    currentPlan && currentPlan.sheets.length > activeSheetIdx
      ? currentPlan.sheets[activeSheetIdx]
      : currentPlan?.sheets[0] || null;

  // 3. Arrastar e soltar peças no SVG
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [draggingPieceId, setDraggingPieceId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);

  const handlePointerDown = (e: React.PointerEvent, piece: PlacedPiece) => {
    e.stopPropagation();
    if (!svgRef.current) return;

    setSelectedPlacedPieceId(piece.id);
    if (onSelectPiece) {
      onSelectPiece(piece.pieceId);
    }

    const svgRect = svgRef.current.getBoundingClientRect();
    const scaleX = sheetWidthMm / svgRect.width;
    const scaleY = sheetHeightMm / svgRect.height;

    const mouseSheetX = (e.clientX - svgRect.left) * scaleX;
    const mouseSheetY = (e.clientY - svgRect.top) * scaleY;

    setDraggingPieceId(piece.id);
    setDragOffset({
      x: mouseSheetX - piece.x,
      y: mouseSheetY - piece.y
    });
    setDragPos({ x: piece.x, y: piece.y });
    (e.target as Element).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!draggingPieceId || !svgRef.current || !currentSheet) return;

    const svgRect = svgRef.current.getBoundingClientRect();
    const scaleX = sheetWidthMm / svgRect.width;
    const scaleY = sheetHeightMm / svgRect.height;

    const mouseSheetX = (e.clientX - svgRect.left) * scaleX;
    const mouseSheetY = (e.clientY - svgRect.top) * scaleY;

    let targetX = Math.round(mouseSheetX - dragOffset.x);
    let targetY = Math.round(mouseSheetY - dragOffset.y);

    // Snapping para refilo
    if (Math.abs(targetX - marginMm) < 15) targetX = marginMm;
    if (Math.abs(targetY - marginMm) < 15) targetY = marginMm;

    setDragPos({ x: targetX, y: targetY });
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!draggingPieceId || !currentSheet || !dragPos) {
      setDraggingPieceId(null);
      setDragPos(null);
      return;
    }

    try {
      (e.target as Element).releasePointerCapture(e.pointerId);
    } catch {
      // Ignora se não capturado
    }

    const updatedPieces = currentSheet.placedPieces.map((p) => {
      if (p.id === draggingPieceId) {
        const getAllPlansForPrint = useCallback(() => {
    const sheetPlans: CuttingResult[] = [];
    const linearGroups: LinearBarPrintGroup[] = [];

    for (const group of materialGroups) {
      const saved = settingsByGroupRef.current[group.key];
      const isFabric = Boolean(
        group.woodMaterial?.includes('Tecido') ||
        group.pieces.some((p) => p.partType === 'awning_fabric')
      );
      const isFoam = Boolean(group.isUpholstery || group.woodMaterial?.includes('Espuma'));
      const isMetal = Boolean(group.isMetalBar);
      const isSolid = Boolean(group.isSolidWood);

      const defaultStd: SheetStandard = isFabric
        ? 'fabric_roll'
        : isFoam
          ? 'foam_1900'
          : isMetal
            ? 'barrote_6000'
            : isSolid
              ? 'barrote_3000'
              : 'plywood_2440';
      const std = saved?.sheetStandard ?? defaultStd;
      const gKerf = saved?.kerfMm ?? (isFabric ? 1 : isFoam || isMetal ? 2 : 3);
      const gMargin = saved?.marginMm ?? 10;
      const gAllowRot = saved?.allowRotation ?? true;
      const dims = resolveSheetDimensions(std, saved?.customSheetW ?? 2440, saved?.customSheetH ?? 1220);

      if (isSolid || isMetal) {
        const segments: LinearBarCutSegment[] = group.pieces.map((p) => ({
          id: p.id,
          pieceId: p.pieceId || p.id,
          label: p.label,
          moduleName: p.moduleName,
          lengthMm: Math.max(p.lengthMm, p.widthMm),
          widthMm: Math.min(p.lengthMm, p.widthMm),
        }));
        const barLen = Math.max(1000, dims.sheetWidthMm);
        const bars = optimizeLinearBarCuts(segments, barLen, gKerf);
        const totalUsed = bars.reduce((a, b) => a + b.usedMm, 0);
        const totalCap = bars.length * barLen;
        linearGroups.push({
          title: `${group.woodMaterial} ${group.thicknessMm}mm`,
          material: `${group.woodMaterial} (${group.thicknessMm}mm)`,
          barLengthMm: barLen,
          kerfMm: gKerf,
          efficiencyPct: totalCap > 0 ? +(totalUsed / totalCap * 100).toFixed(1) : 0,
          bars,
        });
      } else {
        const existing = cuttingPlans[group.key];
        const plan =
          existing ??
          optimizeCuttingPlan(
            group.pieces,
            group.key,
            group.woodMaterial,
            group.thicknessMm,
            {
              sheetWidthMm: dims.sheetWidthMm,
              sheetHeightMm: dims.sheetHeightMm,
              kerfMm: gKerf,
              marginMm: gMargin,
              allowRotation: gAllowRot,
            }
          );
        if (plan.sheets.length > 0) {
          sheetPlans.push(plan);
        }
      }
    }

    return { sheetPlans, linearGroups };
  }, [materialGroups, cuttingPlans]);

  return {
          ...p,
          x: Math.max(marginMm, Math.min(sheetWidthMm - p.w - marginMm, dragPos.x)),
          y: Math.max(marginMm, Math.min(sheetHeightMm - p.h - marginMm, dragPos.y))
        };
      }
      return p;
    });

    const updatedSheet = recalculateSheetStats({
      ...currentSheet,
      placedPieces: updatedPieces
    });

    if (activeGroup && currentPlan) {
      const newSheets = [...currentPlan.sheets];
      newSheets[activeSheetIdx] = updatedSheet;
      setCuttingPlans((prev) => ({
        ...prev,
        [activeGroup.key]: {
          ...currentPlan,
          sheets: newSheets
        }
      }));
    }

    setDraggingPieceId(null);
    setDragPos(null);
  };

  // 4. Girar peça selecionada 90°
  const handleRotateSelectedPiece = () => {
    if (!selectedPlacedPieceId || !currentSheet || !activeGroup || !currentPlan) return;

    const piece = currentSheet.placedPieces.find((p) => p.id === selectedPlacedPieceId);
    if (!piece) return;

    const newW = piece.h;
    const newH = piece.w;
    const newRotated = !piece.rotated;

    const newHoles = piece.isPerforated
      ? computePerforationHoles(newW, newH, {
          holeDiameterMm: piece.holeDiameterMm,
          spacingMm: piece.spacingMm,
          exclusionZones: piece.exclusionZones
        })
      : undefined;

    const updatedPiece: PlacedPiece = {
      ...piece,
      w: newW,
      h: newH,
      rotated: newRotated,
      holes: newHoles,
      x: Math.max(marginMm, Math.min(sheetWidthMm - newW - marginMm, piece.x)),
      y: Math.max(marginMm, Math.min(sheetHeightMm - newH - marginMm, piece.y))
    };

    const updatedPieces = currentSheet.placedPieces.map((p) =>
      p.id === selectedPlacedPieceId ? updatedPiece : p
    );

    const updatedSheet = recalculateSheetStats({
      ...currentSheet,
      placedPieces: updatedPieces
    });

    const newSheets = [...currentPlan.sheets];
    newSheets[activeSheetIdx] = updatedSheet;

    setCuttingPlans((prev) => ({
      ...prev,
      [activeGroup.key]: {
        ...currentPlan,
        sheets: newSheets
      }
    }));
  };

  // 5. Mover peça para outra folha
  const handleMovePieceToSheet = (targetSheetIdx: number) => {
    if (!selectedPlacedPieceId || !currentSheet || !activeGroup || !currentPlan) return;
    if (targetSheetIdx === activeSheetIdx || targetSheetIdx < 0 || targetSheetIdx >= currentPlan.sheets.length) return;

    const piece = currentSheet.placedPieces.find((p) => p.id === selectedPlacedPieceId);
    if (!piece) return;

    const srcPieces = currentSheet.placedPieces.filter((p) => p.id !== selectedPlacedPieceId);
    const updatedSrcSheet = recalculateSheetStats({
      ...currentSheet,
      placedPieces: srcPieces
    });

    const destSheet = currentPlan.sheets[targetSheetIdx];
    const placedOnDest: PlacedPiece = {
      ...piece,
      x: marginMm,
      y: marginMm
    };
    const destPieces = [...destSheet.placedPieces, placedOnDest];
    const updatedDestSheet = recalculateSheetStats({
      ...destSheet,
      placedPieces: destPieces
    });

    const newSheets = [...currentPlan.sheets];
    newSheets[activeSheetIdx] = updatedSrcSheet;
    newSheets[targetSheetIdx] = updatedDestSheet;

    setCuttingPlans((prev) => ({
      ...prev,
      [activeGroup.key]: {
        ...currentPlan,
        sheets: newSheets
      }
    }));

    setActiveSheetIdx(targetSheetIdx);
  };

  // 6. Re-otimizar
  const handleReoptimize = () => {
    if (!activeGroup) return;
    const optResult = optimizeCuttingPlan(
      activeGroup.pieces,
      activeGroup.key,
      activeGroup.woodMaterial,
      activeGroup.thicknessMm,
      {
        sheetWidthMm,
        sheetHeightMm,
        kerfMm,
        marginMm,
        allowRotation
      }
    );
    setCuttingPlans((prev) => ({
      ...prev,
      [activeGroup.key]: optResult
    }));
    setActiveSheetIdx(0);
    setSelectedPlacedPieceId(null);
  };

  // 7. Adicionar folha em branco
  const handleAddBlankSheet = () => {
    if (!activeGroup || !currentPlan) return;
    const newSheet: SheetPlan = {
      sheetIndex: currentPlan.sheets.length + 1,
      sheetWidthMm,
      sheetHeightMm,
      material: activeGroup.key,
      woodMaterial: activeGroup.woodMaterial,
      thicknessMm: activeGroup.thicknessMm,
      marginMm,
      kerfMm,
      placedPieces: [],
      usedAreaM2: 0,
      totalAreaM2: (sheetWidthMm * sheetHeightMm) / 1_000_000,
      efficiencyPct: 0,
      wastePct: 100
    };
    setCuttingPlans((prev) => ({
      ...prev,
      [activeGroup.key]: {
        ...currentPlan,
        sheets: [...currentPlan.sheets, newSheet],
        totalSheets: currentPlan.sheets.length + 1
      }
    }));
    setActiveSheetIdx(currentPlan.sheets.length);
  };

  const selectedPiece = currentSheet?.placedPieces.find((p) => p.id === selectedPlacedPieceId);

  const getAllPlansForPrint = useCallback(() => {
    const sheetPlans: CuttingResult[] = [];
    const linearGroups: LinearBarPrintGroup[] = [];

    for (const group of materialGroups) {
      const saved = settingsByGroupRef.current[group.key];
      const isFabric = Boolean(
        group.woodMaterial?.includes('Tecido') ||
        group.pieces.some((p) => p.partType === 'awning_fabric')
      );
      const isFoam = Boolean(group.isUpholstery || group.woodMaterial?.includes('Espuma'));
      const isMetal = Boolean(group.isMetalBar);
      const isSolid = Boolean(group.isSolidWood);

      const defaultStd: SheetStandard = isFabric
        ? 'fabric_roll'
        : isFoam
          ? 'foam_1900'
          : isMetal
            ? 'barrote_6000'
            : isSolid
              ? 'barrote_3000'
              : 'plywood_2440';
      const std = saved?.sheetStandard ?? defaultStd;
      const gKerf = saved?.kerfMm ?? (isFabric ? 1 : isFoam || isMetal ? 2 : 3);
      const gMargin = saved?.marginMm ?? 10;
      const gAllowRot = saved?.allowRotation ?? true;
      const dims = resolveSheetDimensions(std, saved?.customSheetW ?? 2440, saved?.customSheetH ?? 1220);

      if (isSolid || isMetal) {
        const segments: LinearBarCutSegment[] = group.pieces.map((p) => ({
          id: p.id,
          pieceId: p.pieceId || p.id,
          label: p.label,
          moduleName: p.moduleName,
          lengthMm: Math.max(p.lengthMm, p.widthMm),
          widthMm: Math.min(p.lengthMm, p.widthMm),
        }));
        const barLen = Math.max(1000, dims.sheetWidthMm);
        const bars = optimizeLinearBarCuts(segments, barLen, gKerf);
        const totalUsed = bars.reduce((a, b) => a + b.usedMm, 0);
        const totalCap = bars.length * barLen;
        linearGroups.push({
          title: `${group.woodMaterial} ${group.thicknessMm}mm`,
          material: `${group.woodMaterial} (${group.thicknessMm}mm)`,
          barLengthMm: barLen,
          kerfMm: gKerf,
          efficiencyPct: totalCap > 0 ? +(totalUsed / totalCap * 100).toFixed(1) : 0,
          bars,
        });
      } else {
        const existing = cuttingPlans[group.key];
        const plan =
          existing ??
          optimizeCuttingPlan(
            group.pieces,
            group.key,
            group.woodMaterial,
            group.thicknessMm,
            {
              sheetWidthMm: dims.sheetWidthMm,
              sheetHeightMm: dims.sheetHeightMm,
              kerfMm: gKerf,
              marginMm: gMargin,
              allowRotation: gAllowRot,
            }
          );
        if (plan.sheets.length > 0) {
          sheetPlans.push(plan);
        }
      }
    }

    return { sheetPlans, linearGroups };
  }, [materialGroups, cuttingPlans]);

  return {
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
    setActiveGroupKey: setGroupKey,
    activeGroup,
    currentPlan,
    currentSheet,
    activeSheetIdx,
    setActiveSheetIdx,
    selectedPlacedPieceId,
    setSelectedPlacedPieceId,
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
  };
}
