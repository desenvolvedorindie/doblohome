const fs = require('fs');

const filePath = 'src/components/modals/TechnicalDrawingModal.tsx';
let content = fs.readFileSync(filePath, 'utf8');

const idxReto = content.indexOf('<g id="folha-02-toldo-reto">');
const endIdx = content.indexOf('</svg>');

if (idxReto !== -1 && endIdx !== -1) {
  // Read our replacement from layout_both_sheets.cjs or define it directly
  const folha2Reto = `<g id="folha-02-toldo-reto">
          {/* ────────────────────────────────────────────────────────
              1. PERSPECTIVA ISOMÉTRICA 3D COTADA (Superior Esquerda)
             ──────────────────────────────────────────────────────── */}
          <g transform="translate(45, 45)">
            <text x="0" y="0" fontSize="11" fontWeight="800" fill={textColor}>
              1. PERSPECTIVA ISOMÉTRICA 3D — TOLDO DESDOBRADO (ISO 5456-3 / ESC. 1:20)
            </text>
            <text x="0" y="14" fontSize="8.5" fontWeight="600" fill="#64748b">
              Montado na Fiat Doblò • 2 Pivôs abertos a 90° • Barra posterior travada • Postes de solo fincados
            </text>

            {/* Silhueta Isométrica da Traseira/Teto da Doblò */}
            <path
              d="M 40 185 Q 120 150, 220 150 Q 320 150, 400 185"
              fill="none"
              stroke={isWhite ? '#cbd5e1' : '#334155'}
              strokeWidth="1.2"
              strokeDasharray="4,3"
            />
            <line x1="220" y1="150" x2="220" y2="280" stroke={centerLineColor} strokeWidth="0.75" strokeDasharray="10,3,3,3" />

            {/* Rack de Teto Base e Travessa Traseira 40x40 */}
            <rect x="110" y="152" width="220" height="10" fill="url(#techHatch)" stroke={mainStroke} strokeWidth="1.2" />

            {/* Calha / Estojo Tubular do Toldo (Ø90mm) */}
            <rect x="115" y="148" width="210" height="14" rx="4" fill={isWhite ? '#475569' : '#1e293b'} stroke={mainStroke} strokeWidth="1.5" />
            <rect x="110" y="146" width="6" height="18" rx="2" fill="#334155" stroke={mainStroke} strokeWidth="1" />
            <rect x="324" y="146" width="6" height="18" rx="2" fill="#334155" stroke={mainStroke} strokeWidth="1" />

            {/* Suportes Reforçados em L de Aço Inox (Fixação no Rack) */}
            <rect x="140" y="144" width="10" height="8" fill="#38bdf8" stroke={mainStroke} strokeWidth="0.8" />
            <rect x="290" y="144" width="10" height="8" fill="#38bdf8" stroke={mainStroke} strokeWidth="0.8" />

            {/* 2 Pivôs Mecânicos Articulados (Extremidades) */}
            <circle cx="118" cy="155" r="5" fill="#f59e0b" stroke="#0f172a" strokeWidth="1.2" />
            <circle cx="322" cy="155" r="5" fill="#f59e0b" stroke="#0f172a" strokeWidth="1.2" />

            {/* LONA DO TOLDO (Tecido Oxford Ripstop) - Projeção 3D Aberta */}
            <polygon
              points="118,155 322,155 240,250 50,250"
              fill="url(#fabricHatch)"
              stroke="#0284c7"
              strokeWidth="1.5"
              fillOpacity="0.8"
            />
            {/* Linha de curvatura natural de escoamento */}
            <path d="M 50 250 Q 145 258, 240 250" fill="none" stroke="#0284c7" strokeWidth="1" strokeDasharray="3,2" />

            {/* Braço 1 (Esquerdo - Desdobrado a 90°) */}
            <line x1="118" y1="155" x2="50" y2="250" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />
            {/* Braço 2 (Direito - Desdobrado a 90°) */}
            <line x1="322" y1="155" x2="240" y2="250" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />

            {/* Barra de Trás / Lead Bar (Encaixada após a montagem) */}
            <line x1="50" y1="250" x2="240" y2="250" stroke="#06b6d4" strokeWidth="3.5" strokeLinecap="round" />

            {/* Pés Telescópicos de Sustentação ao Solo */}
            <line x1="50" y1="250" x2="50" y2="285" stroke="#10b981" strokeWidth="3" />
            <rect x="47" y="283" width="6" height="5" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />
            <line x1="50" y1="288" x2="50" y2="315" stroke="#14b8a6" strokeWidth="2" />
            <ellipse cx="50" cy="315" rx="7" ry="2.5" fill="#64748b" stroke={mainStroke} strokeWidth="1" />
            <line x1="50" y1="250" x2="15" y2="318" stroke="#f97316" strokeWidth="1" strokeDasharray="3,2" />
            <line x1="12" y1="315" x2="18" y2="324" stroke="#dc2626" strokeWidth="1.5" />

            <line x1="240" y1="250" x2="240" y2="285" stroke="#10b981" strokeWidth="3" />
            <rect x="237" y="283" width="6" height="5" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />
            <line x1="240" y1="288" x2="240" y2="315" stroke="#14b8a6" strokeWidth="2" />
            <ellipse cx="240" cy="315" rx="7" ry="2.5" fill="#64748b" stroke={mainStroke} strokeWidth="1" />
            <line x1="240" y1="250" x2="275" y2="318" stroke="#f97316" strokeWidth="1" strokeDasharray="3,2" />
            <line x1="272" y1="315" x2="278" y2="324" stroke="#dc2626" strokeWidth="1.5" />

            {/* Linha do Solo de Referência */}
            <line x1="5" y1="315" x2="295" y2="315" stroke="#94a3b8" strokeWidth="0.75" strokeDasharray="4,4" />
            <text x="5" y="328" fontSize="8" fill="#64748b">NÍVEL DO SOLO (0.00)</text>

            {/* Cotas Isométricas */}
            <line x1="118" y1="140" x2="322" y2="140" stroke={dimColor} strokeWidth="1.1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
            <rect x="180" y="132" width="80" height="14" fill={paperBg} />
            <text x="220" y="143" fontSize="9" fontWeight="800" fill={dimColor} textAnchor="middle">{awningWidthMm} mm</text>

            <line x1="330" y1="155" x2="250" y2="250" stroke="#f59e0b" strokeWidth="1.1" markerStart="url(#arrowAmber)" markerEnd="url(#arrowAmber)" />
            <rect x="290" y="195" width="85" height="14" fill={paperBg} />
            <text x="332" y="206" fontSize="8.5" fontWeight="800" fill="#f59e0b" textAnchor="middle">Ext: {awningDepthMm} mm</text>

            <line x1="255" y1="250" x2="255" y2="315" stroke="#10b981" strokeWidth="1" markerStart="url(#arrowGreen)" markerEnd="url(#arrowGreen)" />
            <rect x="260" y="275" width="55" height="14" fill={paperBg} />
            <text x="287" y="286" fontSize="8.5" fontWeight="800" fill="#10b981" textAnchor="middle">~2100 mm</text>
          </g>

          {/* ────────────────────────────────────────────────────────
              2. PLANTA BAIXA COTADA — CINEMÁTICA E COBERTURA (Superior Direita)
             ──────────────────────────────────────────────────────── */}
          <g transform="translate(680, 45)">
            <text x="0" y="0" fontSize="11" fontWeight="800" fill={textColor}>
              2. PLANTA BAIXA COTADA — CINEMÁTICA & COBERTURA (ESCALA 1:20)
            </text>
            <text x="0" y="14" fontSize="8.5" fontWeight="600" fill="#64748b">
              2 Pivôs independentes nas extremidades • Abertura sequencial sem colisão • Esquadro 90°
            </text>

            {/* Calha / Estojo de Fixação no Rack */}
            <rect x="30" y="55" width="280" height="14" rx="3" fill={isWhite ? '#475569' : '#1e293b'} stroke={mainStroke} strokeWidth="1.5" />
            <rect x="50" y="47" width="12" height="8" fill="#38bdf8" stroke={mainStroke} strokeWidth="0.8" />
            <rect x="164" y="47" width="12" height="8" fill="#38bdf8" stroke={mainStroke} strokeWidth="0.8" />
            <rect x="278" y="47" width="12" height="8" fill="#38bdf8" stroke={mainStroke} strokeWidth="0.8" />

            {/* Pivô 1 (Esquerdo) */}
            <circle cx="30" cy="62" r="6" fill="#f59e0b" stroke="#0f172a" strokeWidth="1.5" />
            {/* Pivô 2 (Direito) */}
            <circle cx="310" cy="62" r="6" fill="#f59e0b" stroke="#0f172a" strokeWidth="1.5" />

            {/* Arcos de Rotação Sequencial */}
            <path d="M 120 62 A 90 90 0 0 1 30 152" fill="none" stroke="#f59e0b" strokeWidth="1.2" strokeDasharray="4,3" markerEnd="url(#arrowAmber)" />
            <text x="42" y="115" fontSize="8" fontWeight="700" fill="#f59e0b">Estágio 1: 0° a 90°</text>

            <path d="M 220 62 A 90 90 0 0 0 310 152" fill="none" stroke="#f59e0b" strokeWidth="1.2" strokeDasharray="4,3" markerEnd="url(#arrowAmber)" />
            <text x="210" y="115" fontSize="8" fontWeight="700" fill="#f59e0b">Estágio 2: 0° a 90°</text>

            {/* Superfície da Lona Aberta */}
            <rect x="30" y="62" width="280" height="165" fill="url(#fabricHatch)" stroke="#0284c7" strokeWidth="1.5" />

            {/* Braço Lateral Esquerdo */}
            <line x1="30" y1="62" x2="30" y2="227" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />
            {/* Braço Lateral Direito */}
            <line x1="310" y1="62" x2="310" y2="227" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />

            {/* Barra Frontal / Posterior Móvel */}
            <line x1="30" y1="227" x2="310" y2="227" stroke="#06b6d4" strokeWidth="3.5" strokeLinecap="round" />

            {/* Linha Diagonal e Ângulos de 90° */}
            <line x1="30" y1="62" x2="310" y2="227" stroke="#64748b" strokeWidth="0.8" strokeDasharray="4,4" />
            <path d="M 30 82 L 50 82 L 50 62" fill="none" stroke="#f59e0b" strokeWidth="1" />
            <circle cx="40" cy="72" r="1.5" fill="#f59e0b" />

            {/* Ilhoses de Fixação nos Cantos */}
            <circle cx="38" cy="70" r="3" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />
            <circle cx="302" cy="70" r="3" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />
            <circle cx="38" cy="219" r="3" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />
            <circle cx="302" cy="219" r="3" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />

            {/* Badge Central com Área Útil Sombreada */}
            <rect x="105" y="132" width="130" height="26" rx="4" fill={paperBg} stroke="#10b981" strokeWidth="1.5" />
            <text x="170" y="148" fontSize="9.5" fontWeight="900" fill="#10b981" textAnchor="middle">
              ☀️ ÁREA: {fabricCut.netAreaM2} m² ÚTEIS
            </text>

            {/* Cotas da Planta Baixa */}
            <line x1="30" y1="36" x2="310" y2="36" stroke={dimColor} strokeWidth="1.2" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
            <rect x="130" y="26" width="80" height="16" fill={paperBg} />
            <text x="170" y="38" fontSize="10" fontWeight="800" fill={dimColor} textAnchor="middle">{awningWidthMm} mm</text>

            <line x1="330" y1="62" x2="330" y2="227" stroke="#f59e0b" strokeWidth="1.2" markerStart="url(#arrowAmber)" markerEnd="url(#arrowAmber)" />
            <rect x="336" y="136" width="115" height="18" fill={paperBg} />
            <text x="393" y="149" fontSize="9" fontWeight="800" fill="#f59e0b" textAnchor="middle">Prof: {awningDepthMm} mm</text>
            <text x="393" y="162" fontSize="7.5" fill="#64748b" textAnchor="middle">(= Largura do Estojo)</text>

            <text x="190" y="180" fontSize="8" fill="#64748b" transform="rotate(27 190 180)">
              Diag: ~{Math.round(Math.hypot(awningWidthMm, awningDepthMm))} mm
            </text>
          </g>

          {/* ────────────────────────────────────────────────────────
              3. ELEVAÇÃO POSTERIOR & CAIMENTO PLUVIAL (Inferior Esquerda)
             ──────────────────────────────────────────────────────── */}
          <g transform="translate(45, 430)">
            <text x="0" y="0" fontSize="11" fontWeight="800" fill={textColor}>
              3. ELEVAÇÃO POSTERIOR & CAIMENTO PLUVIAL (ESCALA 1:25)
            </text>
            <text x="0" y="14" fontSize="8.5" fontWeight="600" fill="#64748b">
              Declive de 120mm para escoamento de chuva • Postes telescópicos ajustáveis (1,20m a 2,15m)
            </text>

            {/* Linha do Solo com Hachura */}
            <line x1="15" y1="260" x2="315" y2="260" stroke={mainStroke} strokeWidth="1.5" />
            <line x1="25" y1="260" x2="20" y2="268" stroke="#94a3b8" strokeWidth="0.8" />
            <line x1="65" y1="260" x2="60" y2="268" stroke="#94a3b8" strokeWidth="0.8" />
            <line x1="105" y1="260" x2="100" y2="268" stroke="#94a3b8" strokeWidth="0.8" />
            <line x1="145" y1="260" x2="140" y2="268" stroke="#94a3b8" strokeWidth="0.8" />
            <line x1="185" y1="260" x2="180" y2="268" stroke="#94a3b8" strokeWidth="0.8" />
            <line x1="225" y1="260" x2="220" y2="268" stroke="#94a3b8" strokeWidth="0.8" />
            <line x1="265" y1="260" x2="260" y2="268" stroke="#94a3b8" strokeWidth="0.8" />
            <line x1="305" y1="260" x2="300" y2="268" stroke="#94a3b8" strokeWidth="0.8" />

            {/* Perfil Traseiro da Doblò */}
            <path
              d="M 35 150 Q 80 115, 165 115 Q 250 115, 295 150"
              fill="none"
              stroke={isWhite ? '#cbd5e1' : '#334155'}
              strokeWidth="1.2"
              strokeDasharray="4,3"
            />

            {/* Estojo do Toldo no Rack (Nível 2100mm) */}
            <rect x="40" y="70" width="250" height="12" rx="3" fill="#475569" stroke={mainStroke} strokeWidth="1.5" />

            {/* Superfície Inclinada da Lona (Caimento de 120 mm) */}
            <polygon
              points="40,76 290,76 290,92 40,92"
              fill="url(#fabricHatch)"
              stroke="#0284c7"
              strokeWidth="1.2"
            />

            {/* Barra Frontal Móvel no Nível Rebaixado (Nível 1980mm) */}
            <rect x="35" y="90" width="260" height="7" rx="1.5" fill="#06b6d4" stroke={mainStroke} strokeWidth="1.2" />

            {/* Poste Telescópico Esquerdo */}
            <rect x="47" y="97" width="7" height="80" fill="#10b981" stroke={mainStroke} strokeWidth="0.8" />
            <rect x="45" y="174" width="11" height="8" rx="1" fill="#fbbf24" stroke={mainStroke} strokeWidth="0.8" />
            <rect x="48" y="182" width="5" height="77" fill="#14b8a6" stroke={mainStroke} strokeWidth="0.8" />
            <ellipse cx="50" cy="259" rx="8" ry="3" fill="#64748b" stroke={mainStroke} strokeWidth="1" />
            <line x1="50" y1="259" x2="38" y2="280" stroke="#dc2626" strokeWidth="1.5" />

            {/* Poste Telescópico Direito */}
            <rect x="276" y="97" width="7" height="80" fill="#10b981" stroke={mainStroke} strokeWidth="0.8" />
            <rect x="274" y="174" width="11" height="8" rx="1" fill="#fbbf24" stroke={mainStroke} strokeWidth="0.8" />
            <rect x="277" y="182" width="5" height="77" fill="#14b8a6" stroke={mainStroke} strokeWidth="0.8" />
            <ellipse cx="280" cy="259" rx="8" ry="3" fill="#64748b" stroke={mainStroke} strokeWidth="1" />
            <line x1="280" y1="259" x2="292" y2="280" stroke="#dc2626" strokeWidth="1.5" />

            {/* Cotas da Elevação */}
            <line x1="305" y1="70" x2="305" y2="260" stroke={dimColor} strokeWidth="1.1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
            <rect x="285" y="155" width="50" height="15" fill={paperBg} />
            <text x="310" y="167" fontSize="9" fontWeight="800" fill={dimColor} textAnchor="middle">2100 mm</text>

            <line x1="25" y1="76" x2="25" y2="92" stroke="#ea580c" strokeWidth="1.2" markerStart="url(#arrowOrange)" markerEnd="url(#arrowOrange)" />
            <text x="20" y="86" fontSize="8" fontWeight="800" fill="#ea580c" textAnchor="end">120 mm</text>
            <text x="20" y="96" fontSize="7" fill="#64748b" textAnchor="end">(Caimento)</text>

            <line x1="20" y1="97" x2="20" y2="260" stroke="#10b981" strokeWidth="1" markerStart="url(#arrowGreen)" markerEnd="url(#arrowGreen)" />
            <text x="15" y="180" fontSize="8.5" fontWeight="800" fill="#10b981" textAnchor="end">1980 mm</text>

            <line x1="50" y1="245" x2="280" y2="245" stroke={dimColor} strokeWidth="1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
            <rect x="135" y="238" width="60" height="14" fill={paperBg} />
            <text x="165" y="249" fontSize="8.5" fontWeight="800" fill={dimColor} textAnchor="middle">{awningWidthMm} mm</text>
          </g>

          {/* ────────────────────────────────────────────────────────
              4. PLANO DE CORTE DO TECIDO — ALFAIATARIA TÉCNICA 2D (Inferior Centro)
             ──────────────────────────────────────────────────────── */}
          <g transform="translate(480, 430)">
            <text x="0" y="0" fontSize="11" fontWeight="800" fill={textColor}>
              4. PLANO DE CORTE DO TECIDO — ALFAIATARIA 2D (ESC. 1:15)
            </text>
            <text x="0" y="14" fontSize="8.5" fontWeight="600" fill="#64748b">
              Molde industrial • Bainha dupla perimetral (+80mm total) • Reforços nos cantos
            </text>

            {/* Linha Contínua Externa: Corte Bruto da Tesoura */}
            <rect x="15" y="32" width="220" height="175" fill="none" stroke={textColor} strokeWidth="2" />
            <text x="125" y="27" fontSize="8.5" fontWeight="800" fill={textColor} textAnchor="middle">
              Corte Bruto: {fabricCut.cutWidthMm} × {fabricCut.cutLengthMm} mm
            </text>

            {/* Linha Tracejada Interna: Linha de Dobra da Bainha / Acabado */}
            <rect
              x="27"
              y="44"
              width="196"
              height="151"
              fill="url(#fabricHatch)"
              stroke="#f59e0b"
              strokeWidth="1.5"
              strokeDasharray="4,3"
            />

            {/* Cotas da Margem de Bainha Dupla (40mm por borda) */}
            <line x1="15" y1="38" x2="27" y2="38" stroke="#ea580c" strokeWidth="1" markerStart="url(#arrowOrange)" markerEnd="url(#arrowOrange)" />
            <text x="32" y="36" fontSize="7.5" fontWeight="800" fill="#ea580c">40mm (Bainha 20+20)</text>

            {/* 4 Reforços Triangulares de PVC Naval 650g/m² nos Cantos */}
            <polygon points="27,44 55,44 27,72" fill="url(#cornerPvcHatch)" stroke="#ef4444" strokeWidth="1" />
            <polygon points="223,44 195,44 223,72" fill="url(#cornerPvcHatch)" stroke="#ef4444" strokeWidth="1" />
            <polygon points="27,195 55,195 27,167" fill="url(#cornerPvcHatch)" stroke="#ef4444" strokeWidth="1" />
            <polygon points="223,195 195,195 223,167" fill="url(#cornerPvcHatch)" stroke="#ef4444" strokeWidth="1" />

            {/* 4 Ilhoses de Latão Niquelado Ø12mm */}
            <circle cx="36" cy="53" r="4.5" fill="#fbbf24" stroke="#0f172a" strokeWidth="1" />
            <circle cx="36" cy="53" r="2" fill={paperBg} />
            <circle cx="214" cy="53" r="4.5" fill="#fbbf24" stroke="#0f172a" strokeWidth="1" />
            <circle cx="214" cy="53" r="2" fill={paperBg} />
            <circle cx="36" cy="186" r="4.5" fill="#fbbf24" stroke="#0f172a" strokeWidth="1" />
            <circle cx="36" cy="186" r="2" fill={paperBg} />
            <circle cx="214" cy="186" r="4.5" fill="#fbbf24" stroke="#0f172a" strokeWidth="1" />
            <circle cx="214" cy="186" r="2" fill={paperBg} />

            {/* Canal Frontal para Keder / Vivo de Borracha Ø7mm */}
            <rect x="27" y="190" width="196" height="5" fill="#06b6d4" stroke="#0284c7" strokeWidth="0.8" />
            <text x="125" y="185" fontSize="7.5" fontWeight="800" fill="#06b6d4" textAnchor="middle">
              Guia Keder Ø7mm (Encaixe Barra Frontal)
            </text>

            {/* Medida Nominal Acabada Centralizada */}
            <rect x="70" y="105" width="110" height="24" rx="4" fill={paperBg} stroke={dimColor} strokeWidth="1.2" />
            <text x="125" y="118" fontSize="9" fontWeight="900" fill={dimColor} textAnchor="middle">
              ACABADO NOMINAL:
            </text>
            <text x="125" y="127" fontSize="8" fontWeight="800" fill={textColor} textAnchor="middle">
              {fabricCut.finishedWidthMm} × {fabricCut.finishedLengthMm} mm
            </text>

            {/* Box de Especificação do Tecido */}
            <rect
              x="10"
              y="218"
              width="285"
              height="72"
              rx="4"
              fill={isWhite ? '#f8fafc' : '#0f172a'}
              stroke={mainStroke}
              strokeWidth="1"
            />
            <text x="18" y="233" fontSize="8.5" fontWeight="800" fill="#f59e0b">ESPECIFICAÇÕES TÉCNICAS DA LONA:</text>
            <text x="18" y="247" fontSize="8" fill={textColor}>• Tecido: {fabricCut.fabricType}</text>
            <text x="18" y="259" fontSize="8" fill={textColor}>• Fio: Poliamida nº 40 Bonderizada c/ pesponto duplo</text>
            <text x="18" y="271" fontSize="8" fill={textColor}>• Reforços: PVC Náutico 650g/m² nos 4 vértices dos pivôs</text>
            <text x="18" y="283" fontSize="#10b981">• Área Útil Sombreada: {fabricCut.netAreaM2} m² (Área Bruta: {fabricCut.grossAreaM2} m²)</text>
          </g>

          {/* ────────────────────────────────────────────────────────
              5. CARIMBO OFICIAL DE ENGENHARIA (Inferior Direito)
             ──────────────────────────────────────────────────────── */}
          <g transform="translate(800, 490)">
            <rect x="0" y="0" width="510" height="275" fill={isWhite ? '#f8fafc' : '#0f172a'} stroke={mainStroke} strokeWidth="2" />
            <line x1="0" y1="42" x2="510" y2="42" stroke={mainStroke} strokeWidth="1.5" />
            <line x1="0" y1="86" x2="510" y2="86" stroke={mainStroke} strokeWidth="1.5" />
            <line x1="0" y1="134" x2="510" y2="134" stroke={mainStroke} strokeWidth="1.5" />
            <line x1="0" y1="182" x2="510" y2="182" stroke={mainStroke} strokeWidth="1.5" />
            <line x1="0" y1="230" x2="510" y2="230" stroke={mainStroke} strokeWidth="1.5" />
            <line x1="255" y1="86" x2="255" y2="230" stroke={mainStroke} strokeWidth="1.5" />

            {/* Linha 1: Título Principal */}
            <text x="14" y="26" fontSize="11.5" fontWeight="900" fill={textColor}>
              DOBLÒ OVERLAND — TOLDO & CORTE DE TECIDO
            </text>

            {/* Linha 2: Mecanismo de Abertura */}
            <text x="14" y="58" fontSize="8.5" fontWeight="800" fill="#f59e0b">MECANISMO CINEMÁTICO:</text>
            <text x="14" y="74" fontSize="9.5" fontWeight="900" fill="#f59e0b">
              2 Pivôs Independentes 90° • Barra Móvel • Postes Telescópicos
            </text>

            {/* Linha 3: Dimensões de Corte vs Acabado */}
            <text x="14" y="103" fontSize="8" fontWeight="700" fill="#64748b">MEDIDA BRUTA CORTE:</text>
            <text x="14" y="119" fontSize="9.5" fontWeight="800" fill={textColor}>
              {fabricCut.cutWidthMm} × {fabricCut.cutLengthMm} mm
            </text>

            <text x="268" y="103" fontSize="8" fontWeight="700" fill="#64748b">MEDIDA NOMINAL ACABADA:</text>
            <text x="268" y="119" fontSize="9.5" fontWeight="800" fill={dimColor}>
              {fabricCut.finishedWidthMm} × {fabricCut.finishedLengthMm} mm
            </text>

            {/* Linha 4: Perfis e Peso */}
            <text x="14" y="151" fontSize="8" fontWeight="700" fill="#64748b">ESTRUTURA METÁLICA:</text>
            <text x="14" y="167" fontSize="9.5" fontWeight="800" fill={textColor}>
              Alumínio 6063-T6 + Inox 304
            </text>

            <text x="268" y="151" fontSize="8" fontWeight="700" fill="#64748b">PESO TOTAL TOLDO:</text>
            <text x="268" y="167" fontSize="9.5" fontWeight="800" fill="#10b981">
              {awningStats.totalAwningWeightKg} kg ({fabricCut.netAreaM2} m² sombra)
            </text>

            {/* Linha 5: Ilhoses e Norma */}
            <text x="14" y="199" fontSize="8" fontWeight="700" fill="#64748b">FIXAÇÃO / ANCORAGEM:</text>
            <text x="14" y="214" fontSize="8.5" fontWeight="800" fill={textColor}>
              {fabricCut.eyeletsQty}× Ilhoses Latão Ø12mm + Estacas
            </text>

            <text x="268" y="199" fontSize="8" fontWeight="700" fill="#64748b">FOLHA / NORMA:</text>
            <text x="268" y="214" fontSize="8.5" fontWeight="800" fill={textColor}>
              02 / 02 • NBR 10067 / ISO 128
            </text>
            {/* Símbolo do 1º Diedro */}
            <g transform="translate(440, 192)">
              <line x1="-4" y1="11" x2="34" y2="11" stroke={centerLineColor} strokeWidth="0.75" strokeDasharray="4,2" />
              <polygon points="0,6 12,3 12,19 0,16" fill="none" stroke={textColor} strokeWidth="1" />
              <circle cx="23" cy="11" r="3.5" fill="none" stroke={textColor} strokeWidth="1" />
              <circle cx="23" cy="11" r="7" fill="none" stroke={textColor} strokeWidth="1" />
            </g>

            {/* Linha 6: Rodapé Status */}
            <text x="14" y="256" fontSize="8" fontWeight="600" fill="#64748b">FIAT DOBLÒ • ALFAIATARIA INDUSTRIAL</text>
            <text x="268" y="256" fontSize="8" fontWeight="800" fill={dimColor}>
              REV. 2.5 — APROVADO
            </text>
          </g>
        </g>`;

  // Splice replacement from idxReto to endIdx
  const prefix = content.slice(0, idxReto);
  const suffix = content.slice(endIdx);
  content = prefix + folha2Reto + '\n        )\n      )}\n        ' + suffix;
  fs.writeFileSync(filePath, content, 'utf8');
  console.log('folha-02-toldo-reto successfully updated!');
} else {
  console.log('Error: indices not found', { idxReto, endIdx });
}
