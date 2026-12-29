import React from 'react';
import { useIsLightTheme } from '../../../hooks/useAppTheme';
import { CATEGORY_STYLE, CgChartViewProps, getItemDotRadius, VEHICLE_BASE_CG } from './cgAxesChartTypes';

export const CgTopAxesChart: React.FC<CgChartViewProps> = ({
  combined,
  payload,
  cg,
  plotItems = [],
  furniturePlan,
  showVehicleBaseCg = true,
  selectedCabinItemId,
  activeInspectedId,
  onHoverItem,
  onSelectItem,
  onClickPlace,
}) => {
  const isLight = useIsLightTheme();
  const centerX = 340;
  const centerY = 135;
  const scaleZ = 93.5;
  const scaleX = 72.6;

  const cgSvgX = centerX + combined.zM * scaleZ;
  const cgSvgY = centerY + combined.xM * scaleX * 2;
  const payloadSvgX = centerX + payload.zM * scaleZ;
  const payloadSvgY = centerY + payload.xM * scaleX * 2;

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!onClickPlace || !selectedCabinItemId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const svgX = ((e.clientX - rect.left) / rect.width) * 680;
    const svgY = ((e.clientY - rect.top) / rect.height) * 270;
    const zMm = Math.round((((svgX - centerX) / scaleZ) * 1000) / 25) * 25;
    const xMm = Math.round((((svgY - centerY) / scaleX) * 1000) / 25) * 25;
    onClickPlace(zMm, xMm);
  };

  return (
    <svg
      viewBox="0 0 680 270"
      onClick={handleSvgClick}
      style={{ width: '100%', height: 'auto', display: 'block', cursor: selectedCabinItemId && onClickPlace ? 'crosshair' : 'default' }}
    >
      <defs>
        <pattern id="gridTop" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke={isLight ? '#e2e8f0' : '#172033'} strokeWidth="0.8" />
        </pattern>
      </defs>

      <rect x="0" y="0" width="680" height="270" fill="url(#gridTop)" />

      <line x1="60" y1={centerY} x2="620" y2={centerY} stroke="#0284c7" strokeWidth="1.2" strokeDasharray="4 2" />
      <text x="625" y={centerY + 3} fill="#38bdf8" fontSize="9.5" fontWeight="600">X = 0 (Centro)</text>

      <line x1={centerX} y1="30" x2={centerX} y2="240" stroke="#334155" strokeWidth="1.2" strokeDasharray="3 3" />
      <text x={centerX} y="25" textAnchor="middle" fill="#64748b" fontSize="9.5">Z = 0 (Entre-Eixos)</text>

      <rect
        x="150"
        y={centerY - 65}
        width="380"
        height="130"
        rx="18"
        fill={isLight ? '#cbd5e1' : '#1e293b'}
        fillOpacity={isLight ? '0.42' : '0.4'}
        stroke={isLight ? '#64748b' : '#475569'}
        strokeWidth="1.8"
      />
      <path d="M 440 75 Q 460 135 440 195" fill="none" stroke="#334155" strokeWidth="1.5" />
      <line x1="160" y1="75" x2="160" y2="195" stroke="#334155" strokeWidth="1.5" />

      {furniturePlan && (
        <g>
          <rect
            x={centerX + (furniturePlan.gridZMinMm / 1000) * scaleZ}
            y={centerY + (furniturePlan.gridXMinMm / 1000) * scaleX}
            width={((furniturePlan.gridZMaxMm - furniturePlan.gridZMinMm) / 1000) * scaleZ}
            height={((furniturePlan.gridXMaxMm - furniturePlan.gridXMinMm) / 1000) * scaleX}
            rx="3"
            fill="rgba(56, 189, 248, 0.04)"
            stroke="rgba(148, 163, 184, 0.25)"
            strokeWidth="0.9"
            strokeDasharray="3 2"
          />
          {furniturePlan.boxes.map((b) => {
            const rx = centerX + (b.zMinMm / 1000) * scaleZ;
            const ry = centerY + (b.xMinMm / 1000) * scaleX;
            const rw = Math.max(4, ((b.zMaxMm - b.zMinMm) / 1000) * scaleZ);
            const rh = Math.max(4, ((b.xMaxMm - b.xMinMm) / 1000) * scaleX);
            const shortLabel = b.name.length > 12 ? `${b.name.slice(0, 11)}…` : b.name;
            return (
              <g key={`top_box_${b.id}`}>
                <rect x={rx} y={ry} width={rw} height={rh} rx="2" fill={`${b.color}28`} stroke={b.color} strokeOpacity="0.8" strokeWidth="1.2" />
                {rw >= 28 && rh >= 14 && (
                  <text x={rx + rw / 2} y={ry + rh / 2 + 2.5} textAnchor="middle" fill="#cbd5e1" fontSize="7" fontWeight="600" style={{ pointerEvents: 'none', opacity: 0.85 }}>
                    {shortLabel}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      )}

      <rect x="440" y={centerY - 75} width="40" height="16" rx="3" fill="#0f172a" stroke="#94a3b8" strokeWidth="1.5" />
      <rect x="440" y={centerY + 59} width="40" height="16" rx="3" fill="#0f172a" stroke="#94a3b8" strokeWidth="1.5" />
      <rect x="200" y={centerY - 75} width="40" height="16" rx="3" fill="#0f172a" stroke="#94a3b8" strokeWidth="1.5" />
      <rect x="200" y={centerY + 59} width="40" height="16" rx="3" fill="#0f172a" stroke="#94a3b8" strokeWidth="1.5" />

      <text x="130" y={centerY - 80} fill="#94a3b8" fontSize="10" fontWeight="600">← Motorista / Esq (-X) [{cg.leftSidePct}%]</text>
      <text x="130" y={centerY + 92} fill="#94a3b8" fontSize="10" fontWeight="600">← Passageiro / Dir (+X) [{cg.rightSidePct}%]</text>
      <text x="545" y={centerY - 10} fill="#cbd5e1" fontSize="10" fontWeight="700">Frente (+Z)</text>
      <text x="110" y={centerY - 10} fill="#cbd5e1" fontSize="10" fontWeight="700">Traseira (-Z)</text>

      {showVehicleBaseCg && (
        <g transform={`translate(${centerX + VEHICLE_BASE_CG.z * scaleZ}, ${centerY + VEHICLE_BASE_CG.x * scaleX})`}>
          <circle cx="0" cy="0" r="8" fill="rgba(148, 163, 184, 0.16)" stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="2 2" />
          <circle cx="0" cy="0" r="2.8" fill="#cbd5e1" />
          <text x="10" y="-6" fill="#94a3b8" fontSize="7.8" fontWeight="600">Tara (1250kg)</text>
        </g>
      )}

      {plotItems.map((item) => {
        if (!item.coords) return null;
        const ix = centerX + item.coords.z * scaleZ;
        const iy = centerY + item.coords.x * scaleX;
        const meta = CATEGORY_STYLE[item.category];
        const r = getItemDotRadius(item.totalWeightKg);
        const isCabinSel = selectedCabinItemId && item.id === `cabin_item_${selectedCabinItemId}`;
        const isInspected = activeInspectedId === item.id;
        const showLabel = isInspected || isCabinSel || item.totalWeightKg >= 40;
        const shortName = item.name.length > 16 ? `${item.name.slice(0, 15)}…` : item.name;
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
        <text x="8" y="-4" fill="#f59e0b" fontSize="8.5">CG Carga ({payload.xMm}mm)</text>
      </g>

      <line x1={cgSvgX} y1={centerY} x2={cgSvgX} y2={cgSvgY} stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="2 2" />
      <g transform={`translate(${cgSvgX}, ${cgSvgY})`}>
        <circle cx="0" cy="0" r="14" fill="none" stroke="#38bdf8" strokeWidth="1" strokeOpacity="0.35" />
        <circle cx="0" cy="0" r="9" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
        <path d="M 0 0 L 9 0 A 9 9 0 0 1 0 9 Z" fill="#38bdf8" />
        <path d="M 0 0 L -9 0 A 9 9 0 0 1 0 -9 Z" fill="#38bdf8" />
        <line x1="-12" y1="0" x2="12" y2="0" stroke="#f8fafc" strokeWidth="1.2" />
        <line x1="0" y1="-12" x2="0" y2="12" stroke="#f8fafc" strokeWidth="1.2" />
      </g>

      <g transform={`translate(${cgSvgX + 16}, ${cgSvgY - 14})`}>
        <rect x="0" y="-12" width="150" height="26" rx="4" fill="#0f172a" fillOpacity="0.9" stroke="#38bdf8" strokeWidth="1" />
        <text x="6" y="2" fill="#f8fafc" fontSize="10" fontWeight="700">CG: X = {combined.xMm} mm</text>
        <text x="6" y="11" fill="#94a3b8" fontSize="8.5">
          {Math.abs(combined.xMm) < 20 ? 'Equilíbrio Lateral Quase Perfeito' : `${Math.abs(combined.xMm)}mm deslocado`}
        </text>
      </g>

      <g transform="translate(620, 45)">
        <line x1="0" y1="0" x2="20" y2="0" stroke="#38bdf8" strokeWidth="1.5" />
        <polygon points="20,0 15,-3 15,3" fill="#38bdf8" />
        <text x="24" y="3" fill="#38bdf8" fontSize="9" fontWeight="700">+Z</text>
        <line x1="0" y1="0" x2="0" y2="20" stroke="#f59e0b" strokeWidth="1.5" />
        <polygon points="0,20 -3,15 3,15" fill="#f59e0b" />
        <text x="5" y="22" fill="#f59e0b" fontSize="9" fontWeight="700">+X (Dir)</text>
      </g>
    </svg>
  );
};
