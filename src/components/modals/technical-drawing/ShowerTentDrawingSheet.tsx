import React from 'react';
import { ShowerTentHardwareStats } from '../../../utils/showerTentHardwareUtils';

interface ShowerTentDrawingSheetProps {
  isWhite: boolean;
  paperBg: string;
  gridLine: string;
  mainStroke: string;
  dimColor: string;
  textColor: string;
  showerStats: ShowerTentHardwareStats;
  showerTentSheetNum: number;
  paddedTotalSheets: string;
}

export const ShowerTentDrawingSheet: React.FC<ShowerTentDrawingSheetProps> = ({
  isWhite,
  paperBg,
  gridLine,
  mainStroke,
  dimColor,
  textColor,
  showerStats,
  showerTentSheetNum,
  paddedTotalSheets,
}) => (
  <g id="folha-04-banheiro-dobravel">
    {/* 1. VISTA SUPERIOR — DOBRA BILATERAL DOS 2 BRAÇOS */}
    <g transform="translate(45, 45)">
      <text x="0" y="0" fontSize="11" fontWeight="800" fill={textColor}>
        1. PLANTA DE ARTICULAÇÃO — DOBRA DOS 2 LADOS (ESC. 1:15)
      </text>
      <text x="0" y="14" fontSize="8" fontWeight="600" fill="#64748b">
        Montagem no {showerStats.mountSideLabel} (oposto ao toldo) • Barra 30×30mm + 2× Braços Ø22mm
      </text>

      <rect x="65" y="45" width="16" height="200" rx="2" fill="#334155" stroke={mainStroke} strokeWidth="1.4" />
      <text x="52" y="145" fontSize="7.5" fontWeight="800" fill="#64748b" transform="rotate(-90 52 145)" textAnchor="middle">
        Barra Fixa 30×30mm ({showerStats.widthMm} mm)
      </text>

      <rect x="48" y="80" width="17" height="10" fill="#ef4444" />
      <rect x="48" y="200" width="17" height="10" fill="#ef4444" />
      <text x="38" y="88" fontSize="6.8" fontWeight="700" fill="#ef4444" textAnchor="end">Suporte L</text>
      <text x="38" y="208" fontSize="6.8" fontWeight="700" fill="#ef4444" textAnchor="end">Suporte L</text>

      <circle cx="73" cy="55" r="5" fill="#f59e0b" stroke={mainStroke} strokeWidth="1.2" />
      <circle cx="73" cy="235" r="5" fill="#f59e0b" stroke={mainStroke} strokeWidth="1.2" />

      <rect x="85" y="45" width="20" height="200" rx="2" fill="rgba(56, 189, 248, 0.12)" stroke="#38bdf8" strokeWidth="1.1" strokeDasharray="4,3" />
      <text x="112" y="145" fontSize="7.2" fontWeight="700" fill="#38bdf8">
        Fechado na Bolsa ({showerStats.bagLengthMm}×110×110mm)
      </text>

      <rect x="73" y="51" width="190" height="8" rx="2" fill="#1e293b" stroke={mainStroke} strokeWidth="1.2" />
      <rect x="73" y="231" width="190" height="8" rx="2" fill="#1e293b" stroke={mainStroke} strokeWidth="1.2" />

      <path d="M 110 85 A 38 38 0 0 1 110 55" fill="none" stroke="#f59e0b" strokeWidth="1.3" strokeDasharray="3,2" markerEnd="url(#arrowOrange)" />
      <path d="M 110 205 A 38 38 0 0 0 110 235" fill="none" stroke="#f59e0b" strokeWidth="1.3" strokeDasharray="3,2" markerEnd="url(#arrowOrange)" />

      <rect x="105" y="62" width="150" height="166" fill="rgba(16, 185, 129, 0.12)" stroke="#10b981" strokeWidth="1.5" strokeDasharray="5,3" />
      <text x="180" y="142" fontSize="8.5" fontWeight="800" fill="#10b981" textAnchor="middle">
        CABINE {showerStats.widthMm}×{showerStats.extensionMm}mm
      </text>
      <text x="180" y="155" fontSize="7.2" fontWeight="700" fill="#64748b" textAnchor="middle">
        (Recuo 120mm do carro)
      </text>

      <line x1="73" y1="262" x2="263" y2="262" stroke={dimColor} strokeWidth="1.1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
      <text x="168" y="275" fontSize="8.5" fontWeight="800" fill={dimColor} textAnchor="middle">
        Braços: {showerStats.extensionMm} mm (90° ambos os lados)
      </text>
    </g>

    {/* 2. ELEVAÇÃO LATERAL — CORTINA SUSPENSA POR ALÇAS */}
    <g transform="translate(650, 45)">
      <text x="0" y="0" fontSize="11" fontWeight="800" fill={textColor}>
        2. ELEVAÇÃO — CORTINA SUSPENSA POR ALÇAS &amp; BOLSA
      </text>
      <text x="0" y="14" fontSize="8" fontWeight="600" fill="#64748b">
        4× Alças reguláveis de 150 mm c/ fivelas deixando vão superior de ventilação
      </text>

      <rect x="30" y="55" width="70" height="22" rx="3" fill="rgba(56, 189, 248, 0.18)" stroke={mainStroke} strokeWidth="1.3" />
      <text x="65" y="69" fontSize="7.5" fontWeight="800" fill={textColor} textAnchor="middle">Rack Doblò</text>

      <line x1="100" y1="62" x2="290" y2="62" stroke="#1e293b" strokeWidth="5" strokeLinecap="round" />
      <text x="195" y="53" fontSize="7.5" fontWeight="800" fill={textColor} textAnchor="middle">Braço Ø22mm ({showerStats.extensionMm} mm)</text>

      <line x1="130" y1="62" x2="130" y2="90" stroke="#f59e0b" strokeWidth="3" />
      <line x1="278" y1="62" x2="278" y2="90" stroke="#f59e0b" strokeWidth="3" />
      <rect x="125" y="73" width="10" height="6" fill="#0f172a" />
      <rect x="273" y="73" width="10" height="6" fill="#0f172a" />
      <text x="295" y="80" fontSize="7.2" fontWeight="800" fill="#f59e0b">Alças 150 mm (4×)</text>

      <rect x="130" y="90" width="148" height="190" fill="rgba(55, 65, 81, 0.28)" stroke={mainStroke} strokeWidth="1.5" />
      <line x1="204" y1="110" x2="204" y2="275" stroke="#10b981" strokeWidth="1.5" strokeDasharray="4,2" />
      <text x="204" y="185" fontSize="8" fontWeight="800" fill="#10b981" textAnchor="middle">Porta Zíper</text>

      <line x1="20" y1="286" x2="360" y2="286" stroke="#64748b" strokeWidth="1.4" />
      <text x="345" y="282" fontSize="7" fontWeight="700" fill="#64748b" textAnchor="end">SOLO</text>

      <line x1="320" y1="90" x2="320" y2="280" stroke={dimColor} strokeWidth="1.1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
      <text x="328" y="188" fontSize="8" fontWeight="800" fill={dimColor}>~{showerStats.curtainDropMm} mm</text>
    </g>

    {/* 3. PEÇAS DE ALUMÍNIO, FERRAGENS & TECIDO */}
    <g transform="translate(45, 385)">
      <text x="0" y="0" fontSize="11" fontWeight="800" fill={textColor}>
        3. LISTA DE PEÇAS, TECIDO DA CABINE &amp; BOLSA ({showerStats.totalWeightKg} kg)
      </text>
      <text x="0" y="14" fontSize="8" fontWeight="600" fill="#64748b">
        Perfis: {showerStats.profilesWeightKg} kg • Ferragens: {showerStats.fittingsWeightKg} kg • Lona + Bolsa: {showerStats.fabricWeightKg} kg ({showerStats.totalFabricAreaM2} m²)
      </text>

      <rect x="0" y="28" width="560" height="335" rx="6" fill={isWhite ? '#f8fafc' : '#1e293b'} stroke={mainStroke} strokeWidth="1.2" />
      <rect x="0" y="28" width="560" height="22" rx="6" fill="rgba(56, 189, 248, 0.16)" />
      <text x="12" y="42" fontSize="8" fontWeight="800" fill={dimColor}>COMPONENTE / PEÇA</text>
      <text x="340" y="42" fontSize="8" fontWeight="800" fill={dimColor}>MEDIDA / CORTE</text>
      <text x="515" y="42" fontSize="8" fontWeight="800" fill={dimColor}>QTD</text>

      {[
        ...showerStats.profileItems.map((p) => ({ name: p.label, spec: `${p.dimensionsMm} × ${p.lengthMm} mm`, qty: `${p.qty}×` })),
        ...showerStats.fittings.map((f) => ({ name: f.label, spec: f.material, qty: `${f.qty} ${f.unit}` })),
        ...showerStats.fabricItems.map((fb) => ({ name: fb.label, spec: `${fb.cutWidthMm} × ${fb.cutLengthMm} mm`, qty: `${fb.qty}×` })),
      ].map((row, rIdx) => {
        const ry = 66 + rIdx * 26;
        return (
          <g key={rIdx}>
            <text x="12" y={ry} fontSize="7.6" fontWeight="700" fill={textColor}>{row.name}</text>
            <text x="340" y={ry} fontSize="7.5" fontWeight="700" fill="#f59e0b">{row.spec}</text>
            <text x="518" y={ry} fontSize="7.8" fontWeight="800" fill="#10b981">{row.qty}</text>
            <line x1="10" y1={ry + 7} x2="550" y2={ry + 7} stroke={gridLine} strokeWidth="0.6" />
          </g>
        );
      })}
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

      <text x="14" y="19" fontSize="8.5" fontWeight="700" fill="#64748b">CONJUNTO / ACESSÓRIO:</text>
      <text x="14" y="34" fontSize="12" fontWeight="900" fill={textColor}>BANHEIRO DOBRÁVEL OVERLAND (2 PIVÔS)</text>

      <text x="14" y="58" fontSize="8.5" fontWeight="800" fill={dimColor}>POSIÇÃO NO RACK:</text>
      <text x="14" y="74" fontSize="9.5" fontWeight="900" fill={dimColor}>{showerStats.mountSideLabel} (Oposto ao Toldo)</text>

      <text x="14" y="103" fontSize="8" fontWeight="700" fill="#64748b">CABINE ABERTA (L × P):</text>
      <text x="14" y="119" fontSize="9.5" fontWeight="800" fill={textColor}>{showerStats.widthMm} × {showerStats.extensionMm} mm</text>

      <text x="268" y="103" fontSize="8" fontWeight="700" fill="#64748b">BOLSA FECHADA:</text>
      <text x="268" y="119" fontSize="9.5" fontWeight="800" fill={dimColor}>{showerStats.bagLengthMm} × 110 × 110 mm</text>

      <text x="14" y="151" fontSize="8" fontWeight="700" fill="#64748b">PESO TOTAL CONJUNTO:</text>
      <text x="14" y="167" fontSize="9.5" fontWeight="800" fill="#10b981">{showerStats.totalWeightKg} kg (Alumínio + Lona)</text>

      <text x="268" y="151" fontSize="8" fontWeight="700" fill="#64748b">ÁREA DE TECIDO:</text>
      <text x="268" y="167" fontSize="9.5" fontWeight="800" fill={textColor}>{showerStats.totalFabricAreaM2} m² (Cabine + Bolsa)</text>

      <text x="14" y="199" fontSize="8" fontWeight="700" fill="#64748b">SUSPENSÃO:</text>
      <text x="14" y="214" fontSize="8.5" fontWeight="800" fill={textColor}>4× Alças 150 mm c/ Fivelas</text>

      <text x="268" y="199" fontSize="8" fontWeight="700" fill="#64748b">FOLHA / NORMA:</text>
      <text x="268" y="214" fontSize="8.5" fontWeight="800" fill={textColor}>
        {String(showerTentSheetNum).padStart(2, '0')} / {paddedTotalSheets} • NBR 10067 / ISO 128
      </text>

      <text x="14" y="256" fontSize="8" fontWeight="600" fill="#64748b">FIAT DOBLÒ • EXPEDIÇÃO OVERLAND</text>
      <text x="268" y="256" fontSize="8" fontWeight="800" fill={dimColor}>REV. 2.7 — APROVADO</text>
    </g>
  </g>
);
