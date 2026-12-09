import { useState, useRef } from 'react';
import {
  CargoBoxConfig,
  CargoBoxItem,
  CargoItemCategory,
  CabinCargoItem,
  WaterTankConfig,
  UnderbodyWaterTankConfig,
  AwningConfig,
  ShowerTentConfig,
  AirConditionerConfig,
  DEFAULT_AIR_CONDITIONER_CONFIG,
  StarlinkMiniConfig,
  DEFAULT_STARLINK_MINI_CONFIG,
  TvMonitorConfig,
  DEFAULT_TV_MONITOR_CONFIG,
  CabinFansConfig,
  DEFAULT_CABIN_FANS_CONFIG,
  B2BChargerConfig,
  UsinaChargerConfig,
  UsinaModelRating,
  SavedConfig
} from '../../types';
import { getSavedConfigSync } from './SolarPersistence';
import { loadCargoItemCategories, saveCargoItemCategories } from '../../data/cargoItemCategories';
import { DEFAULT_UNDERBODY_WATER_TANK_CONFIG } from '../../three/solar/SolarDefaults';
import { calculateUnderbodyWaterTankStats } from '../../utils/underbodyWaterTankUtils';

export function useCargoAndEquipmentActions(
  sceneManager: any,
  saveConfig: (overrides?: Partial<SavedConfig>) => void,
  updateCalculations: () => void,
  flashToast: (msg: string) => void,
  expansionProgress: number
) {
  const initialCfg = getSavedConfigSync();

  // Baú de Teto Motobul Off Road & Basculamento
  const [cargoBox, setCargoBoxState] = useState<CargoBoxConfig>(() => {
    if (initialCfg?.cargoBox) {
      const maxLift = Math.max(60, Math.floor(((initialCfg.cargoBox.height || 330) - 100) / 10) * 10);
      return {
        ...initialCfg.cargoBox,
        verticalLiftMm: Math.max(0, Math.min(maxLift, initialCfg.cargoBox.verticalLiftMm || 0))
      };
    }
    return {
      enabled: true,
      length: 1600,
      width: 1000,
      height: 330,
      hingeSide: 'driver',
      tiltAngle: 0,
      lidAngle: 0,
      verticalLiftMm: 0
    };
  });

  // Itens / Carga no Interior da Doblò (Corredor entre armários, cabine, porta-malas)
  const [cabinCargoItems, setCabinCargoItemsState] = useState<CabinCargoItem[]>(() => {
    if (Array.isArray(initialCfg?.cabinCargoItems)) {
      return initialCfg.cabinCargoItems;
    }
    return [];
  });
  const cabinCargoItemsRef = useRef<CabinCargoItem[]>(cabinCargoItems);
  cabinCargoItemsRef.current = cabinCargoItems;

  // Categorias Cadastráveis de Itens de Carga (Padrões não podem ser excluídas)
  const [cargoItemCategories, setCargoItemCategoriesState] = useState<CargoItemCategory[]>(() =>
    loadCargoItemCategories()
  );
  const cargoItemCategoriesRef = useRef<CargoItemCategory[]>(cargoItemCategories);
  cargoItemCategoriesRef.current = cargoItemCategories;

  // Caixa d'Água Lateral
  const [waterTank, setWaterTankState] = useState<WaterTankConfig>(() => {
    if (initialCfg?.waterTank) {
      return {
        enabled: Boolean(initialCfg.waterTank.enabled),
        lengthMm: Math.max(400, Math.min(2200, Math.round(initialCfg.waterTank.lengthMm || 2200))),
        diameterMm: Math.max(80, Math.min(350, Math.round(initialCfg.waterTank.diameterMm || 200))),
        connectionPosition: initialCfg.waterTank.connectionPosition === 'rear' ? 'rear' : 'front',
        inletLocation: initialCfg.waterTank.inletLocation === 'lateral' ? 'lateral' : 'transverse',
        connectionSide: (initialCfg.waterTank.connectionSide === 'left' || initialCfg.waterTank.connectionSide === 'right') ? initialCfg.waterTank.connectionSide : 'center',
        teeOffsetMm: typeof initialCfg.waterTank.teeOffsetMm === 'number' ? initialCfg.waterTank.teeOffsetMm : 0,
        lateralTeePosition: (initialCfg.waterTank.lateralTeePosition === 'front' || initialCfg.waterTank.lateralTeePosition === 'rear') ? initialCfg.waterTank.lateralTeePosition : 'middle',
        lateralTeeOffsetMm: typeof initialCfg.waterTank.lateralTeeOffsetMm === 'number' ? initialCfg.waterTank.lateralTeeOffsetMm : 0,
        outletFaucetSide: initialCfg.waterTank.outletFaucetSide || 'right'
      };
    }
    return {
      enabled: true,
      lengthMm: 2200,
      diameterMm: 200,
      connectionPosition: 'front',
      inletLocation: 'transverse',
      connectionSide: 'center',
      teeOffsetMm: 0,
      lateralTeePosition: 'middle',
      lateralTeeOffsetMm: 0,
      outletFaucetSide: 'right'
    };
  });
  const waterTankRef = useRef<WaterTankConfig>(waterTank);
  waterTankRef.current = waterTank;

  // Caixa d'Água no Espaço do Step (Sob o Assoalho Traseiro da Doblò Adventure)
  const [underbodyWaterTank, setUnderbodyWaterTankState] = useState<UnderbodyWaterTankConfig>(() => {
    if (initialCfg?.underbodyWaterTank) {
      return { ...DEFAULT_UNDERBODY_WATER_TANK_CONFIG, ...initialCfg.underbodyWaterTank };
    }
    return { ...DEFAULT_UNDERBODY_WATER_TANK_CONFIG };
  });
  const underbodyWaterTankRef = useRef<UnderbodyWaterTankConfig>(underbodyWaterTank);
  underbodyWaterTankRef.current = underbodyWaterTank;

  // Toldo Retrátil Overland
  const [awning, setAwningState] = useState<AwningConfig>(() => {
    if (initialCfg?.awning) {
      return initialCfg.awning;
    }
    return {
      enabled: false,
      type: 'rear',
      side: 'passenger',
      lengthMm: 1400,
      extensionMm: 2000,
      isOpen: false,
      fabricColor: '#374151'
    };
  });

  // Banheiro Dobrável Overland (Lado oposto ao toldo, dobra ambos os lados)
  const [showerTent, setShowerTentState] = useState<ShowerTentConfig>(() => {
    if (initialCfg?.showerTent) {
      return initialCfg.showerTent;
    }
    return {
      enabled: false,
      widthMm: 1000,
      extensionMm: 1000,
      isOpen: false,
      openProgress: 0.0,
      fabricColor: '#374151',
      hideCover: false
    };
  });

  // Ar Condicionado Split 12V 12000 BTU (Porta Direita Traseira)
  const [airConditioner, setAirConditionerState] = useState<AirConditionerConfig>(() => {
    if (initialCfg?.airConditioner) {
      return { ...DEFAULT_AIR_CONDITIONER_CONFIG, ...initialCfg.airConditioner };
    }
    return { ...DEFAULT_AIR_CONDITIONER_CONFIG };
  });

  // Starlink Mini (Rack/Teto do Veículo)
  const [starlinkMini, setStarlinkMiniState] = useState<StarlinkMiniConfig>(() => {
    if (initialCfg?.starlinkMini) {
      return { ...DEFAULT_STARLINK_MINI_CONFIG, ...initialCfg.starlinkMini };
    }
    return { ...DEFAULT_STARLINK_MINI_CONFIG };
  });

  // TV / Monitor VESA (ex.: LG 24MS500-B)
  const [tvMonitor, setTvMonitorState] = useState<TvMonitorConfig>(() => {
    if (initialCfg?.tvMonitor) {
      return { ...DEFAULT_TV_MONITOR_CONFIG, ...initialCfg.tvMonitor };
    }
    return { ...DEFAULT_TV_MONITOR_CONFIG };
  });

  // 2 Ventiladores Automotivos 12V/24V com Garra (Ø17cm)
  const [cabinFans, setCabinFansState] = useState<CabinFansConfig>(() => {
    if (initialCfg?.cabinFans) {
      return { ...DEFAULT_CABIN_FANS_CONFIG, ...initialCfg.cabinFans };
    }
    return { ...DEFAULT_CABIN_FANS_CONFIG };
  });

  // Preferências operacionais de Pesos & Cargas (sincronizadas entre painel direito e Pesos & Cargas)
  const [isWaterWeightFull, setIsWaterWeightFullState] = useState<boolean>(() =>
    initialCfg?.isWaterWeightFull !== undefined ? initialCfg.isWaterWeightFull : true
  );
  const [isUnderbodyWaterWeightFull, setIsUnderbodyWaterWeightFullState] = useState<boolean>(() =>
    initialCfg?.isUnderbodyWaterWeightFull !== undefined
      ? initialCfg.isUnderbodyWaterWeightFull
      : (initialCfg?.isWaterWeightFull !== undefined ? initialCfg.isWaterWeightFull : true)
  );
  const [isCargoBoxWeightFull, setIsCargoBoxWeightFullState] = useState<boolean>(() =>
    initialCfg?.isCargoBoxWeightFull !== undefined ? initialCfg.isCargoBoxWeightFull : true
  );
  const [isPortaPottiWeightFull, setIsPortaPottiWeightFullState] = useState<boolean>(() =>
    initialCfg?.isPortaPottiWeightFull !== undefined ? initialCfg.isPortaPottiWeightFull : false
  );
  const [includeOccupantsInWeight, setIncludeOccupantsInWeightState] = useState<boolean>(() =>
    initialCfg?.includeOccupantsInWeight !== undefined ? initialCfg.includeOccupantsInWeight : true
  );

  // Carregador Inteligente DC-DC B2B1230
  const [b2bCharger, setB2BCharger] = useState<B2BChargerConfig>(() => {
    const engineHours = initialCfg?.b2bEngineHours !== undefined ? initialCfg.b2bEngineHours : 1.5;
    return {
      enabled: true,
      isEngineRunning: false,
      engineHoursPerDay: engineHours,
      chargingAmps: 30,
      voltageIn: 14.1,
      voltageOut: 14.4,
      watts: 390,
      bluetoothConnected: true
    };
  });
  const b2bChargerRef = useRef<B2BChargerConfig>(b2bCharger);
  b2bChargerRef.current = b2bCharger;

  // Fonte e Carregador Automotivo Usina Smart Connect
  const [usinaCharger, setUsinaCharger] = useState<UsinaChargerConfig>({
    enabled: true,
    isConnectedAC: false,
    modelRating: 150,
    chargingAmps: 150,
    voltageOut: 14.4,
    watts: 2160,
    acVoltage: 220,
    smartConnectActive: true
  });

  // Animações do Baú
  const tiltAnimRef = useRef<number | null>(null);
  const animateTiltTo = (targetAngle: number) => {
    if (tiltAnimRef.current) cancelAnimationFrame(tiltAnimRef.current);
    const startAngle = cargoBox.tiltAngle;
    const startTime = performance.now();
    const duration = 850;

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const ease = progress < 0.5 ? 4 * progress * progress * progress : 1 - Math.pow(-2 * progress + 2, 3) / 2;
      const current = startAngle + (targetAngle - startAngle) * ease;
      setTiltAngle(current);
      if (progress < 1) {
        tiltAnimRef.current = requestAnimationFrame(step);
      } else {
        tiltAnimRef.current = null;
      }
    };
    tiltAnimRef.current = requestAnimationFrame(step);
  };

  const lidAnimRef = useRef<number | null>(null);
  const animateBoxLidTo = (targetAngle: number) => {
    if (lidAnimRef.current) cancelAnimationFrame(lidAnimRef.current);
    const startAngle = cargoBox.lidAngle;
    const startTime = performance.now();
    const duration = 550;

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const ease = progress < 0.5 ? 2 * progress * progress : 1 - Math.pow(-2 * progress + 2, 2) / 2;
      const current = startAngle + (targetAngle - startAngle) * ease;
      setBoxLidAngle(current);
      if (progress < 1) {
        lidAnimRef.current = requestAnimationFrame(step);
      } else {
        lidAnimRef.current = null;
      }
    };
    lidAnimRef.current = requestAnimationFrame(step);
  };

  const setCargoBox = (updates: Partial<CargoBoxConfig>) => {
    const next = { ...cargoBox, ...updates };
    setCargoBoxState(next);
    if (sceneManager) {
      sceneManager.cancelCurrentAnimation();
      sceneManager.solarSystem.setCargoBox(next);
      updateCalculations();
    }
    saveConfig({ cargoBox: next });
  };

  const setCargoBoxEnabled = (enabled: boolean) => {
    setCargoBox({ enabled });
    flashToast(enabled ? '🧰 Baú de Teto Ativado' : '🚫 Baú de Teto Desativado');
  };

  const setCargoBoxDimensions = (length: number, width: number, height: number) => {
    const maxLiftMm = Math.max(60, Math.floor((height - 100) / 10) * 10);
    const verticalLiftMm = Math.min(maxLiftMm, cargoBox.verticalLiftMm || 0);
    setCargoBox({ length, width, height, verticalLiftMm });
  };

  const setCargoBoxVerticalLift = (liftMm: number) => {
    const maxLiftMm = Math.max(60, Math.floor(((cargoBox.height || 330) - 100) / 10) * 10);
    const clamped = Math.max(0, Math.min(maxLiftMm, Math.round(liftMm)));
    setCargoBox({ verticalLiftMm: clamped });
  };

  const setCargoBoxTelescopic = (isTelescopic: boolean) => {
    const next = {
      ...cargoBox,
      isTelescopic,
      verticalLiftMm: isTelescopic ? (cargoBox.verticalLiftMm || 0) : 0
    };
    setCargoBoxState(next);
    if (sceneManager) {
      sceneManager.cancelCurrentAnimation();
      sceneManager.solarSystem.setCargoBox(next);
      updateCalculations();
    }
    saveConfig({ cargoBox: next });
    flashToast(isTelescopic ? '↕ Torres Telescópicas de Elevação Ativadas' : '🔒 Torres Fixas Ativadas (Mínima Altura)');
  };

  const setCargoBoxHingeSide = (hingeSide: 'driver' | 'passenger') => {
    setCargoBox({ hingeSide, tiltAngle: 0, lidAngle: 0 });
    flashToast(`🔄 Dobradiças no lado do ${hingeSide === 'driver' ? 'Motorista (abre para calçada)' : 'Passageiro'}`);
  };

  const addCargoBoxItem = (item: Omit<CargoBoxItem, 'id'>) => {
    const newItem: CargoBoxItem = {
      ...item,
      id: `citem_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`
    };
    const nextItems = [...(cargoBox.items || []), newItem];
    setCargoBox({ items: nextItems });
    flashToast(`🎒 ${item.name} adicionado ao baú (${item.weightKg} kg)`);
  };

  const updateCargoBoxItem = (id: string, updates: Partial<CargoBoxItem>) => {
    const nextItems = (cargoBox.items || []).map((it) => (it.id === id ? { ...it, ...updates } : it));
    setCargoBox({ items: nextItems });
  };

  const removeCargoBoxItem = (id: string) => {
    const removed = (cargoBox.items || []).find((it) => it.id === id);
    const nextItems = (cargoBox.items || []).filter((it) => it.id !== id);
    setCargoBox({ items: nextItems });
    if (removed) flashToast(`🗑️ ${removed.name} removido do baú`);
  };

  const clearCargoBoxItems = () => {
    setCargoBox({ items: [] });
    flashToast('🗑️ Todos os itens do baú foram removidos');
  };

  const addCabinCargoItem = (item: Omit<CabinCargoItem, 'id'>) => {
    const newItem: CabinCargoItem = {
      ...item,
      id: `cabin_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      zone: item.zone || 'center_aisle',
    };
    const nextItems = [...cabinCargoItemsRef.current, newItem];
    cabinCargoItemsRef.current = nextItems;
    setCabinCargoItemsState(nextItems);
    saveConfig({ cabinCargoItems: nextItems });
    flashToast(`🚐 ${item.name} adicionado ao interior (${item.weightKg} kg)`);
  };

  const updateCabinCargoItem = (id: string, updates: Partial<CabinCargoItem>) => {
    const nextItems = cabinCargoItemsRef.current.map((it) =>
      it.id === id ? { ...it, ...updates } : it
    );
    cabinCargoItemsRef.current = nextItems;
    setCabinCargoItemsState(nextItems);
    saveConfig({ cabinCargoItems: nextItems });
  };

  const removeCabinCargoItem = (id: string) => {
    const removed = cabinCargoItemsRef.current.find((it) => it.id === id);
    const nextItems = cabinCargoItemsRef.current.filter((it) => it.id !== id);
    cabinCargoItemsRef.current = nextItems;
    setCabinCargoItemsState(nextItems);
    saveConfig({ cabinCargoItems: nextItems });
    if (removed) flashToast(`🗑️ ${removed.name} removido do interior`);
  };

  const clearCabinCargoItems = () => {
    cabinCargoItemsRef.current = [];
    setCabinCargoItemsState([]);
    saveConfig({ cabinCargoItems: [] });
    flashToast('🗑️ Todos os itens do interior da Doblò foram removidos');
  };

  const addCargoItemCategory = (cat: Omit<CargoItemCategory, 'id' | 'isDefault'>): boolean => {
    const trimmed = (cat.name || '').trim();
    if (!trimmed) return false;
    if (trimmed.toLowerCase() === 'outros') {
      flashToast('⚠️ Cadastre uma categoria específica em vez de "Outros"');
      return false;
    }
    const exists = cargoItemCategoriesRef.current.some(
      (c) => c.name.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (exists) {
      flashToast(`⚠️ Categoria "${trimmed}" já está cadastrada`);
      return false;
    }
    const newCat: CargoItemCategory = {
      id: `cat_custom_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: trimmed,
      icon: (cat.icon || '🏷️').trim() || '🏷️',
      isDefault: false,
    };
    const next = saveCargoItemCategories([...cargoItemCategoriesRef.current, newCat]);
    cargoItemCategoriesRef.current = next;
    setCargoItemCategoriesState(next);
    flashToast(`🏷️ Categoria "${trimmed}" cadastrada`);
    return true;
  };

  const updateCargoItemCategory = (
    id: string,
    updates: Partial<Omit<CargoItemCategory, 'id' | 'isDefault'>>
  ): boolean => {
    const current = cargoItemCategoriesRef.current.find((c) => c.id === id);
    if (!current || current.isDefault) {
      flashToast('🔒 Categorias padrão do sistema não podem ser alteradas');
      return false;
    }
    const nextName = updates.name !== undefined ? updates.name.trim() : current.name;
    if (!nextName || nextName.toLowerCase() === 'outros') return false;
    const duplicate = cargoItemCategoriesRef.current.some(
      (c) => c.id !== id && c.name.trim().toLowerCase() === nextName.toLowerCase()
    );
    if (duplicate) {
      flashToast(`⚠️ Já existe uma categoria chamada "${nextName}"`);
      return false;
    }
    const updatedList = cargoItemCategoriesRef.current.map((c) =>
      c.id === id
        ? {
            ...c,
            name: nextName,
            icon: updates.icon !== undefined ? updates.icon.trim() || '🏷️' : c.icon,
          }
        : c
    );
    const next = saveCargoItemCategories(updatedList);
    cargoItemCategoriesRef.current = next;
    setCargoItemCategoriesState(next);
    flashToast(`✏️ Categoria atualizada para "${nextName}"`);
    return true;
  };

  const removeCargoItemCategory = (id: string): boolean => {
    const target = cargoItemCategoriesRef.current.find((c) => c.id === id);
    if (!target) return false;
    if (target.isDefault) {
      flashToast('🔒 Categorias padrão do sistema não podem ser excluídas');
      return false;
    }
    const next = saveCargoItemCategories(
      cargoItemCategoriesRef.current.filter((c) => c.id !== id)
    );
    cargoItemCategoriesRef.current = next;
    setCargoItemCategoriesState(next);
    flashToast(`🗑️ Categoria "${target.name}" removida`);
    return true;
  };

  const setTiltAngle = (tiltAngle: number) => {
    const next = { ...cargoBox, tiltAngle };
    setCargoBoxState(next);
    if (sceneManager) {
      sceneManager.solarSystem.setTiltAngle(tiltAngle);
    }
  };

  const setBoxLidAngle = (lidAngle: number) => {
    const next = { ...cargoBox, lidAngle };
    setCargoBoxState(next);
    if (sceneManager) {
      sceneManager.solarSystem.setBoxLidAngle(lidAngle);
    }
  };

  const tiltSolarRack = () => {
    if (expansionProgress > 0.02) {
      retractAndTilt();
      return;
    }
    animateTiltTo(65);
  };

  const closeSolarRack = () => {
    setBoxLidAngle(0);
    animateTiltTo(0);
  };

  const openBoxLid = () => {
    animateBoxLidTo(38);
  };

  const closeBoxLid = () => {
    animateBoxLidTo(0);
  };

  const retractAndTilt = () => {
    if (sceneManager) {
      sceneManager.animateExpansionTo(0.0);
    }
    flashToast('⚡ Recolhendo gavetas com segurança...');
    setTimeout(() => {
      animateTiltTo(65);
    }, 700);
  };

  // Caixa d'Água
  const setWaterTank = (updates: Partial<WaterTankConfig>) => {
    const current = waterTankRef.current;
    const clampedLen = updates.lengthMm !== undefined
      ? Math.max(400, Math.min(2200, Math.round(updates.lengthMm)))
      : current.lengthMm;
    const clampedDia = updates.diameterMm !== undefined
      ? Math.max(80, Math.min(350, Math.round(updates.diameterMm)))
      : current.diameterMm;
    const next: WaterTankConfig = {
      ...current,
      ...updates,
      lengthMm: clampedLen,
      diameterMm: clampedDia
    };
    waterTankRef.current = next;
    setWaterTankState(next);
    if (sceneManager) {
      sceneManager.solarSystem.setWaterTank(next);
    }
    saveConfig({ waterTank: next });
  };

  const setWaterTankEnabled = (enabled: boolean) => {
    const current = waterTankRef.current;
    setWaterTank({ enabled });
    const radiusDm = (current.diameterMm / 2) / 100;
    const litersTotal = +(2 * Math.PI * radiusDm * radiusDm * (current.lengthMm / 100)).toFixed(1);
    flashToast(
      enabled
        ? `💧 2× Canos R=${current.diameterMm / 2}mm (Ø${current.diameterMm}mm) ativados (${current.lengthMm}mm • ${litersTotal} L)`
        : `🚫 Caixa d'água desativada`
    );
  };

  const setWaterTankLength = (lengthMm: number) => {
    const clamped = Math.max(400, Math.min(2200, Math.round(lengthMm)));
    setWaterTank({ lengthMm: clamped });
  };

  const setWaterTankRadius = (radiusMm: number) => {
    const clampedRadius = Math.max(40, Math.min(175, Math.round(radiusMm)));
    setWaterTank({ diameterMm: clampedRadius * 2 });
  };

  const setWaterTankConnectionPosition = (position: 'front' | 'rear') => {
    setWaterTank({ connectionPosition: position });
    flashToast(
      position === 'rear'
        ? "💧 Conexão da caixa d'água posicionada na TRASEIRA (acesso fácil pelo porta-malas)"
        : "💧 Conexão da caixa d'água posicionada na DIANTEIRA (frente do rack)"
    );
  };

  const setWaterTankPipePlacement = (placement: 'inside' | 'outside') => {
    setWaterTank({ pipePlacement: placement });
    flashToast(
      placement === 'outside'
        ? "💧 Canos da caixa d'água POR FORA — estrutura reduzida ao mínimo ao redor do baú"
        : "💧 Canos da caixa d'água POR DENTRO — estrutura expandida para embutir os canos"
    );
  };

  const setWaterTankInletLocation = (location: 'transverse' | 'lateral') => {
    const current = waterTankRef.current;
    setWaterTank({
      inletLocation: location,
      connectionSide: location === 'lateral' && current.connectionSide === 'center' ? 'right' : current.connectionSide,
      teeOffsetMm: 0,
      lateralTeeOffsetMm: 0
    });
    flashToast(
      location === 'lateral'
        ? "💧 Entrada de água (Cano T) alterada para a TUBULAÇÃO LATERAL"
        : "💧 Entrada de água (Cano T) alterada para a TUBULAÇÃO TRANSVERSAL"
    );
  };

  const setWaterTankInletPipe = (pipe: 'left' | 'transverse' | 'right') => {
    if (pipe === 'left') {
      setWaterTank({
        inletLocation: 'lateral',
        connectionSide: 'left',
        teeOffsetMm: 0,
        lateralTeeOffsetMm: 0
      });
      flashToast("💧 Entrada de água (Cano T) instalada no CANO DA ESQUERDA (Motorista)");
    } else if (pipe === 'right') {
      setWaterTank({
        inletLocation: 'lateral',
        connectionSide: 'right',
        teeOffsetMm: 0,
        lateralTeeOffsetMm: 0
      });
      flashToast("💧 Entrada de água (Cano T) instalada no CANO DA DIREITA (Passageiro)");
    } else {
      setWaterTank({
        inletLocation: 'transverse',
        connectionSide: 'center',
        teeOffsetMm: 0,
        lateralTeeOffsetMm: 0
      });
      flashToast("💧 Entrada de água (Cano T) instalada no CANO TRANSVERSAL (Frente/Trás)");
    }
  };

  const setWaterTankConnectionSide = (side: 'left' | 'center' | 'right') => {
    setWaterTank({ connectionSide: side, teeOffsetMm: 0 });
    const sideLabels: Record<string, string> = {
      left: 'LADO ESQUERDO (Motorista)',
      center: 'CENTRALIZADO (Centro)',
      right: 'LADO DIREITO (Passageiro / Calçada)'
    };
    flashToast(`💧 Entrada de água (Cano T) posicionada no ${sideLabels[side] || side}`);
  };

  const setWaterTankTeeOffset = (offsetMm: number) => {
    setWaterTank({ teeOffsetMm: offsetMm });
  };

  const setWaterTankLateralTeePosition = (position: 'front' | 'middle' | 'rear') => {
    setWaterTank({ lateralTeePosition: position, lateralTeeOffsetMm: 0 });
    const posLabels: Record<string, string> = {
      front: 'DIANTEIRA (Frente)',
      middle: 'MEIO (Centro da van)',
      rear: 'TRASEIRA (Porta-malas)'
    };
    flashToast(`💧 Cano T na lateral posicionado na ${posLabels[position] || position}`);
  };

  const setWaterTankLateralTeeOffset = (offsetMm: number) => {
    setWaterTank({ lateralTeeOffsetMm: offsetMm });
  };

  const setWaterTankOutletFaucetSide = (side: 'left' | 'right' | 'both' | 'none') => {
    setWaterTank({ outletFaucetSide: side });
    const labels: Record<string, string> = {
      left: 'no CAP ESQUERDO (Motorista)',
      right: 'no CAP DIREITO (Passageiro)',
      both: 'em AMBOS os CAPs (Esquerdo + Direito)',
      none: 'removida dos CAPs'
    };
    flashToast(`🚰 Torneira de saída d'água ${labels[side] || side}`);
  };

  // Caixa d'Água do Step (Sob o Assoalho Traseiro)
  const setUnderbodyWaterTank = (updates: Partial<UnderbodyWaterTankConfig>) => {
    const merged: UnderbodyWaterTankConfig = {
      ...underbodyWaterTankRef.current,
      ...updates,
    };
    const stats = calculateUnderbodyWaterTankStats(merged);
    const next: UnderbodyWaterTankConfig = {
      ...merged,
      widthMm: stats.widthMm,
      lengthMm: stats.lengthMm,
      heightMm: stats.heightMm,
      offsetZMm: stats.offsetZMm,
      capacityLiters: Math.round(stats.usableLiters),
      material: stats.material,
    };
    underbodyWaterTankRef.current = next;
    setUnderbodyWaterTankState(next);
    if (sceneManager?.setUnderbodyWaterTankConfig) {
      sceneManager.setUnderbodyWaterTankConfig(next);
    }
    saveConfig({ underbodyWaterTank: next });
  };

  const setUnderbodyWaterTankEnabled = (enabled: boolean) => {
    setUnderbodyWaterTank({ enabled });
    const stats = calculateUnderbodyWaterTankStats(underbodyWaterTankRef.current);
    flashToast(
      enabled
        ? `💧 Caixa d'água do step ativada (${stats.usableLiters} L · ${stats.widthMm}×${stats.lengthMm}×${stats.heightMm}mm)`
        : `🚫 Caixa d'água do step desativada`
    );
  };

  const focusOnUnderbodyWaterTank = () => {
    if (sceneManager?.focusOnUnderbodyWaterTank) {
      sceneManager.focusOnUnderbodyWaterTank();
    }
  };

  // Toldo
  const setAwning = (updates: Partial<AwningConfig>) => {
    let next: AwningConfig = { ...awning, ...updates };
    if (updates.type === 'batwing_270' && (!updates.lengthMm || next.lengthMm <= 1600)) {
      next.lengthMm = 1750;
      next.extensionMm = updates.extensionMm || 1700;
    } else if (updates.type === 'rear' && (!updates.lengthMm || next.lengthMm >= 1800)) {
      next.lengthMm = 1400;
      next.extensionMm = updates.extensionMm || 2000;
    }
    if (updates.openProgress !== undefined) {
      next.openProgress = Math.max(0.0, Math.min(1.0, updates.openProgress));
      next.isOpen = next.openProgress > 0.01;
    } else if (updates.isOpen !== undefined && updates.openProgress === undefined) {
      next.openProgress = updates.isOpen ? 1.0 : 0.0;
    }
    setAwningState(next);
    if (sceneManager) {
      sceneManager.solarSystem.setAwningConfig(next);
      updateCalculations();
      if (sceneManager.viewMode === 'bars_lineup') {
        sceneManager.buildBarsLineup();
      }
    }
    if (updates.enabled !== undefined) {
      flashToast(updates.enabled ? '⛺ Toldo Retrátil Overland Ativado' : '🚫 Toldo Overland Desativado');
    }
    saveConfig({ awning: next });
  };

  const toggleAwningOpen = () => {
    const nextOpen = !awning.isOpen;
    const next: AwningConfig = {
      ...awning,
      isOpen: nextOpen,
      openProgress: nextOpen ? 1.0 : 0.0
    };
    setAwningState(next);
    if (sceneManager) {
      sceneManager.solarSystem.setAwningConfig(next);
      updateCalculations();
    }
    flashToast(next.isOpen ? '⛺ Toldo Overland Aberto / Desdobrado!' : '⛺ Toldo Recolhido no Estojo');
    saveConfig({ awning: next });
  };

  // Banheiro Dobrável Overland (Lado oposto ao toldo)
  const setShowerTent = (updates: Partial<ShowerTentConfig>) => {
    const next: ShowerTentConfig = { ...showerTent, ...updates };
    if (updates.openProgress !== undefined) {
      next.isOpen = updates.openProgress > 0.01;
    } else if (updates.isOpen !== undefined) {
      next.openProgress = updates.isOpen ? 1.0 : 0.0;
    }
    setShowerTentState(next);
    if (sceneManager) {
      sceneManager.solarSystem.setShowerTentConfig(next);
      updateCalculations();
    }
    if (updates.enabled !== undefined) {
      flashToast(updates.enabled ? '🚿 Banheiro Dobrável Ativado (Lado Oposto)' : '🚫 Banheiro Dobrável Desativado');
    }
    saveConfig({ showerTent: next });
  };

  const toggleShowerTentOpen = () => {
    const nextOpen = !showerTent.isOpen;
    const next: ShowerTentConfig = {
      ...showerTent,
      isOpen: nextOpen,
      openProgress: nextOpen ? 1.0 : 0.0
    };
    setShowerTentState(next);
    if (sceneManager) {
      sceneManager.solarSystem.setShowerTentConfig(next);
      updateCalculations();
    }
    flashToast(next.isOpen ? '🚿 Banheiro Dobrável Aberto (Braços 90°)' : '🚿 Banheiro Dobrável Guardado na Bolsa');
    saveConfig({ showerTent: next });
  };

  // Ar Condicionado Split 12V 12000 BTU (Porta Direita Traseira)
  const setAirConditioner = (updates: Partial<AirConditionerConfig>) => {
    const next: AirConditionerConfig = { ...airConditioner, ...updates };
    setAirConditionerState(next);
    if (sceneManager?.setAirConditionerConfig) {
      sceneManager.setAirConditionerConfig(next);
    }
    if (updates.enabled !== undefined) {
      flashToast(
        updates.enabled
          ? '❄️ Ar Condicionado 12V 12000 BTU instalado na porta direita traseira'
          : '🚫 Ar Condicionado 12V desativado'
      );
    }
    saveConfig({ airConditioner: next });
  };

  const toggleAirConditionerRunning = () => {
    const nextRunning = !airConditioner.isRunning;
    const next: AirConditionerConfig = { ...airConditioner, isRunning: nextRunning };
    setAirConditionerState(next);
    if (sceneManager?.setAirConditionerConfig) {
      sceneManager.setAirConditionerConfig(next);
    }
    flashToast(
      nextRunning
        ? `❄️ Ar Condicionado LIGADO (${next.targetTempC}°C · ${next.powerWatts}W · ${next.currentMinA}–${next.currentMaxA}A / 12V)`
        : '⏸️ Ar Condicionado em Standby'
    );
    saveConfig({ airConditioner: next });
  };

  // Starlink Mini (Rack / Teto do Veículo)
  const setStarlinkMini = (updates: Partial<StarlinkMiniConfig>) => {
    const next: StarlinkMiniConfig = { ...starlinkMini, ...updates };
    setStarlinkMiniState(next);
    if (sceneManager?.solarSystem?.setStarlinkMiniConfig) {
      sceneManager.solarSystem.setStarlinkMiniConfig(next);
      updateCalculations();
    }
    if (updates.enabled !== undefined) {
      flashToast(
        updates.enabled
          ? '📡 Starlink Mini adicionada no rack, Elétrica e Consumo'
          : '🚫 Starlink Mini removida do rack'
      );
    }
    saveConfig({ starlinkMini: next });
  };

  // TV / Monitor VESA (ex.: LG 24MS500-B)
  const setTvMonitor = (updates: Partial<TvMonitorConfig>) => {
    const next: TvMonitorConfig = { ...tvMonitor, ...updates };
    setTvMonitorState(next);
    if (sceneManager?.setTvMonitorConfig) {
      sceneManager.setTvMonitorConfig(next);
      updateCalculations();
    }
    if (updates.enabled !== undefined) {
      flashToast(
        updates.enabled
          ? '🖥️ TV / Monitor adicionada em 3D, Elétrica e Consumo'
          : '🚫 TV / Monitor removida'
      );
    }
    saveConfig({ tvMonitor: next });
  };

  // 2 Ventiladores Automotivos 12V/24V com Garra
  const setCabinFans = (updates: Partial<CabinFansConfig>) => {
    const next: CabinFansConfig = { ...cabinFans, ...updates };
    setCabinFansState(next);
    if (sceneManager?.setCabinFansConfig) {
      sceneManager.setCabinFansConfig(next);
      updateCalculations();
    }
    if (updates.enabled !== undefined) {
      flashToast(
        updates.enabled
          ? '🌀 2 Ventiladores 12V adicionados em 3D, Elétrica e Consumo'
          : '🚫 Ventiladores 12V removidos'
      );
    }
    saveConfig({ cabinFans: next });
  };

  const setIsWaterWeightFull = (full: boolean) => {
    setIsWaterWeightFullState(full);
    saveConfig({ isWaterWeightFull: full });
  };

  const setIsUnderbodyWaterWeightFull = (full: boolean) => {
    setIsUnderbodyWaterWeightFullState(full);
    saveConfig({ isUnderbodyWaterWeightFull: full });
  };

  const setIsCargoBoxWeightFull = (full: boolean) => {
    setIsCargoBoxWeightFullState(full);
    saveConfig({ isCargoBoxWeightFull: full });
  };

  const setIsPortaPottiWeightFull = (full: boolean) => {
    setIsPortaPottiWeightFullState(full);
    saveConfig({ isPortaPottiWeightFull: full });
  };

  const setIncludeOccupantsInWeight = (include: boolean) => {
    setIncludeOccupantsInWeightState(include);
    saveConfig({ includeOccupantsInWeight: include });
  };
  const setB2BEnabled = (enabled: boolean) => {
    setB2BCharger(prev => ({ ...prev, enabled }));
    flashToast(enabled ? '🔋 Carregador B2B1230 ativado!' : '⏸️ Carregador B2B1230 desativado');
  };

  const toggleB2BEngine = () => {
    setB2BCharger(prev => {
      const isRunning = !prev.isEngineRunning;
      if (isRunning) {
        flashToast('🚗 Alternador Doblò LIGADO! Injetando 30A (390W) na LiFePO4');
        if (sceneManager) {
          sceneManager.audio.startEngineSound();
          sceneManager.vehicle?.setWheelsSpinning(true);
        }
      } else {
        flashToast('🅿️ Motor Doblò DESLIGADO (modo estacionado / apenas solar)');
        if (sceneManager) {
          sceneManager.audio.stopEngineSound();
          sceneManager.vehicle?.setWheelsSpinning(false);
        }
      }
      const updated = { ...prev, isEngineRunning: isRunning };
      b2bChargerRef.current = updated;
      return updated;
    });
  };

  const setB2BEngineHours = (hours: number) => {
    const clamped = Math.max(0, Math.min(24, Math.round(hours * 10) / 10));
    setB2BCharger(prev => {
      const next = { ...prev, engineHoursPerDay: clamped };
      b2bChargerRef.current = next;
      return next;
    });
    b2bChargerRef.current = { ...b2bChargerRef.current, engineHoursPerDay: clamped };
    updateCalculations();
    saveConfig({ b2bEngineHours: clamped });
    if (clamped === 0) {
      flashToast('🅿️ Van estacionada (0h motor ligado): apenas geração solar considerada');
    } else {
      flashToast(`🚗 Motor Doblò configurado: ${clamped}h/dia (+${Math.round(clamped * 30)} Ah/dia)`);
    }
  };

  // Usina
  const toggleUsinaAC = () => {
    setUsinaCharger(prev => {
      const isConnected = !prev.isConnectedAC;
      if (isConnected) {
        flashToast(`🔌 Shore Power CONECTADO! Usina ${prev.modelRating}A injetando até ${prev.chargingAmps}A (${Math.round(prev.chargingAmps * prev.voltageOut)}W) na bateria`);
      } else {
        flashToast('🔌 Shore Power DESCONECTADO (Modo Off-Grid)');
      }
      return { ...prev, isConnectedAC: isConnected };
    });
  };

  const setUsinaModel = (modelRating: UsinaModelRating) => {
    setUsinaCharger(prev => ({
      ...prev,
      modelRating,
      chargingAmps: modelRating,
      watts: Math.round(modelRating * prev.voltageOut)
    }));
    flashToast(`⚡ Usina alterada para modelo ${modelRating}A (${Math.round(modelRating * 14.4)}W máx)`);
  };

  const setUsinaAmps = (chargingAmps: number) => {
    setUsinaCharger(prev => ({
      ...prev,
      chargingAmps,
      watts: Math.round(chargingAmps * prev.voltageOut)
    }));
  };

  const setUsinaVoltage = (voltageOut: number) => {
    setUsinaCharger(prev => ({
      ...prev,
      voltageOut,
      watts: Math.round(prev.chargingAmps * voltageOut)
    }));
  };

  return {
    cargoBox,
    setCargoBoxState,
    setCargoBox,
    setCargoBoxEnabled,
    setCargoBoxDimensions,
    setCargoBoxVerticalLift,
    setCargoBoxTelescopic,
    setCargoBoxHingeSide,
    addCargoBoxItem,
    updateCargoBoxItem,
    removeCargoBoxItem,
    clearCargoBoxItems,
    cabinCargoItems,
    setCabinCargoItemsState,
    addCabinCargoItem,
    updateCabinCargoItem,
    removeCabinCargoItem,
    clearCabinCargoItems,
    cargoItemCategories,
    addCargoItemCategory,
    updateCargoItemCategory,
    removeCargoItemCategory,
    setTiltAngle,
    setBoxLidAngle,
    tiltSolarRack,
    closeSolarRack,
    openBoxLid,
    closeBoxLid,
    retractAndTilt,
    waterTank,
    setWaterTankState,
    setWaterTank,
    setWaterTankEnabled,
    setWaterTankLength,
    setWaterTankRadius,
    setWaterTankConnectionPosition,
    setWaterTankPipePlacement,
    setWaterTankInletLocation,
    setWaterTankInletPipe,
    setWaterTankConnectionSide,
    setWaterTankTeeOffset,
    setWaterTankLateralTeePosition,
    setWaterTankLateralTeeOffset,
    setWaterTankOutletFaucetSide,
    underbodyWaterTank,
    setUnderbodyWaterTankState,
    setUnderbodyWaterTank,
    setUnderbodyWaterTankEnabled,
    focusOnUnderbodyWaterTank,
    awning,
    setAwningState,
    setAwning,
    toggleAwningOpen,
    showerTent,
    setShowerTentState,
    setShowerTent,
    toggleShowerTentOpen,
    airConditioner,
    setAirConditionerState,
    setAirConditioner,
    toggleAirConditionerRunning,
    starlinkMini,
    setStarlinkMiniState,
    setStarlinkMini,
    tvMonitor,
    setTvMonitorState,
    setTvMonitor,
    cabinFans,
    setCabinFansState,
    setCabinFans,
    isWaterWeightFull,
    setIsWaterWeightFullState,
    setIsWaterWeightFull,
    isUnderbodyWaterWeightFull,
    setIsUnderbodyWaterWeightFullState,
    setIsUnderbodyWaterWeightFull,
    isCargoBoxWeightFull,
    setIsCargoBoxWeightFullState,
    setIsCargoBoxWeightFull,
    isPortaPottiWeightFull,
    setIsPortaPottiWeightFullState,
    setIsPortaPottiWeightFull,
    includeOccupantsInWeight,
    setIncludeOccupantsInWeightState,
    setIncludeOccupantsInWeight,
    b2bCharger,
    setB2BCharger,
    setB2BEnabled,
    toggleB2BEngine,
    setB2BEngineHours,
    usinaCharger,
    setUsinaCharger,
    toggleUsinaAC,
    setUsinaModel,
    setUsinaAmps,
    setUsinaVoltage
  };
}
