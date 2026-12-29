import React from 'react';
import { FUSE_BOX_PRESETS, getFuseBoxPreset } from '../../data/fuseBoxPresets';
import { BUSBAR_PRESETS, getBusbarPreset } from '../../data/busbarPresets';
import { getMpptPresetById } from '../../data/mpptPresets';
import { getB2bPresetById } from '../../data/b2bPresets';
import {
  BREAKER_ENCLOSURE_PRESETS,
  ELECTRONIC_COMPONENTS_CATALOG,
  ElectronicComponentId,
  ElectronicMountFace,
  getBreakerDimensionsMm,
  getBreakerEnclosurePreset,
  InstalledElectronicItem,
  InstalledWireRoute,
  InternalBoxItem,
  InverterPreset,
  suggestBreakerEnclosureWays,
} from '../../types';
import { SidebarResizer } from '../layout/SidebarResizer';
import {
  FACE_COLORS,
  FACE_LABELS,
  getItemKey,
  ModuleWiringTheme,
  MULTI_INSTANCE_IDS,
  PaletteEntry,
  WIRE_POLARITY_META,
} from './moduleWiringTypes';

interface ModuleWiringInspectorProps {
  t: ModuleWiringTheme;
  isLight: boolean;
  rightPanelWidth: number;
  setRightPanelWidth: (w: number) => void;
  selectedItem: InstalledElectronicItem | null | undefined;
  selectedMeta: (typeof ELECTRONIC_COMPONENTS_CATALOG)[ElectronicComponentId] | null;
  selectedUV: { u: number; v: number } | null;
  selectedKey: string | null;
  setSelectedKey: (k: string | null) => void;
  selectedBox: InternalBoxItem;
  baseBox: InternalBoxItem | undefined;
  lowerBox: InternalBoxItem | undefined;
  upperVirtualBox: InternalBoxItem | undefined;
  isUpperSelected: boolean;
  inverterPresets: InverterPreset[];
  activeInverterPresetId: string;
  selectInverterPreset: (id: string) => void;
  mpptPresets: ReturnType<typeof getMpptPresetById>[];
  activeMpptPresetId: string;
  selectMpptPreset: (id: string) => void;
  b2bPresets: ReturnType<typeof getB2bPresetById>[];
  activeB2bPresetId: string;
  selectB2bPreset: (id: string) => void;
  autoWireRoutes: InstalledWireRoute[];
  handleRemoveItem: (key: string) => void;
  handleUpdateItem: (key: string, patch: Partial<InstalledElectronicItem>) => void;
  handleReorderAttachedBreaker: (encKey: string, bkKey: string, toIndex: number) => void;
  handleTransferItemPart: (key: string, targetPart: 'lower' | 'upper') => void;
  getItemWiringSummary: (item: InstalledElectronicItem, idxForId: number) => { text: string | null; amps?: number; isAc?: boolean };
  setInternalBoxes: React.Dispatch<React.SetStateAction<InternalBoxItem[]>>;
  electricalPaletteEntries: PaletteEntry[];
  globalUsedByConfig: { counts: Record<string, number>; where: Record<string, string[]> };
  handleAddComponent: (compId: ElectronicComponentId, entry?: PaletteEntry, parentEnclosureKey?: string) => void;
}

