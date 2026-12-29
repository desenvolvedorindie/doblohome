import React from 'react';
import { getBusbarPreset } from '../../data/busbarPresets';
import {
  ELECTRONIC_COMPONENTS_CATALOG,
  ElectronicMountFace,
  InstalledElectronicItem,
  InstalledWireRoute,
  InternalBoxItem,
  InverterPreset,
} from '../../types';
import { getRealWireRadiusMm } from '../../utils/autoWireRouter';
import { BoxDimsMm } from './moduleWiringGeometry';
import { ModuleWiringDistSvg } from './ModuleWiringDistSvg';
import { ModuleWiringPowerSvg } from './ModuleWiringPowerSvg';
import {
  FACE_COLORS,
  FACE_LABELS,
  getItemKey,
  ModuleWiringTheme,
  WIRE_POLARITY_META,
} from './moduleWiringTypes';

type FaceRect = { x: number; y: number; w: number; h: number };

interface ModuleWiringCanvas2DProps {
  t: ModuleWiringTheme;
  svgRef: React.RefObject<SVGSVGElement | null>;
  baseBox: InternalBoxItem | null;
  selectedBox: InternalBoxItem;
  lowerBox: InternalBoxItem | null;
  upperVirtualBox: InternalBoxItem | null;
  isUpperSelected: boolean;
  lowerDims: BoxDimsMm;
  upperDims: BoxDimsMm | null;
  unfoldedLayout: {
    totalW: number;
    totalH: number;
    lowerRects: Partial<Record<ElectronicMountFace, FaceRect>>;
    upperRects: Partial<Record<ElectronicMountFace, FaceRect>> | null;
    upperHeaderY: number | null;
    lowerHeaderY: number | null;
    dividerY: number | null;
  };
  unfoldedBoxes: { totalW: number; totalH: number };
  lowerAutoWireRoutes: InstalledWireRoute[];
  upperAutoWireRoutes: InstalledWireRoute[];
  crossLevelRoutes: InstalledWireRoute[];
  focusedFace: ElectronicMountFace | 'all';
  setFocusedFace: (f: ElectronicMountFace | 'all') => void;
  setActiveFaceForAdd: (f: ElectronicMountFace) => void;
  setActivePart: (p: 'lower' | 'upper') => void;
  selectedKey: string | null;
  setSelectedKey: (k: string | null) => void;
  hoveredKey: string | null;
  setHoveredKey: React.Dispatch<React.SetStateAction<string | null>>;
  hoveredWireId: string | null;
  setHoveredWireId: React.Dispatch<React.SetStateAction<string | null>>;
  zoom2d: number;
  pan2d: { x: number; y: number };
  panning2d: { startClientX: number; startClientY: number; startPanX: number; startPanY: number } | null;
  setPanning2d: React.Dispatch<
    React.SetStateAction<{ startClientX: number; startClientY: number; startPanX: number; startPanY: number } | null>
  >;
  dragging: { part: 'lower' | 'upper'; key: string; face: ElectronicMountFace; grabOffsetX: number; grabOffsetY: number } | null;
  setDragging: React.Dispatch<
    React.SetStateAction<{ part: 'lower' | 'upper'; key: string; face: ElectronicMountFace; grabOffsetX: number; grabOffsetY: number } | null>
  >;
  apply2dZoom: (factor: number, anchorClientX?: number, anchorClientY?: number) => void;
  reset2dView: () => void;
  handleSvgPointerMove: (e: React.PointerEvent<SVGSVGElement>) => void;
  handleSvgPointerUp: () => void;
  clientToSvgMm: (clientX: number, clientY: number) => { x: number; y: number } | null;
  resolveItemUV: (item: InstalledElectronicItem, dimsOverride?: BoxDimsMm) => { u: number; v: number };
  getItemDimsMm: (item: InstalledElectronicItem) => { cw: number; ch: number };
  setHoverInfo: (info: any, x?: number, y?: number) => void;
  activeMpptPresetId: string;
  activeB2bPresetId: string;
  inverterPresets: InverterPreset[];
  activeInverterPresetId: string;
}

