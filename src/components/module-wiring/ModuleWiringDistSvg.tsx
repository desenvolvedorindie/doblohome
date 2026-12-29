import React from 'react';
import { getBusbarPreset } from '../../data/busbarPresets';
import { getFuseBoxPreset } from '../../data/fuseBoxPresets';
import {
  ELECTRONIC_COMPONENTS_CATALOG,
  ElectronicMountFace,
  getBreakerEnclosurePreset,
  InstalledElectronicItem,
} from '../../types';
import { ModuleWiringTheme } from './moduleWiringTypes';

interface ModuleWiringDistSvgProps {
  t: ModuleWiringTheme;
  item: InstalledElectronicItem;
  face: ElectronicMountFace;
  cx: number;
  cy: number;
  cw: number;
  ch: number;
  isSel: boolean;
}

export const ModuleWiringDistSvg: React.FC<ModuleWiringDistSvgProps> = ({
  t,
  item,
  face,
  cx,
  cy,
  cw,
  ch,
  isSel,
}) => {
  const meta = ELECTRONIC_COMPONENTS_CATALOG[item.id];
  const rotDeg = Number(item.rotationDeg || 0);
  const labelOut =
    item.id === 'busbar_pos' ||
    item.id === 'busbar_neg' ||
    item.id === 'fuse_box' ||
    item.id === 'usina' ||
    item.id === 'mppt' ||
    item.id === 'b2b' ||
    item.id === 'dcdc_converter' ||
    item.id === 'inverter' ||
    item.id === 'breaker_enclosure' ||
    item.id === 'breaker' ||
    item.id === 'switch_12v' ||
    (item.id === 'battery' && face === 'bottom');

  return (
    <>
      {(item.id === 'busbar_pos' || item.id === 'busbar_neg') && (() => {
        const preset = getBusbarPreset({
          presetId: item.presetId,
          termCount: item.busbarTermCount,
          studSize: item.busbarStudSize,
        });
        const isPos = item.id === 'busbar_pos';
        const baseFill = isPos ? '#dc2626' : '#181a1e';
        const bw = preset.dimensionsMm.width;
        const bh = preset.dimensionsMm.height;
        const holeOff = preset.mountingHoleSpacingMm / 2;

        return (
          <g transform={`rotate(${rotDeg} ${cx} ${cy})`}>
            {preset.style === 'heavy_duty_studs' && (() => {
              const plateW = bw - 44;
              const studSpan = plateW - 22;
              const pitch = preset.studCount > 1 ? studSpan / (preset.studCount - 1) : 0;
              return (
                <>
                  <circle cx={cx - holeOff} cy={cy} r={4.2} fill="#090b0e" stroke="#cbd5e1" strokeWidth={0.9} />
                  <circle cx={cx + holeOff} cy={cy} r={4.2} fill="#090b0e" stroke="#cbd5e1" strokeWidth={0.9} />
                  <rect x={cx - plateW / 2} y={cy - 10} width={plateW} height={20} rx={10} fill="#e2e8f0" stroke="#64748b" strokeWidth={1} />
                  <rect x={cx - (plateW + 4) / 2} y={cy - 12} width={plateW + 4} height={24} rx={12} fill="none" stroke="rgba(241,245,249,0.65)" strokeWidth={1.1} strokeDasharray="4 2" />
                  {Array.from({ length: preset.studCount }).map((_, idx) => {
                    const sx = cx - studSpan / 2 + idx * pitch;
                    const isOuter = idx === 0 || idx === preset.studCount - 1;
                    return (
                      <g key={`hd_s_${idx}`}>
                        <circle cx={sx} cy={cy} r={7.2} fill="#cbd5e1" stroke="#334155" strokeWidth={0.8} />
                        <circle cx={sx} cy={cy} r={isOuter ? 6.2 : 3.8} fill={isOuter ? '#111317' : '#f8fafc'} stroke={isOuter ? '#475569' : '#334155'} strokeWidth={0.8} />
                      </g>
                    );
                  })}
                </>
              );
            })()}
            {preset.style === 'hybrid_stud_screw' && (
              <>
                <circle cx={cx - holeOff} cy={cy} r={3.8} fill="#090b0e" stroke="#94a3b8" strokeWidth={0.8} />
                <circle cx={cx + holeOff} cy={cy} r={3.8} fill="#090b0e" stroke="#94a3b8" strokeWidth={0.8} />
                <rect x={cx - 57} y={cy - 7.5} width={114} height={15} rx={1.5} fill="#e2e8f0" stroke="#64748b" strokeWidth={0.9} />
                {[-49, 49].map((ox) => (
                  <g key={`hy_m6_${ox}`}>
                    <circle cx={cx + ox} cy={cy} r={6.0} fill="#111317" stroke="#94a3b8" strokeWidth={0.9} />
                    <circle cx={cx + ox} cy={cy} r={2.8} fill="#334155" />
                  </g>
                ))}
                {Array.from({ length: 6 }).map((_, idx) => {
                  const sx = cx - 32.5 + idx * 13;
                  return (
                    <g key={`hy_m4_${idx}`}>
                      <circle cx={sx} cy={cy} r={3.8} fill="#f1f5f9" stroke="#334155" strokeWidth={0.7} />
                      <line x1={sx - 2.2} y1={cy} x2={sx + 2.2} y2={cy} stroke="#0f172a" strokeWidth={0.9} />
                      <line x1={sx} y1={cy - 2.2} x2={sx} y2={cy + 2.2} stroke="#0f172a" strokeWidth={0.9} />
                    </g>
                  );
                })}
              </>
            )}
            {preset.style === 'single_post' && (
              <>
                <rect x={cx - 9} y={cy - bh / 2} width={18} height={bh} rx={9} fill={baseFill} stroke={isSel ? '#38bdf8' : '#94a3b8'} strokeWidth={1.3} />
                <rect x={cx - bw / 2} y={cy - 12} width={bw} height={24} rx={12} fill={baseFill} stroke={isSel ? '#38bdf8' : '#94a3b8'} strokeWidth={1.3} />
                <circle cx={cx} cy={cy - holeOff} r={3.2} fill="#090b0e" stroke="#cbd5e1" strokeWidth={0.8} />
                <circle cx={cx} cy={cy + holeOff} r={3.2} fill="#090b0e" stroke="#cbd5e1" strokeWidth={0.8} />
                <circle cx={cx - 15.5} cy={cy} r={3.4} fill="#090b0e" stroke="#475569" strokeWidth={0.7} />
                <circle cx={cx + 15.5} cy={cy} r={3.4} fill="#090b0e" stroke="#475569" strokeWidth={0.7} />
                <circle cx={cx} cy={cy} r={8.0} fill="#cbd5e1" stroke="#334155" strokeWidth={0.9} />
                <circle cx={cx} cy={cy} r={4.2} fill="#f8fafc" stroke="#334155" strokeWidth={0.8} />
              </>
            )}
          </g>
        );
      })()}

      {item.id === 'fuse_box' && (() => {
        const preset = getFuseBoxPreset(item.presetId || item.fuseWayCount);
        const is12Way = preset.id === 'fuse_box_12way';
        const rowColors = ['#f97316', '#dc2626', '#dc2626', '#2563eb', '#2563eb', '#eab308'];

        return (
          <g transform={`rotate(${rotDeg} ${cx} ${cy})`}>
            <rect
              x={cx - (is12Way ? 8 : 6.5)}
              y={cy - (is12Way ? 79 : 63)}
              width={is12Way ? 16 : 13}
              height={is12Way ? 12 : 11}
              rx={2}
              fill="#facc15"
              stroke="#854d0e"
              strokeWidth={0.8}
            />
            {!is12Way ? (
              <>
                <circle cx={cx - 17.5} cy={cy - 53.5} r={3.6} fill="#090b0e" stroke="#94a3b8" strokeWidth={0.8} />
                <circle cx={cx + 17.5} cy={cy + 53.5} r={3.6} fill="#090b0e" stroke="#94a3b8" strokeWidth={0.8} />
                {rowColors.map((colHex, row) => {
                  const fy = cy - 33 + row * 15;
                  return (
                    <g key={`fb6_r${row}`}>
                      <rect x={cx - 9.5} y={fy - 2.8} width={19} height={5.6} rx={1} fill={colHex} stroke="#0f172a" strokeWidth={0.6} />
                      <circle cx={cx - 19.5} cy={fy} r={3.2} fill="#e2e8f0" stroke="#334155" strokeWidth={0.7} />
                      <circle cx={cx + 19.5} cy={fy} r={3.2} fill="#e2e8f0" stroke="#334155" strokeWidth={0.7} />
                    </g>
                  );
                })}
              </>
            ) : (
              <>
                {[[-31.75, -69.5], [31.75, -69.5], [-31.75, 69.5], [31.75, 69.5]].map(([hx, hy], idx) => (
                  <circle key={`fb12_h${idx}`} cx={cx + hx} cy={cy + hy} r={3.8} fill="#090b0e" stroke="#94a3b8" strokeWidth={0.8} />
                ))}
                <circle cx={cx} cy={cy - 70} r={6} fill="#cbd5e1" stroke="#0f172a" strokeWidth={0.9} />
                <text x={cx - 16} y={cy - 67} textAnchor="middle" fill="#e2e8f0" fontSize={9} fontWeight={900}>−</text>
                <text x={cx + 16} y={cy - 67} textAnchor="middle" fill="#e2e8f0" fontSize={9} fontWeight={900}>−</text>
                <rect x={cx - 35} y={cy - 57} width={21} height={29} rx={1.5} fill="#94a3b8" opacity={0.4} />
                <rect x={cx + 14} y={cy - 57} width={21} height={29} rx={1.5} fill="#94a3b8" opacity={0.4} />
                {[-31, -18, 18, 31].map((nx, ci) =>
                  [-53, -43, -33].map((ny, ri) => (
                    <circle key={`fb12_n_${ci}_${ri}`} cx={cx + nx} cy={cy + ny} r={3} fill="#e2e8f0" stroke="#334155" strokeWidth={0.6} />
                  ))
                )}
                {rowColors.map((colHex, row) => {
                  const fy = cy - 12 + row * 13;
                  return (
                    <g key={`fb12_r${row}`}>
                      <rect x={cx - 22} y={fy - 2.6} width={19} height={5.2} rx={1} fill={colHex} stroke="#0f172a" strokeWidth={0.6} />
                      <rect x={cx + 3} y={fy - 2.6} width={19} height={5.2} rx={1} fill={colHex} stroke="#0f172a" strokeWidth={0.6} />
                      <circle cx={cx - 33.5} cy={fy} r={3.1} fill="#e2e8f0" stroke="#334155" strokeWidth={0.7} />
                      <circle cx={cx + 33.5} cy={fy} r={3.1} fill="#e2e8f0" stroke="#334155" strokeWidth={0.7} />
                    </g>
                  );
                })}
                <circle cx={cx} cy={cy + 70} r={6} fill="#cbd5e1" stroke="#0f172a" strokeWidth={0.9} />
                <text x={cx - 16} y={cy + 73} textAnchor="middle" fill="#fca5a5" fontSize={9} fontWeight={900}>+</text>
                <text x={cx + 16} y={cy + 73} textAnchor="middle" fill="#fca5a5" fontSize={9} fontWeight={900}>+</text>
              </>
            )}
          </g>
        );
      })()}

      {item.id === 'breaker' && (() => {
        const isRot90 = rotDeg === 90 || rotDeg === 270;
        const bw = isRot90 ? ch : cw;
        const bh = isRot90 ? cw : ch;
        const poleX = bw * 0.25;
        const termY = bh * 0.4;
        return (
          <g transform={`rotate(${rotDeg}, ${cx}, ${cy})`} style={{ pointerEvents: 'none' }}>
            <line x1={cx} y1={cy - bh / 2} x2={cx} y2={cy + bh / 2} stroke="#cbd5e1" strokeWidth={1.2} />
            <text x={cx - poleX + 8} y={cy - bh / 2 + 10} textAnchor="middle" fill="#0f172a" fontSize={8} fontWeight={900}>−</text>
            <text x={cx + poleX + 8} y={cy - bh / 2 + 10} textAnchor="middle" fill="#dc2626" fontSize={8} fontWeight={900}>+</text>
            {[-poleX, poleX].map((px, pi) =>
              [-termY, termY].map((py, ti) => (
                <g key={`bk_t_${pi}_${ti}`}>
                  <rect x={cx + px - 6} y={cy + py - 5} width={12} height={10} rx={1.5} fill="#cbd5e1" stroke="#64748b" strokeWidth={0.7} />
                  <circle cx={cx + px} cy={cy + py} r={3.6} fill="#94a3b8" stroke="#334155" strokeWidth={0.8} />
                  <line x1={cx + px - 2} y1={cy + py} x2={cx + px + 2} y2={cy + py} stroke="#334155" strokeWidth={0.9} />
                  <line x1={cx + px} y1={cy + py - 2} x2={cx + px} y2={cy + py + 2} stroke="#334155" strokeWidth={0.9} />
                </g>
              ))
            )}
            <rect x={cx - bw / 2 + 3} y={cy - bh * 0.24} width={bw / 2 - 5} height={7} rx={1} fill="#0f172a" />
            <rect x={cx + 2} y={cy - bh * 0.24} width={bw / 2 - 5} height={7} rx={1} fill="#0f172a" />
            <text x={cx - poleX} y={cy - bh * 0.24 + 5.5} textAnchor="middle" fill="#ffffff" fontSize={5.2} fontWeight={900}>DIHOOL</text>
            <rect x={cx - 8} y={cy - 2} width={5} height={3} fill="#16a34a" />
            <rect x={cx + 3} y={cy - 2} width={5} height={3} fill="#16a34a" />
            <rect x={cx - bw / 2 + 3} y={cy + bh * 0.08} width={bw - 6} height={10} rx={2} fill="#2563eb" stroke="#1d4ed8" strokeWidth={0.8} />
            <rect x={cx - bw * 0.22} y={cy + bh * 0.09} width={bw * 0.44} height={8} rx={1.5} fill="#93c5fd" fillOpacity={0.55} />
          </g>
        );
      })()}

      {item.id === 'breaker_enclosure' && (() => {
        const preset = getBreakerEnclosurePreset(item.enclosureWays);
        const isRot90 = rotDeg === 90 || rotDeg === 270;
        const bw = isRot90 ? ch : cw;
        const bh = isRot90 ? cw : ch;
        const rowYs = preset.rows === 2 ? [cy - bh * 0.23, cy + bh * 0.23] : [cy];
        return (
          <g transform={`rotate(${rotDeg}, ${cx}, ${cy})`} style={{ pointerEvents: 'none' }}>
            <rect
              x={cx - bw / 2 + 5}
              y={cy - bh / 2 + 5}
              width={bw - 10}
              height={bh - 10}
              rx={3}
              fill="#0f172a"
              fillOpacity={0.55}
              stroke="#38bdf8"
              strokeOpacity={0.45}
              strokeWidth={1}
            />
            {rowYs.map((ry, ri) => (
              <g key={`enc_rail_${ri}`}>
                <rect
                  x={cx - bw / 2 + 10}
                  y={ry - 14}
                  width={bw - 20}
                  height={28}
                  rx={1.5}
                  fill="#475569"
                  fillOpacity={0.45}
                  stroke="#94a3b8"
                  strokeWidth={0.7}
                />
              </g>
            ))}
          </g>
        );
      })()}

      {item.id === 'switch_12v' && (() => {
        const rCollar = Math.min(cw, ch) * 0.33;
        const sOff = Math.min(cw, ch) * 0.35;
        return (
          <g transform={`rotate(${rotDeg}, ${cx}, ${cy})`} style={{ pointerEvents: 'none' }}>
            {[-sOff, sOff].map((sx, xi) =>
              [-sOff, sOff].map((sy, yi) => (
                <circle key={`sw_sc_${xi}_${yi}`} cx={cx + sx} cy={cy + sy} r={2.2} fill="#334155" stroke="#64748b" strokeWidth={0.6} />
              ))
            )}
            <circle cx={cx} cy={cy} r={rCollar} fill="#181b20" stroke="#475569" strokeWidth={0.9} />
            <rect x={cx - rCollar * 0.48} y={cy - rCollar * 0.72} width={rCollar * 0.96} height={rCollar * 1.44} rx={2.5} fill="#262b34" stroke="#475569" strokeWidth={0.6} />
            <circle cx={cx} cy={cy + rCollar * 0.35} r={2.2} fill="#3b82f6" stroke="#93c5fd" strokeWidth={0.6} />
          </g>
        );
      })()}

      <text
        x={cx}
        y={labelOut ? cy - ch / 2 - 6 : cy + 3}
        textAnchor="middle"
        fill={labelOut ? t.labelOut : '#f8fafc'}
        fontSize={Math.max(9, Math.min(13, cw * 0.16))}
        fontWeight={800}
      >
        {item.id === 'busbar_pos' || item.id === 'busbar_neg'
          ? (() => {
              const bb = getBusbarPreset({
                presetId: item.presetId,
                termCount: item.busbarTermCount,
                studSize: item.busbarStudSize,
              });
              return `${item.label || meta?.shortName} (${bb.shortName} · ${bb.dimensionsMm.width}×${bb.dimensionsMm.height}mm)`;
            })()
          : item.id === 'fuse_box'
            ? (() => {
                const fb = getFuseBoxPreset(item.presetId || item.fuseWayCount);
                return `${item.label || meta?.shortName} (${fb.wayCount}V · ${fb.dimensionsMm.width}×${fb.dimensionsMm.height}mm)`;
              })()
            : item.id === 'breaker_enclosure'
              ? `${item.label || meta?.shortName} (${item.enclosureWays || 12} Mód. DIN)`
              : item.label || meta?.shortName || item.id}
        {item.mountSide === 'outer' && face !== 'bottom' ? ' [EXT]' : ''}
      </text>
    </>
  );
};
