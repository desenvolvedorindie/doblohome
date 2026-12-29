import {
  PurchaseCategory,
  PurchaseItem,
  PurchasesSavedState,
} from '../types/purchases';
import { InstalledWeightItem } from '../utils/weightCalculator';
import { ProjectMetadata } from '../types/project';
import { InternalBoxItem, InternalGridConfig } from '../types/internalBoxes';
import { CableBomItem, ElectricalBomSummary } from '../utils/electrical/bomAndFuseSync';
import { HydraulicBomSummary } from '../utils/hydraulicCalculations';
import { WoodGroupByCategory, ProfileSummary, UpholsteryStats, ModulePiecesSummary } from '../utils/woodUtils';
import { PvcCuttingPlanResult } from '../utils/pvcUtils';
import { AwningHardwareStats } from '../utils/awningHardwareUtils';
import { getBreakerEnclosurePreset } from '../types/electronics';

const STORAGE_PREFIX = 'doblo_purchases_v1_';

export function getEffectivePurchasedQty(
  item: Pick<PurchaseItem, 'quantity' | 'purchased' | 'purchasedQty'>
): number {
  const totalQty = Math.max(0, Number(item.quantity) || 0);
  if (typeof item.purchasedQty === 'number' && Number.isFinite(item.purchasedQty)) {
    return Math.min(totalQty, Math.max(0, +item.purchasedQty.toFixed(2)));
  }
  return item.purchased ? totalQty : 0;
}

export function loadPurchasesState(projectId: string): PurchasesSavedState {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${projectId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.items)) {
        const normalizedItems = parsed.items.map((it: any) => ({
          ...it,
          category: it?.category === 'estrutura' ? 'marcenaria' : it?.category,
        }));
        return {
          items: normalizedItems,
          hiddenSourceIds: Array.isArray(parsed.hiddenSourceIds)
            ? parsed.hiddenSourceIds
            : [],
          updatedAt: parsed.updatedAt || new Date().toISOString(),
        };
      }
    }
  } catch {
    // ignora erro de leitura
  }
  return {
    items: [],
    hiddenSourceIds: [],
    updatedAt: new Date().toISOString(),
  };
}

export function savePurchasesState(
  projectId: string,
  state: PurchasesSavedState
): void {
  try {
    localStorage.setItem(
      `${STORAGE_PREFIX}${projectId}`,
      JSON.stringify({
        ...state,
        updatedAt: new Date().toISOString(),
      })
    );
  } catch {
    // ignora erro de cota
  }
}

/** Nomes se sobrepõem só quando o menor tem ao menos 5 caracteres (evita "tv", "led" engolindo itens distintos). */
function namesOverlap(a: string, b: string): boolean {
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  return short.length >= 5 && long.includes(short);
}

function normalizeForMatch(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[-_]/g, ' ');
}

function classifyInstalledItemCategory(item: InstalledWeightItem): PurchaseCategory {
  if (
    item.id.startsWith('chest_item_') ||
    item.id.startsWith('cargo_box_item_') ||
    item.id.startsWith('cabin_item_')
  ) {
    return 'diversos';
  }

  const text = `${item.name} ${item.specification || ''}`.toLowerCase();

  // Baú de teto (Motobul) pertence ao rack de teto, não à marcenaria
  if (item.id === 'cargo_box' || text.includes('baú de teto') || text.includes('bau de teto')) {
    return 'estrutura_rack';
  }

  if (
    item.id === 'ac_metalon_frame' ||
    item.id.startsWith('ac_metalon_') ||
    item.id === 'ac_acm_panel' ||
    text.includes('caixa estrutural') ||
    text.includes('caixa metalon') ||
    text.includes('suporte ac') ||
    text.includes('chapas de acm')
  ) {
    return 'estrutura_ac';
  }

  if (
    item.category === 'electrical' ||
    text.includes('painel solar') ||
    text.includes('placa solar') ||
    text.includes('fotovoltaic') ||
    text.includes('painéis') ||
    text.includes('paineis') ||
    text.includes('bateria') ||
    text.includes('mppt') ||
    text.includes('b2b') ||
    text.includes('usina') ||
    text.includes('inversor') ||
    text.includes('fita led') ||
    text.includes('iluminação')
  ) {
    return 'eletrica';
  }

  if (
    text.includes('fogão') ||
    text.includes('fogareiro') ||
    text.includes('pia') ||
    text.includes('torneira') ||
    text.includes('botijão') ||
    text.includes('gás') ||
    text.includes('dispensador') ||
    text.includes('tábua de corte')
  ) {
    return 'cozinha';
  }

  if (
    item.category === 'water' ||
    text.includes('caixa d') ||
    text.includes('reservatório') ||
    text.includes('porta potti') ||
    text.includes('bomba') ||
    text.includes('seaflo') ||
    text.includes('vaso')
  ) {
    return 'hidraulica';
  }

  if (
    text.includes('geladeira') ||
    text.includes('fridge') ||
    text.includes('ar-condicionado') ||
    text.includes('ar condicionado') ||
    text.includes('climatizador') ||
    text.includes('ventilador') ||
    text.includes('airfryer') ||
    text.includes('sanduicheira') ||
    text.includes('liquidificador') ||
    text.includes('panela') ||
    text.includes('tv ') ||
    text.includes('monitor') ||
    text.includes('micro-ondas')
  ) {
    return 'eletrodomestico';
  }

  if (
    text.includes('colchão') ||
    text.includes('espuma') ||
    text.includes('aquablock') ||
    text.includes('cama')
  ) {
    return 'quarto';
  }

  if (
    item.id.startsWith('rack_') ||
    item.id.startsWith('sliding_trays') ||
    item.id.startsWith('roof_') ||
    text.includes('rack') ||
    text.includes('cantoneira') ||
    text.includes('trilho') ||
    text.includes('corrediça') ||
    text.includes('presilha')
  ) {
    return 'estrutura_rack';
  }

  if (
    item.category === 'furniture' ||
    text.includes('módulo') ||
    text.includes('armário') ||
    text.includes('gaveta') ||
    text.includes('teto') ||
    text.includes('forro')
  ) {
    return 'marcenaria';
  }

  return 'diversos';
}

