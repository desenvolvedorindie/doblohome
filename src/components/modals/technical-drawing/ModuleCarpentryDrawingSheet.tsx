import React from 'react';
import { InternalBoxItem, InternalGridConfig } from '../../../types';
import { ModulePiecesSummary } from '../../../utils/woodUtils';
import { computeModuleCarpentryLayout } from './moduleCarpentryUtils';

interface ModuleCarpentryDrawingSheetProps {
  isWhite: boolean;
  paperBg: string;
  gridLine: string;
  mainStroke: string;
  dimColor: string;
  textColor: string;
  activeModule: ModulePiecesSummary;
  box: InternalBoxItem | undefined;
  internalGrid: InternalGridConfig | undefined;
  sheetNum: number;
  totalSheetsCount: number;
}

export const ModuleCarpentryDrawingSheet: React.FC<ModuleCarpentryDrawingSheetProps> = ({
  isWhite,
  paperBg,
  gridLine,
  mainStroke,
  dimColor,
  textColor,
  activeModule,
  box,
  internalGrid,
  sheetNum,
  totalSheetsCount,
}) => {
  const c = computeModuleCarpentryLayout(activeModule, box, internalGrid, sheetNum, totalSheetsCount);
  const { p000, pW00, p00L, pW0L, p0H0, pWH0, p0HL, pWHL } = c.basePts;
  const { c000, cW00, c00L, cW0L, c0H0, cWH0, c0HL, cWHL } = c.cabPts;

  const modSubFill = isWhite ? '#f8fafc' : '#1e293b';
  const modAccent = '#8b5cf6';
  const modWood = '#f59e0b';
  const modHw = '#10b981';

  const visibleWood = activeModule.woodPieces.slice(0, 7);
  const hiddenWoodCount = Math.max(0, activeModule.woodPieces.length - visibleWood.length);
  const hwList = [
    ...activeModule.connectors.map((cn) => ({ name: cn.label, spec: cn.spec, qty: cn.qty })),
    ...activeModule.hardware.map((h) => ({ name: h.label, spec: h.spec || h.category, qty: h.qty })),
  ];
  const visibleHw = hwList.slice(0, 4);
  const hiddenHwCount = Math.max(0, hwList.length - visibleHw.length);

  return (
    <g id={`folha-${c.paddedSheet}-modulo-${activeModule.moduleId}`}>
      {/* 1. VISTA ISOMÉTRICA COTADA & FERRAGENS */}
      <g transform="translate(45, 45)">
        <text x="0" y="0" fontSize="11" fontWeight="800" fill={textColor}>
          1. VISTA ISOMÉTRICA DE MONTAGEM — {activeModule.moduleName.toUpperCase()}
        </text>
        <text x="0" y="14" fontSize="8" fontWeight="600" fill="#64748b">
          {c.typeLabel} • Base: {c.W} × {c.L} × {c.H} mm
          {c.hasUpperCab ? ` • Armário Aéreo: ${c.cabW} × ${c.cabL} × ${c.cabHeightMm} mm` : ''}
        </text>

        <polygon points={`${p000.x},${p000.y} ${pW00.x},${pW00.y} ${pW0L.x},${pW0L.y} ${p00L.x},${p00L.y}`} fill="rgba(245, 158, 11, 0.14)" stroke={mainStroke} strokeWidth="1.2" />
        <polygon points={`${p00L.x},${p00L.y} ${pW0L.x},${pW0L.y} ${pWHL.x},${pWHL.y} ${p0HL.x},${p0HL.y}`} fill="rgba(56, 189, 248, 0.08)" stroke={mainStroke} strokeWidth="1.3" strokeDasharray="4,2" />
        <polygon points={`${p000.x},${p000.y} ${p00L.x},${p00L.y} ${p0HL.x},${p0HL.y} ${p0H0.x},${p0H0.y}`} fill="rgba(56, 189, 248, 0.12)" stroke={mainStroke} strokeWidth="1.5" />
        <polygon points={`${pW00.x},${pW00.y} ${pW0L.x},${pW0L.y} ${pWHL.x},${pWHL.y} ${pWH0.x},${pWH0.y}`} fill="rgba(56, 189, 248, 0.10)" stroke={mainStroke} strokeWidth="1.5" />
        <polygon
          points={`${p000.x},${p000.y} ${pW00.x},${pW00.y} ${pWH0.x},${pWH0.y} ${p0H0.x},${p0H0.y}`}
          fill={c.isDrawer ? 'rgba(139, 92, 246, 0.18)' : 'rgba(56, 189, 248, 0.14)'}
          stroke={mainStroke}
          strokeWidth="1.6"
        />

        {c.isBed ? (
          [0.2, 0.4, 0.6, 0.8].map((f, rIdx) => {
            const s1 = c.iso(0, c.isoH, c.isoL * f);
            const s2 = c.iso(c.isoW, c.isoH, c.isoL * f);
            return <line key={rIdx} x1={s1.x} y1={s1.y} x2={s2.x} y2={s2.y} stroke={modWood} strokeWidth="3" strokeLinecap="round" />;
          })
        ) : (
          <polygon
            points={`${p0H0.x},${p0H0.y} ${pWH0.x},${pWH0.y} ${pWHL.x},${pWHL.y} ${p0HL.x},${p0HL.y}`}
            fill={c.isChest ? 'rgba(16, 185, 129, 0.18)' : 'rgba(245, 158, 11, 0.10)'}
            stroke={mainStroke}
            strokeWidth="1.5"
          />
        )}

        {c.hasUpperCab && (
          <g>
            <polygon points={`${c000.x},${c000.y} ${cW00.x},${cW00.y} ${cW0L.x},${cW0L.y} ${c00L.x},${c00L.y}`} fill="rgba(139, 92, 246, 0.12)" stroke={modAccent} strokeWidth="1.2" />
            <polygon points={`${c00L.x},${c00L.y} ${cW0L.x},${cW0L.y} ${cWHL.x},${cWHL.y} ${c0HL.x},${c0HL.y}`} fill="rgba(139, 92, 246, 0.08)" stroke={modAccent} strokeWidth="1.1" strokeDasharray="3,2" />
            <polygon points={`${c000.x},${c000.y} ${c00L.x},${c00L.y} ${c0HL.x},${c0HL.y} ${c0H0.x},${c0H0.y}`} fill="rgba(139, 92, 246, 0.16)" stroke={modAccent} strokeWidth="1.4" />
            <polygon points={`${cW00.x},${cW00.y} ${cW0L.x},${cW0L.y} ${cWHL.x},${cWHL.y} ${cWH0.x},${cWH0.y}`} fill="rgba(139, 92, 246, 0.14)" stroke={modAccent} strokeWidth="1.4" />
            <polygon points={`${c000.x},${c000.y} ${cW00.x},${cW00.y} ${cWH0.x},${cWH0.y} ${c0H0.x},${c0H0.y}`} fill="rgba(139, 92, 246, 0.20)" stroke={modAccent} strokeWidth="1.5" />
            <polygon points={`${c0H0.x},${c0H0.y} ${cWH0.x},${cWH0.y} ${cWHL.x},${cWHL.y} ${c0HL.x},${c0HL.y}`} fill="rgba(139, 92, 246, 0.14)" stroke={modAccent} strokeWidth="1.4" />
            <line x1={cW00.x + 16} y1={cW00.y} x2={cWH0.x + 16} y2={cWH0.y} stroke={modAccent} strokeWidth="1.1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
            <text x={cWH0.x + 22} y={(cW00.y + cWH0.y) / 2 + 3} fontSize="8" fontWeight="800" fill={modAccent}>Aéreo H = {c.cabHeightMm} mm</text>
            {c.cabBottomGapMm > 0 && (
              <text x={cW00.x + 22} y={(pWH0.y + cW00.y) / 2 + 3} fontSize="7.2" fontWeight="700" fill="#94a3b8">Vão = {c.cabBottomGapMm} mm</text>
            )}
          </g>
        )}

        {!c.isVerticalLift &&
          activeModule.totalConnectors > 0 &&
          [p000, pW00, p00L, p0H0, pWH0].map((cp, cIdx) => (
            <circle key={cIdx} cx={cp.x} cy={cp.y} r="3.2" fill="#ef4444" stroke={paperBg} strokeWidth="0.9" />
          ))}

        <line x1={p000.x} y1={p000.y + 16} x2={pW00.x} y2={pW00.y + 16} stroke={dimColor} strokeWidth="1.1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
        <text x={(p000.x + pW00.x) / 2 + 12} y={(p000.y + pW00.y) / 2 + 28} fontSize="8.5" fontWeight="800" fill={dimColor}>L = {c.W} mm</text>

        <line x1={p000.x - 14} y1={p000.y + 10} x2={p00L.x - 14} y2={p00L.y + 10} stroke={dimColor} strokeWidth="1.1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
        <text x={(p000.x + p00L.x) / 2 - 42} y={(p000.y + p00L.y) / 2 + 22} fontSize="8.5" fontWeight="800" fill={dimColor}>P = {c.L} mm</text>

        <line x1={pW00.x + 16} y1={pW00.y} x2={pWH0.x + 16} y2={pWH0.y} stroke={dimColor} strokeWidth="1.1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
        <text x={pWH0.x + 22} y={(pW00.y + pWH0.y) / 2 + 3} fontSize="8.5" fontWeight="800" fill={dimColor}>H = {c.H} mm</text>

        <g transform="translate(15, 290)">
          <circle cx="6" cy="5" r="3.2" fill="#ef4444" />
          <text x="14" y="8" fontSize="7.5" fontWeight="700" fill={textColor}>
            {c.isVerticalLift
              ? 'Elevador vertical (sem cantoneiras internas)'
              : `${activeModule.totalConnectors}× Cantoneiras L Inox 90° (${activeModule.totalScrews} parafusos)`}
          </text>
          {c.hasUpperCab && (
            <g transform="translate(270, 0)">
              <rect x="0" y="1" width="9" height="8" rx="1.5" fill="rgba(139, 92, 246, 0.25)" stroke={modAccent} strokeWidth="1.1" />
              <text x="13" y="8" fontSize="7.5" fontWeight="700" fill={modAccent}>Armário Aéreo ({c.cabW}×{c.cabL}×{c.cabHeightMm} mm)</text>
            </g>
          )}
        </g>
      </g>

      {/* 2. ROTEIRO DE MONTAGEM PASSO A PASSO */}
      <g transform="translate(650, 45)">
        <text x="0" y="0" fontSize="11" fontWeight="800" fill={textColor}>2. DETALHAMENTO DA MONTAGEM PASSO A PASSO</text>
        <text x="0" y="14" fontSize="8" fontWeight="600" fill="#64748b">Sequência guiada de montagem estrutural, ferragens e fixação no veículo</text>

        <rect x="0" y="28" width="493" height="275" rx="6" fill={modSubFill} stroke={mainStroke} strokeWidth="1.2" />
        {c.assemblySteps.map((st, sIdx) => (
          <g key={sIdx} transform={`translate(14, ${50 + sIdx * 64})`}>
            <text x="0" y="0" fontSize="8.8" fontWeight="800" fill={modAccent}>{st.title}</text>
            <text x="8" y="15" fontSize="7.8" fontWeight="600" fill={textColor}>• {st.line1}</text>
            <text x="8" y="28" fontSize="7.5" fontWeight="600" fill="#64748b">{st.line2}</text>
            {sIdx < 3 && <line x1="0" y1="40" x2="465" y2="40" stroke={gridLine} strokeWidth="0.9" />}
          </g>
        ))}
      </g>

      {/* 3. LISTA DE PEÇAS DE MADEIRA & FERRAGENS */}
      <g transform="translate(45, 385)">
        <text x="0" y="0" fontSize="11" fontWeight="800" fill={textColor}>
          3. PEÇAS DE MADEIRA ({activeModule.totalWoodPieces} UN) &amp; FERRAGENS ({activeModule.totalHardware + activeModule.totalConnectors} UN)
        </text>
        <text x="0" y="14" fontSize="8" fontWeight="600" fill="#64748b">
          Área de chapas: {activeModule.totalWoodAreaM2.toFixed(2)} m² • Conferência completa para corte e montagem
        </text>

        <rect x="0" y="26" width="560" height="210" rx="5" fill={modSubFill} stroke={mainStroke} strokeWidth="1.2" />
        <rect x="0" y="26" width="560" height="20" rx="5" fill="rgba(245, 158, 11, 0.18)" />
        <text x="10" y="39" fontSize="7.8" fontWeight="800" fill={modWood}>PEÇA DE MADEIRA</text>
        <text x="315" y="39" fontSize="7.8" fontWeight="800" fill={modWood}>MEDIDAS (mm)</text>
        <text x="445" y="39" fontSize="7.8" fontWeight="800" fill={modWood}>ESP.</text>
        <text x="515" y="39" fontSize="7.8" fontWeight="800" fill={modWood}>QTD</text>

        {visibleWood.length === 0 ? (
          <text x="14" y="68" fontSize="8" fontWeight="600" fill="#64748b">Nenhuma peça de madeira gerada na cena 3D para este módulo ainda.</text>
        ) : (
          visibleWood.map((wp, wIdx) => {
            const ry = 60 + wIdx * 22;
            const shortLabel = wp.label.length > 44 ? `${wp.label.slice(0, 42)}…` : wp.label;
            return (
              <g key={wp.key || wIdx}>
                <text x="10" y={ry} fontSize="7.6" fontWeight="700" fill={textColor}>{shortLabel}</text>
                <text x="315" y={ry} fontSize="7.6" fontWeight="800" fill={dimColor}>{Math.round(wp.widthMm)} × {Math.round(wp.lengthMm)}</text>
                <text x="445" y={ry} fontSize="7.5" fontWeight="600" fill="#64748b">{wp.thicknessMm} mm</text>
                <text x="520" y={ry} fontSize="7.8" fontWeight="800" fill={modWood}>{wp.qty}×</text>
                <line x1="8" y1={ry + 6} x2="552" y2={ry + 6} stroke={gridLine} strokeWidth="0.6" />
              </g>
            );
          })
        )}
        {hiddenWoodCount > 0 && (
          <text x="10" y="226" fontSize="7.3" fontWeight="700" fill={modWood}>
            + {hiddenWoodCount} outra(s) peça(s) de madeira (ver Plano de Corte completo)
          </text>
        )}

        <rect x="0" y="248" width="560" height="122" rx="5" fill={modSubFill} stroke={mainStroke} strokeWidth="1.2" />
        <rect x="0" y="248" width="560" height="20" rx="5" fill="rgba(16, 185, 129, 0.16)" />
        <text x="10" y="261" fontSize="7.8" fontWeight="800" fill={modHw}>CONECTORES &amp; FERRAGENS DE MONTAGEM</text>
        <text x="515" y="261" fontSize="7.8" fontWeight="800" fill={modHw}>QTD</text>

        {visibleHw.length === 0 ? (
          <text x="14" y="290" fontSize="8" fontWeight="600" fill="#64748b">Sem ferragens adicionais para este módulo.</text>
        ) : (
          visibleHw.map((hw, hIdx) => {
            const ry = 282 + hIdx * 20;
            const hwText = `${hw.name}${hw.spec ? ` (${hw.spec})` : ''}`;
            const shortHw = hwText.length > 74 ? `${hwText.slice(0, 72)}…` : hwText;
            return (
              <g key={hIdx}>
                <text x="10" y={ry} fontSize="7.5" fontWeight="600" fill={textColor}>{shortHw}</text>
                <text x="520" y={ry} fontSize="7.8" fontWeight="800" fill={modHw}>{hw.qty}×</text>
              </g>
            );
          })
        )}
        {hiddenHwCount > 0 && (
          <text x="10" y="362" fontSize="7.2" fontWeight="700" fill={modHw}>+ {hiddenHwCount} outro(s) item(ns) de ferragem</text>
        )}
      </g>

      {/* 4. CARIMBO TÉCNICO ABNT */}
      <g transform="translate(650, 520)">
        <rect x="0" y="0" width="493" height="275" fill={paperBg} stroke={mainStroke} strokeWidth="2" />
        <line x1="0" y1="42" x2="493" y2="42" stroke={mainStroke} strokeWidth="1.2" />
        <line x1="0" y1="88" x2="493" y2="88" stroke={mainStroke} strokeWidth="1.2" />
        <line x1="0" y1="136" x2="493" y2="136" stroke={mainStroke} strokeWidth="1.2" />
        <line x1="0" y1="184" x2="493" y2="184" stroke={mainStroke} strokeWidth="1.2" />
        <line x1="0" y1="232" x2="493" y2="232" stroke={mainStroke} strokeWidth="1.2" />
        <line x1="255" y1="88" x2="255" y2="275" stroke={mainStroke} strokeWidth="1.2" />

        <text x="14" y="19" fontSize="8.5" fontWeight="700" fill="#64748b">MÓDULO / CONJUNTO:</text>
        <text x="14" y="34" fontSize="12" fontWeight="900" fill={textColor}>{activeModule.moduleName.toUpperCase()} — MONTAGEM</text>

        <text x="14" y="58" fontSize="8.5" fontWeight="800" fill={modAccent}>TIPOLOGIA DO MÓDULO:</text>
        <text x="14" y="74" fontSize="9.5" fontWeight="900" fill={modAccent}>{c.typeLabel}</text>

        <text x="14" y="103" fontSize="8" fontWeight="700" fill="#64748b">DIMENSÕES (L × P × H):</text>
        <text x="14" y="119" fontSize="9.5" fontWeight="800" fill={textColor}>{c.W} × {c.L} × {c.H} mm</text>

        <text x="268" y="103" fontSize="8" fontWeight="700" fill="#64748b">PEÇAS DE MADEIRA:</text>
        <text x="268" y="119" fontSize="9.5" fontWeight="800" fill={dimColor}>
          {activeModule.totalWoodPieces} pç ({activeModule.totalWoodAreaM2.toFixed(2)} m²)
        </text>

        <text x="14" y="151" fontSize="8" fontWeight="700" fill="#64748b">CONECTORES INOX 90°:</text>
        <text x="14" y="167" fontSize="9.5" fontWeight="800" fill={modHw}>
          {activeModule.totalConnectors} cant. ({activeModule.totalScrews} parafusos)
        </text>

        <text x="268" y="151" fontSize="8" fontWeight="700" fill="#64748b">FERRAGENS MECÂNICAS:</text>
        <text x="268" y="167" fontSize="9.5" fontWeight="800" fill={textColor}>{activeModule.totalHardware} itens</text>

        <text x="14" y="199" fontSize="8" fontWeight="700" fill="#64748b">MONTAGEM / ESQUADRO:</text>
        <text x="14" y="214" fontSize="8.5" fontWeight="800" fill={textColor}>Pré-furo Ø3 mm + Cola/Parafuso</text>

        <text x="268" y="199" fontSize="8" fontWeight="700" fill="#64748b">FOLHA / NORMA:</text>
        <text x="268" y="214" fontSize="8.5" fontWeight="800" fill={textColor}>{c.paddedSheet} / {c.paddedTotal} • NBR 10067 / ISO 128</text>

        <text x="14" y="256" fontSize="8" fontWeight="600" fill="#64748b">FIAT DOBLÒ • MARCENARIA MODULAR</text>
        <text x="268" y="256" fontSize="8" fontWeight="800" fill={dimColor}>REV. 2.6 — APROVADO</text>
      </g>
    </g>
  );
};
