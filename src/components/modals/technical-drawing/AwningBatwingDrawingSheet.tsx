import React from 'react';
import { AwningHardwareStats } from '../../../utils/awningHardwareUtils';

interface AwningBatwingDrawingSheetProps {
  isWhite: boolean;
  paperBg: string;
  mainStroke: string;
  dimColor: string;
  centerLineColor: string;
  textColor: string;
  isBatwingDriver: boolean;
  extensionMm: number;
  fabricCut: AwningHardwareStats['fabricCut'];
  isContinuous: boolean;
  totalAwningWeightKg: number;
  awningSheetNum: number;
  paddedTotalSheets: string;
}

export const AwningBatwingDrawingSheet: React.FC<AwningBatwingDrawingSheetProps> = ({
  isWhite,
  paperBg,
  mainStroke,
  dimColor,
  centerLineColor,
  textColor,
  isBatwingDriver,
  extensionMm,
  fabricCut,
  isContinuous,
  totalAwningWeightKg,
  awningSheetNum,
  paddedTotalSheets,
}) => (
  <g id="folha-02-toldo-batwing-270">
    {/* 1. PERSPECTIVA ISOMÉTRICA 3D COTADA */}
    <g transform="translate(45, 45)">
      <text x="0" y="0" fontSize="11" fontWeight="800" fill={textColor}>
        1. PERSPECTIVA ISOMÉTRICA 3D — TOLDO ASA DE MORCEGO 270° (ESC. 1:25)
      </text>
      <text x="0" y="14" fontSize="8" fontWeight="600" fill="#64748b">
        Quina traseira {isBatwingDriver ? 'esquerda (motorista)' : 'direita (passageiro)'} da Fiat Doblò • Leque 270° • 5 braços radiais
      </text>

      <path d="M 40 185 Q 120 150, 220 150 Q 320 150, 400 185" fill="none" stroke={isWhite ? '#cbd5e1' : '#334155'} strokeWidth="1.2" strokeDasharray="4,3" />
      <line x1="220" y1="150" x2="220" y2="280" stroke={centerLineColor} strokeWidth="0.75" strokeDasharray="10,3,3,3" />
      <rect x="110" y="152" width="220" height="10" fill="url(#techHatch)" stroke={mainStroke} strokeWidth="1.2" />

      <g transform={isBatwingDriver ? 'translate(440, 0) scale(-1, 1)' : undefined}>
        <line x1="140" y1="156" x2="285" y2="156" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" />
        <circle cx="285" cy="156" r="7" fill="#f59e0b" stroke="#0f172a" strokeWidth="1.5" />
        <circle cx="285" cy="156" r="3" fill="#38bdf8" stroke="#0f172a" strokeWidth="1" />

        <polygon points="285,156 165,105 95,145 110,225 200,270 365,230" fill="url(#fabricHatch)" stroke="#0284c7" strokeWidth="1.8" fillOpacity="0.85" />
        <line x1="165" y1="105" x2="95" y2="145" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" />
        <line x1="95" y1="145" x2="110" y2="225" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" />
        <line x1="110" y1="225" x2="200" y2="270" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" />
        <line x1="200" y1="270" x2="365" y2="230" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" />

        {[
          [165, 105],
          [95, 145],
          [110, 225],
          [200, 270],
          [365, 230],
        ].map(([bx, by], i) => (
          <line key={i} x1="285" y1="156" x2={bx} y2={by} stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
        ))}

        <line x1="285" y1="156" x2="95" y2="145" stroke="#0284c7" strokeWidth="0.8" strokeDasharray="3,2" />
        <line x1="285" y1="156" x2="110" y2="225" stroke="#0284c7" strokeWidth="0.8" strokeDasharray="3,2" />
        <line x1="285" y1="156" x2="200" y2="270" stroke="#0284c7" strokeWidth="0.8" strokeDasharray="3,2" />

        <line x1="110" y1="225" x2="110" y2="305" stroke="#10b981" strokeWidth="2.8" />
        <rect x="107" y="260" width="6" height="5" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />
        <ellipse cx="110" cy="305" rx="7" ry="2.5" fill="#64748b" stroke={mainStroke} strokeWidth="1" />
        <line x1="110" y1="225" x2="75" y2="318" stroke="#f97316" strokeWidth="1" strokeDasharray="3,2" />
      </g>

      <line x1="15" y1="305" x2="415" y2="305" stroke="#94a3b8" strokeWidth="0.75" strokeDasharray="4,4" />
      <text x="15" y="320" fontSize="8" fill="#64748b">NÍVEL DO SOLO (0.00)</text>

      <line x1="285" y1="140" x2="165" y2="90" stroke={dimColor} strokeWidth="1.1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
      <rect x="200" y="105" width="75" height="14" fill={paperBg} />
      <text x="237" y="116" fontSize="8.5" fontWeight="800" fill={dimColor} textAnchor="middle">R = {extensionMm} mm</text>

      <rect x="150" y="234" width="170" height="18" rx="4" fill={paperBg} stroke="#f59e0b" strokeWidth="1" />
      <text x="235" y="246" fontSize="8.5" fontWeight="900" fill="#f59e0b" textAnchor="middle">270° de Cobertura Overland</text>

      <line x1="380" y1="230" x2="380" y2="305" stroke="#10b981" strokeWidth="1" markerStart="url(#arrowGreen)" markerEnd="url(#arrowGreen)" />
      <rect x="385" y="260" width="55" height="14" fill={paperBg} />
      <text x="412" y="271" fontSize="8.5" fontWeight="800" fill="#10b981" textAnchor="middle">~2100 mm</text>
    </g>

    {/* 2. PLANTA BAIXA COTADA */}
    <g transform="translate(680, 45)">
      <text x="0" y="0" fontSize="11" fontWeight="800" fill={textColor}>
        2. PLANTA BAIXA COTADA — LEQUE 270° &amp; COBERTURA (ESC. 1:25)
      </text>
      <text x="0" y="14" fontSize="8" fontWeight="600" fill="#64748b">
        Pivô central na quina {isBatwingDriver ? 'esquerda (motorista)' : 'direita (passageiro)'} • 5 Braços radiais • {fabricCut.netAreaM2} m²
      </text>

      <rect x="235" y="45" width="90" height="190" rx="8" fill={isWhite ? '#f8fafc' : '#1e293b'} stroke="#64748b" strokeWidth="1.2" />
      <path d="M 240 75 Q 280 65, 320 75" fill="none" stroke="#94a3b8" strokeWidth="1" />
      <line x1="280" y1="230" x2="280" y2="235" stroke="#64748b" strokeWidth="1.5" />
      <text x="280" y="140" fontSize="8.5" fill="#64748b" textAnchor="middle">FIAT DOBLÒ</text>

      <rect x="227" y="65" width="8" height="165" fill="#38bdf8" stroke={mainStroke} strokeWidth="1.2" />
      <rect x="223" y="75" width="6" height="10" fill="#38bdf8" stroke={mainStroke} strokeWidth="0.8" />
      <rect x="223" y="140" width="6" height="10" fill="#38bdf8" stroke={mainStroke} strokeWidth="0.8" />
      <rect x="223" y="210" width="6" height="10" fill="#38bdf8" stroke={mainStroke} strokeWidth="0.8" />

      <polygon points="231,225 231,80 97,169 128,327 286,359 376,225" fill="url(#fabricHatch)" stroke="#0284c7" strokeWidth="2" />
      <line x1="231" y1="225" x2="97" y2="169" stroke="#0284c7" strokeWidth="1" strokeDasharray="4,3" />
      <line x1="231" y1="225" x2="128" y2="327" stroke="#0284c7" strokeWidth="1" strokeDasharray="4,3" />
      <line x1="231" y1="225" x2="286" y2="359" stroke="#0284c7" strokeWidth="1" strokeDasharray="4,3" />
      <line x1="231" y1="80" x2="97" y2="169" stroke="#0284c7" strokeWidth="2" />
      <line x1="97" y1="169" x2="128" y2="327" stroke="#0284c7" strokeWidth="2" />
      <line x1="128" y1="327" x2="286" y2="359" stroke="#0284c7" strokeWidth="2" />
      <line x1="286" y1="359" x2="376" y2="225" stroke="#0284c7" strokeWidth="2" />

      {[
        [231, 80],
        [97, 169],
        [128, 327],
        [286, 359],
        [376, 225],
      ].map(([ax, ay], i) => (
        <React.Fragment key={i}>
          <line x1="231" y1="225" x2={ax} y2={ay} stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="231" y1="225" x2={ax} y2={ay} stroke="#0284c7" strokeWidth="6" strokeOpacity="0.35" strokeLinecap="round" />
        </React.Fragment>
      ))}

      <circle cx="231" cy="225" r="7" fill="#f59e0b" stroke="#0f172a" strokeWidth="1.5" />
      <circle cx="231" cy="225" r="3" fill="#38bdf8" stroke="#0f172a" strokeWidth="1" />

      <path d="M 231 170 A 55 55 0 0 0 286 225" fill="none" stroke="#ea580c" strokeWidth="1.5" strokeDasharray="4,3" markerEnd="url(#arrowOrange)" />
      <rect x="160" y="184" width="140" height="16" rx="3" fill={paperBg} stroke="#ea580c" strokeWidth="0.8" />
      <text x="230" y="195" fontSize="8" fontWeight="800" fill="#ea580c" textAnchor="middle">Varredura: 270° Contínuo</text>

      <rect x="85" y="235" width="130" height="26" rx="4" fill={paperBg} stroke="#10b981" strokeWidth="1.5" />
      <text x="150" y="251" fontSize="9.5" fontWeight="900" fill="#10b981" textAnchor="middle">☀️ ÁREA: {fabricCut.netAreaM2} m² ÚTEIS</text>

      <line x1="231" y1="262" x2="376" y2="262" stroke={dimColor} strokeWidth="1.1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
      <rect x="275" y="254" width="60" height="14" fill={paperBg} />
      <text x="305" y="265" fontSize="8.5" fontWeight="800" fill={dimColor} textAnchor="middle">R = {extensionMm} mm</text>
    </g>

    {/* 3. ELEVAÇÃO LATERAL & POSTES */}
    <g transform="translate(45, 420)">
      <text x="0" y="0" fontSize="10.5" fontWeight="800" fill={textColor}>3. ELEVAÇÃO LATERAL &amp; POSTES (ESC. 1:25)</text>
      <text x="0" y="14" fontSize="8" fontWeight="600" fill="#64748b">
        Pivô no rack (2,10m) • 1 Poste telescópico central (braço #3) • Caimento 120mm
      </text>

      <line x1="15" y1="260" x2="315" y2="260" stroke={mainStroke} strokeWidth="1.5" />
      {[25, 65, 105, 145, 185, 225, 265, 305].map((hx) => (
        <line key={hx} x1={hx} y1="260" x2={hx - 5} y2="268" stroke="#94a3b8" strokeWidth="0.8" />
      ))}

      <path
        d="M 285 260 L 285 140 Q 280 120, 260 120 L 190 120 Q 160 120, 140 145 L 110 170 L 40 170 L 40 260 Z"
        fill="none"
        stroke={isWhite ? '#cbd5e1' : '#334155'}
        strokeWidth="1.2"
        strokeDasharray="4,3"
      />

      <rect x="278" y="70" width="12" height="12" rx="3" fill="#f59e0b" stroke={mainStroke} strokeWidth="1.5" />
      <line x1="280" y1="76" x2="70" y2="92" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
      <polygon points="280,76 70,92 70,97 280,81" fill="url(#fabricHatch)" stroke="#0284c7" strokeWidth="1" />

      <rect x="172" y="85" width="7" height="90" fill="#10b981" stroke={mainStroke} strokeWidth="0.8" />
      <rect x="170" y="172" width="11" height="8" rx="1" fill="#fbbf24" stroke={mainStroke} strokeWidth="0.8" />
      <rect x="173" y="180" width="5" height="79" fill="#14b8a6" stroke={mainStroke} strokeWidth="0.8" />
      <ellipse cx="175" cy="259" rx="8" ry="3" fill="#64748b" stroke={mainStroke} strokeWidth="1" />
      <line x1="175" y1="259" x2="163" y2="280" stroke="#dc2626" strokeWidth="1.5" />

      <line x1="305" y1="70" x2="305" y2="260" stroke={dimColor} strokeWidth="1.1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
      <rect x="285" y="155" width="50" height="15" fill={paperBg} />
      <text x="310" y="167" fontSize="9" fontWeight="800" fill={dimColor} textAnchor="middle">2100 mm</text>

      <line x1="45" y1="76" x2="45" y2="92" stroke="#ea580c" strokeWidth="1.2" markerStart="url(#arrowOrange)" markerEnd="url(#arrowOrange)" />
      <text x="40" y="86" fontSize="8" fontWeight="800" fill="#ea580c" textAnchor="end">120 mm</text>
      <text x="40" y="96" fontSize="7" fill="#64748b" textAnchor="end">(Caimento)</text>

      <line x1="35" y1="92" x2="35" y2="260" stroke="#10b981" strokeWidth="1" markerStart="url(#arrowGreen)" markerEnd="url(#arrowGreen)" />
      <text x="30" y="180" fontSize="8.5" fontWeight="800" fill="#10b981" textAnchor="end">1980 mm</text>

      <line x1="70" y1="245" x2="280" y2="245" stroke={dimColor} strokeWidth="1.1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
      <rect x="145" y="238" width="60" height="14" fill={paperBg} />
      <text x="175" y="249" fontSize="8.5" fontWeight="800" fill={dimColor} textAnchor="middle">R = {extensionMm} mm</text>
    </g>

    {/* 4. PLANO DE CORTE DO TECIDO */}
    <g transform="translate(480, 430)">
      <text x="0" y="0" fontSize="11" fontWeight="800" fill={textColor}>
        4. PLANO DE CORTE DO TECIDO — {isContinuous ? 'PEÇA ÚNICA CONTÍNUA 270° MONOBLOCO' : `${fabricCut.sectorCount ?? 4} GOMOS RADIAIS`} (ESC. 1:20)
      </text>
      <text x="0" y="14" fontSize="8.5" fontWeight="600" fill="#64748b">
        {isContinuous
          ? 'Corte contínuo 270° • Sem emendas radiais • Túneis passadeiras costurados sob a lona'
          : `Molde industrial retilíneo • ${fabricCut.sectorCount ?? 4} gomos trapezoidais (${fabricCut.sectorAngleDeg ?? 67}°) • Base: ${fabricCut.finishedWidthMm}mm (Bruto: ${fabricCut.cutWidthMm}mm)`}
      </text>

      {isContinuous ? (
        <g id="continuous-fabric-cutting-pattern">
          <polygon points="145,112 145,94 128,103 133,123 153,127 163,112" fill="url(#cornerPvcHatch)" stroke="#ef4444" strokeWidth="1.2" />
          <text x="175" y="98" fontSize="7" fontWeight="800" fill="#ef4444">Reforço PVC Pivô Ø300mm</text>
          <polygon points="145,112 145,36 75,83 91,166 174,182 221,112" stroke={textColor} strokeWidth="2" fill="url(#fabricHatch)" />
          <polygon points="145,112 145,40 79,85 94,163 172,178 217,112" stroke="#ea580c" strokeWidth="1.1" strokeDasharray="3,2" fill="none" />
          {[
            [145, 36],
            [75, 83],
            [91, 166],
            [174, 182],
            [221, 112],
          ].map(([px, py], i) => (
            <line key={i} x1="145" y1="112" x2={px} y2={py} stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="4,2.5" />
          ))}
          <text x="148" y="55" fontSize="6.8" fontWeight="800" fill="#f59e0b">Passadeira #1</text>
          <text x="68" y="75" fontSize="6.8" fontWeight="800" fill="#f59e0b" textAnchor="end">Passadeira #2</text>
          <text x="75" y="155" fontSize="6.8" fontWeight="800" fill="#f59e0b" textAnchor="end">Passadeira #3</text>
          <text x="155" y="194" fontSize="6.8" fontWeight="800" fill="#f59e0b">Passadeira #4</text>
          <text x="228" y="115" fontSize="6.8" fontWeight="800" fill="#f59e0b">Passadeira #5</text>

          <path d="M 170 112 A 25 25 0 1 1 145 87" fill="none" stroke="#10b981" strokeWidth="1.2" strokeDasharray="2,2" />
          <text x="180" y="80" fontSize="7.5" fontWeight="900" fill="#10b981">270° Inteiriço</text>

          {[
            [145, 40],
            [79, 85],
            [94, 163],
            [172, 178],
            [217, 112],
          ].map(([ex, ey], i) => (
            <circle key={i} cx={ex} cy={ey} r="3.5" fill="#fbbf24" stroke="#0f172a" strokeWidth="1" />
          ))}

          <rect x="0" y="25" width="135" height="28" rx="3" fill={paperBg} stroke={dimColor} strokeWidth="1.1" />
          <text x="5" y="36" fontSize="7.2" fontWeight="800" fill={dimColor}>CORTE MONOBLOCO 1 PEÇA</text>
          <text x="5" y="47" fontSize="6.5" fontWeight="700" fill={textColor}>R={fabricCut.finishedLengthMm}mm • Sem costura de gomos</text>

          <rect x="185" y="130" width="130" height="28" rx="3" fill={paperBg} stroke="#ea580c" strokeWidth="1.1" />
          <text x="190" y="141" fontSize="7" fontWeight="800" fill="#ea580c">MARCAÇÃO DOS GOMOS</text>
          <text x="190" y="152" fontSize="6.5" fontWeight="600" fill={textColor}>Linhas guia p/ costura das fitas</text>

          <text x="125" y="204" fontSize="7.5" fontWeight="800" fill="#ea580c" textAnchor="middle">
            Bainha Perimetral Dupla 40mm (Corte Bruto R = {fabricCut.cutLengthMm} mm)
          </text>
        </g>
      ) : (
        <g id="segmented-fabric-cutting-pattern">
          <polygon points="125,35 105,70 145,70" fill="url(#cornerPvcHatch)" stroke="#ef4444" strokeWidth="1" />
          <text x="125" y="30" fontSize="7.5" fontWeight="800" fill="#ef4444" textAnchor="middle">Reforço PVC Pivô</text>
          <polygon points="125,35 45,185 205,185" stroke={textColor} strokeWidth="2" fill="url(#fabricHatch)" />
          <line x1="125" y1="50" x2="57" y2="178" stroke="#f59e0b" strokeWidth="1.2" strokeDasharray="4,3" />
          <line x1="125" y1="50" x2="193" y2="178" stroke="#f59e0b" strokeWidth="1.2" strokeDasharray="4,3" />
          <line x1="57" y1="178" x2="193" y2="178" stroke="#ea580c" strokeWidth="1.2" strokeDasharray="3,2" />

          <text x="45" y="115" fontSize="7.5" fontWeight="800" fill="#f59e0b" transform="rotate(-62 45 115)">Sobreposição 30mm</text>
          <text x="175" y="95" fontSize="7.5" fontWeight="800" fill="#f59e0b" transform="rotate(62 175 95)">Sobreposição 30mm</text>
          <rect x="30" y="196" width="190" height="14" rx="2" fill={paperBg} />
          <text x="125" y="206" fontSize="7.5" fontWeight="800" fill="#ea580c" textAnchor="middle">
            Bainha Dupla 40mm (Corte Reto: {fabricCut.cutWidthMm}mm)
          </text>

          <g transform="translate(260, 45)">
            <text x="105" y="0" fontSize="8.5" fontWeight="800" fill="#f59e0b" textAnchor="middle">DETALHE: 2 TIRAS NO TUBO Ø24 mm</text>
            <circle cx="105" cy="90" r="22" fill="rgba(148, 163, 184, 0.25)" stroke={textColor} strokeWidth="1.8" />
            <text x="105" y="93" fontSize="8" fontWeight="800" fill={textColor} textAnchor="middle">Ø24 mm</text>
            <line x1="15" y1="90" x2="81" y2="90" stroke="#38bdf8" strokeWidth="2.4" />
            <line x1="129" y1="90" x2="195" y2="90" stroke="#38bdf8" strokeWidth="2.4" />
            <text x="35" y="83" fontSize="7" fontWeight="700" fill="#38bdf8" textAnchor="middle">Gomo A</text>
            <text x="175" y="83" fontSize="7" fontWeight="700" fill="#38bdf8" textAnchor="middle">Gomo B</text>
            <path d="M 55 86 L 80 86 A 25 25 0 0 1 130 86 L 155 86" fill="none" stroke="#f59e0b" strokeWidth="2.3" />
            <text x="105" y="54" fontSize="7.5" fontWeight="800" fill="#f59e0b" textAnchor="middle">Tira Superior (80 mm)</text>
            <path d="M 55 94 L 80 94 A 25 25 0 0 0 130 94 L 155 94" fill="none" stroke="#10b981" strokeWidth="2.3" />
            <text x="105" y="132" fontSize="7.5" fontWeight="800" fill="#10b981" textAnchor="middle">Tira Inferior (80 mm)</text>
            {[60, 70, 140, 150].map((sx) => (
              <line key={sx} x1={sx} y1="81" x2={sx} y2="99" stroke="#ef4444" strokeWidth="1.1" strokeDasharray="2,1.5" />
            ))}
            <text x="105" y="152" fontSize="7" fontWeight="700" fill="#ef4444" textAnchor="middle">Costura dupla nas abas 20 mm (estanque)</text>
          </g>

          <rect x="52" y="102" width="146" height="36" rx="4" fill={paperBg} stroke={dimColor} strokeWidth="1.2" />
          <text x="125" y="114" fontSize="8.5" fontWeight="900" fill={dimColor} textAnchor="middle">
            × {fabricCut.sectorCount ?? 4} GOMOS IGUAIS ({fabricCut.sectorAngleDeg ?? 67}°)
          </text>
          <text x="125" y="125" fontSize="7" fontWeight="700" fill={textColor} textAnchor="middle">
            Lado: {fabricCut.radialEdgeMm ?? fabricCut.finishedLengthMm}mm • Pivô: {fabricCut.innerChordMm ?? 9}mm
          </text>
          <text x="125" y="134" fontSize="6.8" fontWeight="600" fill="#64748b" textAnchor="middle">
            Base: {fabricCut.finishedWidthMm}mm (Bruto: {fabricCut.cutWidthMm}mm)
          </text>
        </g>
      )}

      <rect x="10" y="210" width="310" height="76" rx="4" fill={isWhite ? '#f8fafc' : '#0f172a'} stroke={mainStroke} strokeWidth="1" />
      <text x="18" y="225" fontSize="8" fontWeight="800" fill="#f59e0b">ESPECIFICAÇÕES DA LONA ASA 270°:</text>
      <text x="18" y="238" fontSize="7.2" fill={textColor}>• Tecido: {fabricCut.fabricType}</text>
      <text x="18" y="250" fontSize="7.2" fill={textColor}>• Fio: Poliamida nº 40 Bonderizada c/ costura francesa</text>
      <text x="18" y="262" fontSize="7.2" fill={textColor}>• Vértice: Reforço em leque PVC Náutico 650g/m²</text>
      <text x="18" y="275" fontSize="7.5" fontWeight="800" fill="#10b981">• Área Útil: {fabricCut.netAreaM2} m² (Área Bruta: {fabricCut.grossAreaM2} m²)</text>
    </g>

    {/* 5. CARIMBO OFICIAL */}
    <g transform="translate(800, 490)">
      <rect x="0" y="0" width="510" height="275" fill={isWhite ? '#f8fafc' : '#0f172a'} stroke={mainStroke} strokeWidth="2" />
      <line x1="0" y1="42" x2="510" y2="42" stroke={mainStroke} strokeWidth="1.5" />
      <line x1="0" y1="86" x2="510" y2="86" stroke={mainStroke} strokeWidth="1.5" />
      <line x1="0" y1="134" x2="510" y2="134" stroke={mainStroke} strokeWidth="1.5" />
      <line x1="0" y1="182" x2="510" y2="182" stroke={mainStroke} strokeWidth="1.5" />
      <line x1="0" y1="230" x2="510" y2="230" stroke={mainStroke} strokeWidth="1.5" />
      <line x1="255" y1="86" x2="255" y2="230" stroke={mainStroke} strokeWidth="1.5" />

      <text x="14" y="26" fontSize="11.5" fontWeight="900" fill={textColor}>
        DOBLÒ OVERLAND — TOLDO ASA DE MORCEGO 270° ({isBatwingDriver ? 'ESQUERDA / MOTORISTA' : 'DIREITA / PASSAGEIRO'})
      </text>
      <text x="14" y="58" fontSize="8.5" fontWeight="800" fill="#f59e0b">MECANISMO CINEMÁTICO:</text>
      <text x="14" y="74" fontSize="9.5" fontWeight="900" fill="#f59e0b">
        Pivô Central 270° na Quina {isBatwingDriver ? 'Esquerda (Motorista)' : 'Direita (Passageiro)'} + 5 Braços
      </text>

      <text x="14" y="103" fontSize="8" fontWeight="700" fill="#64748b">CORTE DO GOMO (BRUTO):</text>
      <text x="14" y="119" fontSize="9.5" fontWeight="800" fill={textColor}>
        {isContinuous ? `Peça Única R=${fabricCut.cutLengthMm} mm` : `5× Gomos R=${fabricCut.cutLengthMm} mm`}
      </text>

      <text x="268" y="103" fontSize="8" fontWeight="700" fill="#64748b">MEDIDA NOMINAL ACABADA:</text>
      <text x="268" y="119" fontSize="9.5" fontWeight="800" fill={dimColor}>Raio R={fabricCut.finishedLengthMm} mm (270°)</text>

      <text x="14" y="151" fontSize="8" fontWeight="700" fill="#64748b">ESTRUTURA METÁLICA:</text>
      <text x="14" y="167" fontSize="9.5" fontWeight="800" fill={textColor}>Alumínio 6063-T6 + Inox 304 + Teflon</text>

      <text x="268" y="151" fontSize="8" fontWeight="700" fill="#64748b">PESO TOTAL TOLDO:</text>
      <text x="268" y="167" fontSize="9.5" fontWeight="800" fill="#10b981">{totalAwningWeightKg} kg ({fabricCut.netAreaM2} m² sombra)</text>

      <text x="14" y="199" fontSize="8" fontWeight="700" fill="#64748b">FIXAÇÃO / ANCORAGEM:</text>
      <text x="14" y="214" fontSize="8.5" fontWeight="800" fill={textColor}>
        {fabricCut.armWrapStrips
          ? `${fabricCut.armWrapStrips.totalStripsQty}× Tiras Envolventes (Sup+Inf) + Poste`
          : `${fabricCut.eyeletsQty}× Ilhoses Latão Ø12mm + 3 Postes`}
      </text>

      <text x="268" y="199" fontSize="8" fontWeight="700" fill="#64748b">FOLHA / NORMA:</text>
      <text x="268" y="214" fontSize="8.5" fontWeight="800" fill={textColor}>
        {String(awningSheetNum).padStart(2, '0')} / {paddedTotalSheets} • NBR 10067 / ISO 128
      </text>
      <g transform="translate(440, 192)">
        <line x1="-4" y1="11" x2="34" y2="11" stroke={centerLineColor} strokeWidth="0.75" strokeDasharray="4,2" />
        <polygon points="0,6 12,3 12,19 0,16" fill="none" stroke={textColor} strokeWidth="1" />
        <circle cx="23" cy="11" r="3.5" fill="none" stroke={textColor} strokeWidth="1" />
        <circle cx="23" cy="11" r="7" fill="none" stroke={textColor} strokeWidth="1" />
      </g>

      <text x="14" y="256" fontSize="8" fontWeight="600" fill="#64748b">FIAT DOBLÒ • OVERLAND EXPEDITION</text>
      <text x="268" y="256" fontSize="8" fontWeight="800" fill={dimColor}>REV. 2.5 — APROVADO</text>
    </g>
  </g>
);