export interface ApplianceLike {
  id: string;
  name: string;
  qty?: number;
  watts?: number;
}

export interface SyncPurchasesParams {
  savedState: PurchasesSavedState;
  currentProject: ProjectMetadata | null;
  weightItems: InstalledWeightItem[];
  appliances?: ApplianceLike[];
  internalBoxes?: InternalBoxItem[];
  internalGrid?: InternalGridConfig;
  electricalCables?: CableBomItem[];
  electricalBom?: ElectricalBomSummary | null;
  hydraulicBom?: HydraulicBomSummary | null;
  woodGroups?: WoodGroupByCategory[];
  upholsteryStats?: UpholsteryStats | null;
  moduleSummaries?: ModulePiecesSummary[];
  barProfiles?: ProfileSummary[];
  pvcTankPlan?: PvcCuttingPlanResult | null;
  awningStats?: AwningHardwareStats | null;
  activePanelPresetName?: string;
}

/**
 * Sincroniza os itens já adicionados no projeto (veículo, 3D, elétrica, hidráulica, módulos, cargas)
 * com a lista de compras, preservando preços, status "Comprado", observações e itens manuais.
 */
export function syncProjectItemsToPurchases({
  savedState,
  currentProject,
  weightItems,
  appliances = [],
  internalBoxes = [],
  internalGrid,
  electricalCables = [],
  electricalBom,
  hydraulicBom,
  woodGroups = [],
  upholsteryStats,
  moduleSummaries = [],
  barProfiles = [],
  pvcTankPlan,
  awningStats,
  activePanelPresetName,
}: SyncPurchasesParams): PurchaseItem[] {
  const hiddenSet = new Set(savedState.hiddenSourceIds);
  const existingBySource = new Map<string, PurchaseItem>();
  const manualItems: PurchaseItem[] = [];

  for (const item of savedState.items) {
    if (item.sourceId) {
      existingBySource.set(item.sourceId, item);
    } else {
      manualItems.push(item);
    }
  }

  const syncedItems: PurchaseItem[] = [];
  const seenSourceIds = new Set<string>();

  const upsertSynced = (
    candidate: Omit<PurchaseItem, 'id' | 'purchased' | 'unitPrice'> & {
      defaultPrice?: number;
      defaultPurchased?: boolean;
    }
  ) => {
    const sourceId = candidate.sourceId!;
    if (seenSourceIds.has(sourceId)) return;
    seenSourceIds.add(sourceId);

    const existing = existingBySource.get(sourceId);
    if (existing) {
      const nextPrice =
        sourceId === 'project_vehicle' && currentProject?.vehicleValue !== undefined
          ? currentProject.vehicleValue
          : existing.unitPrice;
      const shouldAutoCheckVehicle =
        sourceId === 'project_vehicle' &&
        !existing.purchased &&
        existing.unitPrice === 0 &&
        nextPrice > 0;
      const nextQty = candidate.quantity;
      const rawPurchasedQty =
        typeof existing.purchasedQty === 'number' && Number.isFinite(existing.purchasedQty)
          ? Math.min(nextQty, Math.max(0, existing.purchasedQty))
          : shouldAutoCheckVehicle || existing.purchased
            ? nextQty
            : 0;
      const nextPurchased = shouldAutoCheckVehicle
        ? true
        : nextQty > 0 && rawPurchasedQty >= nextQty;

      syncedItems.push({
        ...existing,
        name: candidate.name,
        category: candidate.category,
        weightKg: candidate.weightKg,
        quantity: nextQty,
        unit: candidate.unit,
        purchased: nextPurchased,
        purchasedQty: rawPurchasedQty,
        unitPrice: nextPrice,
      });
    } else {
      syncedItems.push({
        id: `pur_${sourceId}`,
        sourceId,
        isAutoSynced: true,
        name: candidate.name,
        category: candidate.category,
        essential: candidate.essential,
        weightKg: candidate.weightKg,
        purchased: candidate.defaultPurchased ?? false,
        quantity: candidate.quantity,
        unit: candidate.unit,
        unitPrice: candidate.defaultPrice ?? 0,
        notes: candidate.notes,
      });
    }
  };

  // 1. Veículo base vindo da Configuração (0. Configuração)
  if (currentProject) {
    const vehicleLabel = [
      currentProject.vehicleModel?.trim() || 'Fiat Doblò',
      currentProject.vehicleYear ? String(currentProject.vehicleYear) : '',
    ]
      .filter(Boolean)
      .join(' ');

    upsertSynced({
      sourceId: 'project_vehicle',
      name: vehicleLabel,
      category: 'veiculo',
      essential: true,
      quantity: 1,
      defaultPrice: currentProject.vehicleValue ?? 0,
      defaultPurchased: true,
      notes: 'Veículo base (sincronizado da Configuração)',
    });
  }

  // 2. Itens instalados no projeto (calculados pelo balanço de pesos)
  // Os módulos em si (caixas, estrados, aéreos, assoalho) não entram como produto pronto:
  // entram as chapas de madeira por material e espessura em `woodGroups`.
  const isModuleWoodStructureItem = (wId: string) =>
    wId === 'floor_base_plywood' ||
    wId.startsWith('box_') ||
    wId.startsWith('bed_') ||
    wId.startsWith('upper_cabinet_') ||
    wId.startsWith('rear_shelf_');

  // Agrupa Condensadora Externa + Evaporadora Interna do Ar Condicionado em um único item de compra
  const acExt = weightItems.find((w) => w.id === 'ac_external_unit');
  const acInt = weightItems.find((w) => w.id === 'ac_internal_unit');
  if (acExt || acInt) {
    const baseName = (acExt?.name || acInt?.name || 'Ar Condicionado')
      .replace(/\s*—\s*(Condensadora Externa|Evaporadora Interna)/gi, '')
      .trim();
    const totalAcWeight = +((acExt?.totalWeightKg || 0) + (acInt?.totalWeightKg || 0)).toFixed(2);
    upsertSynced({
      sourceId: 'weight_ac_unit',
      name: baseName,
      category: 'eletrodomestico',
      essential: true,
      weightKg: totalAcWeight > 0 ? totalAcWeight : undefined,
      quantity: 1,
      notes: 'Conjunto completo (Condensadora + Evaporadora)',
    });
  }

  for (const wItem of weightItems) {
    if (wItem.category === 'occupants') continue;
    if (wItem.id === 'water_liquid' || wItem.id === 'underbody_water_liquid') continue;
    if (wItem.id === 'water_tank_tubes') continue;
    if (wItem.id === 'awning' && awningStats?.enabled) continue;
    if (wItem.id === 'ac_external_unit' || wItem.id === 'ac_internal_unit') continue;
    if (wItem.id === 'electrical_2d_cables' || wItem.id === 'electrical_2d_protection') continue;

    if (wItem.id === 'electrical_cables_busbars') {
      upsertSynced({
        sourceId: 'elec_mega_midi_holders',
        name: 'Porta-fusíveis MEGA/MIDI & Disjuntores',
        category: 'eletrica',
        essential: true,
        weightKg: 0.8,
        quantity: 1,
        notes: 'Proteção principal do banco de baterias',
      });
      continue;
    }
    if (barProfiles.length > 0 && (wItem.id === 'rack_base_frame' || wItem.id === 'sliding_trays_slides')) continue;
    if (isModuleWoodStructureItem(wItem.id)) continue;

    if (wItem.id === 'rack_hardware') {
      const hasTiltingHardware =
        wItem.name.toLowerCase().includes('dobradiç') || wItem.totalWeightKg > 2.0;
      upsertSynced({
        sourceId: 'rack_hw_u_clamps',
        name: 'Presilhas em U c/ Parafusos M8 Inox',
        category: 'estrutura_rack',
        essential: true,
        weightKg: hasTiltingHardware ? 2.4 : 1.4,
        quantity: hasTiltingHardware ? 8 : 4,
        notes: hasTiltingHardware
          ? '4 nas longarinas da Doblò + 4 fixando o baú nas travessas 40×80'
          : 'Fixação do rack nas longarinas da Doblò',
      });
      upsertSynced({
        sourceId: 'rack_hw_cork',
        name: 'Filetes de Cortiça Emborrachada',
        category: 'estrutura_rack',
        essential: true,
        weightKg: 0.4,
        quantity: 1,
        notes: 'Apoio e isolamento entre rack e teto',
      });

      if (hasTiltingHardware) {
        upsertSynced({
          sourceId: 'rack_hw_hinges',
          name: 'Dobradiças Inox 304 (Rack)',
          category: 'estrutura_rack',
          essential: true,
          weightKg: 0.8,
          quantity: 2,
          notes: 'Articulação basculante do rack',
        });
        upsertSynced({
          sourceId: 'rack_hw_toggle_clamps',
          name: 'Fechos Toggle Clamp Inox 304 (Rack)',
          category: 'estrutura_rack',
          essential: true,
          weightKg: 0.5,
          quantity: 2,
          notes: 'Trava rápida do basculante',
        });
        const epdmKg = +Math.max(0.5, wItem.totalWeightKg - 4.3).toFixed(1);
        upsertSynced({
          sourceId: 'rack_hw_epdm_pins',
          name: 'Sapatas EPDM / Pinos de Travamento',
          category: 'estrutura_rack',
          essential: true,
          weightKg: epdmKg,
          quantity: 1,
          notes: 'Apoio e travamento do rack',
        });
      }
      continue;
    }
    const sourceId = `weight_${wItem.id}`;
    const cat = classifyInstalledItemCategory(wItem);
    const itemName =
      wItem.id === 'solar_panels' && activePanelPresetName?.trim()
        ? activePanelPresetName.trim()
        : wItem.name;
    upsertSynced({
      sourceId,
      name: itemName,
      category: cat,
      essential: !wItem.isOptionalOrVariable,
      weightKg: wItem.totalWeightKg > 0 ? +wItem.totalWeightKg.toFixed(2) : undefined,
      quantity: Math.max(1, Math.round(wItem.quantity || 1)),
      notes: wItem.specification || undefined,
    });
  }

  // 2a. Madeiras por tipo e espessura (chapas para compensado/MDF; barrotes lineares em metros para madeira maciça)
  for (const wg of woodGroups) {
    const isFoam =
      wg.woodMaterial.toLowerCase().includes('espuma') ||
      (wg.pieces.length > 0 && wg.pieces.every((p) => p.isUpholstery));
    if (isFoam) continue;

    const densityKgM3 = wg.woodMaterial.includes('MDF')
      ? 750
      : wg.woodMaterial.includes('Pinus') || wg.woodMaterial.includes('Maciça')
        ? 500
        : 620;
    const approxKg = +(wg.totalAreaM2 * (wg.thicknessMm / 1000) * densityKgM3).toFixed(1);

    if (wg.isSolidWood) {
      const linearM = +Math.max(0.1, wg.totalLinearM || 0).toFixed(2);
      const bars = Math.max(1, wg.estimatedBars || Math.ceil(linearM / 3));
      const barLenM = wg.barLengthM || 3.0;
      const sectionLabel = wg.barWidthMm ? `${wg.barWidthMm}×${wg.thicknessMm}mm` : `${wg.thicknessMm}mm`;
      upsertSynced({
        sourceId: `wood_bar_${wg.key}`,
        name: `Barrote ${wg.woodMaterial} ${sectionLabel}`,
        category: 'marcenaria',
        essential: true,
        weightKg: approxKg > 0 ? approxKg : undefined,
        quantity: linearM,
        unit: 'm',
        notes: `${linearM.toFixed(2)} m lineares (~${bars} barrote${bars === 1 ? '' : 's'} de ${barLenM.toFixed(1)}m • ${wg.totalPieces} peças) — preço por metro`,
      });
      continue;
    }

    upsertSynced({
      sourceId: `wood_sheet_${wg.key}`,
      name: `Chapa ${wg.woodMaterial} ${wg.thicknessMm}mm`,
      category: 'marcenaria',
      essential: true,
      weightKg: approxKg > 0 ? approxKg : undefined,
      quantity: Math.max(1, wg.estimatedSheets),
      notes: `${wg.estimatedSheets} chapa${wg.estimatedSheets === 1 ? '' : 's'} • ${wg.totalAreaM2.toFixed(2)} m² (${wg.totalPieces} peças) — preço por chapa`,
    });
  }

  // 2a-quater. Tecido de estofaria (Acquablock) + zíper para as capas das almofadas
  if (upholsteryStats && upholsteryStats.totalPieces > 0) {
    const acqua =
      upholsteryStats.fabricEstimates.find((f) => f.fabric.id === 'acquablock') ||
      upholsteryStats.fabricEstimates[0];
    if (acqua && acqua.recommendedBuyMeters > 0) {
      upsertSynced({
        sourceId: 'upholstery_fabric_acquablock',
        name: acqua.fabric.name,
        category: 'quarto',
        essential: true,
        quantity: acqua.recommendedBuyMeters,
        unit: 'm',
        notes: `Rolo ${acqua.fabric.rollWidthM.toFixed(2)}m • ${acqua.totalCutAreaWithWasteM2.toFixed(2)} m² c/ costura e perda (${upholsteryStats.totalPieces} almofada${upholsteryStats.totalPieces === 1 ? '' : 's'}) — preço por metro`,
      });
    }
    if (upholsteryStats.totalZipperMeters > 0) {
      upsertSynced({
        sourceId: 'upholstery_zipper',
        name: 'Zíper para capas das almofadas',
        category: 'quarto',
        essential: true,
        quantity: +(Math.ceil(upholsteryStats.totalZipperMeters * 10) / 10).toFixed(1),
        unit: 'm',
        notes: 'Zíper embutido (comprimento + 10cm de virada) — preço por metro',
      });
    }
  }

  // 2a-quinquies. Cantoneiras (quinas) inox, parafusos e presilhas (toggle clamps) da marcenaria
  {
    const connAgg = new Map<string, { label: string; spec: string; qty: number }>();
    const screwAgg = new Map<string, number>();
    const clampAgg = { qty: 0, spec: '' };
    let drawerLockQty = 0;
    let miniWheelsQty = 0;
    for (const m of moduleSummaries) {
      for (const c of m.connectors) {
        const type = c.key.slice(m.moduleId.length + 1) || c.key;
        const prev = connAgg.get(type);
        if (prev) prev.qty += c.qty;
        else connAgg.set(type, { label: c.label, spec: c.spec, qty: c.qty });
        screwAgg.set(c.screwSpec, (screwAgg.get(c.screwSpec) || 0) + c.screwsQty);
      }
      for (const h of m.hardware) {
        if (h.key.endsWith('_floor_toggle_clamps')) {
          clampAgg.qty += h.qty;
          clampAgg.spec = h.label;
        } else if (h.key.endsWith('_drawer_lock')) {
          drawerLockQty += h.qty;
        } else if (h.key.endsWith('_slide_mini_wheels')) {
          miniWheelsQty += h.qty;
        }
      }
    }
    for (const [type, c] of connAgg) {
      upsertSynced({
        sourceId: `wood_connector_${type}`,
        name: c.label.replace(/\s*\(.*$/, '').trim() || 'Cantoneira L Inox 90°',
        category: 'marcenaria',
        essential: true,
        quantity: c.qty,
        notes: c.spec,
      });
    }
    for (const [screwSpec, qty] of screwAgg) {
      upsertSynced({
        sourceId: `wood_connector_screws_${screwSpec}`,
        name: screwSpec,
        category: 'marcenaria',
        essential: true,
        quantity: qty,
        notes: 'Fixação das cantoneiras (4 por cantoneira)',
      });
    }
    if (clampAgg.qty > 0) {
      upsertSynced({
        sourceId: 'wood_floor_toggle_clamps',
        name: 'Presilha / Fecho Rápido Toggle Clamp GH-4001 Inox 304',
        category: 'marcenaria',
        essential: true,
        quantity: clampAgg.qty,
        notes: 'Fixação dos módulos no assoalho (presilhas nas quinas inferiores)',
      });
    }
    if (miniWheelsQty > 0) {
      upsertSynced({
        sourceId: 'wood_slide_mini_wheels',
        name: 'Mini Rodinha de Aço c/ Roda Ø12,7mm (28×12,5mm • altura 13mm)',
        category: 'marcenaria',
        essential: true,
        quantity: miniWheelsQty,
        notes: 'Suporte aço zincado 28 × 12,5 mm, furos Ø3,2mm, altura de montagem 13 mm (0,52") — rodinhas laterais das bandejas corrediças (2 a 4 por lado) c/ parafusos',
      });
    }
    if (drawerLockQty > 0) {
      upsertSynced({
        sourceId: 'wood_drawer_flip_latch_180',
        name: 'Fecho / Trava Basculante 180° p/ Gaveta Corrediça (3" Preto)',
        category: 'marcenaria',
        essential: true,
        quantity: drawerLockQty,
        notes: 'Aço preto fosco 70×50×20 mm (43 mm entre furos) c/ 4 parafusos — trava das gavetas/bandejas corrediças',
      });
    }
  }

  // 2a-ter. Cola de poliuretano (PU) — necessária quando há compensado no projeto
  const plywoodSheets = woodGroups
    .filter(
      (wg) =>
        wg.woodMaterial.toLowerCase().includes('compensado') &&
        !wg.woodMaterial.toLowerCase().includes('espuma') &&
        !wg.pieces.some((p) => p.isUpholstery),
    )
    .reduce((sum, wg) => sum + Math.max(1, wg.estimatedSheets), 0);
  if (plywoodSheets > 0) {
    upsertSynced({
      sourceId: 'wood_glue_polyurethane',
      name: 'Cola de Poliuretano (PU) 400g',
      category: 'marcenaria',
      essential: true,
      quantity: Math.max(1, Math.ceil(plywoodSheets / 2)),
      notes: `Colagem do compensado (${plywoodSheets} chapa${plywoodSheets === 1 ? '' : 's'}) — ~1 bisnaga a cada 2 chapas`,
    });
  }

  // 2a-bis. Barras metálicas / alumínio do Rack, Subchassi, Torres e Bandejas (barras de 6m)
  for (const prof of barProfiles) {
    const barsQty = Math.max(1, prof.bars6m || Math.ceil((prof.totalMeters || 0) / 6));
    upsertSynced({
      sourceId: `metal_bar_${prof.profileSpec}`,
      name: `Barra 6m — ${prof.profileSpec}`,
      category: 'estrutura_rack',
      essential: true,
      quantity: barsQty,
      notes: `${prof.totalMeters.toFixed(1)}m (${prof.pieces} peças) — preço por barra de 6m`,
    });
  }

  // 2b. Mesa dinette central (caso não esteja nos itens de peso)
  const hasAnyCentralTable =
    Boolean(internalGrid?.centralTable?.enabled) ||
    internalBoxes.some((b) => Boolean(b.hasCentralTable));
  if (hasAnyCentralTable) {
    upsertSynced({
      sourceId: 'module_central_table',
      name: 'Mesa Dinette Central c/ Pedestal Náutico',
      category: 'marcenaria',
      essential: false,
      weightKg: 4.5,
      quantity: 1,
      notes: 'Tampo + pedestal removível',
    });
  }

  // 2c. Itens da Elétrica 2D (Fios/Cabos, Conectores, Fusíveis, Interruptores/Disjuntores e Equipamentos)
  const cablesToSync = electricalBom?.cables ?? electricalCables;
  for (const cable of cablesToSync) {
    const meters = +Math.max(0.1, cable.totalMeters || 0).toFixed(2);
    upsertSynced({
      sourceId: `elec_cable_${cable.polarity}_${cable.gaugeMm2}`,
      name: `Cabo ${cable.gaugeMm2}mm² (${cable.polarityLabel})`,
      category: 'eletrica',
      essential: true,
      quantity: meters,
      unit: 'm',
      notes: `${cable.totalMeters.toFixed(1)}m (${cable.wireCount} trecho${cable.wireCount === 1 ? '' : 's'}) — preço por metro`,
    });
  }

  if (electricalBom) {
    for (const conn of electricalBom.connectors) {
      upsertSynced({
        sourceId: `elec_conn_${conn.key}`,
        name: conn.gaugeMm2 ? `${conn.label} (${conn.gaugeMm2}mm²)` : conn.label,
        category: 'eletrica',
        essential: true,
        quantity: Math.max(1, conn.qty),
        notes: 'Conector / Terminal (Elétrica)',
      });
    }

    for (const fuse of electricalBom.fuses) {
      upsertSynced({
        sourceId: `elec_fuse_${fuse.amps}`,
        name: `Fusível ${fuse.amps}A (${fuse.colorName})`,
        category: 'eletrica',
        essential: true,
        quantity: Math.max(1, fuse.qty),
        notes: 'Proteção (Elétrica)',
      });
    }

    for (const sw of electricalBom.switchesAndBreakers) {
      const ratingPart = [
        sw.ratedAmps ? `${sw.ratedAmps}A` : '',
        sw.poles ? `${sw.poles}P` : '',
      ].filter(Boolean).join(' ');
      const isInlineFuseLabel = sw.label.toLowerCase().includes('fusível');
      upsertSynced({
        sourceId: `elec_sw_${sw.key}`,
        name: ratingPart ? `${sw.label} (${ratingPart})` : sw.label,
        category: 'eletrica',
        essential: true,
        quantity: Math.max(1, sw.qty),
        notes: isInlineFuseLabel
          ? 'Fusível Avulso (Elétrica)'
          : sw.kind === 'breaker'
            ? 'Disjuntor (Elétrica)'
            : 'Interruptor / Chave (Elétrica)',
      });
    }

    const existingElecNorm = syncedItems.map((i) => normalizeForMatch(i.name));
    const isSystemFixedInWeight = (key: string) =>
      key.startsWith('sys_alternator_') ||
      key.startsWith('sys_solar_panels_') ||
      key.startsWith('sys_mppt_') ||
      key.startsWith('sys_battery_') ||
      key.startsWith('sys_b2b_') ||
      key.startsWith('sys_usina_') ||
      key.startsWith('sys_inverter_') ||
      key.startsWith('sys_air_conditioner_') ||
      key.startsWith('sys_water_pump_');

    const hasKeywordOverlap = (list: string[], labelNorm: string, keywords: string[]) =>
      keywords.some(
        (kw) => labelNorm.includes(kw) && list.some((existing) => existing.includes(kw))
      );

    const groupedEquip = new Map<
      string,
      {
        primaryKey: string;
        label: string;
        qty: number;
        details: string[];
      }
    >();

    const stripParens = (s: string) =>
      s.replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
    const applianceNorms = appliances
      .map((a) => normalizeForMatch((a.name || '').trim()))
      .filter(Boolean);

    const isAlreadyInSwitchesAndBreakers = (key: string) =>
      key.startsWith('inline_fuse_') ||
      key.startsWith('breaker_') ||
      key.startsWith('switch_') ||
      key.startsWith('battery_switch_') ||
      key.startsWith('relay_') ||
      key.startsWith('transfer_switch_');

    for (const eq of electricalBom.equipment) {
      if (isSystemFixedInWeight(eq.key)) continue;
      if (isAlreadyInSwitchesAndBreakers(eq.key)) continue;
      const norm = normalizeForMatch(eq.label);
      const normBase = stripParens(norm);
      const matchesConsumptionAppliance = applianceNorms.some(
        (an) =>
          namesOverlap(an, norm) ||
          (normBase.length >= 10 && an.startsWith(normBase))
      );
      if (matchesConsumptionAppliance) continue;
      const isMc4SplitterEq = eq.key.startsWith('mc4_splitter');
      const alreadySynced =
        (!isMc4SplitterEq && existingElecNorm.some((n) => namesOverlap(n, norm))) ||
        hasKeywordOverlap(existingElecNorm, norm, [
          'bateria',
          'mppt',
          'b2b',
          'usina',
          'inversor',
          'geladeira',
          'ar condicionado',
          'bomba',
        ]);
      if (alreadySynced) continue;

      const prev = groupedEquip.get(norm);
      if (prev) {
        prev.qty += Math.max(1, eq.qty);
        if (eq.detail && !prev.details.includes(eq.detail)) {
          prev.details.push(eq.detail);
        }
        // Preserva o sourceId que já possui preço/quantidade comprada salvos
        if (
          !existingBySource.has(`elec_eq_${prev.primaryKey}`) &&
          existingBySource.has(`elec_eq_${eq.key}`)
        ) {
          prev.primaryKey = eq.key;
        }
      } else {
        groupedEquip.set(norm, {
          primaryKey: eq.key,
          label: eq.label,
          qty: Math.max(1, eq.qty),
          details: eq.detail ? [eq.detail] : [],
        });
      }
    }

    const isApplianceLabel = (label: string) => {
      const n = normalizeForMatch(label);
      return (
        n.includes('ventilador') ||
        n.includes('climatizador') ||
        n.includes('starlink') ||
        n.includes('monitor') ||
        n.includes('ultragear') ||
        n.includes('cpap') ||
        n.includes('geladeira') ||
        n.includes('fridge') ||
        n.includes('ar condicionado') ||
        n.includes('airfryer') ||
        n.includes('air fryer') ||
        n.includes('cafeteira') ||
        n.includes('sanduicheira') ||
        n.includes('liquidificador') ||
        n.includes('panela') ||
        n.includes('micro ondas') ||
        n.includes('microondas') ||
        n.includes('notebook') ||
        n.includes('laptop') ||
        n.includes('fogao') ||
        n.includes('cooktop') ||
        n.includes('chaleira') ||
        /\btv\b/.test(n)
      );
    };

    for (const grp of groupedEquip.values()) {
      upsertSynced({
        sourceId: `elec_eq_${grp.primaryKey}`,
        name: grp.label,
        category: isApplianceLabel(grp.label) ? 'eletrodomestico' : 'eletrica',
        essential: true,
        quantity: grp.qty,
        notes: grp.details.length > 0 ? `${grp.details.join(' / ')} (Elétrica)` : 'Elétrica',
      });
    }
  }

  // 2c-bis. Caixas de Disjuntor DIN instaladas na Montagem (7. Montagem)
  const enclosureGroups = new Map<number, { ways: number; qty: number; locations: string[] }>();
  for (const box of internalBoxes) {
    const parts: Array<{ items: typeof box.electronics; loc: string }> = [
      { items: box.electronics || [], loc: box.name },
      { items: box.upperCabinetElectronics || [], loc: `Armário Aéreo — ${box.name}` },
    ];
    for (const part of parts) {
      for (const it of part.items || []) {
        if (it.id !== 'breaker_enclosure') continue;
        const preset = getBreakerEnclosurePreset(it.enclosureWays);
        const cur = enclosureGroups.get(preset.ways) || { ways: preset.ways, qty: 0, locations: [] };
        cur.qty += 1;
        if (!cur.locations.includes(part.loc)) cur.locations.push(part.loc);
        enclosureGroups.set(preset.ways, cur);
      }
    }
  }
  for (const encGrp of enclosureGroups.values()) {
    const preset = getBreakerEnclosurePreset(encGrp.ways);
    upsertSynced({
      sourceId: `wiring_breaker_enclosure_${preset.ways}`,
      name: `Caixa de Disjuntores DIN ${preset.ways} Módulos (IP65)`,
      category: 'eletrica',
      essential: true,
      quantity: encGrp.qty,
      notes: `${preset.label} · ${preset.dimensionsMm.width}×${preset.dimensionsMm.height}×${preset.dimensionsMm.depth}mm (${encGrp.locations.join(', ')})`,
    });
  }

  // 2c-ter. Cálculo estimado dos fios com base no modelo 3D (9. Montagem)
  {
    const polarityLabels: Record<string, string> = {
      pos: 'Positivo (+)',
      neg: 'Negativo (-)',
      ac: 'AC 127V/220V',
      signal: 'Sinal / Dados',
    };
    const cable3dGroups = new Map<string, { polarity: string; gaugeMm2: number; totalMm: number; wireCount: number }>();
    for (const box of internalBoxes) {
      const seenRouteIds = new Set<string>();
      const allRoutes = [
        ...(box.wireRoutes || []),
        ...(box.upperCabinet ? (box.upperCabinetWireRoutes || []) : []),
      ];
      for (const route of allRoutes) {
        if (route.id && seenRouteIds.has(route.id)) continue;
        if (route.id) seenRouteIds.add(route.id);
        let lenMm = route.lengthMm || 0;
        if (lenMm <= 0 && route.waypoints3d && route.waypoints3d.length >= 2) {
          for (let i = 1; i < route.waypoints3d.length; i++) {
            const a = route.waypoints3d[i - 1];
            const b = route.waypoints3d[i];
            lenMm += Math.hypot(b.xMm - a.xMm, b.yMm - a.yMm, b.zMm - a.zMm);
          }
        }
        if (lenMm <= 0) continue;
        const polarity = route.polarity || 'pos';
        const gaugeMm2 = route.gaugeMm2 || 10;
        const key = `${polarity}_${gaugeMm2}`;
        const prev = cable3dGroups.get(key) || { polarity, gaugeMm2, totalMm: 0, wireCount: 0 };
        prev.totalMm += lenMm;
        prev.wireCount += 1;
        cable3dGroups.set(key, prev);
      }
    }
    for (const grp of cable3dGroups.values()) {
      const totalMeters = grp.totalMm / 1000;
      const meters = +Math.max(0.1, totalMeters).toFixed(2);
      const elecMatch = syncedItems.find(
        (it) => it.sourceId === `elec_cable_${grp.polarity}_${grp.gaugeMm2}`
      );
      if (elecMatch) {
        elecMatch.notes = `${elecMatch.notes ? `${elecMatch.notes} • ` : ''}Estimativa 3D: ${meters.toFixed(2)}m (${grp.wireCount} trecho${grp.wireCount === 1 ? '' : 's'})`;
      }
    }
  }

  // 2d. Itens da Hidráulica (Mangueiras/Tubos, Engates Rápidos e Componentes)
  if (hydraulicBom) {
    for (const pipe of hydraulicBom.pipes) {
      const meters = +Math.max(0.1, pipe.totalMeters || 0).toFixed(2);
      upsertSynced({
        sourceId: `hyd_pipe_${pipe.fluidType}_${pipe.material}_${pipe.diameterMm}`,
        name: `Mangueira/Tubo ${pipe.materialLabel} ${pipe.diameterLabel} (${pipe.fluidLabel})`,
        category: 'hidraulica',
        essential: true,
        quantity: meters,
        unit: 'm',
        notes: `${pipe.totalMeters.toFixed(1)}m (${pipe.segmentCount} trecho${pipe.segmentCount === 1 ? '' : 's'}) — preço por metro`,
      });
    }

    if (hydraulicBom.estimatedPushConnectors > 0) {
      upsertSynced({
        sourceId: 'hyd_push_connectors',
        name: 'Engates Rápidos / Conexões Hidráulicas',
        category: 'hidraulica',
        essential: true,
        quantity: hydraulicBom.estimatedPushConnectors,
        notes: 'Estimado pelos trechos do diagrama hidráulico',
      });
    }

    const existingHydNorm = syncedItems.map((i) => normalizeForMatch(i.name));
    for (const comp of hydraulicBom.components) {
      const norm = normalizeForMatch(comp.label);
      const alreadySynced =
        existingHydNorm.some((n) => namesOverlap(n, norm)) ||
        [
          'caixa d',
          'reservatorio',
          'porta potti',
          'bomba',
          'torneira',
          'cuba',
          'pia',
          'garrafao',
          'galao',
        ].some(
          (kw) => norm.includes(kw) && existingHydNorm.some((e) => e.includes(kw))
        );
      if (alreadySynced) continue;

      upsertSynced({
        sourceId: `hyd_comp_${comp.key}`,
        name: comp.label,
        category: 'hidraulica',
        essential: true,
        quantity: Math.max(1, comp.qty),
        notes: comp.detail ? `${comp.detail} (Hidráulica)` : 'Hidráulica',
      });
    }
  }

  // 2d-bis. Reservatório Tubular PVC separado (tubos + conexões individuais)
  if (pvcTankPlan?.enabled) {
    if (pvcTankPlan.totalLinearMeters > 0) {
      upsertSynced({
        sourceId: `pvc_tank_pipe_${pvcTankPlan.diameterMm}`,
        name: `Tubo PVC Série R Ø${pvcTankPlan.diameterMm}mm (Reservatório)`,
        category: 'hidraulica',
        essential: true,
        quantity: +pvcTankPlan.totalLinearMeters.toFixed(2),
        unit: 'm',
        notes: `${pvcTankPlan.plan6m.length} barra${pvcTankPlan.plan6m.length === 1 ? '' : 's'} de 6m • preço por metro`,
      });
    }
    for (const fit of pvcTankPlan.fittings) {
      upsertSynced({
        sourceId: `pvc_tank_fit_${fit.key}`,
        name: fit.label,
        category: 'hidraulica',
        essential: true,
        quantity: Math.max(1, fit.qty),
        unit: fit.unit && fit.unit !== 'un' ? fit.unit : undefined,
        notes: fit.spec,
      });
    }
  }

  // 2e. Toldo Asa de Morcego / Traseiro separado (perfis, ferragens e lona)
  if (awningStats?.enabled) {
    for (const prof of awningStats.profileItems) {
      const meters = +Math.max(0.1, prof.totalLengthM || 0).toFixed(2);
      upsertSynced({
        sourceId: `awning_prof_${prof.key}`,
        name: prof.label,
        category: 'estrutura_toldo',
        essential: true,
        weightKg: prof.totalWeightKg > 0 ? +prof.totalWeightKg.toFixed(2) : undefined,
        quantity: meters,
        unit: 'm',
        notes: `${prof.spec} (${prof.qty} peça${prof.qty === 1 ? '' : 's'}) — preço por metro`,
      });
    }

    for (const fit of awningStats.fittings) {
      upsertSynced({
        sourceId: `awning_fit_${fit.key}`,
        name: fit.label,
        category: 'estrutura_toldo',
        essential: true,
        quantity: Math.max(1, fit.qty),
        unit: fit.unit && fit.unit !== 'un' ? fit.unit : undefined,
        notes: fit.spec,
      });
    }

    if (awningStats.fabricCut) {
      upsertSynced({
        sourceId: 'awning_fabric',
        name: `Lona Impermeável do Toldo (${awningStats.fabricCut.fabricType})`,
        category: 'estrutura_toldo',
        essential: true,
        weightKg: awningStats.fabricWeightKg > 0 ? +awningStats.fabricWeightKg.toFixed(2) : undefined,
        quantity: 1,
        notes: `${awningStats.fabricCut.grossAreaM2.toFixed(2)} m² (área bruta c/ bainha)`,
      });
    }
  }

  // 3. Cargas elétricas / eletrodomésticos configurados no Editor de Cargas
  const existingNamesNorm = syncedItems.map((i) => normalizeForMatch(i.name));
  const applianceKeywords = [
    'geladeira',
    'fridge',
    'ar condicionado',
    'bomba',
    'garrafao',
    'galao',
    'starlink',
    'monitor',
    'ventilador',
    'climatizador',
  ];
  for (const app of appliances) {
    const cleanName = (app.name || '').trim();
    if (!cleanName) continue;
    const lower = cleanName.toLowerCase();
    const norm = normalizeForMatch(cleanName);
    // Evita duplicar geladeira/ar-condicionado/bomba já vindos do projeto 3D
    const alreadyInProject =
      existingNamesNorm.some((n) => namesOverlap(n, norm)) ||
      applianceKeywords.some(
        (kw) => norm.includes(kw) && existingNamesNorm.some((n) => n.includes(kw))
      );
    if (alreadyInProject) continue;

    const isEletrica =
      lower.includes('led') ||
      lower.includes('ilumina') ||
      lower.includes('roteador') ||
      lower.includes('carregador') ||
      lower.includes('usb') ||
      lower.includes('tomada') ||
      lower.includes('interruptor') ||
      lower.includes('conversor') ||
      lower.includes('fonte') ||
      lower.includes('inversor');

    upsertSynced({
      sourceId: `appliance_${app.id}`,
      name: cleanName,
      category: isEletrica ? 'eletrica' : 'eletrodomestico',
      essential: true,
      quantity: Math.max(1, Math.round(app.qty || 1)),
      notes: app.watts ? `${app.watts}W (Editor de Cargas)` : 'Editor de Cargas',
    });
  }

  return [...syncedItems, ...manualItems];
}

export function exportPurchasesToCsv(items: PurchaseItem[]): string {
  const header = ['Categoria', 'Descrição', 'Tipo', 'Peso (KG)', 'Comprado', 'Qtd Comprada', 'Qtd', 'Preço Unitário', 'Total', 'Obs'];
  const rows = items.map((item) => {
    const total = (item.quantity || 0) * (item.unitPrice || 0);
    const boughtQty = getEffectivePurchasedQty(item);
    const statusLabel = item.purchased
      ? 'Sim'
      : boughtQty > 0
        ? `Parcial (${boughtQty}/${item.quantity})`
        : 'Não';
    return [
      item.category,
      `"${(item.name || '').replace(/"/g, '""')}"`,
      item.essential ? 'Essencial' : 'Não Essencial',
      item.weightKg !== undefined ? String(item.weightKg).replace('.', ',') : '',
      statusLabel,
      String(boughtQty).replace('.', ','),
      String(item.quantity || 1).replace('.', ','),
      item.unitPrice.toFixed(2).replace('.', ','),
      total.toFixed(2).replace('.', ','),
      `"${(item.notes || '').replace(/"/g, '""')}"`,
    ].join(';');
  });
  return [header.join(';'), ...rows].join('\n');
}
