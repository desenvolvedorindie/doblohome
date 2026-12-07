import { useState } from 'react';
import { SolarPanelPreset, CargoBoxPreset, FridgePreset, PortaPottiPreset, StovePreset, SinkPreset, BatteryPreset, MpptPreset, B2bPreset, WaterPumpPreset, InverterPreset } from '../../types';
import {
  DEFAULT_PANEL_PRESET_ID,
  loadPanelPresets,
  savePanelPresets,
  loadActivePresetId,
  saveActivePresetId,
  resetPanelPresets
} from '../../data/solarPanelPresets';
import {
  loadCargoBoxPresets,
  saveCargoBoxPresets,
  loadActiveCargoPresetId,
  saveActiveCargoPresetId
} from '../../data/cargoBoxPresets';
import {
  loadFridgePresets,
  saveFridgePresets,
  loadActiveFridgePresetId,
  saveActiveFridgePresetId,
  resetFridgePresets
} from '../../data/fridgePresets';
import {
  loadPortaPottiPresets,
  savePortaPottiPresets,
  loadActivePortaPottiPresetId,
  saveActivePortaPottiPresetId,
  resetPortaPottiPresets
} from '../../data/portaPottiPresets';
import {
  loadStovePresets,
  saveStovePresets,
  loadActiveStovePresetId,
  saveActiveStovePresetId,
  resetStovePresets
} from '../../data/stovePresets';
import {
  loadSinkPresets,
  saveSinkPresets,
  loadActiveSinkPresetId,
  saveActiveSinkPresetId,
  resetSinkPresets
} from '../../data/sinkPresets';
import {
  loadBatteryPresets,
  saveBatteryPresets,
  loadActiveBatteryPresetId,
  saveActiveBatteryPresetId,
  resetBatteryPresets
} from '../../data/batteryPresets';
import {
  loadMpptPresets,
  saveMpptPresets,
  loadActiveMpptPresetId,
  saveActiveMpptPresetId,
  resetMpptPresets
} from '../../data/mpptPresets';
import {
  loadB2bPresets,
  saveB2bPresets,
  loadActiveB2bPresetId,
  saveActiveB2bPresetId,
  resetB2bPresets
} from '../../data/b2bPresets';
import {
  loadWaterPumpPresets,
  saveWaterPumpPresets,
  loadActiveWaterPumpPresetId,
  saveActiveWaterPumpPresetId,
  resetWaterPumpPresets
} from '../../data/waterPumpPresets';
import {
  loadInverterPresets,
  saveInverterPresets,
  loadActiveInverterPresetId,
  saveActiveInverterPresetId,
  resetInverterPresets
} from '../../data/inverterPresets';

