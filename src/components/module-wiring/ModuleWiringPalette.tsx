import React from 'react';
import {
  ELECTRONIC_COMPONENTS_CATALOG,
  ElectronicComponentId,
  ElectronicMountFace,
  InternalBoxItem,
} from '../../types';
import { SidebarResizer } from '../layout/SidebarResizer';
import {
  FACE_LABELS,
  ModuleWiringTheme,
  PaletteEntry,
} from './moduleWiringTypes';

interface ModuleWiringPaletteProps {
  t: ModuleWiringTheme;
  isLight: boolean;
  leftPanelWidth: number;
  setLeftPanelWidth: (w: number) => void;
  internalBoxes: InternalBoxItem[];
  baseBox: InternalBoxItem | undefined;
  isUpperSelected: boolean;
  focusedFace: ElectronicMountFace | 'all';
  activeFaceForAdd: ElectronicMountFace;
  setActiveFaceForAdd: (f: ElectronicMountFace) => void;
  setSelectedBoxId: (id: string) => void;
  setActivePart: (p: 'lower' | 'upper') => void;
  setSelectedKey: (k: string | null) => void;
  paletteSections: Array<{ title: string; ids: ElectronicComponentId[] }>;
  electricalPaletteEntries: PaletteEntry[];
  globalUsedByConfig: { counts: Record<string, number>; where: Record<string, string[]> };
  handleAddComponent: (compId: ElectronicComponentId, entry?: PaletteEntry) => void;
}

