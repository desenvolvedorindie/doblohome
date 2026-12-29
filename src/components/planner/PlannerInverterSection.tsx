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

interface PlannerInverterSectionProps {
  selectedBox: InternalBoxItem;
  boxWMm: number;
  boxLMm: number;
}

export const PlannerInverterSection: React.FC<PlannerInverterSectionProps> = ({
  selectedBox,
  boxWMm,
  boxLMm
}) => {
  const {
    internalBoxes,
    setInternalBoxes,
    inverterPresets,
    activeInverterPresetId,
    activeInverterPreset,
    selectInverterPreset,
    openModal,
    setViewMode,
    flashToast
  } = useSolar();

  const meta = ELECTRONIC_COMPONENTS_CATALOG.inverter;
  const currentBoxElectronics = selectedBox.electronics || [];
  const invInThisBox = currentBoxElectronics.find((e) => e.id === 'inverter');
  const isInverterActive = Boolean(invInThisBox);
  const otherBoxWithInverter = internalBoxes.find(
    (b) => b.id !== selectedBox.id && b.electronics?.some((e) => e.id === 'inverter')
  );

  const selectedPreset =
    inverterPresets.find((p) => p.id === (invInThisBox?.presetId || activeInverterPresetId)) ||
    activeInverterPreset;

  const boxHMm = selectedBox.heightMm;
  const face: ElectronicMountFace = invInThisBox?.mountFace || 'bottom';
  const rawW = selectedPreset?.dimensionsMm.width || meta.dimensionsMm.width;
  const rawH = selectedPreset?.dimensionsMm.height || meta.dimensionsMm.height;
  const rawD = selectedPreset?.dimensionsMm.depth || meta.dimensionsMm.depth;
  const rotDeg = invInThisBox?.rotationDeg || 0;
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

  const updateInverter = (updates: Partial<InstalledElectronicItem>) => {
    setInternalBoxes((boxes: InternalBoxItem[]): InternalBoxItem[] =>
      boxes.map((b) => {
        if (b.id !== selectedBox.id) return b;
        const nextElectronics = (b.electronics || []).map((e) => {
          if (e.id !== 'inverter') return e;
          const updated: InstalledElectronicItem = { ...e, ...updates };
          saveElectronicMemory('inverter', updated);
          return updated;
        });
        return { ...b, electronics: nextElectronics };
      })
    );
  };

  const handleToggleInverter = () => {
    const willEnable = !isInverterActive;
    setInternalBoxes((boxes: InternalBoxItem[]): InternalBoxItem[] =>
      boxes.map((b): InternalBoxItem => {
        if (b.id === selectedBox.id) {
          let nextElectronics: InstalledElectronicItem[] = [...(b.electronics || [])];
          if (willEnable) {
            const mem = getElectronicMemory('inverter');
            const defaultItem: InstalledElectronicItem = {
              id: 'inverter',
              mountFace: mem?.mountFace || 'bottom',
              position: mem?.position || 'front_left',
              rotationDeg: mem?.rotationDeg || 0,
              customOffsetXmm: mem?.customOffsetXmm ?? 0,
              customOffsetYmm: mem?.customOffsetYmm ?? 0,
              customOffsetZmm: mem?.customOffsetZmm ?? 0,
              presetId: mem?.presetId || selectedPreset.id
            };
            saveElectronicMemory('inverter', defaultItem);
            nextElectronics.push(defaultItem);
          } else {
            const existing = nextElectronics.find((e) => e.id === 'inverter');
            if (existing) saveElectronicMemory('inverter', existing);
            nextElectronics = nextElectronics.filter((e) => e.id !== 'inverter');
          }
          return { ...b, electronics: nextElectronics };
        }
        if (willEnable && b.electronics?.some((e) => e.id === 'inverter')) {
          return { ...b, electronics: b.electronics.filter((e) => e.id !== 'inverter') };
        }
        return b;
      })
    );
    flashToast(
      willEnable
        ? `⚡ ${selectedPreset.name} instalado no módulo!`
        : 'Inversor removido do módulo.'
    );
  };

  return (
    <div
      style={{
        padding: '12px',
        background: isInverterActive
          ? 'linear-gradient(135deg, rgba(34, 197, 94, 0.14), rgba(15, 23, 42, 0.7))'
          : 'rgba(30, 41, 59, 0.45)',
        border: isInverterActive ? '1px solid rgba(74, 222, 128, 0.5)' : '1px solid rgba(148, 163, 184, 0.2)',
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
          marginBottom: isInverterActive ? '10px' : '0',
          flexWrap: 'wrap'
        }}
      >
        <div style={{ flex: 1, minWidth: '210px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '3px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '12px', fontWeight: 800, color: isInverterActive ? '#16a34a' : 'var(--text-main)' }}>
              ⚡ Inversor ({selectedPreset.continuousWatts}W · {selectedPreset.acVoltage}V)
            </span>
            <span
              style={{
                fontSize: '8.5px',
                fontWeight: 800,
                color: isInverterActive ? '#16a34a' : 'var(--text-muted)',
                background: isInverterActive ? 'rgba(34, 197, 94, 0.22)' : 'rgba(148, 163, 184, 0.15)',
                padding: '1px 6px',
                borderRadius: '4px'
              }}
            >
              {isInverterActive ? '✓ INSTALADO' : otherBoxWithInverter ? `EM: ${otherBoxWithInverter.name}` : 'NÃO INSTALADO'}
            </span>
          </div>
          <div style={{ fontSize: '9.5px', color: 'var(--text-muted)', lineHeight: 1.35 }}>
            <strong>{selectedPreset.model}</strong> · {selectedPreset.continuousWatts}W (Pico {selectedPreset.peakWatts}W) · Máx {selectedPreset.maxInputAmps}A DC · {rawD}×{rawW}×{rawH} mm · {selectedPreset.weightKg} kg
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggleInverter}
          className="btn-compact"
          style={{
            fontSize: '11px',
            fontWeight: 700,
            padding: '6px 12px',
            whiteSpace: 'nowrap',
            background: isInverterActive
              ? 'linear-gradient(135deg, #16a34a, #15803d)'
              : 'rgba(51, 65, 85, 0.8)',
            borderColor: isInverterActive ? '#4ade80' : 'rgba(148, 163, 184, 0.4)',
            color: '#ffffff'
          }}
        >
          {isInverterActive ? '✓ Instalado' : '+ Instalar Inversor'}
        </button>
      </div>

      {isInverterActive && invInThisBox && (
        <div
          style={{
            paddingTop: '10px',
            borderTop: '1px solid rgba(74, 222, 128, 0.25)',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
          }}
        >
          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '6px', alignItems: 'end' }}>
            <div>
              <label style={{ fontSize: '9.5px', color: '#94a3b8', display: 'block', marginBottom: '3px' }}>
                Modelo / Preset do Inversor:
              </label>
              <select
                value={selectedPreset.id}
                onChange={(e) => {
                  selectInverterPreset(e.target.value);
                  updateInverter({ presetId: e.target.value });
                }}
                style={{
                  width: '100%',
                  background: 'rgba(15, 23, 42, 0.9)',
                  border: '1px solid rgba(74, 222, 128, 0.45)',
                  color: '#fff',
                  padding: '4px 6px',
                  borderRadius: '5px',
                  fontSize: '10.5px',
                  fontWeight: 700
                }}
              >
                {inverterPresets.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.continuousWatts}W · {p.acVoltage}V)
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              className="btn-compact"
              onClick={() => openModal('inverter-presets')}
              style={{ fontSize: '10px', padding: '5px 8px', whiteSpace: 'nowrap' }}
              title="Cadastrar novo inversor ou editar modelos existentes"
            >
              ⚡ Cadastrar / Trocar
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
                onChange={(e) => updateInverter({ mountFace: e.target.value as ElectronicMountFace })}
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
                value={invInThisBox.position || 'front_left'}
                onChange={(e) => updateInverter({ position: e.target.value as ElectronicGridPosition })}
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
                  onClick={() => updateInverter({ rotationDeg: deg })}
                  style={{ fontSize: '9.5px', padding: '3px 9px' }}
                >
                  {deg}°
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            className="btn-compact"
            onClick={() => setViewMode('electrical_planar')}
            style={{ fontSize: '9.8px', padding: '5px 8px', fontWeight: 700 }}
          >
            ⚡ Abrir Elétrica 2D
          </button>
        </div>
      )}
    </div>
  );
};
