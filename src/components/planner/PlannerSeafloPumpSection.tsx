import React from 'react';
import { useSolar } from '../../context/SolarContext';
import {
  ELECTRONIC_COMPONENTS_CATALOG,
  ElectronicGridPosition,
  ElectronicMountFace,
  InstalledElectronicItem,
  InternalBoxItem
} from '../../types';
import { getElectronicMemory, saveElectronicMemory } from '../../utils/componentPositionMemory';

interface PlannerSeafloPumpSectionProps {
  selectedBox: InternalBoxItem;
  boxWMm: number;
  boxLMm: number;
}

const SEAFLO_APPLIANCE_NAME = 'Bomba Seaflo 3.0 GPM 12V (SFDP1-030-055-42)';

export const PlannerSeafloPumpSection: React.FC<PlannerSeafloPumpSectionProps> = ({
  selectedBox,
  boxWMm,
  boxLMm
}) => {
  const {
    internalBoxes,
    setInternalBoxes,
    waterPumpPresets,
    activeWaterPumpPresetId,
    activeWaterPumpPreset,
    selectWaterPumpPreset,
    openModal,
    appliances,
    addAppliance,
    updateAppliance,
    setViewMode,
    flashToast
  } = useSolar();

  const meta = ELECTRONIC_COMPONENTS_CATALOG.seaflo_pump;
  const currentBoxElectronics = selectedBox.electronics || [];
  const pumpInThisBox = currentBoxElectronics.find((e) => e.id === 'seaflo_pump');
  const isPumpActive = Boolean(pumpInThisBox);
  const otherBoxWithPump = internalBoxes.find(
    (b) => b.id !== selectedBox.id && b.electronics?.some((e) => e.id === 'seaflo_pump')
  );

  const selectedPumpPreset =
    waterPumpPresets.find((p) => p.id === (pumpInThisBox?.presetId || activeWaterPumpPresetId)) ||
    activeWaterPumpPreset;

  const existingPumpLoad = appliances.find(
    (a) =>
      a.name.toLowerCase().includes('seaflo') ||
      a.name.toLowerCase().includes('bomba de pressuriza') ||
      a.name.toLowerCase().includes(selectedPumpPreset.name.toLowerCase())
  );

  const boxHMm = selectedBox.heightMm;
  const face: ElectronicMountFace = pumpInThisBox?.mountFace || 'bottom';
  const rawW = selectedPumpPreset?.dimensionsMm.width || meta.dimensionsMm.width;
  const rawH = selectedPumpPreset?.dimensionsMm.height || meta.dimensionsMm.height;
  const rawD = selectedPumpPreset?.dimensionsMm.depth || meta.dimensionsMm.depth;
  const rotDeg = pumpInThisBox?.rotationDeg || 0;
  const isRotated90 = rotDeg === 90 || rotDeg === 270;

  const reqW = face === 'bottom' ? (isRotated90 ? rawD : rawW) : (isRotated90 ? rawH : rawW);
  const reqH = face === 'bottom' ? rawH : (isRotated90 ? rawW : rawH);
  const reqD = face === 'bottom' ? (isRotated90 ? rawW : rawD) : rawD;

  let availableW = boxWMm;
  let availableH = boxHMm;
  if (face === 'left_wall' || face === 'right_wall') {
    availableW = boxLMm;
    availableH = boxHMm;
  } else if (face === 'bottom') {
    availableW = boxWMm;
    availableH = boxLMm;
  }

  const fitsW = availableW - reqW >= 0;
  const fitsH = availableH - (face === 'bottom' ? reqD : reqH) >= 0;
  const fitsAll = fitsW && fitsH;

  const updatePump = (updates: Partial<InstalledElectronicItem>) => {
    setInternalBoxes((boxes: InternalBoxItem[]): InternalBoxItem[] =>
      boxes.map((b) => {
        if (b.id !== selectedBox.id) return b;
        const nextElectronics = (b.electronics || []).map((e) => {
          if (e.id !== 'seaflo_pump') return e;
          const updated: InstalledElectronicItem = { ...e, ...updates };
          saveElectronicMemory('seaflo_pump', updated);
          return updated;
        });
        return { ...b, electronics: nextElectronics };
      })
    );
  };

  const handleTogglePump = () => {
    const willEnable = !isPumpActive;
    setInternalBoxes((boxes: InternalBoxItem[]): InternalBoxItem[] =>
      boxes.map((b): InternalBoxItem => {
        if (b.id === selectedBox.id) {
          let nextElectronics: InstalledElectronicItem[] = [...(b.electronics || [])];
          if (willEnable) {
            const mem = getElectronicMemory('seaflo_pump');
            const defaultItem: InstalledElectronicItem = {
              id: 'seaflo_pump',
              mountFace: mem?.mountFace || 'bottom',
              position: mem?.position || 'rear_left',
              rotationDeg: mem?.rotationDeg || 0,
              customOffsetXmm: mem?.customOffsetXmm ?? 0,
              customOffsetYmm: mem?.customOffsetYmm ?? 0,
              customOffsetZmm: mem?.customOffsetZmm ?? 0,
              presetId: mem?.presetId || selectedPumpPreset.id
            };
            saveElectronicMemory('seaflo_pump', defaultItem);
            nextElectronics.push(defaultItem);
          } else {
            const existing = nextElectronics.find((e) => e.id === 'seaflo_pump');
            if (existing) saveElectronicMemory('seaflo_pump', existing);
            nextElectronics = nextElectronics.filter((e) => e.id !== 'seaflo_pump');
          }
          return { ...b, electronics: nextElectronics };
        }
        if (willEnable && b.electronics?.some((e) => e.id === 'seaflo_pump')) {
          return { ...b, electronics: b.electronics.filter((e) => e.id !== 'seaflo_pump') };
        }
        return b;
      })
    );
    flashToast(
      willEnable
        ? '⚙️ Bomba Seaflo 3.0 GPM (SFDP1-030-055-42) instalada no módulo!'
        : 'Bomba Seaflo removida do módulo.'
    );
  };

  const handleSyncLoad = () => {
    const loadName = `${selectedPumpPreset.name} (${selectedPumpPreset.model})`;
    if (existingPumpLoad) {
      updateAppliance(existingPumpLoad.id, {
        name: loadName,
        watts: selectedPumpPreset.watts,
        hours: existingPumpLoad.hours || 1.0,
        qty: 1,
        enabled: true
      });
      flashToast(`⚡ Carga atualizada nas Cargas Elétricas (${selectedPumpPreset.watts}W · ${selectedPumpPreset.nominalAmps}A)`);
    } else {
      addAppliance(loadName, selectedPumpPreset.watts, 1.0, 1);
      flashToast(`⚙️ ${selectedPumpPreset.name} adicionada às Cargas Elétricas (${selectedPumpPreset.watts}W · ${selectedPumpPreset.nominalAmps}A)`);
    }
  };

  return (
    <div
      style={{
        padding: '12px',
        background: isPumpActive
          ? 'linear-gradient(135deg, rgba(234, 88, 12, 0.16), rgba(15, 23, 42, 0.7))'
          : 'rgba(30, 41, 59, 0.45)',
        border: isPumpActive ? '1px solid rgba(249, 115, 22, 0.55)' : '1px solid rgba(148, 163, 184, 0.2)',
        borderRadius: '8px',
        transition: 'all 0.2s ease'
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '10px',
          marginBottom: isPumpActive ? '10px' : '0',
          flexWrap: 'wrap'
        }}
      >
        <div style={{ flex: 1, minWidth: '210px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '3px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '12px', fontWeight: 800, color: isPumpActive ? '#fb923c' : '#e2e8f0' }}>
              ⚙️ Bomba Seaflo 3.0 GPM (12V · 55 PSI)
            </span>
            <span
              style={{
                fontSize: '8.5px',
                fontWeight: 800,
                color: isPumpActive ? '#fdba74' : '#94a3b8',
                background: isPumpActive ? 'rgba(234, 88, 12, 0.25)' : 'rgba(148, 163, 184, 0.15)',
                padding: '1px 6px',
                borderRadius: '4px'
              }}
            >
              {isPumpActive ? '✓ INSTALADA' : otherBoxWithPump ? `EM: ${otherBoxWithPump.name}` : 'NÃO INSTALADA'}
            </span>
          </div>
          <div style={{ fontSize: '9.5px', color: '#94a3b8', lineHeight: 1.35 }}>
            Modelo <strong>{selectedPumpPreset.model}</strong> · {selectedPumpPreset.flowLpm} L/min · {selectedPumpPreset.nominalAmps}A nom. ({selectedPumpPreset.maxAmps}A máx) · {rawW}×{rawD}×{rawH} mm · {selectedPumpPreset.weightKg} kg
          </div>
        </div>

        <button
          type="button"
          onClick={handleTogglePump}
          className="btn-compact"
          style={{
            fontSize: '11px',
            fontWeight: 700,
            padding: '6px 12px',
            whiteSpace: 'nowrap',
            background: isPumpActive
              ? 'linear-gradient(135deg, #ea580c, #c2410c)'
              : 'rgba(51, 65, 85, 0.8)',
            borderColor: isPumpActive ? '#fb923c' : 'rgba(148, 163, 184, 0.4)',
            color: '#ffffff'
          }}
        >
          {isPumpActive ? '✓ Instalada' : '+ Instalar Bomba'}
        </button>
      </div>

      {isPumpActive && pumpInThisBox && (
        <div
          style={{
            paddingTop: '10px',
            borderTop: '1px solid rgba(249, 115, 22, 0.25)',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
          }}
        >
          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '6px', alignItems: 'end' }}>
            <div>
              <label style={{ fontSize: '9.5px', color: '#94a3b8', display: 'block', marginBottom: '3px' }}>
                Modelo / Preset da Bomba:
              </label>
              <select
                value={selectedPumpPreset.id}
                onChange={(e) => {
                  selectWaterPumpPreset(e.target.value);
                  updatePump({ presetId: e.target.value });
                }}
                style={{
                  width: '100%',
                  background: 'rgba(15, 23, 42, 0.9)',
                  border: '1px solid rgba(249, 115, 22, 0.45)',
                  color: '#fff',
                  padding: '4px 6px',
                  borderRadius: '5px',
                  fontSize: '10.5px',
                  fontWeight: 700
                }}
              >
                {waterPumpPresets.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.flowLpm} L/m · {p.nominalAmps}A)
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              className="btn-compact"
              onClick={() => openModal('water-pump-presets')}
              style={{ fontSize: '10px', padding: '5px 8px', whiteSpace: 'nowrap' }}
              title="Cadastrar nova bomba ou editar modelos existentes"
            >
              ⚙️ Cadastrar / Trocar
            </button>
          </div>
          <div
            style={{
              fontSize: '9.5px',
              padding: '5px 8px',
              borderRadius: '5px',
              background: fitsAll ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.16)',
              border: `1px solid ${fitsAll ? 'rgba(52, 211, 153, 0.35)' : 'rgba(239, 68, 68, 0.45)'}`,
              color: fitsAll ? '#6ee7b7' : '#fca5a5',
              fontWeight: 700
            }}
          >
            {fitsAll
              ? `✅ Cabe com folga na face selecionada (${reqW}×${face === 'bottom' ? reqD : reqH} mm)`
              : `⚠️ Espaço apertado na face (${availableW}×${availableH} mm vs ${reqW}×${face === 'bottom' ? reqD : reqH} mm)`}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <div>
              <label style={{ fontSize: '9.5px', color: '#94a3b8', display: 'block', marginBottom: '3px' }}>
                Face de Fixação:
              </label>
              <select
                value={face}
                onChange={(e) => updatePump({ mountFace: e.target.value as ElectronicMountFace })}
                style={{
                  width: '100%',
                  background: 'rgba(15, 23, 42, 0.9)',
                  border: '1px solid rgba(148, 163, 184, 0.3)',
                  color: '#fff',
                  padding: '4px 6px',
                  borderRadius: '5px',
                  fontSize: '10.5px'
                }}
              >
                <option value="bottom">⬇️ Assoalho / Base do Módulo</option>
                <option value="rear_wall">🧱 Parede Traseira</option>
                <option value="front_wall">🚪 Parede Frontal</option>
                <option value="left_wall">⬅️ Lateral Esquerda</option>
                <option value="right_wall">➡️ Lateral Direita</option>
              </select>
            </div>

            <div>
              <label style={{ fontSize: '9.5px', color: '#94a3b8', display: 'block', marginBottom: '3px' }}>
                Posição na Face:
              </label>
              <select
                value={pumpInThisBox.position || 'rear_left'}
                onChange={(e) => updatePump({ position: e.target.value as ElectronicGridPosition })}
                style={{
                  width: '100%',
                  background: 'rgba(15, 23, 42, 0.9)',
                  border: '1px solid rgba(148, 163, 184, 0.3)',
                  color: '#fff',
                  padding: '4px 6px',
                  borderRadius: '5px',
                  fontSize: '10.5px'
                }}
              >
                <option value="center">Centro</option>
                <option value="rear_left">Traseira Esquerda</option>
                <option value="rear_center">Traseira Centro</option>
                <option value="rear_right">Traseira Direita</option>
                <option value="front_left">Frente Esquerda</option>
                <option value="front_center">Frente Centro</option>
                <option value="front_right">Frente Direita</option>
                <option value="top_center">Superior Centro</option>
                <option value="bottom_center">Inferior Centro</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '9.5px', color: '#94a3b8' }}>Orientação:</span>
            <div style={{ display: 'flex', gap: '4px' }}>
              {[0, 90].map((deg) => (
                <button
                  key={deg}
                  type="button"
                  className={`btn-compact ${rotDeg === deg ? 'active' : ''}`}
                  onClick={() => updatePump({ rotationDeg: deg })}
                  style={{ fontSize: '9.5px', padding: '3px 9px' }}
                >
                  {deg}°
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
            <button
              type="button"
              className="btn-compact primary"
              onClick={handleSyncLoad}
              style={{ fontSize: '9.8px', padding: '5px 6px', fontWeight: 700 }}
            >
              {existingPumpLoad
                ? `🔄 Atualizar Cargas (${selectedPumpPreset.watts}W · ${selectedPumpPreset.nominalAmps}A)`
                : `➕ Add às Cargas (${selectedPumpPreset.watts}W · ${selectedPumpPreset.nominalAmps}A)`}
            </button>
            <button
              type="button"
              className="btn-compact"
              onClick={() => setViewMode('electrical_planar')}
              style={{ fontSize: '9.8px', padding: '5px 6px', fontWeight: 700 }}
            >
              ⚡ Abrir Elétrica 2D
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