export const ModuleWiringPalette: React.FC<ModuleWiringPaletteProps> = ({
  t,
  isLight,
  leftPanelWidth,
  setLeftPanelWidth,
  internalBoxes,
  baseBox,
  isUpperSelected,
  focusedFace,
  activeFaceForAdd,
  setActiveFaceForAdd,
  setSelectedBoxId,
  setActivePart,
  setSelectedKey,
  paletteSections,
  electricalPaletteEntries,
  globalUsedByConfig,
  handleAddComponent,
}) => (
  <div
    style={{
      position: 'relative',
      width: `${leftPanelWidth}px`,
      flexShrink: 0,
      minHeight: 0,
      display: 'flex',
      flexDirection: 'column',
      background: t.panelBg,
      borderRight: `1px solid ${t.border}`,
    }}
  >
    <SidebarResizer
      side="left"
      width={leftPanelWidth}
      setWidth={setLeftPanelWidth}
      minWidth={170}
      maxWidth={480}
    />
    <div
      style={{
        flex: 1,
        minHeight: 0,
        padding: '10px',
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
      }}
    >
      <div>
        <div style={{ fontSize: '10px', color: t.textMuted, fontWeight: 700, marginBottom: '4px' }}>
          MÓDULOS / ARMÁRIOS:
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {(internalBoxes || []).map((b) => {
            const isActive = baseBox?.id === b.id;
            const totalItems =
              (b.electronics?.length || 0) + (b.upperCabinet ? b.upperCabinetElectronics?.length || 0 : 0);
            const totalWires =
              (b.wireRoutes?.length || 0) + (b.upperCabinet ? b.upperCabinetWireRoutes?.length || 0 : 0);
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  setSelectedBoxId(b.id);
                  setActivePart('lower');
                  setSelectedKey(null);
                }}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  padding: '5px 7px',
                  borderRadius: '6px',
                  border: isActive ? `1px solid ${t.activeBorder}` : `1px solid ${t.border}`,
                  background: isActive ? t.activeBg : t.cardAltBg,
                  color: isActive ? t.activeText : t.text,
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '2px',
                }}
              >
                <div
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '4px',
                  }}
                  title={b.upperCabinet ? `${b.name} + Armário Aéreo` : b.name}
                >
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>📦 {b.name}</span>
                  {b.upperCabinet && (
                    <span
                      style={{
                        fontSize: '9px',
                        fontWeight: 700,
                        padding: '1px 4px',
                        borderRadius: '4px',
                        background: t.upperActiveBg,
                        border: `1px solid ${t.upperActiveBorder}`,
                        color: t.upperActiveText,
                        flexShrink: 0,
                      }}
                    >
                      +🗄️ Aéreo
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '9.5px', color: isActive ? t.activeText : t.textMuted }}>
                  {totalItems} itens · {totalWires} fios
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {baseBox?.upperCabinet && (
        <div style={{ borderTop: `1px solid ${t.borderSubtle}`, paddingTop: '8px' }}>
          <div style={{ fontSize: '10px', color: t.textMuted, fontWeight: 700, marginBottom: '4px' }}>
            PARTE ATIVA (ADICIONAR / EDITAR):
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
            <button
              type="button"
              onClick={() => {
                setActivePart('lower');
                setSelectedKey(null);
              }}
              style={{
                padding: '5px 6px',
                borderRadius: '6px',
                fontSize: '10px',
                fontWeight: 700,
                cursor: 'pointer',
                border: !isUpperSelected ? `1px solid ${t.activeBorder}` : `1px solid ${t.border}`,
                background: !isUpperSelected ? t.activeBg : t.cardAltBg,
                color: !isUpperSelected ? t.activeText : t.textSecondary,
              }}
            >
              📦 Inferior
            </button>
            <button
              type="button"
              onClick={() => {
                setActivePart('upper');
                setSelectedKey(null);
              }}
              style={{
                padding: '5px 6px',
                borderRadius: '6px',
                fontSize: '10px',
                fontWeight: 700,
                cursor: 'pointer',
                border: isUpperSelected ? `1px solid ${t.upperActiveBorder}` : `1px solid ${t.border}`,
                background: isUpperSelected ? t.upperActiveBg : t.cardAltBg,
                color: isUpperSelected ? t.upperActiveText : t.textSecondary,
              }}
            >
              🗄️ Aéreo
            </button>
          </div>
        </div>
      )}

      <div style={{ borderTop: `1px solid ${t.borderSubtle}`, paddingTop: '8px' }}>
        <div style={{ fontSize: '10px', color: t.textMuted, fontWeight: 700, marginBottom: '4px' }}>
          PAREDE ALVO PARA ADICIONAR:
        </div>
        <select
          value={focusedFace !== 'all' ? focusedFace : activeFaceForAdd}
          onChange={(e) => setActiveFaceForAdd(e.target.value as ElectronicMountFace)}
          disabled={focusedFace !== 'all'}
          style={{
            width: '100%',
            background: t.inputBg,
            color: t.accent,
            border: `1px solid ${t.border}`,
            borderRadius: '6px',
            padding: '4px 6px',
            fontSize: '11px',
            fontWeight: 700,
          }}
        >
          {(['rear_wall', 'left_wall', 'right_wall', 'front_wall', 'bottom'] as ElectronicMountFace[]).map((f) => (
            <option key={f} value={f}>
              {FACE_LABELS[f]}
            </option>
          ))}
        </select>
      </div>

      {paletteSections.map((sec) => {
        const sectionEntries = electricalPaletteEntries.filter((ent) => sec.ids.includes(ent.compId));
        if (sectionEntries.length === 0) return null;
        return (
          <div key={sec.title} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <div style={{ fontSize: '10px', fontWeight: 800, color: t.accentWarn, textTransform: 'uppercase' }}>
              {sec.title}
            </div>
            {sectionEntries.map((ent) => {
              const meta = ELECTRONIC_COMPONENTS_CATALOG[ent.compId];
              const usedQty = globalUsedByConfig.counts[ent.entryKey] || 0;
              const isFull = usedQty >= ent.maxQty;
              const places = (globalUsedByConfig.where[ent.entryKey] || []).join(', ');
              return (
                <button
                  key={ent.entryKey}
                  type="button"
                  onClick={() => handleAddComponent(ent.compId, ent)}
                  title={
                    isFull
                      ? `Todos os ${ent.maxQty} de 6. Elétrica já instalados em: ${places}`
                      : `${usedQty} de ${ent.maxQty} instalados (vindo de 6. Elétrica) — clique para adicionar`
                  }
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '6px',
                    padding: '6px 8px',
                    borderRadius: '6px',
                    border: isFull ? `1px solid ${t.doneBorder}` : `1px solid ${t.border}`,
                    background: isFull ? t.doneBg : t.cardBg,
                    color: isFull ? t.doneText : t.text,
                    fontSize: '10.5px',
                    fontWeight: 600,
                    opacity: isFull && !isLight ? 0.72 : 1,
                    cursor: isFull ? 'not-allowed' : 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
                    <span>{meta.icon}</span>
                    <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                      <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {ent.displayLabel}
                      </span>
                      {ent.subLabel && (
                        <span
                          style={{
                            fontSize: '9px',
                            color: isFull && isLight ? t.doneBadge : t.textMuted,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {ent.subLabel}
                        </span>
                      )}
                    </span>
                  </span>
                  <span
                    style={{
                      fontSize: '9.5px',
                      color: isFull ? t.doneBadge : t.accent,
                      fontWeight: 800,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {isFull ? `✓ ${usedQty}/${ent.maxQty}` : `${usedQty}/${ent.maxQty} +`}
                  </span>
                </button>
              );
            })}
          </div>
        );
      })}
    </div>
  </div>
);