export function usePresetsManager(
  flashToast: (msg: string) => void,
  sceneManager: any,
  setCargoBox: (updates: any) => void,
  cargoBox: any,
  updateCalculations: () => void,
  setB2BCharger?: (updater: (prev: any) => any) => void,
  saveConfig?: (overrides?: Partial<import('../../types').SavedConfig>) => void
) {
  // Presets de Placas Solares
  const [panelPresets, setPanelPresetsState] = useState<SolarPanelPreset[]>(() => loadPanelPresets());
  const [activePanelPresetId, setActivePanelPresetIdState] = useState<string>(() => loadActivePresetId());
  const activePanelPreset =
    panelPresets.find(p => p.id === activePanelPresetId) ||
    panelPresets.find(p => p.id === DEFAULT_PANEL_PRESET_ID) ||
    panelPresets[0];

  // Presets de Baús de Teto
  const [cargoBoxPresets, setCargoBoxPresetsState] = useState<CargoBoxPreset[]>(() => loadCargoBoxPresets());
  const [activeCargoPresetId, setActiveCargoPresetIdState] = useState<string>(() => loadActiveCargoPresetId());
  const activeCargoBoxPreset = cargoBoxPresets.find(p => p.id === activeCargoPresetId) || cargoBoxPresets[0];

  // Presets de Geladeiras 12V / 24V Portáteis
  const [fridgePresets, setFridgePresetsState] = useState<FridgePreset[]>(() => loadFridgePresets());
  const [activeFridgePresetId, setActiveFridgePresetIdState] = useState<string>(() => loadActiveFridgePresetId());
  const activeFridgePreset = fridgePresets.find(p => p.id === activeFridgePresetId) || fridgePresets[0];

  // Presets de Porta Potti (Vaso Sanitário Químico)
  const [portaPottiPresets, setPortaPottiPresetsState] = useState<PortaPottiPreset[]>(() => loadPortaPottiPresets());
  const [activePortaPottiPresetId, setActivePortaPottiPresetIdState] = useState<string>(() => loadActivePortaPottiPresetId());
  const activePortaPottiPreset = portaPottiPresets.find(p => p.id === activePortaPottiPresetId) || portaPottiPresets[0];

  // Presets de Fogareiros Portáteis (NTK Duo Ceramik, etc.)
  const [stovePresets, setStovePresetsState] = useState<StovePreset[]>(() => loadStovePresets());
  const [activeStovePresetId, setActiveStovePresetIdState] = useState<string>(() => loadActiveStovePresetId());
  const activeStovePreset = stovePresets.find(p => p.id === activeStovePresetId) || stovePresets[0];

  // Presets de Cubas / Pias de Bancada (Redonda, Retangular, etc.)
  const [sinkPresets, setSinkPresetsState] = useState<SinkPreset[]>(() => loadSinkPresets());
  const [activeSinkPresetId, setActiveSinkPresetIdState] = useState<string>(() => loadActiveSinkPresetId());
  const activeSinkPreset = sinkPresets.find(p => p.id === activeSinkPresetId) || sinkPresets[0];

  // Presets de Bateria LiFePO4
  const [batteryPresets, setBatteryPresetsState] = useState<BatteryPreset[]>(() => loadBatteryPresets());
  const [activeBatteryPresetId, setActiveBatteryPresetIdState] = useState<string>(() => loadActiveBatteryPresetId());
  const activeBatteryPreset = batteryPresets.find(p => p.id === activeBatteryPresetId) || batteryPresets[0];

  // Presets de Controlador MPPT
  const [mpptPresets, setMpptPresetsState] = useState<MpptPreset[]>(() => loadMpptPresets());
  const [activeMpptPresetId, setActiveMpptPresetIdState] = useState<string>(() => loadActiveMpptPresetId());
  const activeMpptPreset = mpptPresets.find(p => p.id === activeMpptPresetId) || mpptPresets[0];

  // Presets de Carregador DC-DC B2B
  const [b2bPresets, setB2bPresetsState] = useState<B2bPreset[]>(() => loadB2bPresets());
  const [activeB2bPresetId, setActiveB2bPresetIdState] = useState<string>(() => loadActiveB2bPresetId());
  const activeB2bPreset = b2bPresets.find(p => p.id === activeB2bPresetId) || b2bPresets[0];

  // Presets de Bomba de Pressurização (Seaflo / 12V)
  const [waterPumpPresets, setWaterPumpPresetsState] = useState<WaterPumpPreset[]>(() => loadWaterPumpPresets());
  const [activeWaterPumpPresetId, setActiveWaterPumpPresetIdState] = useState<string>(() => loadActiveWaterPumpPresetId());
  const activeWaterPumpPreset = waterPumpPresets.find(p => p.id === activeWaterPumpPresetId) || waterPumpPresets[0];

  // Presets de Inversor de Tensão (12V -> 220V/127V)
  const [inverterPresets, setInverterPresetsState] = useState<InverterPreset[]>(() => loadInverterPresets());
  const [activeInverterPresetId, setActiveInverterPresetIdState] = useState<string>(() => loadActiveInverterPresetId());
  const activeInverterPreset = inverterPresets.find(p => p.id === activeInverterPresetId) || inverterPresets[0];

  const selectPanelPreset = (id: string) => {
    const found = panelPresets.find(p => p.id === id);
    if (!found) return;
    setActivePanelPresetIdState(id);
    saveActivePresetId(id);
    saveConfig?.({ panelPresetId: id });
    if (sceneManager) {
      sceneManager.cancelCurrentAnimation();
      sceneManager.solarSystem.setPanelSpecs({
        width: found.width,
        length: found.length,
        thickness: found.thickness,
        weightKg: found.weightKg,
        powerWatts: found.powerWatts,
        voc: found.voc,
        vmp: found.vmp,
        isc: found.isc,
        imp: found.imp,
        name: found.name,
        cellCount: found.cellCount,
        cols: found.cols,
        rows: found.rows,
        hasAluminumFrame: found.hasAluminumFrame,
        frameProfileMm: found.frameProfileMm,
        frameWidthMm: found.frameWidthMm,
        frameColor: found.frameColor
      });
      sceneManager.audio.playLockClick();
      updateCalculations();
    }
    flashToast(`☀️ Placa selecionada: ${found.name} (${found.powerWatts}W)`);
  };

  const addPanelPreset = (presetData: Omit<SolarPanelPreset, 'id' | 'isDefault'>) => {
    const newPreset: SolarPanelPreset = {
      ...presetData,
      id: `panel_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      isDefault: false
    };
    const next = [...panelPresets, newPreset];
    setPanelPresetsState(next);
    savePanelPresets(next);
    selectPanelPreset(newPreset.id);
    flashToast(`✅ Novo preset de placa cadastrado: ${newPreset.name}`);
  };

  const updatePanelPreset = (id: string, updates: Partial<SolarPanelPreset>) => {
    const next = panelPresets.map(p => (p.id === id ? { ...p, ...updates } : p));
    setPanelPresetsState(next);
    savePanelPresets(next);
    if (activePanelPresetId === id) {
      const updated = next.find(p => p.id === id);
      if (updated && sceneManager) {
        sceneManager.solarSystem.setPanelSpecs({
          width: updated.width,
          length: updated.length,
          thickness: updated.thickness,
          weightKg: updated.weightKg,
          powerWatts: updated.powerWatts,
          voc: updated.voc,
          vmp: updated.vmp,
          isc: updated.isc,
          imp: updated.imp,
          name: updated.name,
          cellCount: updated.cellCount,
          cols: updated.cols,
          rows: updated.rows,
          hasAluminumFrame: updated.hasAluminumFrame,
          frameProfileMm: updated.frameProfileMm,
          frameWidthMm: updated.frameWidthMm,
          frameColor: updated.frameColor
        });
        updateCalculations();
      }
    }
    flashToast('✏️ Preset de placa atualizado!');
  };

  const removePanelPreset = (id: string) => {
    const target = panelPresets.find(p => p.id === id);
    if (!target || target.isDefault) return;
    const next = panelPresets.filter(p => p.id !== id);
    setPanelPresetsState(next);
    savePanelPresets(next);
    if (activePanelPresetId === id && next.length > 0) {
      selectPanelPreset(next[0].id);
    }
    flashToast('🗑️ Preset de placa removido');
  };

  const resetPanelPresetsList = () => {
    const defaults = resetPanelPresets();
    setPanelPresetsState(defaults);
    selectPanelPreset(defaults[0].id);
    flashToast('🔄 Presets de placas solares restaurados para os padrões!');
  };

  const selectCargoBoxPreset = (id: string) => {
    const found = cargoBoxPresets.find(p => p.id === id);
    if (!found) return;
    setActiveCargoPresetIdState(id);
    saveActiveCargoPresetId(id);
    saveConfig?.({ cargoBoxPresetId: id });
    setCargoBox({
      enabled: true,
      length: found.length,
      width: found.width,
      height: found.height,
      hingeSide: found.hingeSide || cargoBox.hingeSide
    });
    flashToast(`🧰 Baú selecionado: ${found.name} (${found.length}×${found.width}×${found.height}mm)`);
  };

  const addCargoBoxPreset = (presetData: Omit<CargoBoxPreset, 'id' | 'isDefault'>) => {
    const newPreset: CargoBoxPreset = {
      ...presetData,
      id: `cargo_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      isDefault: false
    };
    const next = [...cargoBoxPresets, newPreset];
    setCargoBoxPresetsState(next);
    saveCargoBoxPresets(next);
    selectCargoBoxPreset(newPreset.id);
    flashToast(`✅ Novo baú cadastrado: ${newPreset.name}`);
  };

  const updateCargoBoxPreset = (id: string, updates: Partial<CargoBoxPreset>) => {
    const next = cargoBoxPresets.map(p => (p.id === id ? { ...p, ...updates } : p));
    setCargoBoxPresetsState(next);
    saveCargoBoxPresets(next);
    if (activeCargoPresetId === id) {
      const updated = next.find(p => p.id === id);
      if (updated) {
        setCargoBox({
          length: updated.length,
          width: updated.width,
          height: updated.height,
          hingeSide: updated.hingeSide || cargoBox.hingeSide
        });
      }
    }
    flashToast('✏️ Preset de baú atualizado!');
  };

  const removeCargoBoxPreset = (id: string) => {
    const target = cargoBoxPresets.find(p => p.id === id);
    if (!target || target.isDefault) return;
    const next = cargoBoxPresets.filter(p => p.id !== id);
    setCargoBoxPresetsState(next);
    saveCargoBoxPresets(next);
    if (activeCargoPresetId === id && next.length > 0) {
      selectCargoBoxPreset(next[0].id);
    }
    flashToast('🗑️ Preset de baú removido');
  };

  const selectFridgePreset = (id: string) => {
    const found = fridgePresets.find(p => p.id === id);
    if (!found) return;
    setActiveFridgePresetIdState(id);
    saveActiveFridgePresetId(id);
    saveConfig?.({ fridgePresetId: id });

    // Sincroniza automaticamente com a carga de geladeira no simulador de energia
    if (sceneManager && sceneManager.solarSim) {
      const appliances = sceneManager.solarSim.APPLIANCES;
      const fridgeApp = appliances.find((a: any) =>
        a.id === 'app_1' ||
        a.name.toLowerCase().includes('geladeira') ||
        a.name.toLowerCase().includes('resfri') ||
        a.name.toLowerCase().includes('refrigerador')
      );

      const targetWatts = found.ratedWatts || found.powerEcoWatts || 48;
      const targetHours = found.dailyHours || 9.6;
      const targetName = `${found.name} (12V Compressor)`;

      if (fridgeApp) {
        sceneManager.solarSim.updateAppliance(fridgeApp.id, {
          name: targetName,
          watts: targetWatts,
          hours: targetHours,
          enabled: true
        });
      } else {
        sceneManager.solarSim.addAppliance(targetName, targetWatts, targetHours, 1);
      }
      updateCalculations();
    }

    flashToast(`❄️ Geladeira selecionada: ${found.name} (${found.volumeLiters}L · ${found.powerEcoWatts}W ECO / ${found.powerMaxWatts}W MAX)`);
  };

  const addFridgePreset = (presetData: Omit<FridgePreset, 'id' | 'isDefault'>) => {
    const newPreset: FridgePreset = {
      ...presetData,
      id: `fridge_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      isDefault: false
    };
    const next = [...fridgePresets, newPreset];
    setFridgePresetsState(next);
    saveFridgePresets(next);
    selectFridgePreset(newPreset.id);
    flashToast(`✅ Nova geladeira cadastrada: ${newPreset.name}`);
  };

  const updateFridgePreset = (id: string, updates: Partial<FridgePreset>) => {
    const next = fridgePresets.map(p => (p.id === id ? { ...p, ...updates } : p));
    setFridgePresetsState(next);
    saveFridgePresets(next);
    if (activeFridgePresetId === id) {
      const updated = next.find(p => p.id === id);
      if (updated && sceneManager?.solarSim) {
        const appliances = sceneManager.solarSim.APPLIANCES;
        const fridgeApp = appliances.find((a: any) =>
          a.id === 'app_1' ||
          a.name.toLowerCase().includes('geladeira') ||
          a.name.toLowerCase().includes('resfri')
        );
        if (fridgeApp) {
          sceneManager.solarSim.updateAppliance(fridgeApp.id, {
            name: `${updated.name} (12V Compressor)`,
            watts: updated.ratedWatts || updated.powerEcoWatts || 48,
            hours: updated.dailyHours || 9.6
          });
          updateCalculations();
        }
      }
    }
    flashToast('✏️ Preset de geladeira atualizado!');
  };

  const removeFridgePreset = (id: string) => {
    const target = fridgePresets.find(p => p.id === id);
    if (!target || target.isDefault) {
      flashToast('⚠️ Não é permitido excluir o modelo padrão de fábrica.');
      return;
    }
    const next = fridgePresets.filter(p => p.id !== id);
    setFridgePresetsState(next);
    saveFridgePresets(next);
    if (activeFridgePresetId === id && next.length > 0) {
      selectFridgePreset(next[0].id);
    }
    flashToast('🗑️ Preset de geladeira removido');
  };

  const resetFridgePresetsToDefault = () => {
    const defaults = resetFridgePresets();
    setFridgePresetsState(defaults);
    selectFridgePreset(defaults[0].id);
    flashToast('🔄 Presets de geladeira restaurados para os padrões originais');
  };

  const selectPortaPottiPreset = (id: string) => {
    const found = portaPottiPresets.find(p => p.id === id);
    if (!found) return;
    setActivePortaPottiPresetIdState(id);
    saveActivePortaPottiPresetId(id);
    saveConfig?.({ portaPottiPresetId: id });
    flashToast(`🚽 Porta Potti selecionado: ${found.name}`);
  };

  const addPortaPottiPreset = (presetData: Omit<PortaPottiPreset, 'id' | 'isDefault'>) => {
    const newId = `custom-portapotti-${Date.now()}`;
    const newPreset: PortaPottiPreset = {
      ...presetData,
      id: newId,
      isDefault: false
    };
    const next = [...portaPottiPresets, newPreset];
    setPortaPottiPresetsState(next);
    savePortaPottiPresets(next);
    selectPortaPottiPreset(newId);
    flashToast(`✨ Novo preset de Porta Potti criado: ${newPreset.name}`);
  };

  const updatePortaPottiPreset = (id: string, updates: Partial<PortaPottiPreset>) => {
    const next = portaPottiPresets.map(p => {
      if (p.id === id) {
        return { ...p, ...updates };
      }
      return p;
    });
    setPortaPottiPresetsState(next);
    savePortaPottiPresets(next);
    flashToast('✏️ Preset de Porta Potti atualizado!');
  };

  const removePortaPottiPreset = (id: string) => {
    const target = portaPottiPresets.find(p => p.id === id);
    if (!target || target.isDefault) {
      flashToast('⚠️ Não é permitido excluir o modelo padrão de fábrica.');
      return;
    }
    const next = portaPottiPresets.filter(p => p.id !== id);
    setPortaPottiPresetsState(next);
    savePortaPottiPresets(next);
    if (activePortaPottiPresetId === id && next.length > 0) {
      selectPortaPottiPreset(next[0].id);
    }
    flashToast('🗑️ Preset de Porta Potti removido');
  };

  const resetPortaPottiPresetsToDefault = () => {
    const defaults = resetPortaPottiPresets();
    setPortaPottiPresetsState(defaults);
    selectPortaPottiPreset(defaults[0].id);
    flashToast('🔄 Presets de Porta Potti restaurados para os padrões originais');
  };

  const selectStovePreset = (id: string) => {
    const found = stovePresets.find(p => p.id === id);
    if (!found) return;
    setActiveStovePresetIdState(id);
    saveActiveStovePresetId(id);
    saveConfig?.({ stovePresetId: id });
    flashToast(`🔥 Fogareiro selecionado: ${found.name}`);
  };

  const addStovePreset = (presetData: Omit<StovePreset, 'id' | 'isDefault'>) => {
    const newId = `custom-stove-${Date.now()}`;
    const newPreset: StovePreset = {
      ...presetData,
      id: newId,
      isDefault: false
    };
    const next = [...stovePresets, newPreset];
    setStovePresetsState(next);
    saveStovePresets(next);
    selectStovePreset(newId);
    flashToast(`✨ Novo preset de fogareiro criado: ${newPreset.name}`);
  };

  const updateStovePreset = (id: string, updates: Partial<StovePreset>) => {
    const next = stovePresets.map(p => (p.id === id ? { ...p, ...updates } : p));
    setStovePresetsState(next);
    saveStovePresets(next);
    flashToast('✏️ Preset de fogareiro atualizado!');
  };

  const removeStovePreset = (id: string) => {
    const target = stovePresets.find(p => p.id === id);
    if (!target || target.isDefault) {
      flashToast('⚠️ Não é permitido excluir o modelo padrão de fábrica.');
      return;
    }
    const next = stovePresets.filter(p => p.id !== id);
    setStovePresetsState(next);
    saveStovePresets(next);
    if (activeStovePresetId === id && next.length > 0) {
      selectStovePreset(next[0].id);
    }
    flashToast('🗑️ Preset de fogareiro removido');
  };

  const resetStovePresetsToDefault = () => {
    const defaults = resetStovePresets();
    setStovePresetsState(defaults);
    selectStovePreset(defaults[0].id);
    flashToast('🔄 Presets de fogareiro restaurados para os padrões originais');
  };

  // ─── Cubas / Pias de Bancada CRUD ──────────────────────────────────────────

  const selectSinkPreset = (id: string) => {
    const found = sinkPresets.find(p => p.id === id);
    if (!found) return;
    setActiveSinkPresetIdState(id);
    saveActiveSinkPresetId(id);
    flashToast(`🚰 Cuba selecionada: ${found.name}`);
  };

  const addSinkPreset = (presetData: Omit<SinkPreset, 'id' | 'isDefault'>) => {
    const newId = `custom-sink-${Date.now()}`;
    const newPreset: SinkPreset = {
      ...presetData,
      id: newId,
      isDefault: false
    };
    const next = [...sinkPresets, newPreset];
    setSinkPresetsState(next);
    saveSinkPresets(next);
    selectSinkPreset(newId);
    flashToast(`✨ Novo modelo de cuba criado: ${newPreset.name}`);
  };

  const updateSinkPreset = (id: string, updates: Partial<SinkPreset>) => {
    const next = sinkPresets.map(p => (p.id === id ? { ...p, ...updates } : p));
    setSinkPresetsState(next);
    saveSinkPresets(next);
    flashToast('✏️ Modelo de cuba atualizado!');
  };

  const removeSinkPreset = (id: string) => {
    const target = sinkPresets.find(p => p.id === id);
    if (!target || target.isDefault) {
      flashToast('⚠️ Não é permitido excluir o modelo padrão de fábrica.');
      return;
    }
    const next = sinkPresets.filter(p => p.id !== id);
    setSinkPresetsState(next);
    saveSinkPresets(next);
    if (activeSinkPresetId === id && next.length > 0) {
      selectSinkPreset(next[0].id);
    }
    flashToast('🗑️ Modelo de cuba removido');
  };

  const resetSinkPresetsToDefault = () => {
    const defaults = resetSinkPresets();
    setSinkPresetsState(defaults);
    selectSinkPreset(defaults[0].id);
    flashToast('🔄 Modelos de cuba restaurados para os padrões originais');
  };

  // ─── Bateria LiFePO4 CRUD ───────────────────────────────────────────────────

  const selectBatteryPreset = (id: string) => {
    const found = batteryPresets.find(p => p.id === id);
    if (!found) return;
    setActiveBatteryPresetIdState(id);
    saveActiveBatteryPresetId(id);
    saveConfig?.({ batteryPresetId: id });
    if (sceneManager?.solarSim) {
      sceneManager.solarSim.setBatterySpecs(found.capacityAh, found.voltageNominal);
      updateCalculations();
    }
    flashToast(`🔋 Bateria selecionada: ${found.name} (${found.capacityAh}Ah · ${found.voltageNominal}V)`);
  };

  const addBatteryPreset = (presetData: Omit<BatteryPreset, 'id' | 'isDefault'>) => {
    const newPreset: BatteryPreset = {
      ...presetData,
      id: `battery_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      isDefault: false
    };
    const next = [...batteryPresets, newPreset];
    setBatteryPresetsState(next);
    saveBatteryPresets(next);
    selectBatteryPreset(newPreset.id);
    flashToast(`✅ Nova bateria cadastrada: ${newPreset.name}`);
  };

  const updateBatteryPreset = (id: string, updates: Partial<BatteryPreset>) => {
    const next = batteryPresets.map(p => (p.id === id ? { ...p, ...updates } : p));
    setBatteryPresetsState(next);
    saveBatteryPresets(next);
    if (activeBatteryPresetId === id) {
      const updated = next.find(p => p.id === id);
      if (updated && sceneManager?.solarSim) {
        sceneManager.solarSim.setBatterySpecs(updated.capacityAh, updated.voltageNominal);
        updateCalculations();
      }
    }
    flashToast('✏️ Preset de bateria atualizado!');
  };

  const removeBatteryPreset = (id: string) => {
    const target = batteryPresets.find(p => p.id === id);
    if (!target || target.isDefault) {
      flashToast('⚠️ Não é permitido excluir o modelo padrão de fábrica.');
      return;
    }
    const next = batteryPresets.filter(p => p.id !== id);
    setBatteryPresetsState(next);
    saveBatteryPresets(next);
    if (activeBatteryPresetId === id && next.length > 0) {
      selectBatteryPreset(next[0].id);
    }
    flashToast('🗑️ Preset de bateria removido');
  };

  const resetBatteryPresetsToDefault = () => {
    const defaults = resetBatteryPresets();
    setBatteryPresetsState(defaults);
    selectBatteryPreset(defaults[0].id);
    flashToast('🔄 Presets de bateria restaurados para os padrões originais');
  };

  // ─── MPPT CRUD ─────────────────────────────────────────────────────────────

  const selectMpptPreset = (id: string) => {
    const found = mpptPresets.find(p => p.id === id);
    if (!found) return;
    setActiveMpptPresetIdState(id);
    saveActiveMpptPresetId(id);
    saveConfig?.({ mpptPresetId: id });
    updateCalculations();
    flashToast(`⚡ MPPT selecionado: ${found.name} (${found.maxAmps}A · ${found.maxPvVoltage}Vdc FV)`);
  };

  const addMpptPreset = (presetData: Omit<MpptPreset, 'id' | 'isDefault'>) => {
    const newPreset: MpptPreset = {
      ...presetData,
      id: `mppt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      isDefault: false
    };
    const next = [...mpptPresets, newPreset];
    setMpptPresetsState(next);
    saveMpptPresets(next);
    selectMpptPreset(newPreset.id);
    flashToast(`✅ Novo MPPT cadastrado: ${newPreset.name}`);
  };

  const updateMpptPreset = (id: string, updates: Partial<MpptPreset>) => {
    const next = mpptPresets.map(p => (p.id === id ? { ...p, ...updates } : p));
    setMpptPresetsState(next);
    saveMpptPresets(next);
    if (activeMpptPresetId === id) {
      updateCalculations();
    }
    flashToast('✏️ Preset de MPPT atualizado!');
  };

  const removeMpptPreset = (id: string) => {
    const target = mpptPresets.find(p => p.id === id);
    if (!target || target.isDefault) {
      flashToast('⚠️ Não é permitido excluir o modelo padrão de fábrica.');
      return;
    }
    const next = mpptPresets.filter(p => p.id !== id);
    setMpptPresetsState(next);
    saveMpptPresets(next);
    if (activeMpptPresetId === id && next.length > 0) {
      selectMpptPreset(next[0].id);
    }
    flashToast('🗑️ Preset de MPPT removido');
  };

  const resetMpptPresetsToDefault = () => {
    const defaults = resetMpptPresets();
    setMpptPresetsState(defaults);
    selectMpptPreset(defaults[0].id);
    flashToast('🔄 Presets de MPPT restaurados para os padrões originais');
  };

  // ─── B2B CRUD ──────────────────────────────────────────────────────────────

  const selectB2bPreset = (id: string) => {
    const found = b2bPresets.find(p => p.id === id);
    if (!found) return;
    setActiveB2bPresetIdState(id);
    saveActiveB2bPresetId(id);
    saveConfig?.({ b2bPresetId: id });
    if (setB2BCharger) {
      setB2BCharger((prev: any) => ({
        ...prev,
        chargingAmps: found.chargingAmps,
        voltageIn: found.voltageIn,
        voltageOut: found.voltageOut,
        watts: Math.round(found.chargingAmps * found.voltageOut)
      }));
      updateCalculations();
    }
    flashToast(`🔄 B2B selecionado: ${found.name} (${found.chargingAmps}A · ${found.voltageIn}V→${found.voltageOut}V)`);
  };

  const addB2bPreset = (presetData: Omit<B2bPreset, 'id' | 'isDefault'>) => {
    const newPreset: B2bPreset = {
      ...presetData,
      id: `b2b_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      isDefault: false
    };
    const next = [...b2bPresets, newPreset];
    setB2bPresetsState(next);
    saveB2bPresets(next);
    selectB2bPreset(newPreset.id);
    flashToast(`✅ Novo B2B cadastrado: ${newPreset.name}`);
  };

  const updateB2bPreset = (id: string, updates: Partial<B2bPreset>) => {
    const next = b2bPresets.map(p => (p.id === id ? { ...p, ...updates } : p));
    setB2bPresetsState(next);
    saveB2bPresets(next);
    if (activeB2bPresetId === id) {
      const updated = next.find(p => p.id === id);
      if (updated && setB2BCharger) {
        setB2BCharger((prev: any) => ({
          ...prev,
          chargingAmps: updated.chargingAmps,
          voltageIn: updated.voltageIn,
          voltageOut: updated.voltageOut,
          watts: Math.round(updated.chargingAmps * updated.voltageOut)
        }));
        updateCalculations();
      }
    }
    flashToast('✏️ Preset de B2B atualizado!');
  };

  const removeB2bPreset = (id: string) => {
    const target = b2bPresets.find(p => p.id === id);
    if (!target || target.isDefault) {
      flashToast('⚠️ Não é permitido excluir o modelo padrão de fábrica.');
      return;
    }
    const next = b2bPresets.filter(p => p.id !== id);
    setB2bPresetsState(next);
    saveB2bPresets(next);
    if (activeB2bPresetId === id && next.length > 0) {
      selectB2bPreset(next[0].id);
    }
    flashToast('🗑️ Preset de B2B removido');
  };

  const resetB2bPresetsToDefault = () => {
    const defaults = resetB2bPresets();
    setB2bPresetsState(defaults);
    selectB2bPreset(defaults[0].id);
    flashToast('🔄 Presets de B2B restaurados para os padrões originais');
  };

  // --- BOMBA DE PRESSURIZAÇÃO (SEAFLO / 12V) ---
  const selectWaterPumpPreset = (id: string) => {
    const found = waterPumpPresets.find(p => p.id === id);
    if (!found) return;
    setActiveWaterPumpPresetIdState(id);
    saveActiveWaterPumpPresetId(id);
    saveConfig?.({ waterPumpPresetId: id });
    if (sceneManager) {
      sceneManager.internalBoxesBuilder?.buildFromData?.();
    }
    flashToast(`⚙️ Bomba selecionada: ${found.name} (${found.flowLpm} L/min · ${found.nominalAmps}A)`);
  };

  const addWaterPumpPreset = (presetData: Omit<WaterPumpPreset, 'id' | 'isDefault'>) => {
    const newPreset: WaterPumpPreset = {
      ...presetData,
      id: 'pump_' + Date.now(),
      isDefault: false
    };
    const next = [...waterPumpPresets, newPreset];
    setWaterPumpPresetsState(next);
    saveWaterPumpPresets(next);
    selectWaterPumpPreset(newPreset.id);
    flashToast(`✅ Nova bomba cadastrada: ${newPreset.name}`);
  };

  const updateWaterPumpPreset = (id: string, updates: Partial<WaterPumpPreset>) => {
    const next = waterPumpPresets.map(p => (p.id === id ? { ...p, ...updates } : p));
    setWaterPumpPresetsState(next);
    saveWaterPumpPresets(next);
    if (activeWaterPumpPresetId === id && sceneManager) {
      sceneManager.internalBoxesBuilder?.buildFromData?.();
    }
    flashToast('✏️ Bomba atualizada!');
  };

  const removeWaterPumpPreset = (id: string) => {
    const target = waterPumpPresets.find(p => p.id === id);
    if (!target || target.isDefault) {
      flashToast('⚠️ Não é permitido excluir os modelos padrão de fábrica.');
      return;
    }
    const next = waterPumpPresets.filter(p => p.id !== id);
    setWaterPumpPresetsState(next);
    saveWaterPumpPresets(next);
    if (activeWaterPumpPresetId === id && next.length > 0) {
      selectWaterPumpPreset(next[0].id);
    }
    flashToast('🗑️ Bomba removida da lista');
  };

  const resetWaterPumpPresetsToDefault = () => {
    const defaults = resetWaterPumpPresets();
    setWaterPumpPresetsState(defaults);
    selectWaterPumpPreset(defaults[0].id);
    flashToast('🔄 Presets de bombas restaurados para os padrões originais');
  };

  // --- INVERSOR DE TENSÃO (DC -> AC) ---
  const selectInverterPreset = (id: string) => {
    const found = inverterPresets.find(p => p.id === id);
    if (!found) return;
    setActiveInverterPresetIdState(id);
    saveActiveInverterPresetId(id);
    saveConfig?.({ inverterPresetId: id });
    if (sceneManager) {
      sceneManager.internalBoxesBuilder?.buildFromData?.();
    }
    flashToast(`⚡ Inversor selecionado: ${found.name} (${found.continuousWatts}W · ${found.acVoltage}V)`);
  };

  const addInverterPreset = (presetData: Omit<InverterPreset, 'id' | 'isDefault'>) => {
    const newPreset: InverterPreset = {
      ...presetData,
      id: 'inv_' + Date.now(),
      isDefault: false
    };
    const next = [...inverterPresets, newPreset];
    setInverterPresetsState(next);
    saveInverterPresets(next);
    selectInverterPreset(newPreset.id);
    flashToast(`✅ Novo inversor cadastrado: ${newPreset.name}`);
  };

  const updateInverterPreset = (id: string, updates: Partial<InverterPreset>) => {
    const next = inverterPresets.map(p => (p.id === id ? { ...p, ...updates } : p));
    setInverterPresetsState(next);
    saveInverterPresets(next);
    if (activeInverterPresetId === id && sceneManager) {
      sceneManager.internalBoxesBuilder?.buildFromData?.();
    }
    flashToast('✏️ Inversor atualizado!');
  };

  const removeInverterPreset = (id: string) => {
    const target = inverterPresets.find(p => p.id === id);
    if (!target || target.isDefault) {
      flashToast('⚠️ Não é permitido excluir os modelos padrão de fábrica.');
      return;
    }
    const next = inverterPresets.filter(p => p.id !== id);
    setInverterPresetsState(next);
    saveInverterPresets(next);
    if (activeInverterPresetId === id && next.length > 0) {
      selectInverterPreset(next[0].id);
    }
    flashToast('🗑️ Inversor removido da lista');
  };

  const resetInverterPresetsToDefault = () => {
    const defaults = resetInverterPresets();
    setInverterPresetsState(defaults);
    selectInverterPreset(defaults[0].id);
    flashToast('🔄 Presets de inversores restaurados para os padrões originais');
  };

  return {
    panelPresets,
    setPanelPresetsState,
    activePanelPresetId,
    setActivePanelPresetIdState,
    activePanelPreset,
    selectPanelPreset,
    addPanelPreset,
    updatePanelPreset,
    removePanelPreset,
    resetPanelPresets: resetPanelPresetsList,
    cargoBoxPresets,
    setCargoBoxPresetsState,
    activeCargoPresetId,
    setActiveCargoPresetIdState,
    activeCargoBoxPreset,
    selectCargoBoxPreset,
    addCargoBoxPreset,
    updateCargoBoxPreset,
    removeCargoBoxPreset,
    fridgePresets,
    setFridgePresetsState,
    activeFridgePresetId,
    setActiveFridgePresetIdState,
    activeFridgePreset,
    selectFridgePreset,
    addFridgePreset,
    updateFridgePreset,
    removeFridgePreset,
    resetFridgePresetsToDefault,
    portaPottiPresets,
    setPortaPottiPresetsState,
    activePortaPottiPresetId,
    setActivePortaPottiPresetIdState,
    activePortaPottiPreset,
    selectPortaPottiPreset,
    addPortaPottiPreset,
    updatePortaPottiPreset,
    removePortaPottiPreset,
    resetPortaPottiPresetsToDefault,
    stovePresets,
    setStovePresetsState,
    activeStovePresetId,
    setActiveStovePresetIdState,
    activeStovePreset,
    selectStovePreset,
    addStovePreset,
    updateStovePreset,
    removeStovePreset,
    resetStovePresetsToDefault,
    sinkPresets,
    setSinkPresetsState,
    activeSinkPresetId,
    setActiveSinkPresetIdState,
    activeSinkPreset,
    selectSinkPreset,
    addSinkPreset,
    updateSinkPreset,
    removeSinkPreset,
    resetSinkPresetsToDefault,
    batteryPresets,
    setBatteryPresetsState,
    activeBatteryPresetId,
    setActiveBatteryPresetIdState,
    activeBatteryPreset,
    selectBatteryPreset,
    addBatteryPreset,
    updateBatteryPreset,
    removeBatteryPreset,
    resetBatteryPresetsToDefault,
    mpptPresets,
    setMpptPresetsState,
    activeMpptPresetId,
    setActiveMpptPresetIdState,
    activeMpptPreset,
    selectMpptPreset,
    addMpptPreset,
    updateMpptPreset,
    removeMpptPreset,
    resetMpptPresetsToDefault,
    b2bPresets,
    setB2bPresetsState,
    activeB2bPresetId,
    setActiveB2bPresetIdState,
    activeB2bPreset,
    selectB2bPreset,
    addB2bPreset,
    updateB2bPreset,
    removeB2bPreset,
    resetB2bPresetsToDefault,
    waterPumpPresets,
    setWaterPumpPresetsState,
    activeWaterPumpPresetId,
    setActiveWaterPumpPresetIdState,
    activeWaterPumpPreset,
    selectWaterPumpPreset,
    addWaterPumpPreset,
    updateWaterPumpPreset,
    removeWaterPumpPreset,
    resetWaterPumpPresetsToDefault,
    inverterPresets,
    setInverterPresetsState,
    activeInverterPresetId,
    setActiveInverterPresetIdState,
    activeInverterPreset,
    selectInverterPreset,
    addInverterPreset,
    updateInverterPreset,
    removeInverterPreset,
    resetInverterPresetsToDefault
  };
}