export const ModuleWiringCanvas2D: React.FC<ModuleWiringCanvas2DProps> = ({
  t,
  svgRef,
  baseBox,
  selectedBox,
  lowerBox,
  upperVirtualBox,
  isUpperSelected,
  lowerDims,
  upperDims,
  unfoldedLayout,
  unfoldedBoxes,
  lowerAutoWireRoutes,
  upperAutoWireRoutes,
  crossLevelRoutes,
  focusedFace,
  setFocusedFace,
  setActiveFaceForAdd,
  setActivePart,
  selectedKey,
  setSelectedKey,
  hoveredKey,
  setHoveredKey,
  hoveredWireId,
  setHoveredWireId,
  zoom2d,
  pan2d,
  panning2d,
  setPanning2d,
  dragging,
  setDragging,
  apply2dZoom,
  reset2dView,
  handleSvgPointerMove,
  handleSvgPointerUp,
  clientToSvgMm,
  resolveItemUV,
  getItemDimsMm,
  setHoverInfo,
  activeMpptPresetId,
  activeB2bPresetId,
  inverterPresets,
  activeInverterPresetId,
}) => (
  <div
    style={{
      flex: 1,
      minWidth: '260px',
      display: 'flex',
      flexDirection: 'column',
      minHeight: 0,
      borderRight: `1px solid ${t.border}`,
      background: t.canvasBg,
    }}
  >
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '4px',
        flexWrap: 'wrap',
        minHeight: '38px',
        boxSizing: 'border-box',
        padding: '4px 10px',
        background: t.panelHeaderBg,
        borderBottom: `1px solid ${t.border}`,
      }}
    >
      {(
        [
          { id: 'all', label: '🗺️ Todas as 5 Faces' },
          { id: 'rear_wall', label: 'Traseira' },
          { id: 'left_wall', label: 'Esquerda' },
          { id: 'bottom', label: 'Fundo' },
          { id: 'right_wall', label: 'Direita' },
          { id: 'front_wall', label: 'Dianteira' },
        ] as { id: ElectronicMountFace | 'all'; label: string }[]
      ).map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => {
            setFocusedFace(tab.id);
            if (tab.id !== 'all') setActiveFaceForAdd(tab.id);
          }}
          style={{
            padding: '3px 8px',
            borderRadius: '4px',
            border: focusedFace === tab.id ? `1px solid ${t.activeBorder}` : `1px solid ${t.border}`,
            background: focusedFace === tab.id ? t.activeBg : t.cardAltBg,
            color: focusedFace === tab.id ? t.activeText : t.textSecondary,
            fontSize: '10px',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          {tab.label}
        </button>
      ))}

      <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '4px' }}>
        <button
          type="button"
          onClick={() => apply2dZoom(1 / 1.25)}
          title="Diminuir zoom 2D"
          style={{
            padding: '2px 7px',
            borderRadius: '4px',
            border: `1px solid ${t.border}`,
            background: t.cardAltBg,
            color: t.textSecondary,
            fontSize: '11px',
            fontWeight: 800,
            cursor: 'pointer',
          }}
        >
          −
        </button>
        <button
          type="button"
          onClick={reset2dView}
          title="Resetar zoom e enquadramento 2D"
          style={{
            padding: '3px 7px',
            borderRadius: '4px',
            border:
              zoom2d !== 1 || pan2d.x !== 0 || pan2d.y !== 0
                ? `1px solid ${t.activeBorder}`
                : `1px solid ${t.border}`,
            background: t.cardAltBg,
            color: zoom2d !== 1 ? t.activeText : t.textSecondary,
            fontSize: '10px',
            fontWeight: 700,
            cursor: 'pointer',
            minWidth: '44px',
          }}
        >
          {Math.round(zoom2d * 100)}%
        </button>
        <button
          type="button"
          onClick={() => apply2dZoom(1.25)}
          title="Aumentar zoom 2D"
          style={{
            padding: '2px 7px',
            borderRadius: '4px',
            border: `1px solid ${t.border}`,
            background: t.cardAltBg,
            color: t.textSecondary,
            fontSize: '11px',
            fontWeight: 800,
            cursor: 'pointer',
          }}
        >
          +
        </button>
      </div>
    </div>

    <div style={{ flex: 1, minHeight: 0, padding: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <svg
        key={baseBox?.id || selectedBox.id}
        ref={svgRef}
        viewBox={(() => {
          const vbW = unfoldedBoxes.totalW / zoom2d;
          const vbH = unfoldedBoxes.totalH / zoom2d;
          const vbX = (unfoldedBoxes.totalW - vbW) / 2 + pan2d.x;
          const vbY = (unfoldedBoxes.totalH - vbH) / 2 + pan2d.y;
          return `${vbX} ${vbY} ${vbW} ${vbH}`;
        })()}
        onWheel={(e) => {
          e.preventDefault();
          const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
          apply2dZoom(factor, e.clientX, e.clientY);
        }}
        onPointerDown={(e) => {
          if (e.button === 0 || e.button === 1) {
            setPanning2d({
              startClientX: e.clientX,
              startClientY: e.clientY,
              startPanX: pan2d.x,
              startPanY: pan2d.y,
            });
          }
        }}
        onPointerMove={handleSvgPointerMove}
        onPointerUp={handleSvgPointerUp}
        onPointerLeave={() => {
          handleSvgPointerUp();
          setHoveredKey(null);
          setHoveredWireId(null);
          setHoverInfo(null);
        }}
        style={{
          width: '100%',
          height: '100%',
          background: t.canvasBg,
          borderRadius: '8px',
          border: `1px solid ${t.border}`,
          userSelect: 'none',
          touchAction: 'none',
          cursor: panning2d ? 'grabbing' : zoom2d > 1 ? 'grab' : 'default',
        }}
      >
        {unfoldedLayout.upperHeaderY !== null &&
          unfoldedLayout.lowerHeaderY !== null &&
          unfoldedLayout.dividerY !== null && (
            <g style={{ pointerEvents: 'none' }}>
              <text
                x={28}
                y={unfoldedLayout.upperHeaderY}
                fill={isUpperSelected ? t.upperActiveText : t.textMuted}
                fontSize={14}
                fontWeight={800}
              >
                🗄️ ARMÁRIO AÉREO — {baseBox?.name} ({upperDims?.wInMm}×{upperDims?.lInMm}×{upperDims?.hInMm}mm)
              </text>
              <line
                x1={20}
                y1={unfoldedLayout.dividerY}
                x2={unfoldedBoxes.totalW - 20}
                y2={unfoldedLayout.dividerY}
                stroke={t.border}
                strokeWidth={1.5}
                strokeDasharray="8 6"
              />
              <text
                x={28}
                y={unfoldedLayout.lowerHeaderY}
                fill={!isUpperSelected ? t.activeText : t.textMuted}
                fontSize={14}
                fontWeight={800}
              >
                📦 PARTE INFERIOR — {baseBox?.name} ({lowerDims.wInMm}×{lowerDims.lInMm}×{lowerDims.hInMm}mm)
              </text>
            </g>
          )}

        {[
          ...(lowerBox
            ? [
                {
                  part: 'lower' as const,
                  boxObj: lowerBox,
                  rects: unfoldedLayout.lowerRects,
                  dimsObj: lowerDims,
                  routes: lowerAutoWireRoutes,
                },
              ]
            : []),
          ...(upperVirtualBox && unfoldedLayout.upperRects && upperDims
            ? [
                {
                  part: 'upper' as const,
                  boxObj: upperVirtualBox,
                  rects: unfoldedLayout.upperRects,
                  dimsObj: upperDims,
                  routes: upperAutoWireRoutes,
                },
              ]
            : []),
        ].map(({ part, boxObj, rects, dimsObj, routes }) => {
          const partIsActive = (part === 'upper') === isUpperSelected;
          return (
            <g key={part}>
              {(Object.entries(rects) as [ElectronicMountFace, FaceRect][]).map(([face, r]) => (
                <g
                  key={`${part}_${face}`}
                  style={{ cursor: 'pointer' }}
                  onClick={() => {
                    setActivePart(part);
                    setActiveFaceForAdd(face);
                  }}
                >
                  <rect
                    x={r.x}
                    y={r.y}
                    width={r.w}
                    height={r.h}
                    fill={partIsActive ? t.wallFillActive : t.wallFillInactive}
                    stroke={FACE_COLORS[face]}
                    strokeWidth={partIsActive ? 2 : 1.2}
                    strokeOpacity={partIsActive ? 1 : 0.65}
                    rx={3}
                  />
                  <text x={r.x + 6} y={r.y + 14} fill={FACE_COLORS[face]} fontSize={12} fontWeight={800}>
                    {FACE_LABELS[face]} ({r.w}×{r.h}mm)
                    {face === 'left_wall' || face === 'right_wall'
                      ? ' · ← Traseira | Dianteira →'
                      : face === 'rear_wall' || face === 'front_wall'
                        ? ' · ← Esq. | Dir. →'
                        : ''}
                  </text>
                </g>
              ))}

              {part === 'lower' &&
                (() => {
                  const mountType = boxObj.floorMountType || 'clamps';
                  const isCorner = mountType === 'corner_bracket';
                  const clampW = isCorner ? 22 : 26;
                  const clampH = isCorner ? 26 : 55;
                  const clampFloorD = isCorner ? 26 : 35;
                  const accentColor = isCorner ? '#38bdf8' : '#ef4444';
                  const mZ = Math.min(80, Math.max(30, dimsObj.lInMm * 0.14));
                  const mX = Math.min(65, Math.max(25, dimsObj.wInMm * 0.18));
                  const hasLeft = boxObj.panels?.left ?? true;
                  const hasRight = boxObj.panels?.right ?? true;
                  const hasFront = boxObj.panels?.front ?? true;
                  const hasRear = boxObj.panels?.rear ?? true;
                  const markers: Array<{ key: string; x: number; y: number; w: number; h: number }> = [];

                  const pushWall = (face: ElectronicMountFace, uPositions: number[]) => {
                    const r = rects[face];
                    if (!r) return;
                    uPositions.forEach((u, idx) => {
                      markers.push({
                        key: `fc_${face}_${idx}`,
                        x: r.x + u - clampW / 2,
                        y: r.y + r.h - clampH,
                        w: clampW,
                        h: clampH,
                      });
                    });
                  };
                  if (hasRear) pushWall('rear_wall', [mX, dimsObj.wInMm - mX]);
                  if (hasFront) pushWall('front_wall', [mX, dimsObj.wInMm - mX]);
                  if (hasLeft) pushWall('left_wall', [mZ, dimsObj.lInMm - mZ]);
                  if (hasRight) pushWall('right_wall', [mZ, dimsObj.lInMm - mZ]);

                  const bot = rects.bottom;
                  if (bot) {
                    if (hasRear) {
                      [mX, dimsObj.wInMm - mX].forEach((u, i) =>
                        markers.push({ key: `fc_bot_r_${i}`, x: bot.x + u - clampW / 2, y: bot.y, w: clampW, h: clampFloorD })
                      );
                    }
                    if (hasFront) {
                      [mX, dimsObj.wInMm - mX].forEach((u, i) =>
                        markers.push({
                          key: `fc_bot_f_${i}`,
                          x: bot.x + u - clampW / 2,
                          y: bot.y + bot.h - clampFloorD,
                          w: clampW,
                          h: clampFloorD,
                        })
                      );
                    }
                    if (hasLeft) {
                      [mZ, dimsObj.lInMm - mZ].forEach((v, i) =>
                        markers.push({ key: `fc_bot_l_${i}`, x: bot.x, y: bot.y + v - clampW / 2, w: clampFloorD, h: clampW })
                      );
                    }
                    if (hasRight) {
                      [mZ, dimsObj.lInMm - mZ].forEach((v, i) =>
                        markers.push({
                          key: `fc_bot_ri_${i}`,
                          x: bot.x + bot.w - clampFloorD,
                          y: bot.y + v - clampW / 2,
                          w: clampFloorD,
                          h: clampW,
                        })
                      );
                    }
                  }

                  return (
                    <g style={{ pointerEvents: 'none' }} opacity={0.35}>
                      {markers.map((m) => (
                        <g key={m.key}>
                          <rect
                            x={m.x}
                            y={m.y}
                            width={m.w}
                            height={m.h}
                            rx={isCorner ? 1.5 : 3}
                            fill="#94a3b8"
                            fillOpacity={0.35}
                            stroke={accentColor}
                            strokeWidth={1.2}
                            strokeDasharray="3 2"
                          />
                          <circle cx={m.x + m.w / 2} cy={m.y + m.h / 2} r={2.2} fill={accentColor} />
                        </g>
                      ))}
                    </g>
                  );
                })()}

              {[...(boxObj.electronics || [])]
                .sort((a, b) => (a.id === 'breaker_enclosure' ? -1 : b.id === 'breaker_enclosure' ? 1 : 0))
                .map((item) => {
                  const face = item.mountFace || 'bottom';
                  const r = rects[face];
                  if (!r) return null;
                  const uv = resolveItemUV(item, dimsObj);
                  const { cw, ch } = getItemDimsMm(item);
                  const k = getItemKey(item);
                  const isSel = selectedKey === k;
                  const meta = ELECTRONIC_COMPONENTS_CATALOG[item.id];
                  const cx = r.x + uv.u;
                  const cy = r.y + uv.v;
                  const isHovered = hoveredKey === k;

                  const buildCompHover = () => {
                    const allElecs = [...(lowerBox?.electronics || []), ...(upperVirtualBox?.electronics || [])];
                    const allRoutes = [...lowerAutoWireRoutes, ...upperAutoWireRoutes, ...crossLevelRoutes];
                    const polLabel: Record<InstalledWireRoute['polarity'], string> = {
                      pos: '+ Pos',
                      neg: '− Neg',
                      signal: 'Sinal',
                      ac: 'AC',
                    };
                    const connections = allRoutes
                      .filter((rt) => rt.fromKey === k || rt.toKey === k)
                      .map((rt) => {
                        const isFrom = rt.fromKey === k;
                        const peerKey = isFrom ? rt.toKey : rt.fromKey;
                        const peerIt = allElecs.find((e) => getItemKey(e) === peerKey);
                        const peerName = peerIt?.label || (peerIt && ELECTRONIC_COMPONENTS_CATALOG[peerIt.id]?.shortName) || peerKey;
                        return `${polLabel[rt.polarity]} (${rt.gaugeMm2 || 10}mm²) ${isFrom ? '→' : '←'} ${peerName}`;
                      });

                    return {
                      name: item.label || meta?.name || item.id,
                      category: `${meta?.icon || '⚡'} ${meta?.category || 'Componente Elétrico'}`,
                      isElectrical: true,
                      electricalType:
                        item.id === 'battery' || item.id === 'mppt' || item.id === 'b2b' || item.id === 'usina'
                          ? item.id
                          : undefined,
                      voltage: meta?.voltage,
                      current: meta?.current,
                      power: meta?.power,
                      capacity: meta?.capacity,
                      barProfile: `${Math.round(cw)} × ${Math.round(ch)} mm · ${FACE_LABELS[face]}${
                        item.mountSide === 'outer' && face !== 'bottom' ? ' (Por fora)' : ' (Por dentro)'
                      }`,
                      purpose: `${meta?.description || ''} (${boxObj.name})`.trim(),
                      features: meta?.features,
                      connections,
                    };
                  };

                  return (
                    <g
                      key={`${part}_${k}`}
                      style={{ cursor: dragging?.key === k ? 'grabbing' : 'grab' }}
                      onMouseEnter={(e) => {
                        if (dragging) return;
                        setHoveredKey(k);
                        setHoverInfo(buildCompHover(), e.clientX, e.clientY);
                      }}
                      onMouseMove={(e) => {
                        if (dragging) return;
                        setHoverInfo(buildCompHover(), e.clientX, e.clientY);
                      }}
                      onMouseLeave={() => {
                        setHoveredKey((prev) => (prev === k ? null : prev));
                        setHoverInfo(null);
                      }}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        setActivePart(part);
                        setSelectedKey(k);
                        setHoverInfo(null);
                        const pt = clientToSvgMm(e.clientX, e.clientY);
                        setDragging({
                          part,
                          key: k,
                          face,
                          grabOffsetX: pt ? pt.x - cx : 0,
                          grabOffsetY: pt ? pt.y - cy : 0,
                        });
                      }}
                    >
                      <rect
                        x={cx - cw / 2}
                        y={cy - ch / 2}
                        width={cw}
                        height={ch}
                        rx={
                          item.id === 'busbar_pos' || item.id === 'busbar_neg'
                            ? (() => {
                                const bb = getBusbarPreset({
                                  presetId: item.presetId,
                                  termCount: item.busbarTermCount,
                                  studSize: item.busbarStudSize,
                                });
                                return bb.style === 'heavy_duty_studs' ? Math.min(cw, ch) / 2 : 4;
                              })()
                            : 4
                        }
                        fill={
                          item.id === 'busbar_pos'
                            ? '#b91c1c'
                            : item.id === 'busbar_neg'
                              ? '#181a1e'
                              : item.id === 'wire_exit'
                                ? '#451a03'
                                : item.id === 'battery' && face === 'bottom'
                                  ? '#1b1d20'
                                  : item.id === 'fuse_box'
                                    ? '#16181c'
                                    : item.id === 'usina'
                                      ? '#14161a'
                                      : item.id === 'mppt'
                                        ? '#d1d5db'
                                        : item.id === 'dcdc_converter'
                                          ? '#9ca3af'
                                          : item.id === 'inverter'
                                            ? '#16181c'
                                            : item.id === 'breaker'
                                              ? '#f1f5f9'
                                              : item.id === 'switch_12v'
                                                ? '#111317'
                                                : item.id === 'breaker_enclosure'
                                                  ? '#1e293b'
                                                  : '#0f2942'
                        }
                        stroke={
                          isSel
                            ? '#38bdf8'
                            : isHovered
                              ? '#7dd3fc'
                              : item.mountSide === 'outer' && face !== 'bottom'
                                ? '#f97316'
                                : '#94a3b8'
                        }
                        strokeWidth={isSel ? 3 : isHovered ? 2.5 : 1.5}
                        strokeDasharray={item.mountSide === 'outer' && face !== 'bottom' ? '6 3' : undefined}
                        opacity={
                          (item.id === 'busbar_pos' || item.id === 'busbar_neg') &&
                          getBusbarPreset({
                            presetId: item.presetId,
                            termCount: item.busbarTermCount,
                            studSize: item.busbarStudSize,
                          }).style === 'single_post'
                            ? 0.01
                            : 1
                        }
                      />
                      {item.id !== 'wire_exit' &&
                        item.id !== 'fuse_box' &&
                        item.id !== 'usina' &&
                        item.id !== 'mppt' &&
                        item.id !== 'dcdc_converter' &&
                        item.id !== 'inverter' &&
                        item.id !== 'busbar_pos' &&
                        item.id !== 'busbar_neg' &&
                        !(item.id === 'battery' && face === 'bottom') &&
                        [
                          [-cw / 2 + 5, -ch / 2 + 5],
                          [cw / 2 - 5, -ch / 2 + 5],
                          [-cw / 2 + 5, ch / 2 - 5],
                          [cw / 2 - 5, ch / 2 - 5],
                        ].map(([sx, sy], idx) => (
                          <circle key={idx} cx={cx + sx} cy={cy + sy} r={2.5} fill="#e2e8f0" />
                        ))}

                      <ModuleWiringPowerSvg
                        item={item}
                        face={face}
                        cx={cx}
                        cy={cy}
                        activeMpptPresetId={activeMpptPresetId}
                        activeB2bPresetId={activeB2bPresetId}
                        inverterPresets={inverterPresets}
                        activeInverterPresetId={activeInverterPresetId}
                      />
                      <ModuleWiringDistSvg
                        t={t}
                        item={item}
                        face={face}
                        cx={cx}
                        cy={cy}
                        cw={cw}
                        ch={ch}
                        isSel={isSel}
                      />
                    </g>
                  );
                })}

              {routes.map((route) => {
                const color = WIRE_POLARITY_META[route.polarity].color;
                const gauge = route.gaugeMm2 || 10;
                const outerDiaMm = +(getRealWireRadiusMm(gauge) * 2).toFixed(1);
                const strokeW = Math.max(1.8, Math.min(10.0, getRealWireRadiusMm(gauge) * 1.15));
                const isWireHovered = hoveredWireId === route.id;
                const wps = route.waypoints2d;
                if (!wps || wps.length < 2) return null;

                const buildWireHover = () => ({
                  name: route.label || `Cabo ${gauge} mm² (${WIRE_POLARITY_META[route.polarity].label})`,
                  category: route.relaxed ? '🔌 Fiação Direta (Bateria)' : '🔌 Fiação Automática na Parede',
                  isElectrical: true,
                  barProfile: `Bitola ${gauge} mm² · Ø Externo ${outerDiaMm} mm`,
                  barLength: route.lengthMm ? route.lengthMm / 1000 : undefined,
                  purpose: route.lengthMm
                    ? `Ligação interna em "${boxObj.name}" (${(route.lengthMm / 1000).toFixed(2)} m).`
                    : `Ligação interna em "${boxObj.name}".`,
                });

                const pStart = wps[0];
                const pEnd = wps[wps.length - 1];
                const rStart = rects[pStart.face];
                const rEnd = rects[pEnd.face];

                if (route.relaxed) {
                  if (!rStart || !rEnd) return null;
                  const x1 = rStart.x + pStart.uMm;
                  const y1 = rStart.y + pStart.vMm;
                  const x2 = rEnd.x + pEnd.uMm;
                  const y2 = rEnd.y + pEnd.vMm;
                  return (
                    <g
                      key={route.id}
                      style={{ pointerEvents: dragging ? 'none' : 'stroke', cursor: 'help' }}
                      onMouseEnter={(e) => {
                        setHoveredWireId(route.id);
                        setHoverInfo(buildWireHover(), e.clientX, e.clientY);
                      }}
                      onMouseMove={(e) => setHoverInfo(buildWireHover(), e.clientX, e.clientY)}
                      onMouseLeave={() => {
                        setHoveredWireId((prev) => (prev === route.id ? null : prev));
                        setHoverInfo(null);
                      }}
                    >
                      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="transparent" strokeWidth={Math.max(12, strokeW + 8)} />
                      <line
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke={isWireHovered ? '#ffffff' : color}
                        strokeWidth={isWireHovered ? strokeW + 1.5 : strokeW}
                        strokeDasharray="10 6"
                        strokeLinecap="round"
                        strokeOpacity={isWireHovered ? 1 : 0.85}
                      />
                      <circle cx={x1} cy={y1} r={4} fill={color} stroke="#f8fafc" strokeWidth={1.1} style={{ pointerEvents: 'none' }} />
                      <circle cx={x2} cy={y2} r={4} fill={color} stroke="#f8fafc" strokeWidth={1.1} style={{ pointerEvents: 'none' }} />
                    </g>
                  );
                }

                const faceSegments: Array<{ face: ElectronicMountFace; pts: string[] }> = [];
                const hingeJumpers: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
                for (let i = 0; i < wps.length; i++) {
                  const wp = wps[i];
                  const rect = rects[wp.face];
                  if (!rect) continue;
                  const sx = rect.x + wp.uMm;
                  const sy = rect.y + wp.vMm;
                  const prev = i > 0 ? wps[i - 1] : null;
                  const lastSeg = faceSegments[faceSegments.length - 1];
                  if (!prev || prev.face !== wp.face || !lastSeg) {
                    if (prev && prev.face !== wp.face) {
                      const prevRect = rects[prev.face];
                      if (prevRect) {
                        hingeJumpers.push({ x1: prevRect.x + prev.uMm, y1: prevRect.y + prev.vMm, x2: sx, y2: sy });
                      }
                    }
                    faceSegments.push({ face: wp.face, pts: [`${sx},${sy}`] });
                  } else {
                    lastSeg.pts.push(`${sx},${sy}`);
                  }
                }

                return (
                  <g
                    key={route.id}
                    style={{ pointerEvents: dragging ? 'none' : 'stroke', cursor: 'help' }}
                    onMouseEnter={(e) => {
                      setHoveredWireId(route.id);
                      setHoverInfo(buildWireHover(), e.clientX, e.clientY);
                    }}
                    onMouseMove={(e) => setHoverInfo(buildWireHover(), e.clientX, e.clientY)}
                    onMouseLeave={() => {
                      setHoveredWireId((prev) => (prev === route.id ? null : prev));
                      setHoverInfo(null);
                    }}
                  >
                    {faceSegments.map((seg, si) =>
                      seg.pts.length >= 2 ? (
                        <React.Fragment key={`${route.id}_s${si}`}>
                          <polyline
                            points={seg.pts.join(' ')}
                            fill="none"
                            stroke="transparent"
                            strokeWidth={Math.max(12, strokeW + 8)}
                            strokeLinejoin="round"
                            strokeLinecap="round"
                          />
                          <polyline
                            points={seg.pts.join(' ')}
                            fill="none"
                            stroke={isWireHovered ? '#ffffff' : color}
                            strokeWidth={isWireHovered ? strokeW + 1.5 : strokeW}
                            strokeLinejoin="round"
                            strokeLinecap="round"
                            strokeOpacity={isWireHovered ? 1 : 0.92}
                          />
                        </React.Fragment>
                      ) : null
                    )}
                    {hingeJumpers.map((h, hi) => (
                      <line
                        key={`${route.id}_h${hi}`}
                        x1={h.x1}
                        y1={h.y1}
                        x2={h.x2}
                        y2={h.y2}
                        stroke={color}
                        strokeWidth={Math.max(1.8, strokeW * 0.65)}
                        strokeDasharray="4 4"
                        strokeOpacity={0.62}
                      />
                    ))}
                    {rStart && (
                      <circle cx={rStart.x + pStart.uMm} cy={rStart.y + pStart.vMm} r={3.8} fill={color} stroke="#f8fafc" strokeWidth={1.1} />
                    )}
                    {rEnd && (
                      <circle cx={rEnd.x + pEnd.uMm} cy={rEnd.y + pEnd.vMm} r={3.8} fill={color} stroke="#f8fafc" strokeWidth={1.1} />
                    )}
                  </g>
                );
              })}
            </g>
          );
        })}

        {unfoldedLayout.upperRects &&
          crossLevelRoutes.map((route) => {
            const color = WIRE_POLARITY_META[route.polarity].color;
            const gauge = route.gaugeMm2 || 10;
            const outerDiaMm = +(getRealWireRadiusMm(gauge) * 2).toFixed(1);
            const strokeW = Math.max(1.8, Math.min(10.0, getRealWireRadiusMm(gauge) * 1.15));
            const isWireHovered = hoveredWireId === route.id;
            const wps = route.waypoints2d;
            if (!wps || wps.length < 2) return null;

            const upperKeySet = new Set((upperVirtualBox?.electronics || []).map(getItemKey));
            const fromIsUpper = upperKeySet.has(route.fromKey);
            const fromRects = fromIsUpper ? unfoldedLayout.upperRects! : unfoldedLayout.lowerRects;
            const toRects = fromIsUpper ? unfoldedLayout.lowerRects : unfoldedLayout.upperRects!;

            const pStart = wps[0];
            const pEnd = wps[wps.length - 1];
            const rStart = fromRects[pStart.face];
            const rEnd = toRects[pEnd.face];
            if (!rStart || !rEnd) return null;

            const x1 = rStart.x + pStart.uMm;
            const y1 = rStart.y + pStart.vMm;
            const x2 = rEnd.x + pEnd.uMm;
            const y2 = rEnd.y + pEnd.vMm;

            const buildCrossHover = () => ({
              name: route.label || `Cabo ${gauge} mm² (${WIRE_POLARITY_META[route.polarity].label})`,
              category: '🔌 Ligação Parte Inferior ↔ Armário Aéreo',
              isElectrical: true,
              barProfile: `Bitola ${gauge} mm² · Ø Externo ${outerDiaMm} mm`,
              barLength: route.lengthMm ? route.lengthMm / 1000 : undefined,
              purpose: route.lengthMm
                ? `Ligação entre parte inferior e armário aéreo de "${baseBox?.name}" (${(route.lengthMm / 1000).toFixed(2)} m).`
                : `Ligação entre parte inferior e armário aéreo de "${baseBox?.name}".`,
            });

            return (
              <g
                key={route.id}
                style={{ pointerEvents: dragging ? 'none' : 'stroke', cursor: 'help' }}
                onMouseEnter={(e) => {
                  setHoveredWireId(route.id);
                  setHoverInfo(buildCrossHover(), e.clientX, e.clientY);
                }}
                onMouseMove={(e) => setHoverInfo(buildCrossHover(), e.clientX, e.clientY)}
                onMouseLeave={() => {
                  setHoveredWireId((prev) => (prev === route.id ? null : prev));
                  setHoverInfo(null);
                }}
              >
                <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="transparent" strokeWidth={Math.max(12, strokeW + 8)} />
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={isWireHovered ? '#ffffff' : color}
                  strokeWidth={isWireHovered ? strokeW + 1.5 : strokeW}
                  strokeDasharray="8 5"
                  strokeLinecap="round"
                  strokeOpacity={isWireHovered ? 1 : 0.9}
                />
                <circle cx={x1} cy={y1} r={4.2} fill={color} stroke="#f8fafc" strokeWidth={1.2} style={{ pointerEvents: 'none' }} />
                <circle cx={x2} cy={y2} r={4.2} fill={color} stroke="#f8fafc" strokeWidth={1.2} style={{ pointerEvents: 'none' }} />
              </g>
            );
          })}
      </svg>
    </div>
  </div>
);
