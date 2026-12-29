import React from 'react';
import { AwningHardwareStats } from '../../../utils/awningHardwareUtils';

interface AwningBagDrawingSheetProps {
  isWhite: boolean;
  paperBg: string;
  mainStroke: string;
  dimColor: string;
  textColor: string;
  awningWidthMm: number;
  fabricCut: AwningHardwareStats['fabricCut'];
  awningBagSheetNum: number;
  paddedTotalSheets: string;
}

export const AwningBagDrawingSheet: React.FC<AwningBagDrawingSheetProps> = ({
  isWhite,
  paperBg,
  mainStroke,
  dimColor,
  textColor,
  awningWidthMm,
  fabricCut,
  awningBagSheetNum,
  paddedTotalSheets,
}) => {
  const cc = fabricCut.coverCut || {
    material: 'Lona PVC 1000D Impermeável UV50+ (Preta)',
    color: 'Preto Fosco Overland',
    caseWidthMm: 120,
    caseHeightMm: 180,
    caseLengthMm: awningWidthMm,
    bodyCutWidthMm: 690,
    bodyCutLengthMm: awningWidthMm + 40,
    endCapCutWidthMm: 160,
    endCapCutHeightMm: 220,
    endCapsQty: 2,
    zipperLengthMm: awningWidthMm + 200,
    totalAreaM2: 1.31,
    notes: '',
  };
  const bagSubFill = isWhite ? '#f8fafc' : '#1e293b';
  const bagHighlight = '#10b981';
  const bagWarn = '#f59e0b';

  return (
    <g id="folha-03-bolsa-toldo">
      {/* 1. PLANIFICAÇÃO DO CORPO PRINCIPAL DA BOLSA */}
      <g transform="translate(45, 45)">
        <text x="0" y="0" fontSize="11" fontWeight="800" fill={textColor}>
          1. PLANIFICAÇÃO DO CORPO DA BOLSA / CAPA DO TOLDO (1 PEÇA)
        </text>
        <text x="0" y="14" fontSize="8" fontWeight="600" fill="#64748b">
          Corte bruto: {cc.bodyCutWidthMm} × {cc.bodyCutLengthMm} mm (inclui 20 mm de margem de costura em todas as bordas + aba cobre-zíper 50 mm)
        </text>

        <rect x="30" y="45" width="460" height="220" fill={bagSubFill} stroke={textColor} strokeWidth="1.5" rx="2" />
        <rect x="30" y="45" width="14" height="220" fill="rgba(245, 158, 11, 0.14)" stroke="none" />
        <rect x="476" y="45" width="14" height="220" fill="rgba(245, 158, 11, 0.14)" stroke="none" />
        <line x1="44" y1="45" x2="44" y2="265" stroke={bagWarn} strokeWidth="1" strokeDasharray="4,3" />
        <line x1="476" y1="45" x2="476" y2="265" stroke={bagWarn} strokeWidth="1" strokeDasharray="4,3" />

        <line x1="30" y1="51" x2="490" y2="51" stroke={bagWarn} strokeWidth="0.9" strokeDasharray="4,3" />
        <line x1="30" y1="89" x2="490" y2="89" stroke="#38bdf8" strokeWidth="1" strokeDasharray="6,3" />
        <line x1="30" y1="146" x2="490" y2="146" stroke="#38bdf8" strokeWidth="1" strokeDasharray="6,3" />
        <line x1="30" y1="184" x2="490" y2="184" stroke="#38bdf8" strokeWidth="1" strokeDasharray="6,3" />
        <line x1="30" y1="241" x2="490" y2="241" stroke={bagHighlight} strokeWidth="1.6" strokeDasharray="3,2" />
        <line x1="30" y1="258" x2="490" y2="258" stroke={bagWarn} strokeWidth="0.9" strokeDasharray="4,3" />

        <text x="260" y="73" fontSize="8.5" fontWeight="700" fill={textColor} textAnchor="middle">
          FUNDO / BASE ({cc.caseWidthMm} mm)
        </text>
        <text x="260" y="114" fontSize="8.5" fontWeight="800" fill="#38bdf8" textAnchor="middle">
          COSTAS / DORSO FIXO NO RACK ({cc.caseHeightMm} mm)
        </text>
        {[105, 260, 415].map((bx, idx) => (
          <g key={idx}>
            <rect x={bx - 8} y="122" width="16" height="8" rx="1.5" fill="none" stroke="#ef4444" strokeWidth="1.1" />
            <text x={bx} y="139" fontSize="6.8" fontWeight="700" fill="#ef4444" textAnchor="middle">Suporte L #{idx + 1}</text>
          </g>
        ))}
        <text x="260" y="168" fontSize="8.5" fontWeight="700" fill={textColor} textAnchor="middle">
          TOPO ({cc.caseWidthMm} mm)
        </text>
        <text x="260" y="216" fontSize="8.5" fontWeight="800" fill={bagHighlight} textAnchor="middle">
          FRENTE / ABERTURA ({cc.caseHeightMm} mm)
        </text>
        <text x="260" y="253" fontSize="7.5" fontWeight="800" fill={bagHighlight} textAnchor="middle">
          ABA COBRE-ZÍPER (50 mm) + ZÍPER Nº 10 ({cc.zipperLengthMm} mm)
        </text>

        <line x1="30" y1="286" x2="490" y2="286" stroke={dimColor} strokeWidth="1.1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
        <line x1="30" y1="268" x2="30" y2="292" stroke={dimColor} strokeWidth="0.7" />
        <line x1="490" y1="268" x2="490" y2="292" stroke={dimColor} strokeWidth="0.7" />
        <rect x="175" y="278" width="170" height="15" fill={paperBg} />
        <text x="260" y="289" fontSize="8.5" fontWeight="800" fill={dimColor} textAnchor="middle">
          {cc.bodyCutLengthMm} mm ({cc.caseLengthMm} + 2×20mm)
        </text>

        <line x1="510" y1="45" x2="510" y2="265" stroke={dimColor} strokeWidth="1.1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
        <line x1="494" y1="45" x2="516" y2="45" stroke={dimColor} strokeWidth="0.7" />
        <line x1="494" y1="265" x2="516" y2="265" stroke={dimColor} strokeWidth="0.7" />
        <text x="524" y="152" fontSize="8.5" fontWeight="800" fill={dimColor}>{cc.bodyCutWidthMm} mm</text>
        <text x="524" y="164" fontSize="7.2" fontWeight="600" fill="#64748b">(corte bruto)</text>
      </g>

      {/* 2. CORTE A-A — SEÇÃO TRANSVERSAL DA BOLSA & ZÍPER */}
      <g transform="translate(650, 45)">
        <text x="0" y="0" fontSize="11" fontWeight="800" fill={textColor}>
          2. CORTE A-A — SEÇÃO TRANSVERSAL DA BOLSA &amp; ZÍPER
        </text>
        <text x="0" y="14" fontSize="8" fontWeight="600" fill="#64748b">
          Visualização do fechamento com zíper nº 10, aba anti-chuva (50 mm) e fixação no suporte em L
        </text>

        <g transform="translate(120, 48)">
          <text x="95" y="0" fontSize="8.5" fontWeight="800" fill="#38bdf8" textAnchor="middle">
            SEÇÃO DO ESTOJO ({cc.caseWidthMm} × {cc.caseHeightMm} mm)
          </text>
          <rect x="40" y="20" width="110" height="150" rx="6" fill="rgba(56, 189, 248, 0.08)" stroke="#64748b" strokeWidth="1" strokeDasharray="3,2" />
          <text x="95" y="92" fontSize="7.5" fontWeight="700" fill="#64748b" textAnchor="middle">5 Hastes + Lona</text>
          <text x="95" y="104" fontSize="7.5" fontWeight="700" fill="#64748b" textAnchor="middle">Recolhida</text>

          <path d="M 32 15 L 158 15 L 158 175 L 32 175 Z" fill="none" stroke={textColor} strokeWidth="2.4" rx="4" />
          <rect x="155" y="145" width="7" height="18" rx="1.5" fill={bagWarn} stroke="#0f172a" strokeWidth="0.8" />
          <text x="172" y="157" fontSize="8" fontWeight="800" fill={bagWarn}>Zíper nº 10</text>

          <path d="M 158 120 Q 170 125 168 172" fill="none" stroke={bagHighlight} strokeWidth="2.5" />
          <text x="176" y="132" fontSize="8" fontWeight="800" fill={bagHighlight}>Aba Cobre-Zíper</text>
          <text x="176" y="143" fontSize="7.2" fontWeight="600" fill="#64748b">(50 mm anti-chuva)</text>

          <path d="M 6 100 L 32 100 L 32 130" fill="none" stroke="#ef4444" strokeWidth="2.5" />
          <text x="-8" y="92" fontSize="7.5" fontWeight="700" fill="#ef4444">Suporte L (Rack)</text>

          <line x1="32" y1="194" x2="158" y2="194" stroke={dimColor} strokeWidth="1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
          <text x="95" y="207" fontSize="8.5" fontWeight="800" fill={dimColor} textAnchor="middle">{cc.caseWidthMm} mm</text>
          <line x1="15" y1="15" x2="15" y2="175" stroke={dimColor} strokeWidth="1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
          <text x="8" y="60" fontSize="8" fontWeight="800" fill={dimColor} textAnchor="end">{cc.caseHeightMm} mm</text>
        </g>
      </g>

      {/* 3. TAMPAS LATERAIS & ROTEIRO DE COSTURA */}
      <g transform="translate(45, 385)">
        <text x="0" y="0" fontSize="11" fontWeight="800" fill={textColor}>
          3. TAMPAS LATERAIS (2× CABECEIRAS) &amp; ROTEIRO DE COSTURA
        </text>
        <text x="0" y="14" fontSize="8" fontWeight="600" fill="#64748b">
          Corte bruto: {cc.endCapCutWidthMm} × {cc.endCapCutHeightMm} mm (Acabado: {cc.caseWidthMm} × {cc.caseHeightMm} mm + 20 mm costura em cada lado)
        </text>

        <g transform="translate(15, 40)">
          <rect x="0" y="0" width="120" height="165" fill={bagSubFill} stroke={textColor} strokeWidth="1.5" />
          <rect x="15" y="15" width="90" height="135" fill="none" stroke={bagWarn} strokeWidth="1.2" strokeDasharray="4,3" />
          <text x="60" y="76" fontSize="8.5" fontWeight="800" fill={textColor} textAnchor="middle">CABEÇEIRA</text>
          <text x="60" y="90" fontSize="8" fontWeight="700" fill="#38bdf8" textAnchor="middle">{cc.caseWidthMm} × {cc.caseHeightMm} mm</text>
          <text x="60" y="104" fontSize="7" fontWeight="700" fill={bagWarn} textAnchor="middle">(Cortar 2 peças)</text>
          <text x="60" y="144" fontSize="6.8" fontWeight="700" fill={bagWarn} textAnchor="middle">Margem 20mm</text>

          <line x1="0" y1="180" x2="120" y2="180" stroke={dimColor} strokeWidth="1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
          <text x="60" y="193" fontSize="8" fontWeight="800" fill={dimColor} textAnchor="middle">{cc.endCapCutWidthMm} mm</text>
          <line x1="132" y1="0" x2="132" y2="165" stroke={dimColor} strokeWidth="1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
          <text x="138" y="86" fontSize="8" fontWeight="800" fill={dimColor}>{cc.endCapCutHeightMm} mm</text>
        </g>

        <g transform="translate(215, 42)">
          <rect x="0" y="0" width="350" height="205" rx="6" fill={bagSubFill} stroke={mainStroke} strokeWidth="1.2" />
          <text x="12" y="20" fontSize="9" fontWeight="800" fill={bagHighlight}>
            🧵 ROTEIRO DE COSTURA INDUSTRIAL (FIO POLIAMIDA Nº 40)
          </text>
          <line x1="12" y1="27" x2="338" y2="27" stroke={mainStroke} strokeWidth="0.8" />

          <text x="12" y="45" fontSize="8" fontWeight="800" fill={textColor}>1. CORTE DAS PEÇAS (LONA PVC 1000D):</text>
          <text x="18" y="58" fontSize="7.5" fontWeight="600" fill="#94a3b8">
            • 1× Corpo ({cc.bodyCutWidthMm}×{cc.bodyCutLengthMm} mm) + 2× Cabeceiras ({cc.endCapCutWidthMm}×{cc.endCapCutHeightMm} mm).
          </text>

          <text x="12" y="79" fontSize="8" fontWeight="800" fill={textColor}>2. COSTURA DO ZÍPER Nº 10 &amp; ABA PROTETORA:</text>
          <text x="18" y="92" fontSize="7.5" fontWeight="600" fill="#94a3b8">
            • Dobrar a aba de 50 mm na borda frontal e pespontar o zíper ({cc.zipperLengthMm} mm)
          </text>
          <text x="18" y="103" fontSize="7.5" fontWeight="600" fill="#94a3b8">
            com costura dupla reforçada, deixando a aba cair sobre os dentes do zíper.
          </text>

          <text x="12" y="124" fontSize="8" fontWeight="800" fill={textColor}>3. FECHAMENTO DAS CABECEIRAS (PELO AVESSO):</text>
          <text x="18" y="137" fontSize="7.5" fontWeight="600" fill="#94a3b8">
            • Virar a lona pelo avesso, unir as 2 cabeceiras respeitando 20 mm de margem
          </text>
          <text x="18" y="148" fontSize="7.5" fontWeight="600" fill="#94a3b8">
            nos 4 lados e passar pesponto duplo travado nos 4 cantos (retângulos).
          </text>

          <text x="12" y="169" fontSize="8" fontWeight="800" fill={textColor}>4. DESVIRAR &amp; PASSAGEM DOS SUPORTES EM &quot;L&quot;:</text>
          <text x="18" y="182" fontSize="7.5" fontWeight="600" fill="#94a3b8">
            • Desvirar pelo zíper aberto e fazer 3 rasgos reforçados no dorso (costas)
          </text>
          <text x="18" y="193" fontSize="7.5" fontWeight="600" fill="#94a3b8">
            para fixação nos suportes em L do rack sem rasgar a lona.
          </text>
        </g>
      </g>

      {/* 4. CARIMBO TÉCNICO ABNT — FOLHA 03/03 */}
      <g transform="translate(650, 520)">
        <rect x="0" y="0" width="493" height="275" fill={paperBg} stroke={mainStroke} strokeWidth="2" />
        <line x1="0" y1="42" x2="493" y2="42" stroke={mainStroke} strokeWidth="1.2" />
        <line x1="0" y1="88" x2="493" y2="88" stroke={mainStroke} strokeWidth="1.2" />
        <line x1="0" y1="136" x2="493" y2="136" stroke={mainStroke} strokeWidth="1.2" />
        <line x1="0" y1="184" x2="493" y2="184" stroke={mainStroke} strokeWidth="1.2" />
        <line x1="0" y1="232" x2="493" y2="232" stroke={mainStroke} strokeWidth="1.2" />
        <line x1="255" y1="88" x2="255" y2="275" stroke={mainStroke} strokeWidth="1.2" />

        <text x="14" y="19" fontSize="8.5" fontWeight="700" fill="#64748b">PROJETO / CONJUNTO:</text>
        <text x="14" y="34" fontSize="12" fontWeight="900" fill={textColor}>BOLSA PROTETORA DO TOLDO (CAPA + COSTURA)</text>

        <text x="14" y="58" fontSize="8.5" fontWeight="800" fill={bagHighlight}>MATERIAL &amp; VEDAÇÃO:</text>
        <text x="14" y="74" fontSize="9.5" fontWeight="900" fill={bagHighlight}>
          {cc.material} • Zíper nº 10 ({cc.zipperLengthMm} mm)
        </text>

        <text x="14" y="103" fontSize="8" fontWeight="700" fill="#64748b">CORPO PRINCIPAL (1×):</text>
        <text x="14" y="119" fontSize="9.5" fontWeight="800" fill={textColor}>{cc.bodyCutWidthMm} × {cc.bodyCutLengthMm} mm</text>

        <text x="268" y="103" fontSize="8" fontWeight="700" fill="#64748b">CABEÇEIRAS LATERAIS (2×):</text>
        <text x="268" y="119" fontSize="9.5" fontWeight="800" fill={dimColor}>{cc.endCapCutWidthMm} × {cc.endCapCutHeightMm} mm</text>

        <text x="14" y="151" fontSize="8" fontWeight="700" fill="#64748b">ÁREA TOTAL DA CAPA:</text>
        <text x="14" y="167" fontSize="9.5" fontWeight="800" fill={bagHighlight}>{cc.totalAreaM2} m² (Lona PVC 1000D)</text>

        <text x="268" y="151" fontSize="8" fontWeight="700" fill="#64748b">DIMENSÕES DO ESTOJO:</text>
        <text x="268" y="167" fontSize="9.5" fontWeight="800" fill={textColor}>{cc.caseWidthMm} × {cc.caseHeightMm} × {cc.caseLengthMm} mm</text>

        <text x="14" y="199" fontSize="8" fontWeight="700" fill="#64748b">MARGEM / LINHA:</text>
        <text x="14" y="214" fontSize="8.5" fontWeight="800" fill={textColor}>20 mm/borda • Fio Poliamida nº 40</text>

        <text x="268" y="199" fontSize="8" fontWeight="700" fill="#64748b">FOLHA / NORMA:</text>
        <text x="268" y="214" fontSize="8.5" fontWeight="800" fill={textColor}>
          {String(awningBagSheetNum).padStart(2, '0')} / {paddedTotalSheets} • NBR 10067 / ISO 128
        </text>

        <text x="14" y="256" fontSize="8" fontWeight="600" fill="#64748b">FIAT DOBLÒ • ALFAIATARIA OVERLAND</text>
        <text x="268" y="256" fontSize="8" fontWeight="800" fill={dimColor}>REV. 2.6 — APROVADO</text>
      </g>
    </g>
  );
};
