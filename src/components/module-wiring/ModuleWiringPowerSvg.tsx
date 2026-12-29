import React from 'react';
import { getB2bPresetById } from '../../data/b2bPresets';
import { getMpptPresetById } from '../../data/mpptPresets';
import {
  ELECTRONIC_COMPONENTS_CATALOG,
  ElectronicMountFace,
  InstalledElectronicItem,
  InverterPreset,
} from '../../types';

interface ModuleWiringPowerSvgProps {
  item: InstalledElectronicItem;
  face: ElectronicMountFace;
  cx: number;
  cy: number;
  activeMpptPresetId: string;
  activeB2bPresetId: string;
  inverterPresets: InverterPreset[];
  activeInverterPresetId: string;
}

export const ModuleWiringPowerSvg: React.FC<ModuleWiringPowerSvgProps> = ({
  item,
  face,
  cx,
  cy,
  activeMpptPresetId,
  activeB2bPresetId,
  inverterPresets,
  activeInverterPresetId,
}) => {
  const meta = ELECTRONIC_COMPONENTS_CATALOG[item.id];
  const rotDeg = Number(item.rotationDeg || 0);

  if (item.id === 'battery' && face === 'bottom') {
    const baseW = meta?.dimensionsMm.width || 272;
    const baseD = meta?.dimensionsMm.depth || 398;
    const sx = baseW / 272;
    const sz = baseD / 398;
    const edgeX = baseW / 2 - 8;
    const edgeZ = baseD / 2 - 8;
    const zStops = [edgeZ, edgeZ / 2, 0, -edgeZ / 2, -edgeZ];
    const xMids = [edgeX / 3, -edgeX / 3];
    const lidScrews: [number, number][] = [];
    [edgeX, -edgeX].forEach((px) => zStops.forEach((pz) => lidScrews.push([px, pz])));
    [edgeZ, -edgeZ].forEach((pz) => xMids.forEach((px) => lidScrews.push([px, pz])));

    return (
      <g transform={`rotate(${rotDeg} ${cx} ${cy})`}>
        <rect
          x={cx - (baseW - 24 * sx) / 2}
          y={cy - (baseD - 26 * sz) / 2}
          width={baseW - 24 * sx}
          height={baseD - 26 * sz}
          rx={2}
          fill="none"
          stroke="#334155"
          strokeWidth={1}
          strokeDasharray="4 3"
        />
        {lidScrews.map(([px, pz], idx) => (
          <circle
            key={`bs_${idx}`}
            cx={cx + px}
            cy={cy + pz}
            r={2.2}
            fill="#64748b"
            stroke="#0f172a"
            strokeWidth={0.6}
          />
        ))}
        <rect x={cx - 48 * sx} y={cy + baseD / 2 - 3} width={96 * sx} height={6} rx={2} fill="#cbd5e1" stroke="#0f172a" strokeWidth={0.8} />
        <rect x={cx - 48 * sx} y={cy - baseD / 2 - 3} width={96 * sx} height={6} rx={2} fill="#cbd5e1" stroke="#0f172a" strokeWidth={0.8} />
        <rect x={cx - 26 * sx} y={cy + baseD / 2 - 8} width={52 * sx} height={5} rx={1} fill="#dc2626" stroke="#f8fafc" strokeWidth={0.6} />
        <rect x={cx - 62 * sx - 25 * sx} y={cy + 140 * sz - 25 * sz} width={50 * sx} height={50 * sz} rx={4} fill="#f95716" stroke="#fed7aa" strokeWidth={1.2} />
        <text x={cx - 62 * sx} y={cy + 140 * sz + 7} textAnchor="middle" fill="#ffffff" fontSize={22} fontWeight={900}>+</text>
        <rect x={cx - 62 * sx - 25 * sx} y={cy + 68 * sz - 25 * sz} width={50 * sx} height={50 * sz} rx={4} fill="#18181b" stroke="#94a3b8" strokeWidth={1.4} />
        <text x={cx - 62 * sx} y={cy + 68 * sz + 7} textAnchor="middle" fill="#ffffff" fontSize={24} fontWeight={900}>−</text>
        <rect x={cx - 64 * sx - 44 * sx} y={cy - 48 * sz - 69 * sz} width={88 * sx} height={138 * sz} rx={4} fill="#111317" stroke="#475569" strokeWidth={1.2} />
        <rect x={cx - 64 * sx - 28 * sx} y={cy - 48 * sz - 48 * sz} width={56 * sx} height={96 * sz} rx={2} fill="#1d4ed8" stroke="#38bdf8" strokeWidth={1.2} />
        <text x={cx - 64 * sx} y={cy - 48 * sz + 4} textAnchor="middle" fill="#e0f2fe" fontSize={10} fontWeight={800}>JK 4.3&quot;</text>
        <circle cx={cx - 96 * sx} cy={cy - 150 * sz} r={11} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.2} />
        <circle cx={cx - 96 * sx} cy={cy - 150 * sz} r={7.5} fill="none" stroke="#38bdf8" strokeWidth={1.8} />
        <text x={cx + 56 * sx} y={cy + 4} textAnchor="middle" fill="#58c92c" fontSize={13} fontWeight={900}>KINGBO</text>
      </g>
    );
  }

  if (item.id === 'usina') {
    return (
      <g transform={`rotate(${rotDeg} ${cx} ${cy})`}>
        <rect x={cx - 180} y={cy - 100} width={46} height={200} rx={3} fill="#0e1014" stroke="#334155" strokeWidth={0.9} />
        <rect x={cx + 134} y={cy - 100} width={46} height={200} rx={3} fill="#0e1014" stroke="#334155" strokeWidth={0.9} />
        {[[-170, -82], [170, -82], [-170, 82], [170, 82]].map(([hx, hy], idx) => (
          <circle key={`us_h_${idx}`} cx={cx + hx} cy={cy + hy} r={3.5} fill="#cbd5e1" stroke="#0f172a" strokeWidth={0.8} />
        ))}
        <rect x={cx + 148} y={cy + 55} width={18} height={24} rx={2} fill="#05070a" stroke="#475569" strokeWidth={0.8} />
        <rect x={cx + 151} y={cy + 59} width={12} height={16} rx={1} fill="#e2e8f0" />
        <text x={cx + 124} y={cy + 78} textAnchor="end" fill="#ef4444" fontSize={14} fontWeight={900} fontStyle="italic">Spark</text>
        <circle cx={cx - 168} cy={cy - 40} r={14} fill="#05070a" stroke="#475569" strokeWidth={1.1} />
        <circle cx={cx - 168} cy={cy - 40} r={8} fill="none" stroke="#334155" strokeWidth={0.9} />
        <rect x={cx - 171} y={cy + 36} width={30} height={44} rx={2} fill="#dbe2ea" stroke="#475569" strokeWidth={1} />
        <circle cx={cx - 158} cy={cy + 47} r={5.2} fill="#0f172a" stroke="#64748b" strokeWidth={0.8} />
        <circle cx={cx - 158} cy={cy + 69} r={5.2} fill="#0f172a" stroke="#64748b" strokeWidth={0.8} />
        <rect x={cx - 68} y={cy - 78} width={136} height={34} rx={6} fill="#facc15" stroke="#e2e8f0" strokeWidth={1.5} />
        <text x={cx} y={cy - 54} textAnchor="middle" fill="#111827" fontSize={23} fontWeight={900}>USINA</text>
        <circle cx={cx} cy={cy + 14} r={54} fill="#facc15" stroke="#e2e8f0" strokeWidth={1.8} />
        <path d={`M ${cx} ${cy + 14} L ${cx - 42} ${cy - 22} A 54 54 0 0 1 ${cx + 42} ${cy - 22} Z`} fill="#121417" />
        <text x={cx} y={cy - 10} textAnchor="middle" fill="#ef4444" fontSize={14} fontWeight={900} fontStyle="italic">SMART</text>
        <rect x={cx - 28} y={cy + 22} width={56} height={22} rx={3} fill="#0b111b" stroke="#334155" strokeWidth={1.1} />
        <text x={cx} y={cy + 37} textAnchor="middle" fill="#e0f2fe" fontSize={14} fontWeight={900} fontFamily="monospace">14.4</text>
        <text x={cx - 124} y={cy + 60} textAnchor="start" fill="#facc15" fontSize={22} fontWeight={900} fontStyle="italic">150A</text>
        <rect x={cx - 124} y={cy + 66} width={56} height={14} rx={2} fill="#dc2626" />
        <text x={cx - 96} y={cy + 76} textAnchor="middle" fill="#ffffff" fontSize={8.5} fontWeight={900}>12 VOLTS</text>
      </g>
    );
  }

  if (item.id === 'mppt') {
    const preset = getMpptPresetById(item.presetId || activeMpptPresetId);
    const style =
      preset.visualStyle ||
      (preset.id === 'mppt-60a-150v-white'
        ? 'compact_white_150v'
        : preset.id === 'fglmvz-mppt-60a-180v'
          ? 'fglmvz_silver_180v'
          : 'kingbo_mpk8');
    const bw = preset.dimensionsMm.width;
    const bh = preset.dimensionsMm.height;
    return (
      <g transform={`rotate(${rotDeg} ${cx} ${cy})`}>
        {style === 'kingbo_mpk8' && (
          <>
            <rect x={cx - bw / 2} y={cy - bh / 2} width={bw} height={bh} rx={2} fill="#14161a" />
            <rect x={cx - bw / 2 + 12} y={cy - bh / 2} width={bw - 24} height={bh - 35} rx={3} fill="#d4d8de" />
            <rect x={cx - bw / 2 + 12} y={cy + bh / 2 - 35} width={bw - 24} height={35} rx={2} fill="#111317" />
            <rect x={cx - 60} y={cy - 86} width={120} height={116} rx={10} fill="#0c0f14" stroke="#f1f5f9" strokeWidth={1.6} />
            <rect x={cx - 46} y={cy - 64} width={92} height={38} rx={3} fill="#041024" stroke="#64748b" strokeWidth={0.9} />
            <text x={cx} y={cy - 41} textAnchor="middle" fill="#38bdf8" fontSize={10} fontWeight={900} fontFamily="monospace">42.6V · 38A</text>
            {[-32, 0, 32].map((dx) => (
              <circle key={`kb_b_${dx}`} cx={cx + dx} cy={cy - 6} r={5.5} fill="#e2e8f0" />
            ))}
            <text x={cx} y={cy + 18} textAnchor="middle" fill="#f8fafc" fontSize={10} fontWeight={900}>KINGBO</text>
            <text x={cx} y={cy + 58} textAnchor="middle" fill="#111827" fontSize={11} fontWeight={900}>/// SOLAR</text>
          </>
        )}
        {style === 'compact_white_150v' && (
          <>
            <rect x={cx - bw / 2} y={cy - bh / 2} width={bw} height={bh} rx={2} fill="#14161a" />
            <rect x={cx - bw / 2 + 11} y={cy - bh / 2} width={bw - 22} height={bh - 28} rx={3} fill="#f1f5f9" />
            <rect x={cx - bw / 2 + 11} y={cy + bh / 2 - 28} width={bw - 22} height={28} rx={2} fill="#111317" />
            <rect x={cx - 50} y={cy - 78} width={100} height={58} rx={7} fill="#090c10" />
            <text x={cx - 10} y={cy - 48} textAnchor="middle" fill="#38bdf8" fontSize={9.5} fontWeight={900} fontFamily="monospace">20.7V 9.3A</text>
            <circle cx={cx + 34} cy={cy - 34} r={7.5} fill="#38bdf8" />
            <text x={cx + 34} y={cy - 31} textAnchor="middle" fill="#ffffff" fontSize={5.5} fontWeight={800}>Set</text>
            <text x={cx} y={cy + 18} textAnchor="middle" fill="#111827" fontSize={22} fontWeight={900}>MPPT</text>
            <text x={cx} y={cy + 36} textAnchor="middle" fill="#1f2937" fontSize={7.5} fontWeight={700}>MAX PV: 150VDC</text>
          </>
        )}
        {style === 'fglmvz_silver_180v' && (
          <>
            <rect x={cx - bw / 2} y={cy - bh / 2} width={bw} height={bh} rx={4} fill="#c8ced6" stroke="#14161a" strokeWidth={1.2} />
            {[-1, 1].map((s) =>
              [-76, 76].map((ey) => (
                <rect key={`fg_e_${s}_${ey}`} x={s < 0 ? cx - bw / 2 - 1 : cx + bw / 2 - 5} y={cy + ey - 14} width={6} height={28} rx={1.5} fill="#14161a" />
              ))
            )}
            <path d={`M ${cx - 64} ${cy - 86} Q ${cx} ${cy - 106} ${cx + 64} ${cy - 86} L ${cx + 58} ${cy - 14} Q ${cx + 52} ${cy + 16} ${cx} ${cy + 36} Q ${cx - 52} ${cy + 16} ${cx - 58} ${cy - 14} Z`} fill="#0c0f14" />
            <rect x={cx - 42} y={cy - 68} width={84} height={54} rx={2} fill="#0a1428" stroke="#94a3b8" strokeWidth={1} />
            <text x={cx} y={cy - 38} textAnchor="middle" fill="#93c5fd" fontSize={9.5} fontWeight={800}>MPPT-PV</text>
            <text x={cx} y={cy + 6} textAnchor="middle" fill="#f8fafc" fontSize={8.5} fontWeight={800}>12V 24V 48V</text>
            <text x={cx} y={cy + 66} textAnchor="middle" fill="#111827" fontSize={14} fontWeight={900}>MPPT SOLAR</text>
            <rect x={cx - 66} y={cy + 88} width={132} height={24} rx={2} fill="#111317" />
            <text x={cx} y={cy + 104} textAnchor="middle" fill="#f8fafc" fontSize={13} fontWeight={900}>FGLMVZ</text>
          </>
        )}
      </g>
    );
  }

  if (item.id === 'b2b') {
    const preset = getB2bPresetById(item.presetId || activeB2bPresetId);
    const is60 = preset.chargingAmps >= 60;
    const bw = preset.dimensionsMm.width;
    const bh = preset.dimensionsMm.height;
    const top = cy - bh / 2;
    const bodyBottom = cy + bh / 2 - 30;
    const left = cx - bw / 2;
    const sx = cx - 3 + 19.5;
    const stripL = cx - 3;
    const stripW = 39;
    const fins: number[] = [];
    for (let x = cx - 83; x <= stripL - 3; x += 9) fins.push(x);
    for (let x = stripL + stripW + 3; x <= cx + 83; x += 9) fins.push(x);
    return (
      <g transform={`rotate(${rotDeg} ${cx} ${cy})`}>
        <rect x={left} y={top} width={bw} height={bodyBottom - top} fill="#1a1c20" />
        <rect x={cx - 85} y={top} width={170} height={bodyBottom - top} fill="#14161a" />
        {fins.map((x) => (
          <line key={`b2b_fin_${x}`} x1={x} y1={top + 2} x2={x} y2={bodyBottom - 2} stroke="#2b2f36" strokeWidth={2.4} />
        ))}
        <rect x={stripL} y={top} width={stripW} height={bodyBottom - top} fill="#16181c" stroke="#2b2f36" strokeWidth={0.6} />
        {[-1, 1].map((s) =>
          [top + 28, bodyBottom - 28].map((yy) => (
            <rect key={`b2b_slot_${s}_${yy}`} x={cx + s * 90 - 2.5} y={yy - 6} width={5} height={12} rx={2.5} fill="#050505" />
          ))
        )}
        <text transform={`translate(${sx - 6} ${bodyBottom - 38}) rotate(-90)`} fill="#f1f5f9" fontSize={17} fontWeight={900} textAnchor="start">OLYS</text>
        <text transform={`translate(${sx - 5} ${cy - 20}) rotate(-90)`} fill="#e2e8f0" fontSize={8} fontWeight={800} textAnchor="middle">DC-DC BATTERY CHARGER</text>
        <text transform={`translate(${sx + 8} ${cy - 20}) rotate(-90)`} fill="#cbd5e1" fontSize={6.5} fontWeight={600} textAnchor="middle">{`B2B: 12V-12V,${is60 ? 60 : 30}A`}</text>
        {[{ dx: -30, c: '#9f232c' }, { dx: -10, c: '#181a1e' }, { dx: 10, c: '#9f232c' }].map((tm) => (
          <g key={`b2b_term_${tm.dx}`}>
            <rect x={cx + tm.dx - 9.5} y={bodyBottom} width={19} height={30} rx={2} fill={tm.c} stroke="#0a0a0a" strokeWidth={0.6} />
            <circle cx={cx + tm.dx} cy={bodyBottom + 7} r={3} fill="#d1d5db" />
            <rect x={cx + tm.dx - 4.5} y={bodyBottom + 17} width={9} height={12} rx={is60 ? 4.5 : 1} fill="#e5e7eb" />
          </g>
        ))}
        <rect x={cx + 32} y={bodyBottom + 8} width={26} height={14} rx={1.5} fill="#22c55e" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <rect key={`b2b_pin_${i}`} x={cx + 34 + i * 4.2} y={bodyBottom + 13} width={3} height={7} fill="#14532d" />
        ))}
        <rect x={cx + 36} y={bodyBottom + 1} width={20} height={6} fill="#e11d48" />
        <rect x={cx + 64} y={bodyBottom + 2} width={12} height={6} fill="#f1f5f9" />
        <rect x={cx + 64} y={bodyBottom + 16} width={12} height={10} fill="#0a0a0a" />
        {[28, 36, 44, 52].map((lx, i) => (
          <circle key={`b2b_led_${lx}`} cx={cx + lx} cy={bodyBottom - 3} r={1.6} fill={['#22c55e', '#facc15', '#22c55e', '#ef4444'][i]} />
        ))}
      </g>
    );
  }

  if (item.id === 'dcdc_converter') {
    const bw = 80;
    const bh = 100;
    const top = cy - bh / 2;
    const bottom = cy + bh / 2;
    const left = cx - bw / 2;
    const bodyW = 55;
    const bodyL = cx - bodyW / 2;
    const fins = Array.from({ length: 11 }, (_, i) => top + 4 + (i * 92) / 10);
    const bosses: Array<[number, number]> = [[cx, cy - 21.5], [cx, cy + 21.5], [cx - 15.5, cy + 41.5], [cx + 15.5, cy + 41.5]];
    const leads = [{ dx: -12, c: '#eab308' }, { dx: -4, c: '#111827' }, { dx: 4, c: '#f8fafc' }, { dx: 12, c: '#dc2626' }];
    return (
      <g transform={`rotate(${rotDeg} ${cx} ${cy})`}>
        {leads.map((l) => (
          <rect key={`dcdc_lead_${l.dx}`} x={cx + l.dx - 1.8} y={bottom} width={3.6} height={12} rx={1} fill={l.c} stroke="#0f172a" strokeWidth={0.5} />
        ))}
        <rect x={cx - 18} y={bottom - 3} width={36} height={3.5} rx={0.8} fill="#15181c" />
        <rect x={left} y={top} width={bw} height={bh} rx={3} fill="#9ca3af" stroke="#4b5563" strokeWidth={0.9} />
        <rect x={bodyL} y={top} width={bodyW} height={bh} rx={1.5} fill="#b0b6bf" stroke="#64748b" strokeWidth={0.7} />
        {fins.map((fy, i) => (
          <rect key={`dcdc_fin_${i}`} x={bodyL + 1} y={fy - 1.6} width={bodyW - 2} height={3.2} rx={0.5} fill="#cbd5e1" stroke="#475569" strokeWidth={0.5} />
        ))}
        {bosses.map(([bx, by], i) => (
          <circle key={`dcdc_boss_${i}`} cx={bx} cy={by} r={3.4} fill="#d1d5db" stroke="#64748b" strokeWidth={0.7} />
        ))}
        {[-35, 35].map((dx) =>
          [-24, 24].map((dy) => (
            <g key={`dcdc_hole_${dx}_${dy}`}>
              <circle cx={cx + dx} cy={cy + dy} r={3.2} fill="#6b7280" />
              <circle cx={cx + dx} cy={cy + dy} r={2.4} fill="#0f172a" stroke="#e2e8f0" strokeWidth={0.7} />
            </g>
          ))
        )}
      </g>
    );
  }

  if (item.id === 'inverter') {
    const preset = inverterPresets.find((p) => p.id === (item.presetId || activeInverterPresetId)) || inverterPresets[0];
    const bw = preset?.dimensionsMm.width || 275;
    const bd = preset?.dimensionsMm.depth || 320;
    const watts = Math.round(preset?.continuousWatts || 2000);
    const peak = Math.round(preset?.peakWatts || 4000);
    const dcV = Math.round(preset?.dcVoltage || 12);
    const acV = Math.round(preset?.acVoltage || 220);
    const left = cx - bw / 2;
    const top = cy - bd / 2;
    const bodyTop = top + 11;
    const bodyBottom = cy + bd / 2 - 11;
    const bandH = 44;
    const s = bw / 275;
    return (
      <g transform={`rotate(${rotDeg} ${cx} ${cy})`}>
        <rect x={cx - bw * 0.16 - 21 * s} y={top} width={42 * s} height={11} rx={1.5} fill="#22c55e" stroke="#052e16" strokeWidth={0.7} />
        {[-13, 0, 13].map((ox) => (
          <rect key={`inv_ac_${ox}`} x={cx - bw * 0.16 + ox * s - 3.5 * s} y={top + 2} width={7 * s} height={6} fill="#090b0e" />
        ))}
        <rect x={cx + bw * 0.095 - 20 * s} y={top} width={40 * s} height={11} rx={1.5} fill="#0f1115" stroke="#475569" strokeWidth={0.6} />
        <rect x={cx - 33 * s} y={bodyBottom} width={66 * s} height={11} rx={1.5} fill="#bae6fd" fillOpacity={0.55} stroke="#94a3b8" strokeWidth={0.7} />
        <circle cx={cx - 19 * s} cy={bodyBottom + 5.5} r={4.5} fill="#d1d5db" stroke="#334155" strokeWidth={0.8} />
        <circle cx={cx + 19 * s} cy={bodyBottom + 5.5} r={4.5} fill="#d1d5db" stroke="#334155" strokeWidth={0.8} />
        <circle cx={cx} cy={bodyBottom + 5.5} r={2} fill="#cbd5e1" />
        <rect x={left} y={bodyTop} width={bw} height={bodyBottom - bodyTop} rx={3} fill="#181a1e" stroke="#475569" strokeWidth={1} />
        {[-1, 1].map((sx) =>
          [-0.25, 0.25].map((kz) => (
            <circle key={`inv_scr_${sx}_${kz}`} cx={cx + sx * (bw / 2 - 8)} cy={cy + kz * (bodyBottom - bodyTop)} r={3} fill="#334155" stroke="#94a3b8" strokeWidth={0.6} />
          ))
        )}
        <rect x={left + 2} y={cy - bandH / 2} width={bw - 4} height={bandH} fill="#1b1d21" />
        <rect x={left + 2} y={cy - bandH / 2} width={bw - 4} height={3.5} fill="#16a34a" />
        <rect x={left + 2} y={cy + bandH / 2 - 3.5} width={bw - 4} height={3.5} fill="#16a34a" />
        <circle cx={cx} cy={cy + 3} r={24 * s} fill="#16a34a" />
        <circle cx={cx} cy={cy + 3} r={19.5 * s} fill="#181a1e" />
        <circle cx={cx} cy={cy + 3} r={14 * s} fill="#facc15" />
        <circle cx={cx} cy={cy + 3} r={5 * s} fill="#181a1e" />
        <rect x={cx - 29 * s} y={cy - bandH / 2 - 11} width={58 * s} height={19} rx={3} fill="#16a34a" />
        <text x={cx} y={cy - bandH / 2 + 2} textAnchor="middle" fill="#facc15" fontSize={14 * s} fontWeight={900}>USINA</text>
        <rect x={cx + 8 * s} y={cy - 8} width={34 * s} height={10} rx={2} fill="#16a34a" />
        <text x={cx + 25 * s} y={cy} textAnchor="middle" fill="#ffffff" fontSize={5.5 * s} fontWeight={800}>INVERTER</text>
        <rect x={left + 8 * s} y={cy - 9} width={40 * s} height={11} rx={2} fill="#16a34a" />
        <text x={left + 28 * s} y={cy - 1} textAnchor="middle" fill="#ffffff" fontSize={6.5 * s} fontWeight={900}>{`${dcV}V/${acV}V`}</text>
        <text x={left + 28 * s} y={cy + 12} textAnchor="middle" fill="#ec4899" fontSize={6.5 * s} fontWeight={900} fontStyle="italic">Spark</text>
        <circle cx={cx - 82 * s} cy={cy - 1} r={6.5 * s} fill="#111317" stroke="#facc15" strokeWidth={1.8} />
        <circle cx={cx - 63 * s} cy={cy - 1} r={4.2 * s} fill="#22c55e" stroke="#facc15" strokeWidth={1.2} />
        <text x={cx + bw / 2 - 8 * s} y={cy + 1} textAnchor="end" fill="#facc15" fontSize={13 * s} fontWeight={900}>{`${watts}W`}</text>
        <text x={cx + bw / 2 - 8 * s} y={cy + 12} textAnchor="end" fill="#86efac" fontSize={7.5 * s} fontWeight={800}>{`${peak}W PEAK`}</text>
        <text x={cx - bw * 0.16} y={bodyTop + 12} textAnchor="middle" fill="#86efac" fontSize={7 * s} fontWeight={700}>SAÍDA AC (F/F/⏚)</text>
        <text x={cx} y={bodyBottom - 6} textAnchor="middle" fill="#fde047" fontSize={7 * s} fontWeight={700}>ENTRADA DC (+ / −) · 2× COOLER</text>
      </g>
    );
  }

  return null;
};
