import React from 'react';
import { useIsLightTheme } from '../../../hooks/useAppTheme';
import { CATEGORY_STYLE, CgChartViewProps, getItemDotRadius, VEHICLE_BASE_CG } from './cgAxesChartTypes';

export const CgSideAxesChart: React.FC<CgChartViewProps> = ({
  combined,
  payload,
  cg,
  roofSharePct = 0,
  plotItems = [],
  furnitureBoxes = [],
  showVehicleBaseCg = true,
  selectedCabinItemId,
  activeInspectedId,
  onHoverItem,
  onSelectItem,
  onClickPlace,
}) => {
  const isLight = useIsLightTheme();
  const groundY = 230;
  const scaleY = 84.2;
  const midX = 320;
  const scaleZ = 109.1;

  const cgSvgX = midX + combined.zM * scaleZ;
  const cgSvgY = groundY - combined.yM * scaleY;
  const payloadSvgX = midX + payload.zM * scaleZ;
  const payloadSvgY = groundY - payload.yM * scaleY;

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!onClickPlace || !selectedCabinItemId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const svgX = ((e.clientX - rect.left) / rect.width) * 680;
    const svgY = ((e.clientY - rect.top) / rect.height) * 270;
    const zMm = Math.round((((svgX - midX) / scaleZ) * 1000) / 25) * 25;
    const yMm = Math.round((((groundY - svgY) / scaleY) * 1000) / 20) * 20;
    onClickPlace(zMm, yMm);
  };

  return (
    <svg
      viewBox="0 0 680 270"
      onClick={handleSvgClick}
      style={{ width: '100%', height: 'auto', display: 'block', cursor: selectedCabinItemId && onClickPlace ? 'crosshair' : 'default' }}
    >
      <defs>
        <pattern id="gridSide" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke={isLight ? '#e2e8f0' : '#172033'} strokeWidth="0.8" />
        </pattern>
        <linearGradient id="safetyGradientSide" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#10b981" stopOpacity="0.12" />
          <stop offset="60%" stopColor="#38bdf8" stopOpacity="0.08" />
          <stop offset="85%" stopColor="#f59e0b" stopOpacity="0.10" />
          <stop offset="100%" stopColor="#f43f5e" stopOpacity="0.18" />
        </linearGradient>
      </defs>

      <rect x="0" y="0" width="680" height="270" fill="url(#gridSide)" />

      <rect x="40" y={groundY - 0.72 * scaleY} width="600" height={0.72 * scaleY} fill="#10b981" fillOpacity="0.06" />
      <rect x="40" y={groundY - 0.85 * scaleY} width="600" height={0.13 * scaleY} fill="#f59e0b" fillOpacity="0.08" />
      <line x1="40" y1={groundY - 0.72 * scaleY} x2="640" y2={groundY - 0.72 * scaleY} stroke="#10b981" strokeWidth="1" strokeDasharray="3 3" />
      <text x="645" y={groundY - 0.72 * scaleY + 3} fill="#10b981" fontSize="9" fontWeight="600">Max Ideal (720mm)</text>

      <line x1="30" y1={groundY} x2="650" y2={groundY} stroke={isLight ? '#64748b' : '#334155'} strokeWidth="2.5" />
      <text x="655" y={groundY + 4} fill={isLight ? '#475569' : '#64748b'} fontSize="10" fontWeight="700">Y=0 (Solo)</text>
      {Array.from({ length: 30 }).map((_, i) => (
        <line key={i} x1={40 + i * 20} y1={groundY} x2={30 + i * 20} y2={groundY + 8} stroke={isLight ? '#94a3b8' : '#1e293b'} strokeWidth="1.2" />
      ))}

      <path
        d="M 100 215 L 100 120 Q 105 85 140 85 L 440 85 L 490 125 L 540 145 L 550 200 L 540 215 Z"
        fill={isLight ? '#cbd5e1' : '#1e293b'}
        fillOpacity={isLight ? '0.42' : '0.45'}
        stroke={isLight ? '#64748b' : '#475569'}
        strokeWidth="1.8"
      />

      <line x1="100" y1={groundY - 0.55 * scaleY} x2="450" y2={groundY - 0.55 * scaleY} stroke="#0284c7" strokeWidth="1.2" strokeDasharray="4 2" />
      <text x="50" y={groundY - 0.55 * scaleY + 3} fill="#38bdf8" fontSize="9.5" fontWeight="600">Assoalho (550mm)</text>

      {furnitureBoxes.map((b) => {
        const bx = midX + (b.zMinMm / 1000) * scaleZ;
        const bw = Math.max(4, ((b.zMaxMm - b.zMinMm) / 1000) * scaleZ);
        const by = groundY - (b.yMaxMm / 1000) * scaleY;
        const bh = Math.max(4, ((b.yMaxMm - b.yMinMm) / 1000) * scaleY);
        return (
          <rect
            key={`side_box_${b.id}`}
            x={bx}
            y={by}
            width={bw}
            height={bh}
            rx="2"
            fill={`${b.color}1e`}
            stroke={b.color}
            strokeOpacity="0.65"
            strokeWidth="1"
            strokeDasharray="3 2"
          />
        );
      })}

      <line x1="140" y1={groundY - 1.84 * scaleY} x2="440" y2={groundY - 1.84 * scaleY} stroke="#64748b" strokeWidth="1.2" strokeDasharray="3 3" />
      <text x="50" y={groundY - 1.84 * scaleY + 3} fill="#94a3b8" fontSize="9.5">Teto (1840mm)</text>

      <rect x="135" y={groundY - 2.05 * scaleY} width="310" height="12" rx="2" fill="#0369a1" fillOpacity="0.6" stroke="#38bdf8" strokeWidth="1.2" />
      <text x="455" y={groundY - 2.05 * scaleY + 9} fill="#38bdf8" fontSize="9.5" fontWeight="700">Rack &amp; Solar ({roofSharePct}% peso)</text>

      {[180, 460].map((wx) => (
        <g key={wx} transform={`translate(${wx}, 215)`}>
          <circle cx="0" cy="0" r="26" fill="#0f172a" stroke="#64748b" strokeWidth="3" />
          <circle cx="0" cy="0" r="14" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.5" />
          <circle cx="0" cy="0" r="4" fill="#38bdf8" />
          <line x1="0" y1="26" x2="0" y2="-26" stroke="#475569" strokeWidth="0.8" />
          <line x1="-26" y1="0" x2="26" y2="0" stroke="#475569" strokeWidth="0.8" />
        </g>
      ))}

      <line x1="180" y1="60" x2="180" y2="245" stroke="#475569" strokeWidth="1" strokeDasharray="4 4" />
      <text x="180" y="258" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontWeight="600">Eixo Tras ({cg.rearAxlePct}%)</text>

      <line x1="460" y1="60" x2="460" y2="245" stroke="#475569" strokeWidth="1" strokeDasharray="4 4" />
      <text x="460" y="258" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontWeight="600">Eixo Diant ({cg.frontAxlePct}%)</text>

      <line x1={midX} y1="40" x2={midX} y2="245" stroke="#334155" strokeWidth="1" strokeDasharray="2 2" />
      <text x={midX} y="35" textAnchor="middle" fill="#64748b" fontSize="9">Z=0 (Centro)</text>

      <line x1="180" y1="238" x2="460" y2="238" stroke="#64748b" strokeWidth="1" />
      <polygon points="180,238 186,235 186,241" fill="#64748b" />
      <polygon points="460,238 454,235 454,241" fill="#64748b" />
      <text x={midX} y="247" textAnchor="middle" fill="#cbd5e1" fontSize="9" fontWeight="600">Entre-eixos L = 2.566 mm</text>

      <line x1={cgSvgX} y1={cgSvgY} x2={cgSvgX} y2={groundY} stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="3 2" />
      <line x1={cgSvgX - 8} y1={groundY} x2={cgSvgX + 8} y2={groundY} stroke="#38bdf8" strokeWidth="1.5" />

      {showVehicleBaseCg && (
        <g transform={`translate(${midX + VEHICLE_BASE_CG.z * scaleZ}, ${groundY - VEHICLE_BASE_CG.y * scaleY})`}>
          <circle cx="0" cy="0" r="9" fill="rgba(148, 163, 184, 0.16)" stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="2 2" />
          <circle cx="0" cy="0" r="3" fill="#cbd5e1" />
          <text x="11" y="3" fill="#94a3b8" fontSize="8" fontWeight="600">Tara Doblò (1250kg)</text>
        </g>
      )}

      {plotItems.map((item) => {
        if (!item.coords) return null;
        const ix = midX + item.coords.z * scaleZ;
        const iy = groundY - item.coords.y * scaleY;
        const meta = CATEGORY_STYLE[item.category];
        const r = getItemDotRadius(item.totalWeightKg);
        const isCabinSel = selectedCabinItemId && item.id === `cabin_item_${selectedCabinItemId}`;
        const isInspected = activeInspectedId === item.id;
        const showLabel = isInspected || isCabinSel || item.totalWeightKg >= 40;
        const shortName = item.name.length > 18 ? `${item.name.slice(0, 17)}…` : item.name;
        return (
          <g
            key={item.id}
            style={{ cursor: 'pointer' }}
            onMouseEnter={() => onHoverItem?.(item.id)}
            onMouseLeave={() => onHoverItem?.(null)}
            onClick={(e) => {
              e.stopPropagation();
              onSelectItem?.(item.id);
            }}
          >
            {isInspected && (
              <line x1={ix} y1={iy} x2={cgSvgX} y2={cgSvgY} stroke={meta.color} strokeWidth="1.4" strokeDasharray="3 2" strokeOpacity="0.85" />
            )}
            <g transform={`translate(${ix}, ${iy})`}>
              {(isInspected || isCabinSel) && (
                <circle cx="0" cy="0" r={r + 5} fill={`${meta.color}28`} stroke={meta.color} strokeWidth="1.2" strokeDasharray="3 2" />
              )}
              <circle cx="0" cy="0" r={r} fill={`${meta.color}44`} stroke={meta.color} strokeWidth={isInspected || isCabinSel ? 2 : 1.3} />
              {r >= 7 && (
                <text x="0" y="3" textAnchor="middle" fontSize={r >= 9.5 ? '9' : '7.5'} style={{ pointerEvents: 'none' }}>
                  {item.icon || meta.icon}
                </text>
              )}
              {showLabel && (
                <text
                  x="0"
                  y={-(r + 4)}
                  textAnchor="middle"
                  fill={isInspected ? '#ffffff' : '#e2e8f0'}
                  fontSize="7.8"
                  fontWeight={isInspected ? 800 : 600}
                  style={{ pointerEvents: 'none', textShadow: '0 1px 2px #000' }}
                >
                  {shortName} ({item.totalWeightKg}kg)
                </text>
              )}
              <title>{`${item.name} — ${item.totalWeightKg} kg (X:${Math.round(item.coords.x * 1000)} Y:${Math.round(item.coords.y * 1000)} Z:${Math.round(item.coords.z * 1000)}mm)`}</title>
            </g>
          </g>
        );
      })}

      <g transform={`translate(${payloadSvgX}, ${payloadSvgY})`}>
        <circle cx="0" cy="0" r="5" fill="#f59e0b" fillOpacity="0.4" stroke="#f59e0b" strokeWidth="1" />
        <circle cx="0" cy="0" r="1.5" fill="#f59e0b" />
        <text x="8" y="3" fill="#f59e0b" fontSize="8.5" fontWeight="600">CG Carga ({payload.yMm}mm)</text>
      </g>

      <g transform={`translate(${cgSvgX}, ${cgSvgY})`}>
        <circle cx="0" cy="0" r="16" fill="none" stroke="#38bdf8" strokeWidth="1" strokeOpacity="0.35" />
        <circle cx="0" cy="0" r="10" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
        <path d="M 0 0 L 10 0 A 10 10 0 0 1 0 10 Z" fill="#38bdf8" />
        <path d="M 0 0 L -10 0 A 10 10 0 0 1 0 -10 Z" fill="#38bdf8" />
        <line x1="-14" y1="0" x2="14" y2="0" stroke="#f8fafc" strokeWidth="1.2" />
        <line x1="0" y1="-14" x2="0" y2="14" stroke="#f8fafc" strokeWidth="1.2" />
      </g>

      <g transform={`translate(${cgSvgX + 18}, ${cgSvgY - 14})`}>
        <rect x="0" y="-12" width="145" height="26" rx="4" fill={isLight ? '#ffffff' : '#0f172a'} fillOpacity="0.95" stroke={isLight ? '#0284c7' : '#38bdf8'} strokeWidth="1" />
        <text x="6" y="2" fill={isLight ? '#0f172a' : '#f8fafc'} fontSize="10" fontWeight="700">CG Total: Y={combined.yMm} mm</text>
        <text x="6" y="11" fill={isLight ? '#475569' : '#94a3b8'} fontSize="8.5">
          Z = {combined.zMm > 0 ? `+${combined.zMm}` : combined.zMm} mm (da linha central)
        </text>
      </g>

      <g transform="translate(620, 35)">
        <line x1="0" y1="0" x2="0" y2="-24" stroke="#38bdf8" strokeWidth="1.5" />
        <polygon points="0,-24 -3,-18 3,-18" fill="#38bdf8" />
        <text x="5" y="-14" fill="#38bdf8" fontSize="9" fontWeight="700">+Y (Altura)</text>
        <line x1="0" y1="0" x2="-24" y2="0" stroke="#f59e0b" strokeWidth="1.5" />
        <polygon points="-24,0 -18,-3 -18,3" fill="#f59e0b" />
        <text x="-26" y="11" textAnchor="end" fill="#f59e0b" fontSize="9" fontWeight="700">-Z (Traseira)</text>
      </g>
    </svg>
  );
};
