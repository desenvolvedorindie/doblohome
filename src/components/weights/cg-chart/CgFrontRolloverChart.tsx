import React from 'react';
import { useIsLightTheme } from '../../../hooks/useAppTheme';
import { InstalledWeightItem, WeightBalanceSummary } from '../../../utils/weightCalculator';
import { CATEGORY_STYLE, CgCoordsPoint, getItemDotRadius, VEHICLE_BASE_CG } from './cgAxesChartTypes';

interface CgFrontRolloverChartProps {
  combined: CgCoordsPoint;
  cg: WeightBalanceSummary['cg'];
  plotItems?: InstalledWeightItem[];
  showVehicleBaseCg?: boolean;
  selectedCabinItemId?: string | null;
  activeInspectedId?: string | null;
  onHoverItem?: (id: string | null) => void;
  onSelectItem?: (id: string) => void;
}

export const CgFrontRolloverChart: React.FC<CgFrontRolloverChartProps> = ({
  combined,
  cg,
  plotItems = [],
  showVehicleBaseCg = true,
  selectedCabinItemId,
  activeInspectedId,
  onHoverItem,
  onSelectItem,
}) => {
  const groundY = 220;
  const centerX = 340;
  const halfTrackPx = 110;
  const leftWheelX = centerX - halfTrackPx;
  const rightWheelX = centerX + halfTrackPx;
  const scaleX = halfTrackPx / (1.514 / 2);
  const scaleY = 76.0;

  const cgSvgX = centerX + combined.xM * scaleX;
  const cgSvgY = groundY - combined.yM * scaleY;
  const effectiveSsf = cg.effectiveLateralSsf ?? cg.staticStabilityFactor;
  const isLight = useIsLightTheme();
  const effectiveRollover = cg.effectiveRolloverAngleDeg ?? cg.rolloverAngleDeg;

  return (
    <svg viewBox="0 0 680 270" style={{ width: '100%', height: 'auto', display: 'block' }}>
      <defs>
        <pattern id="gridFront" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke={isLight ? '#e2e8f0' : '#172033'} strokeWidth="0.8" />
        </pattern>
      </defs>

      <rect x="0" y="0" width="680" height="270" fill="url(#gridFront)" />
      <line x1="40" y1={groundY} x2="640" y2={groundY} stroke="#334155" strokeWidth="2.5" />
      <text x="645" y={groundY + 4} fill="#64748b" fontSize="10">Solo (Y=0)</text>

      <polygon
        points={`${leftWheelX},${groundY} ${cgSvgX},${cgSvgY} ${rightWheelX},${groundY}`}
        fill="#38bdf8"
        fillOpacity="0.08"
        stroke="#0284c7"
        strokeWidth="1.2"
        strokeDasharray="4 2"
      />

      <path
        d={`M ${centerX - 125} ${groundY - 15} L ${centerX - 125} 125 Q ${centerX - 120} 80 ${centerX - 80} 80 L ${centerX + 80} 80 Q ${centerX + 120} 80 ${centerX + 125} 125 L ${centerX + 125} ${groundY - 15} Z`}
        fill={isLight ? '#cbd5e1' : '#1e293b'}
        fillOpacity={isLight ? '0.42' : '0.45'}
        stroke={isLight ? '#64748b' : '#475569'}
        strokeWidth="1.8"
      />

      <rect x={centerX - 90} y={groundY - 2.05 * scaleY} width="180" height="12" rx="2" fill="#0369a1" fillOpacity="0.6" stroke="#38bdf8" strokeWidth="1.2" />

      <path
        d={`M ${centerX - 70} 88 L ${centerX + 70} 88 L ${centerX + 90} 130 L ${centerX - 90} 130 Z`}
        fill="#0f172a"
        fillOpacity="0.6"
        stroke="#334155"
        strokeWidth="1"
      />

      <rect x={leftWheelX - 16} y={groundY - 26} width="32" height="26" rx="4" fill="#0f172a" stroke="#64748b" strokeWidth="2" />
      <rect x={rightWheelX - 16} y={groundY - 26} width="32" height="26" rx="4" fill="#0f172a" stroke="#64748b" strokeWidth="2" />

      <line x1={leftWheelX} y1={groundY + 14} x2={rightWheelX} y2={groundY + 14} stroke="#64748b" strokeWidth="1" />
      <polygon points={`${leftWheelX},${groundY + 14} ${leftWheelX + 6},${groundY + 11} ${leftWheelX + 6},${groundY + 17}`} fill="#64748b" />
      <polygon points={`${rightWheelX},${groundY + 14} ${rightWheelX - 6},${groundY + 11} ${rightWheelX - 6},${groundY + 17}`} fill="#64748b" />
      <text x={centerX} y={groundY + 26} textAnchor="middle" fill="#cbd5e1" fontSize="9.5" fontWeight="600">
        Bitola Média T = 1.514 mm
      </text>

      <line x1={centerX} y1="40" x2={centerX} y2={groundY} stroke="#334155" strokeWidth="1" strokeDasharray="3 3" />

      <g transform={`translate(${leftWheelX}, ${groundY})`}>
        <text x="25" y="-10" fill="#34d399" fontSize="10" fontWeight="700">θ = {effectiveRollover}°</text>
      </g>

      {showVehicleBaseCg && (
        <g transform={`translate(${centerX + VEHICLE_BASE_CG.x * scaleX}, ${groundY - VEHICLE_BASE_CG.y * scaleY})`}>
          <circle cx="0" cy="0" r="8" fill="rgba(148, 163, 184, 0.16)" stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="2 2" />
          <circle cx="0" cy="0" r="2.8" fill="#cbd5e1" />
        </g>
      )}

      {plotItems.map((item) => {
        if (!item.coords) return null;
        const ix = centerX + item.coords.x * scaleX;
        const iy = groundY - item.coords.y * scaleY;
        const meta = CATEGORY_STYLE[item.category];
        const r = getItemDotRadius(item.totalWeightKg);
        const isCabinSel = selectedCabinItemId && item.id === `cabin_item_${selectedCabinItemId}`;
        const isInspected = activeInspectedId === item.id;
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
                <circle cx="0" cy="0" r={r + 4.5} fill={`${meta.color}28`} stroke={meta.color} strokeWidth="1.2" strokeDasharray="3 2" />
              )}
              <circle cx="0" cy="0" r={r} fill={`${meta.color}44`} stroke={meta.color} strokeWidth={isInspected || isCabinSel ? 2 : 1.3} />
              {r >= 7.5 && (
                <text x="0" y="3" textAnchor="middle" fontSize="8" style={{ pointerEvents: 'none' }}>
                  {item.icon || meta.icon}
                </text>
              )}
              <title>{`${item.name} — ${item.totalWeightKg} kg (X:${Math.round(item.coords.x * 1000)} Y:${Math.round(item.coords.y * 1000)}mm)`}</title>
            </g>
          </g>
        );
      })}

      <line x1={cgSvgX} y1={cgSvgY} x2={cgSvgX} y2={groundY} stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="3 2" />
      <g transform={`translate(${cgSvgX}, ${cgSvgY})`}>
        <circle cx="0" cy="0" r="14" fill="none" stroke="#38bdf8" strokeWidth="1" strokeOpacity="0.35" />
        <circle cx="0" cy="0" r="9" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
        <path d="M 0 0 L 9 0 A 9 9 0 0 1 0 9 Z" fill="#38bdf8" />
        <path d="M 0 0 L -9 0 A 9 9 0 0 1 0 -9 Z" fill="#38bdf8" />
        <line x1="-12" y1="0" x2="12" y2="0" stroke="#f8fafc" strokeWidth="1.2" />
        <line x1="0" y1="-12" x2="0" y2="12" stroke="#f8fafc" strokeWidth="1.2" />
      </g>

      <g transform={`translate(${cgSvgX + 18}, ${cgSvgY - 14})`}>
        <rect x="0" y="-14" width="175" height="30" rx="4" fill="#0f172a" fillOpacity="0.9" stroke="#38bdf8" strokeWidth="1" />
        <text x="6" y="0" fill="#f8fafc" fontSize="10" fontWeight="700">Altura CG: {combined.yMm} mm</text>
        <text x="6" y="11" fill="#34d399" fontSize="8.5" fontWeight="600">
          SSF: {effectiveSsf}
          {effectiveSsf < cg.staticStabilityFactor ? ` (nom. ${cg.staticStabilityFactor})` : ''} • θ: {effectiveRollover}°
        </text>
      </g>

      <g transform="translate(36, 56)">
        <rect x="0" y="0" width="152" height="90" rx="6" fill="#0f172a" stroke="#1e293b" strokeWidth="1" />
        <text x="10" y="18" fill="#38bdf8" fontSize="10" fontWeight="700">Fórmula de Tombamento</text>
        <text x="10" y="33" fill="#94a3b8" fontSize="8.2">SSF = (T/2 − |X|) ÷ H</text>
        <text x="10" y="47" fill="#94a3b8" fontSize="8.2">θ = arctan(SSF efetivo)</text>
        <text x="10" y="65" fill="#cbd5e1" fontSize="8.8" fontWeight="600">Seguro: SSF ≥ 1.15 (≥49°)</text>
        <text
          x="10"
          y="79"
          fill={cg.stabilityRating === 'critical' ? '#f87171' : cg.stabilityRating === 'warning' ? '#f59e0b' : '#34d399'}
          fontSize="9"
          fontWeight="700"
        >
          Atual: {effectiveRollover}° (SSF {effectiveSsf})
        </text>
      </g>
    </svg>
  );
};