export const ModuleWiringInspector: React.FC<ModuleWiringInspectorProps> = ({
  t,
  isLight,
  rightPanelWidth,
  setRightPanelWidth,
  selectedItem,
  selectedMeta,
  selectedUV,
  selectedKey,
  setSelectedKey,
  selectedBox,
  baseBox,
  lowerBox,
  upperVirtualBox,
  isUpperSelected,
  inverterPresets,
  activeInverterPresetId,
  selectInverterPreset,
  mpptPresets,
  activeMpptPresetId,
  selectMpptPreset,
  b2bPresets,
  activeB2bPresetId,
  selectB2bPreset,
  autoWireRoutes,
  handleRemoveItem,
  handleUpdateItem,
  handleReorderAttachedBreaker,
  handleTransferItemPart,
  getItemWiringSummary,
  setInternalBoxes,
  electricalPaletteEntries,
  globalUsedByConfig,
  handleAddComponent,
}) => (
  <div
    style={{
      position: 'relative',
      width: `${rightPanelWidth}px`,
      flexShrink: 0,
      minHeight: 0,
      display: 'flex',
      flexDirection: 'column',
      background: t.panelBg,
    }}
  >
    <SidebarResizer
      side="right"
      width={rightPanelWidth}
      setWidth={setRightPanelWidth}
      minWidth={210}
      maxWidth={520}
    />
    <div
      style={{
        flex: 1,
        minHeight: 0,
        padding: '10px',
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        fontSize: '11px',
      }}
    >
      {selectedItem && selectedMeta && selectedUV ? (
        <div
          style={{
            padding: '9px',
            borderRadius: '8px',
            background: t.cardAltBg,
            border: `1px solid ${t.activeBorder}`,
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ color: t.accent }}>
              {selectedMeta.icon} {selectedItem.label || selectedMeta.shortName}
            </strong>
            <button
              type="button"
              onClick={() => handleRemoveItem(getItemKey(selectedItem))}
              style={{
                background: isLight ? 'rgba(239, 68, 68, 0.1)' : 'rgba(239, 68, 68, 0.18)',
                border: '1px solid rgba(239, 68, 68, 0.45)',
                color: isLight ? '#b91c1c' : '#fca5a5',
                borderRadius: '4px',
                padding: '2px 6px',
                fontSize: '10px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Remover
            </button>
          </div>

          {MULTI_INSTANCE_IDS.has(selectedItem.id) && (
            <label style={{ display: 'flex', flexDirection: 'column', gap: '2px', color: t.textMuted }}>
              <span>Identificação / Rótulo:</span>
              <input
                type="text"
                value={selectedItem.label || ''}
                onChange={(e) => handleUpdateItem(getItemKey(selectedItem), { label: e.target.value })}
                style={{
                  background: t.inputBg,
                  color: t.inputText,
                  border: `1px solid ${t.border}`,
                  borderRadius: '4px',
                  padding: '4px 6px',
                  fontSize: '11px',
                }}
              />
            </label>
          )}

          {selectedItem.id === 'inverter' && (() => {
            const activePreset =
              inverterPresets.find((p) => p.id === (selectedItem.presetId || activeInverterPresetId)) ||
              inverterPresets[0];
            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <span style={{ color: t.textMuted }}>Modelo do Inversor:</span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  {inverterPresets.map((preset) => {
                    const isAct = activePreset?.id === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          handleUpdateItem(getItemKey(selectedItem), { presetId: preset.id });
                          selectInverterPreset(preset.id);
                        }}
                        style={{
                          padding: '5px 7px',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontSize: '9.5px',
                          fontWeight: 700,
                          textAlign: 'left',
                          border: isAct ? `1.5px solid ${t.doneBadge}` : `1px solid ${t.border}`,
                          background: isAct ? t.doneBg : t.cardBg,
                          color: isAct ? t.doneText : t.textSecondary,
                          lineHeight: 1.25,
                        }}
                      >
                        <div>{preset.name}</div>
                        <div style={{ fontSize: '8.5px', opacity: 0.85, fontWeight: 500 }}>
                          {preset.dimensionsMm.depth}×{preset.dimensionsMm.width}×{preset.dimensionsMm.height} mm ·{' '}
                          {preset.continuousWatts}W (pico {preset.peakWatts}W) ·{' '}
                          {preset.weightKg.toFixed(2).replace('.', ',')} kg
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {(selectedItem.id === 'busbar_pos' || selectedItem.id === 'busbar_neg') && (() => {
            const activePreset = getBusbarPreset({
              presetId: selectedItem.presetId,
              termCount: selectedItem.busbarTermCount,
              studSize: selectedItem.busbarStudSize,
            });
            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <span style={{ color: '#94a3b8' }}>Modelo Predefinido:</span>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
                  {BUSBAR_PRESETS.map((preset) => {
                    const isAct = activePreset.id === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          handleUpdateItem(getItemKey(selectedItem), {
                            presetId: preset.id,
                            busbarTermCount: preset.defaultTermCount,
                            busbarStudSize: preset.studSize,
                          })
                        }
                        style={{
                          padding: '5px 4px',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontSize: '9.5px',
                          fontWeight: 700,
                          textAlign: 'center',
                          border: isAct ? `1.5px solid ${t.doneBadge}` : `1px solid ${t.border}`,
                          background: isAct ? t.doneBg : t.cardBg,
                          color: isAct ? t.doneText : t.textSecondary,
                          lineHeight: 1.25,
                        }}
                      >
                        <div>{preset.shortName}</div>
                        <div style={{ fontSize: '8px', opacity: 0.85 }}>
                          {preset.dimensionsMm.width}×{preset.dimensionsMm.height}mm
                        </div>
                      </button>
                    );
                  })}
                </div>
                <div
                  style={{
                    padding: '4px 6px',
                    borderRadius: '4px',
                    background: t.cardAltBg,
                    border: `1px solid ${t.borderSubtle}`,
                    color: t.textMuted,
                    fontSize: '9px',
                    lineHeight: 1.35,
                  }}
                >
                  {activePreset.dimensionsMm.width} × {activePreset.dimensionsMm.height} × {activePreset.dimensionsMm.depth} mm ·{' '}
                  {activePreset.maxAmps}A · Furos {activePreset.mountingHoleSpacingMm} mm ·{' '}
                  {activePreset.weightKg.toFixed(2).replace('.', ',')} kg
                </div>
              </div>
            );
          })()}

          {selectedItem.id === 'mppt' && (() => {
            const activePreset = getMpptPresetById(selectedItem.presetId || activeMpptPresetId);
            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <span style={{ color: t.textMuted }}>Modelo do MPPT:</span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  {mpptPresets.map((preset) => {
                    const isAct = activePreset.id === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          handleUpdateItem(getItemKey(selectedItem), { presetId: preset.id });
                          selectMpptPreset(preset.id);
                        }}
                        style={{
                          padding: '5px 7px',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontSize: '9.5px',
                          fontWeight: 700,
                          textAlign: 'left',
                          border: isAct ? `1.5px solid ${t.doneBadge}` : `1px solid ${t.border}`,
                          background: isAct ? t.doneBg : t.cardBg,
                          color: isAct ? t.doneText : t.textSecondary,
                          lineHeight: 1.25,
                        }}
                      >
                        <div>{preset.name}</div>
                        <div style={{ fontSize: '8.5px', opacity: 0.85, fontWeight: 500 }}>
                          {preset.dimensionsMm.width}×{preset.dimensionsMm.height}×{preset.dimensionsMm.depth} mm ·{' '}
                          {preset.maxPvVoltage}Vdc · {preset.weightKg.toFixed(2).replace('.', ',')} kg
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {selectedItem.id === 'b2b' && (() => {
            const activePreset = getB2bPresetById(selectedItem.presetId || activeB2bPresetId);
            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <span style={{ color: '#94a3b8' }}>Modelo do B2B:</span>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
                  {b2bPresets.map((preset) => {
                    const isAct = activePreset.id === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          handleUpdateItem(getItemKey(selectedItem), { presetId: preset.id });
                          selectB2bPreset(preset.id);
                        }}
                        style={{
                          padding: '5px 7px',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontSize: '9.5px',
                          fontWeight: 700,
                          textAlign: 'left',
                          border: isAct ? `1.5px solid ${t.activeBorder}` : `1px solid ${t.border}`,
                          background: isAct ? t.activeBg : t.cardBg,
                          color: isAct ? t.activeText : t.textSecondary,
                          lineHeight: 1.25,
                        }}
                      >
                        <div>OLYS {preset.chargingAmps}A</div>
                        <div style={{ fontSize: '8.5px', opacity: 0.85, fontWeight: 500 }}>
                          {preset.dimensionsMm.width}×{preset.dimensionsMm.height}×{preset.dimensionsMm.depth} mm ·{' '}
                          {preset.weightKg.toFixed(1).replace('.', ',')} kg
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {selectedItem.id === 'breaker_enclosure' && (() => {
            const activePreset = getBreakerEnclosurePreset(selectedItem.enclosureWays);
            const encKey = getItemKey(selectedItem);
            const isLidOpen = selectedItem.enclosureLidOpen !== false;
            const activeElecs =
              (isUpperSelected ? selectedBox.upperCabinetElectronics : selectedBox.electronics) || [];
            const attachedBreakers = activeElecs.filter(
              (e) => e.id === 'breaker' && e.parentEnclosureKey === encKey
            );
            const existingEncKeys = new Set(
              activeElecs
                .filter((e) => e.id === 'breaker_enclosure')
                .map((e) => getItemKey(e))
            );
            const freeBreakers = activeElecs.filter(
              (e) => e.id === 'breaker' && (!e.parentEnclosureKey || !existingEncKeys.has(e.parentEnclosureKey))
            );
            const allBreakersInModule = activeElecs.filter((e) => e.id === 'breaker');
            const occupiedDinModules = attachedBreakers.reduce((sum, bk) => {
              const bkIdx = allBreakersInModule.findIndex((x) => getItemKey(x) === getItemKey(bk));
              const wiring = getItemWiringSummary(bk, Math.max(0, bkIdx));
              const amps = bk.breakerAmps ?? wiring.amps;
              return sum + getBreakerDimensionsMm(amps, bk.breakerPoles).dinModules;
            }, 0);
            const occupiedWidthMm = Math.round(occupiedDinModules * 18);
            const capacityWidthMm = activePreset.ways * 18;
            const isOverflow = occupiedDinModules > activePreset.ways;
            const autoSuggestedWays = suggestBreakerEnclosureWays(occupiedDinModules);
            const unplacedBreakers = electricalPaletteEntries.filter(
              (pe) => pe.compId === 'breaker' && (globalUsedByConfig.counts[pe.entryKey] || 0) < pe.maxQty
            );
            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <span style={{ color: t.textMuted }}>Tampa / Visor da Caixa:</span>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
                  {[
                    { label: '🔓 Aberta', open: true },
                    { label: '🔒 Fechada', open: false },
                  ].map((opt) => {
                    const isAct = isLidOpen === opt.open;
                    return (
                      <button
                        key={String(opt.open)}
                        type="button"
                        onClick={() => handleUpdateItem(encKey, { enclosureLidOpen: opt.open })}
                        style={{
                          padding: '5px 4px',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontSize: '9.5px',
                          fontWeight: 700,
                          textAlign: 'center',
                          border: isAct ? `1.5px solid ${t.activeBorder}` : `1px solid ${t.border}`,
                          background: isAct ? t.activeBg : t.cardBg,
                          color: isAct ? t.activeText : t.textSecondary,
                        }}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '2px' }}>
                  <span style={{ color: t.textMuted }}>Tamanho do Quadro DIN:</span>
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateItem(encKey, {
                        isManualEnclosureSize: false,
                        enclosureWays: autoSuggestedWays,
                      })
                    }
                    style={{
                      padding: '2px 7px',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontSize: '9px',
                      fontWeight: 700,
                      border: !selectedItem.isManualEnclosureSize
                        ? `1.5px solid ${t.activeBorder}`
                        : `1px solid ${t.border}`,
                      background: !selectedItem.isManualEnclosureSize ? t.activeBg : t.cardBg,
                      color: !selectedItem.isManualEnclosureSize ? t.activeText : t.textSecondary,
                    }}
                  >
                    ⚡ Auto ({autoSuggestedWays} Mód.)
                  </button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
                  {BREAKER_ENCLOSURE_PRESETS.map((preset) => {
                    const isAct = activePreset.ways === preset.ways;
                    return (
                      <button
                        key={preset.ways}
                        type="button"
                        onClick={() =>
                          handleUpdateItem(encKey, {
                            enclosureWays: preset.ways,
                            isManualEnclosureSize: true,
                          })
                        }
                        style={{
                          padding: '5px 4px',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontSize: '9.5px',
                          fontWeight: 700,
                          textAlign: 'center',
                          border: isAct ? `1.5px solid ${t.activeBorder}` : `1px solid ${t.border}`,
                          background: isAct ? t.activeBg : t.cardBg,
                          color: isAct ? t.activeText : t.textSecondary,
                          lineHeight: 1.25,
                        }}
                      >
                        <div>{preset.label}</div>
                        <div style={{ fontSize: '8px', opacity: 0.85 }}>
                          {preset.dimensionsMm.width}×{preset.dimensionsMm.height}mm
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '5px 7px',
                    borderRadius: '4px',
                    background: isOverflow ? 'rgba(239, 68, 68, 0.14)' : t.cardBg,
                    border: isOverflow ? '1px solid rgba(239, 68, 68, 0.55)' : `1px solid ${t.borderSubtle}`,
                    fontSize: '9.5px',
                  }}
                >
                  <span style={{ color: isOverflow ? '#fca5a5' : t.textMuted, fontWeight: 600 }}>
                    Ocupação DIN:
                  </span>
                  <strong style={{ color: isOverflow ? '#f87171' : t.accent }}>
                    {occupiedDinModules} / {activePreset.ways} mód. ({occupiedWidthMm} / {capacityWidthMm} mm)
                  </strong>
                </div>

                {isOverflow && (
                  <div
                    style={{
                      padding: '6px 8px',
                      borderRadius: '5px',
                      background: 'rgba(239, 68, 68, 0.16)',
                      border: '1px solid rgba(239, 68, 68, 0.55)',
                      color: '#fecaca',
                      fontSize: '9.5px',
                      lineHeight: 1.35,
                    }}
                  >
                    ⚠️ <strong>Não cabe nesta caixa!</strong> Os disjuntores ocupam{' '}
                    <strong>{occupiedDinModules} módulos ({occupiedWidthMm}mm)</strong>, acima dos{' '}
                    <strong>{activePreset.ways} módulos ({capacityWidthMm}mm)</strong> disponíveis. Use{' '}
                    <strong>Auto ({autoSuggestedWays} Mód.)</strong> ou divida em mais caixas.
                  </div>
                )}

                <div style={{ fontSize: '10px', fontWeight: 700, color: t.accent, marginTop: '2px' }}>
                  Disjuntores dentro desta caixa ({attachedBreakers.length}):
                </div>
                {attachedBreakers.length === 0 ? (
                  <div style={{ fontSize: '9.5px', color: t.textMuted }}>
                    Nenhum disjuntor associado ainda.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    {attachedBreakers.map((bk, attachedPos) => {
                      const bkKey = getItemKey(bk);
                      const bkIdx = allBreakersInModule.findIndex((x) => getItemKey(x) === bkKey);
                      const wiring = getItemWiringSummary(bk, Math.max(0, bkIdx));
                      const bkDim = getBreakerDimensionsMm(bk.breakerAmps ?? wiring.amps, bk.breakerPoles);
                      const bkTitle = wiring.isAc
                        ? (bk.label || 'Disjuntor AC').replace(/^Disjuntor DC/i, 'Disjuntor AC')
                        : bk.label || 'Disjuntor DC';
                      const connSummary = wiring.text || 'Sem conexões no diagrama 6. Elétrica';
                      return (
                        <div
                          key={bkKey}
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.setData('text/plain', bkKey);
                            e.dataTransfer.effectAllowed = 'move';
                          }}
                          onDragOver={(e) => {
                            e.preventDefault();
                            e.dataTransfer.dropEffect = 'move';
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            const draggedKey = e.dataTransfer.getData('text/plain');
                            if (draggedKey && draggedKey !== bkKey) {
                              handleReorderAttachedBreaker(encKey, draggedKey, attachedPos);
                            }
                          }}
                          title={`${connSummary} (arraste ou use as setas para reordenar no trilho DIN)`}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '5px',
                            padding: '4px 6px',
                            borderRadius: '4px',
                            background: t.cardBg,
                            border: `1px solid ${t.borderSubtle}`,
                            fontSize: '9.5px',
                            cursor: 'grab',
                          }}
                        >
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '1px', flexShrink: 0 }}>
                            <button
                              type="button"
                              disabled={attachedPos === 0}
                              onClick={() => handleReorderAttachedBreaker(encKey, bkKey, attachedPos - 1)}
                              title="Mover para cima / esquerda no trilho DIN"
                              style={{
                                padding: '0 4px',
                                lineHeight: 1.1,
                                fontSize: '8px',
                                borderRadius: '2px',
                                border: `1px solid ${t.border}`,
                                background: t.cardAltBg,
                                color: attachedPos === 0 ? t.textMuted : t.text,
                                cursor: attachedPos === 0 ? 'default' : 'pointer',
                                opacity: attachedPos === 0 ? 0.4 : 1,
                              }}
                            >
                              ▲
                            </button>
                            <button
                              type="button"
                              disabled={attachedPos === attachedBreakers.length - 1}
                              onClick={() => handleReorderAttachedBreaker(encKey, bkKey, attachedPos + 1)}
                              title="Mover para baixo / direita no trilho DIN"
                              style={{
                                padding: '0 4px',
                                lineHeight: 1.1,
                                fontSize: '8px',
                                borderRadius: '2px',
                                border: `1px solid ${t.border}`,
                                background: t.cardAltBg,
                                color: attachedPos === attachedBreakers.length - 1 ? t.textMuted : t.text,
                                cursor: attachedPos === attachedBreakers.length - 1 ? 'default' : 'pointer',
                                opacity: attachedPos === attachedBreakers.length - 1 ? 0.4 : 1,
                              }}
                            >
                              ▼
                            </button>
                          </div>
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div style={{ color: t.text, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              🛡️ {bkTitle}{wiring.amps ? ` (${wiring.amps}A)` : ''} · {bkDim.dinModules} mód. ({bkDim.width}mm)
                            </div>
                            <div style={{ color: t.textMuted, fontSize: '8.5px', whiteSpace: 'normal', lineHeight: 1.25, marginTop: '1px' }}>
                              🔌 {connSummary}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleUpdateItem(bkKey, { parentEnclosureKey: undefined })}
                            style={{
                              padding: '2px 6px',
                              borderRadius: '3px',
                              border: `1px solid ${t.border}`,
                              background: t.cardAltBg,
                              color: t.textMuted,
                              fontSize: '9px',
                              cursor: 'pointer',
                              flexShrink: 0,
                            }}
                          >
                            Soltar
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {freeBreakers.length > 0 && (
                  <>
                    <div style={{ fontSize: '9.5px', fontWeight: 700, color: t.textMuted, marginTop: '2px' }}>
                      Associar disjuntor solto:
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      {freeBreakers.map((bk) => {
                        const bkKey = getItemKey(bk);
                        const bkIdx = allBreakersInModule.findIndex((x) => getItemKey(x) === bkKey);
                        const wiring = getItemWiringSummary(bk, Math.max(0, bkIdx));
                        const bkTitle = wiring.isAc
                          ? (bk.label || 'Disjuntor AC').replace(/^Disjuntor DC/i, 'Disjuntor AC')
                          : bk.label || 'Disjuntor DC';
                        const connSummary = wiring.text || 'Sem conexões no diagrama 6. Elétrica';
                        return (
                          <button
                            key={bkKey}
                            type="button"
                            title={connSummary}
                            onClick={() => handleUpdateItem(bkKey, { parentEnclosureKey: encKey })}
                            style={{
                              textAlign: 'left',
                              padding: '4px 7px',
                              borderRadius: '4px',
                              border: `1px dashed ${t.activeBorder}`,
                              background: t.activeBg,
                              color: t.activeText,
                              fontSize: '9.5px',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '2px',
                            }}
                          >
                            <span>+ {bkTitle}{wiring.amps ? ` (${wiring.amps}A)` : ''}</span>
                            <span style={{ fontSize: '8.5px', fontWeight: 500, opacity: 0.85, whiteSpace: 'normal', lineHeight: 1.25 }}>
                              🔌 {connSummary} · {FACE_LABELS[bk.mountFace || 'rear_wall']}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
                {unplacedBreakers.length > 0 && (
                  <>
                    <div style={{ fontSize: '9.5px', fontWeight: 700, color: t.textMuted, marginTop: '4px' }}>
                      Adicionar e associar da Elétrica 2D:
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      {unplacedBreakers.map((pe) => (
                        <button
                          key={pe.entryKey}
                          type="button"
                          onClick={() => handleAddComponent('breaker', pe, encKey)}
                          style={{
                            textAlign: 'left',
                            padding: '4px 7px',
                            borderRadius: '4px',
                            border: `1px dashed ${t.activeBorder}`,
                            background: t.activeBg,
                            color: t.activeText,
                            fontSize: '9.5px',
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '2px',
                          }}
                        >
                          <span>+ {pe.displayLabel}</span>
                          {pe.subLabel && (
                            <span style={{ fontSize: '8.5px', fontWeight: 500, opacity: 0.85, whiteSpace: 'normal', lineHeight: 1.25 }}>
                              🔌 {pe.subLabel}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  </>
                )}

                {freeBreakers.length === 0 && unplacedBreakers.length === 0 && (
                  <div style={{ fontSize: '9px', color: t.textMuted, lineHeight: 1.35, marginTop: '2px' }}>
                    Todos os disjuntores do diagrama 6. Elétrica já estão instalados em módulos (remova de outro módulo para mover para cá).
                  </div>
                )}
              </div>
            );
          })()}

          {selectedItem.id === 'breaker' && (() => {
            const activeElecs =
              (isUpperSelected ? selectedBox.upperCabinetElectronics : selectedBox.electronics) || [];
            const enclosures = activeElecs.filter((e) => e.id === 'breaker_enclosure');
            return (
              <label style={{ display: 'flex', flexDirection: 'column', gap: '2px', color: t.textMuted }}>
                <span>Caixa de Disjuntor Associada:</span>
                <select
                  value={selectedItem.parentEnclosureKey || ''}
                  onChange={(e) =>
                    handleUpdateItem(getItemKey(selectedItem), {
                      parentEnclosureKey: e.target.value || undefined,
                    })
                  }
                  style={{
                    background: t.inputBg,
                    color: t.inputText,
                    border: `1px solid ${t.border}`,
                    borderRadius: '4px',
                    padding: '4px 6px',
                    fontSize: '11px',
                  }}
                >
                  <option value="">— Solto na parede (sem caixa) —</option>
                  {enclosures.map((enc) => {
                    const ek = getItemKey(enc);
                    return (
                      <option key={ek} value={ek}>
                        🧰 {enc.label || 'Caixa Disjuntor'} ({enc.enclosureWays || 12} Mód.)
                      </option>
                    );
                  })}
                </select>
              </label>
            );
          })()}

          {selectedItem.id === 'fuse_box' && (() => {
            const activePreset = getFuseBoxPreset(selectedItem.presetId || selectedItem.fuseWayCount);
            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <span style={{ color: t.textMuted }}>Modelo Predefinido:</span>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
                  {FUSE_BOX_PRESETS.map((preset) => {
                    const isAct = activePreset.id === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          handleUpdateItem(getItemKey(selectedItem), {
                            presetId: preset.id,
                            fuseWayCount: preset.wayCount,
                          })
                        }
                        style={{
                          padding: '5px 4px',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontSize: '10px',
                          fontWeight: 700,
                          textAlign: 'center',
                          border: isAct ? `1.5px solid ${t.accentWarn}` : `1px solid ${t.border}`,
                          background: isAct
                            ? isLight
                              ? 'rgba(245, 158, 11, 0.14)'
                              : 'rgba(251, 191, 36, 0.22)'
                            : t.cardBg,
                          color: isAct ? t.accentWarn : t.textSecondary,
                          lineHeight: 1.25,
                        }}
                      >
                        <div>{preset.wayCount} Vias</div>
                        <div style={{ fontSize: '8.5px', opacity: 0.85 }}>
                          {preset.dimensionsMm.width}×{preset.dimensionsMm.height}mm
                        </div>
                      </button>
                    );
                  })}
                </div>
                <div
                  style={{
                    padding: '4px 6px',
                    borderRadius: '4px',
                    background: t.cardAltBg,
                    border: `1px solid ${t.borderSubtle}`,
                    color: t.textMuted,
                    fontSize: '9px',
                    lineHeight: 1.35,
                  }}
                >
                  {activePreset.dimensionsMm.width} × {activePreset.dimensionsMm.height} × {activePreset.dimensionsMm.depth} mm ·{' '}
                  {activePreset.mountingHolesMm.count} furos M4 ({activePreset.mountingHolesMm.dx}×{activePreset.mountingHolesMm.dy}) ·{' '}
                  {activePreset.weightKg.toFixed(2).replace('.', ',')} kg
                </div>
              </div>
            );
          })()}

          {upperVirtualBox && selectedItem.id !== 'battery' && selectedItem.id !== 'fridge' && selectedItem.id !== 'water_jug' && selectedItem.id !== 'sink' && selectedItem.id !== 'stove' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <span style={{ color: t.textMuted }}>Local / Parte do Módulo:</span>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
                {[
                  { part: 'lower' as const, label: '📦 Parte Inferior' },
                  { part: 'upper' as const, label: '🗄️ Armário Aéreo' },
                ].map((opt) => {
                  const curPart = isUpperSelected ? 'upper' : 'lower';
                  const isAct = curPart === opt.part;
                  return (
                    <button
                      key={opt.part}
                      type="button"
                      onClick={() => handleTransferItemPart(getItemKey(selectedItem), opt.part)}
                      style={{
                        padding: '5px 4px',
                        borderRadius: '4px',
                        cursor: isAct ? 'default' : 'pointer',
                        fontSize: '9.5px',
                        fontWeight: 700,
                        textAlign: 'center',
                        border: isAct ? `1.5px solid ${t.activeBorder}` : `1px solid ${t.border}`,
                        background: isAct ? t.activeBg : t.cardBg,
                        color: isAct ? t.activeText : t.textSecondary,
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <label style={{ display: 'flex', flexDirection: 'column', gap: '2px', color: t.textMuted }}>
            <span>Parede de Fixação (Parafusamento):</span>
            <select
              value={selectedItem.mountFace}
              onChange={(e) =>
                handleUpdateItem(getItemKey(selectedItem), {
                  mountFace: e.target.value as ElectronicMountFace,
                  wallUMm: undefined,
                  wallVMm: undefined,
                })
              }
              style={{
                background: t.inputBg,
                color: t.inputText,
                border: `1px solid ${t.border}`,
                borderRadius: '4px',
                padding: '4px 6px',
                fontSize: '11px',
              }}
            >
              {selectedMeta.allowedFaces.map((f) => (
                <option key={f} value={f}>
                  {FACE_LABELS[f]}
                </option>
              ))}
            </select>
          </label>

          {selectedItem.mountFace !== 'bottom' &&
            selectedItem.id !== 'battery' &&
            selectedItem.id !== 'fridge' &&
            selectedItem.id !== 'water_jug' &&
            selectedItem.id !== 'sink' &&
            selectedItem.id !== 'stove' && (
              <div>
                <div style={{ color: t.textMuted, marginBottom: '4px' }}>Lado da Chapa (Instalação):</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
                  {(
                    [
                      { id: 'inner', label: '📥 Por dentro' },
                      { id: 'outer', label: '📤 Por fora' },
                    ] as const
                  ).map((opt) => {
                    const isAct = (selectedItem.mountSide || 'inner') === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleUpdateItem(getItemKey(selectedItem), { mountSide: opt.id })}
                        style={{
                          padding: '4px 6px',
                          borderRadius: '4px',
                          border: isAct
                            ? opt.id === 'outer'
                              ? '1px solid #f97316'
                              : `1px solid ${t.activeBorder}`
                            : `1px solid ${t.border}`,
                          background: isAct
                            ? opt.id === 'outer'
                              ? 'rgba(249, 115, 22, 0.18)'
                              : t.activeBg
                            : t.cardBg,
                          color: isAct
                            ? opt.id === 'outer'
                              ? isLight
                                ? '#c2410c'
                                : '#fdba74'
                              : t.activeText
                            : t.textSecondary,
                          fontWeight: 700,
                          fontSize: '10.5px',
                          cursor: 'pointer',
                        }}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

          <div>
            <div style={{ color: t.textMuted, marginBottom: '4px' }}>Rotação / Lado dos Bornes & Parafusos:</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px' }}>
              {[0, 90, 180, 270].map((deg) => {
                const act = (selectedItem.rotationDeg || 0) === deg;
                return (
                  <button
                    key={deg}
                    type="button"
                    onClick={() => handleUpdateItem(getItemKey(selectedItem), { rotationDeg: deg })}
                    style={{
                      padding: '4px',
                      borderRadius: '4px',
                      border: act ? `1px solid ${t.activeBorder}` : `1px solid ${t.border}`,
                      background: act ? t.activeBg : t.cardBg,
                      color: act ? t.activeText : t.textSecondary,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {deg}°
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
            <label style={{ color: t.textMuted }}>
              Pos. Horizontal (mm)
              <input
                type="number"
                step={5}
                value={selectedUV.u}
                onChange={(e) => handleUpdateItem(getItemKey(selectedItem), { wallUMm: Number(e.target.value) || 0 })}
                style={{
                  width: '100%',
                  marginTop: '2px',
                  background: t.inputBg,
                  color: t.accentWarn,
                  border: `1px solid ${t.border}`,
                  borderRadius: '4px',
                  padding: '3px 6px',
                }}
              />
            </label>
            <label style={{ color: t.textMuted }}>
              Pos. Vertical (mm)
              <input
                type="number"
                step={5}
                value={selectedUV.v}
                onChange={(e) => handleUpdateItem(getItemKey(selectedItem), { wallVMm: Number(e.target.value) || 0 })}
                style={{
                  width: '100%',
                  marginTop: '2px',
                  background: t.inputBg,
                  color: t.accentWarn,
                  border: `1px solid ${t.border}`,
                  borderRadius: '4px',
                  padding: '3px 6px',
                }}
              />
            </label>
          </div>
        </div>
      ) : (
        <div
          style={{
            padding: '10px',
            borderRadius: '8px',
            background: t.cardAltBg,
            border: `1px dashed ${t.border}`,
            color: t.textMuted,
            fontSize: '10.5px',
            lineHeight: 1.45,
          }}
        >
          Clique em um componente no mapa 2D para arrastar na parede, girar o lado dos parafusos/bornes ou ligar fios até os barramentos e saídas de fio.
        </div>
      )}

      {/* Lista de Todos os Componentes Instalados no Módulo */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
        <div style={{ fontSize: '10.5px', fontWeight: 800, color: t.accent }}>
          📦 Instalados neste Módulo ({selectedBox.electronics?.length || 0})
        </div>
        {(selectedBox.electronics || []).length === 0 ? (
          <div style={{ fontSize: '10px', color: t.textMuted }}>
            Nenhum componente instalado ainda neste módulo.
          </div>
        ) : (() => {
          const allElecs = [...(lowerBox?.electronics || []), ...(upperVirtualBox?.electronics || [])];
          const seenById = new Map<ElectronicComponentId, number>();
          return (selectedBox.electronics || []).map((it) => {
            const k = getItemKey(it);
            const meta = ELECTRONIC_COMPONENTS_CATALOG[it.id];
            const isSel = selectedKey === k;
            const idxForId = seenById.get(it.id) || 0;
            seenById.set(it.id, idxForId + 1);
            const wiring = getItemWiringSummary(it, idxForId);
            const connSummary = wiring.text;
            const parentEnc = it.parentEnclosureKey
              ? allElecs.find((e) => getItemKey(e) === it.parentEnclosureKey)
              : undefined;
            return (
              <button
                key={k}
                type="button"
                onClick={() => setSelectedKey(k)}
                title={connSummary || undefined}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '2px',
                  padding: '5px 7px',
                  borderRadius: '5px',
                  border: isSel ? `1px solid ${t.activeBorder}` : `1px solid ${t.border}`,
                  background: isSel ? t.activeBg : t.cardBg,
                  color: isSel ? t.activeText : t.text,
                  fontSize: '10px',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', width: '100%' }}>
                  <span style={{ fontWeight: isSel ? 700 : 600 }}>
                    {meta?.icon} {it.label || meta?.shortName || it.id}
                    {wiring.amps ? ` (${wiring.amps}A)` : ''}
                    {it.mountSide === 'outer' && it.mountFace !== 'bottom' ? ' [EXT]' : ''}
                  </span>
                  <span style={{ color: FACE_COLORS[it.mountFace || 'bottom'], fontWeight: 700, flexShrink: 0 }}>
                    {FACE_LABELS[it.mountFace || 'bottom']}
                  </span>
                </div>
                {(connSummary || parentEnc) && (
                  <div style={{ fontSize: '8.5px', color: t.textMuted, lineHeight: 1.25, whiteSpace: 'normal' }}>
                    {connSummary ? `🔌 ${connSummary}` : ''}
                    {connSummary && parentEnc ? ' · ' : ''}
                    {parentEnc ? `📦 ${parentEnc.label || 'Caixa de Disjuntor'}` : ''}
                  </div>
                )}
              </button>
            );
          });
        })()}
      </div>

      {/* Lista de Fios Automáticos (sincronizados com 6. Elétrica) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <div style={{ fontSize: '10.5px', fontWeight: 800, color: t.accent }}>
          ⚡ Fios Automáticos do Módulo ({autoWireRoutes.length})
        </div>
        {autoWireRoutes.length === 0 ? (
          <div style={{ fontSize: '10px', color: t.textMuted, lineHeight: 1.4 }}>
            Nenhuma ligação de 6. Elétrica possui as duas pontas neste módulo ainda. Adicione os componentes conectados aqui para gerar os cabos automaticamente.
          </div>
        ) : (
          autoWireRoutes.map((r) => {
            const allElecs = [...(lowerBox?.electronics || []), ...(upperVirtualBox?.electronics || [])];
            const fromIt = allElecs.find((e) => getItemKey(e) === r.fromKey);
            const toIt = allElecs.find((e) => getItemKey(e) === r.toKey);
            const fromName = fromIt?.label || (fromIt && ELECTRONIC_COMPONENTS_CATALOG[fromIt.id]?.shortName) || r.fromKey;
            const toName = toIt?.label || (toIt && ELECTRONIC_COMPONENTS_CATALOG[toIt.id]?.shortName) || r.toKey;
            const lenText = r.lengthMm
              ? r.lengthMm >= 1000
                ? `${(r.lengthMm / 1000).toFixed(2).replace('.', ',')} m`
                : `${r.lengthMm} mm`
              : '';
            const isOverridden = Boolean(baseBox?.wireRoutingOverrides?.[r.id]);
            const toggleRouteMode = () => {
              if (!baseBox || r.crossLevel) return;
              const nextMode: 'wall' | 'direct' = r.relaxed ? 'wall' : 'direct';
              setInternalBoxes((prev) =>
                prev.map((b) =>
                  b.id === baseBox.id
                    ? {
                        ...b,
                        wireRoutingOverrides: {
                          ...(b.wireRoutingOverrides || {}),
                          [r.id]: nextMode,
                        },
                      }
                    : b
                )
              );
            };
            return (
              <div
                key={r.id}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '2px',
                  padding: '5px 7px',
                  borderRadius: '5px',
                  background: t.cardBg,
                  border: `1px solid ${t.borderSubtle}`,
                  borderLeft: `3px solid ${WIRE_POLARITY_META[r.polarity].color}`,
                  fontSize: '10px',
                }}
              >
                <span style={{ color: t.text, fontWeight: 600 }}>
                  {fromName} → {toName}
                </span>
                <span style={{ color: t.textMuted, fontSize: '9.5px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                  <span>
                    {r.gaugeMm2 || 10}mm²{lenText ? ` · ${lenText}` : ''}
                  </span>
                  {r.crossLevel ? (
                    <span style={{ color: t.upperActiveText, fontWeight: 700 }}>Inferior ↔ Aéreo</span>
                  ) : (
                    <button
                      type="button"
                      onClick={toggleRouteMode}
                      title="Clique para alternar entre ligação pela Parede e Direto"
                      style={{
                        padding: '1px 6px',
                        borderRadius: '4px',
                        border: r.relaxed
                          ? isLight
                            ? '1px solid rgba(217, 119, 6, 0.45)'
                            : '1px solid rgba(250, 204, 21, 0.45)'
                          : `1px solid ${t.activeBorder}`,
                        background: r.relaxed
                          ? isLight
                            ? 'rgba(245, 158, 11, 0.14)'
                            : 'rgba(250, 204, 21, 0.14)'
                          : t.activeBg,
                        color: r.relaxed ? t.accentWarn : t.activeText,
                        fontWeight: 700,
                        fontSize: '9.5px',
                        cursor: 'pointer',
                      }}
                    >
                      {r.relaxed ? 'Direto' : 'Parede'}{isOverridden ? ' *' : ''}
                    </button>
                  )}
                </span>
              </div>
            );
          })
        )}
      </div>
    </div>
  </div>
);
