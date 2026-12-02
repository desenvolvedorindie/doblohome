const fs = require('fs');
const path = require('path');

const filePath = path.resolve('src/components/modals/TechnicalDrawingModal.tsx');
let code = fs.readFileSync(filePath, 'utf8');

// Código do Toldo Asa de Morcego 270°
const batwingBlock = `        isBatwing ? (
          <g id="folha-02-toldo-batwing-270">
            {/* ────────────────────────────────────────────────────────
                1. PERSPECTIVA ISOMÉTRICA 3D COTADA (Superior Esquerda)
               ──────────────────────────────────────────────────────── */}
            <g transform="translate(45, 45)">
              <text x="0" y="0" fontSize="12.5" fontWeight="800" fill={textColor}>
                1. PERSPECTIVA ISOMÉTRICA 3D — TOLDO ASA DE MORCEGO 270° (ESC. 1:25)
              </text>
              <text x="0" y="14" fontSize="9" fontWeight="600" fill="#64748b">
                Montado na quina traseira da Fiat Doblò • Leque 270° cobrindo lateral e traseira • 5 braços radiais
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

              {/* Rack de Teto Base e Longarina com Calha Base U (1750mm) */}
              <rect x="110" y="152" width="220" height="10" fill="url(#techHatch)" stroke={mainStroke} strokeWidth="1.2" />
              {/* Calha Backbone U Longitudinal */}
              <line x1="140" y1="156" x2="285" y2="156" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" />

              {/* Mancal Central do Pivô 270° na Quina Traseira */}
              <circle cx="285" cy="156" r="7" fill="#f59e0b" stroke="#0f172a" strokeWidth="1.5" />
              <circle cx="285" cy="156" r="3" fill="#38bdf8" stroke="#0f172a" strokeWidth="1" />

              {/* LONA DO TOLDO EM LEQUE 270° (5 GOMOS RADIAIS) */}
              <path
                d="M 285 156 L 165 105 Q 120 120, 95 145 Q 95 185, 110 225 Q 150 255, 200 270 Q 285 260, 365 230 Z"
                fill="url(#fabricHatch)"
                stroke="#0284c7"
                strokeWidth="1.5"
                fillOpacity="0.8"
              />

              {/* 5 Braços Radiais Articulados no Pivô Central */}
              {/* Braço 1 (Longitudinal para frente ao lado do rack) */}
              <line x1="285" y1="156" x2="165" y2="105" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
              {/* Braço 2 (Diagonal frontal) */}
              <line x1="285" y1="156" x2="95" y2="145" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
              {/* Braço 3 (Lateral puro 90°) */}
              <line x1="285" y1="156" x2="110" y2="225" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
              {/* Braço 4 (Diagonal traseira) */}
              <line x1="285" y1="156" x2="200" y2="270" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
              {/* Braço 5 (Transversal cobrindo portas traseiras) */}
              <line x1="285" y1="156" x2="365" y2="230" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />

              {/* Costuras Radiais entre os Gomos */}
              <line x1="285" y1="156" x2="95" y2="145" stroke="#0284c7" strokeWidth="0.8" strokeDasharray="3,2" />
              <line x1="285" y1="156" x2="110" y2="225" stroke="#0284c7" strokeWidth="0.8" strokeDasharray="3,2" />
              <line x1="285" y1="156" x2="200" y2="270" stroke="#0284c7" strokeWidth="0.8" strokeDasharray="3,2" />

              {/* 3 Postes Telescópicos de Apoio ao Solo (Braços 1, 3 e 5) */}
              {/* Poste 1 (Braço 1) */}
              <line x1="165" y1="105" x2="165" y2="290" stroke="#10b981" strokeWidth="2.5" />
              <rect x="162" y="225" width="6" height="5" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />
              <ellipse cx="165" cy="290" rx="6" ry="2" fill="#64748b" stroke={mainStroke} strokeWidth="1" />
              <line x1="165" y1="105" x2="135" y2="305" stroke="#f97316" strokeWidth="1" strokeDasharray="3,2" />

              {/* Poste 2 (Braço 3) */}
              <line x1="110" y1="225" x2="110" y2="305" stroke="#10b981" strokeWidth="2.5" />
              <rect x="107" y="260" width="6" height="5" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />
              <ellipse cx="110" cy="305" rx="6" ry="2" fill="#64748b" stroke={mainStroke} strokeWidth="1" />
              <line x1="110" y1="225" x2="75" y2="318" stroke="#f97316" strokeWidth="1" strokeDasharray="3,2" />

              {/* Poste 3 (Braço 5) */}
              <line x1="365" y1="230" x2="365" y2="305" stroke="#10b981" strokeWidth="2.5" />
              <rect x="362" y="260" width="6" height="5" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />
              <ellipse cx="365" cy="305" rx="6" ry="2" fill="#64748b" stroke={mainStroke} strokeWidth="1" />
              <line x1="365" y1="230" x2="400" y2="318" stroke="#f97316" strokeWidth="1" strokeDasharray="3,2" />

              {/* Linha do Solo de Referência */}
              <line x1="15" y1="305" x2="415" y2="305" stroke="#94a3b8" strokeWidth="0.75" strokeDasharray="4,4" />
              <text x="15" y="320" fontSize="8" fill="#64748b">NÍVEL DO SOLO (0.00)</text>

              {/* Cotas Isométricas */}
              {/* Raio R */}
              <line x1="285" y1="140" x2="165" y2="90" stroke={dimColor} strokeWidth="1.1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
              <rect x="200" y="105" width="75" height="14" fill={paperBg} />
              <text x="237" y="116" fontSize="8.5" fontWeight="800" fill={dimColor} textAnchor="middle">R = {awningStats.extensionMm} mm</text>

              {/* Arco de 270° */}
              <text x="235" y="245" fontSize="9" fontWeight="900" fill="#f59e0b" textAnchor="middle">
                270° de Cobertura Overland
              </text>

              {/* Altura dos Postes */}
              <line x1="380" y1="230" x2="380" y2="305" stroke="#10b981" strokeWidth="1" markerStart="url(#arrowGreen)" markerEnd="url(#arrowGreen)" />
              <rect x="385" y="260" width="55" height="14" fill={paperBg} />
              <text x="412" y="271" fontSize="8.5" fontWeight="800" fill="#10b981" textAnchor="middle">~2100 mm</text>
            </g>

            {/* ────────────────────────────────────────────────────────
                2. PLANTA BAIXA COTADA — LEQUE 270° E COBERTURA (Superior Direita)
               ──────────────────────────────────────────────────────── */}
            <g transform="translate(540, 45)">
              <text x="0" y="0" fontSize="12.5" fontWeight="800" fill={textColor}>
                2. PLANTA BAIXA COTADA — LEQUE 270° & COBERTURA EXPEDIÇÃO (ESC. 1:25)
              </text>
              <text x="0" y="14" fontSize="9" fontWeight="600" fill="#64748b">
                Pivô central CNC na quina traseira • 5 Braços radiais articulados • Cobertura: {fabricCut.netAreaM2} m²
              </text>

              {/* Planta Baixa da Fiat Doblò */}
              <rect x="235" y="45" width="90" height="190" rx="8" fill={isWhite ? '#f8fafc' : '#1e293b'} stroke="#64748b" strokeWidth="1.2" />
              <path d="M 240 75 Q 280 65, 320 75" fill="none" stroke="#94a3b8" strokeWidth="1" />
              <line x1="280" y1="230" x2="280" y2="235" stroke="#64748b" strokeWidth="1.5" />
              <text x="280" y="140" fontSize="8.5" fill="#64748b" textAnchor="middle">FIAT DOBLÒ</text>

              {/* Calha Backbone U Longitudinal no Rack */}
              <rect x="227" y="65" width="8" height="165" fill="#38bdf8" stroke={mainStroke} strokeWidth="1.2" />
              <rect x="223" y="75" width="6" height="10" fill="#38bdf8" stroke={mainStroke} strokeWidth="0.8" />
              <rect x="223" y="140" width="6" height="10" fill="#38bdf8" stroke={mainStroke} strokeWidth="0.8" />
              <rect x="223" y="210" width="6" height="10" fill="#38bdf8" stroke={mainStroke} strokeWidth="0.8" />

              {/* Superfície da Lona Aberta (Leque 270°) */}
              <path
                d="M 231 225 L 231 80 A 145 145 0 0 0 128 327 A 145 145 0 0 0 376 225 Z"
                fill="url(#fabricHatch)"
                stroke="#0284c7"
                strokeWidth="1.5"
              />

              {/* 5 Braços Radiais no Top View */}
              {/* Braço 1 (0° em relação ao lado / apontando para a frente) */}
              <line x1="231" y1="225" x2="231" y2="80" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />
              {/* Braço 2 (67.5°) */}
              <line x1="231" y1="225" x2="97" y2="169" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />
              {/* Braço 3 (135°) */}
              <line x1="231" y1="225" x2="128" y2="327" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />
              {/* Braço 4 (202.5°) */}
              <line x1="231" y1="225" x2="286" y2="359" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />
              {/* Braço 5 (270° / transversal traseiro) */}
              <line x1="231" y1="225" x2="376" y2="225" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />

              {/* Pivô Central CNC na Quina Traseira */}
              <circle cx="231" cy="225" r="7" fill="#f59e0b" stroke="#0f172a" strokeWidth="1.5" />
              <circle cx="231" cy="225" r="3" fill="#38bdf8" stroke="#0f172a" strokeWidth="1" />

              {/* Ilhoses de Fixação nos Terminais dos 5 Braços */}
              <circle cx="231" cy="84" r="3" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />
              <circle cx="102" cy="172" r="3" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />
              <circle cx="131" cy="323" r="3" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />
              <circle cx="283" cy="354" r="3" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />
              <circle cx="372" cy="225" r="3" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />

              {/* Arco Indicador de 270° */}
              <path
                d="M 231 170 A 55 55 0 0 0 286 225"
                fill="none"
                stroke="#ea580c"
                strokeWidth="1.5"
                strokeDasharray="4,3"
                markerEnd="url(#arrowOrange)"
              />
              <text x="180" y="195" fontSize="8.5" fontWeight="800" fill="#ea580c">Varredura: 270° Contínuo</text>

              {/* Badge Central de Cobertura */}
              <rect x="85" y="235" width="130" height="26" rx="4" fill={paperBg} stroke="#10b981" strokeWidth="1.5" />
              <text x="150" y="251" fontSize="9.5" fontWeight="900" fill="#10b981" textAnchor="middle">
                ☀️ ÁREA: {fabricCut.netAreaM2} m² ÚTEIS
              </text>

              {/* Cota do Raio R */}
              <line x1="231" y1="210" x2="376" y2="210" stroke={dimColor} strokeWidth="1.1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
              <rect x="275" y="202" width="60" height="14" fill={paperBg} />
              <text x="305" y="213" fontSize="8.5" fontWeight="800" fill={dimColor} textAnchor="middle">R = {awningStats.extensionMm} mm</text>
            </g>

            {/* ────────────────────────────────────────────────────────
                3. ELEVAÇÃO LATERAL & POSTES DE SUSTENTAÇÃO (Inferior Esquerda)
               ──────────────────────────────────────────────────────── */}
            <g transform="translate(45, 360)">
              <text x="0" y="0" fontSize="12" fontWeight="800" fill={textColor}>
                3. ELEVAÇÃO LATERAL & POSTES DE SUSTENTAÇÃO (ESCALA 1:25)
              </text>
              <text x="0" y="13" fontSize="8.5" fontWeight="600" fill="#64748b">
                Pivô central no rack (2,10m) • 3 Postes telescópicos verticais • Caimento de 120mm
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

              {/* Perfil Lateral da Doblò */}
              <path
                d="M 285 260 L 285 140 Q 280 120, 260 120 L 190 120 Q 160 120, 140 145 L 110 170 L 40 170 L 40 260 Z"
                fill="none"
                stroke={isWhite ? '#cbd5e1' : '#334155'}
                strokeWidth="1.2"
                strokeDasharray="4,3"
              />

              {/* Mancal Central do Pivô no Rack (Nível 2100mm) */}
              <rect x="278" y="70" width="12" height="12" rx="3" fill="#f59e0b" stroke={mainStroke} strokeWidth="1.5" />

              {/* Braço Radial com Caimento Técnico (120mm) */}
              <line x1="280" y1="76" x2="70" y2="92" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />

              {/* Superfície da Lona com Caimento */}
              <polygon
                points="280,76 70,92 70,97 280,81"
                fill="url(#fabricHatch)"
                stroke="#0284c7"
                strokeWidth="1"
              />

              {/* Poste Telescópico de Solo (Braço 1) */}
              <rect x="67" y="92" width="7" height="85" fill="#10b981" stroke={mainStroke} strokeWidth="0.8" />
              <rect x="65" y="174" width="11" height="8" rx="1" fill="#fbbf24" stroke={mainStroke} strokeWidth="0.8" />
              <rect x="68" y="182" width="5" height="77" fill="#14b8a6" stroke={mainStroke} strokeWidth="0.8" />
              <ellipse cx="70" cy="259" rx="8" ry="3" fill="#64748b" stroke={mainStroke} strokeWidth="1" />
              <line x1="70" y1="259" x2="58" y2="280" stroke="#dc2626" strokeWidth="1.5" />

              {/* Poste Telescópico Intermediário (Braço 3) */}
              <rect x="172" y="85" width="7" height="90" fill="#10b981" stroke={mainStroke} strokeWidth="0.8" />
              <rect x="170" y="172" width="11" height="8" rx="1" fill="#fbbf24" stroke={mainStroke} strokeWidth="0.8" />
              <rect x="173" y="180" width="5" height="79" fill="#14b8a6" stroke={mainStroke} strokeWidth="0.8" />
              <ellipse cx="175" cy="259" rx="8" ry="3" fill="#64748b" stroke={mainStroke} strokeWidth="1" />
              <line x1="175" y1="259" x2="163" y2="280" stroke="#dc2626" strokeWidth="1.5" />

              {/* Cotas da Elevação */}
              {/* Altura do Pivô ao Solo */}
              <line x1="305" y1="70" x2="305" y2="260" stroke={dimColor} strokeWidth="1.1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
              <rect x="285" y="155" width="50" height="15" fill={paperBg} />
              <text x="310" y="167" fontSize="9" fontWeight="800" fill={dimColor} textAnchor="middle">2100 mm</text>

              {/* Caimento Pluvial (120 mm) */}
              <line x1="45" y1="76" x2="45" y2="92" stroke="#ea580c" strokeWidth="1.2" markerStart="url(#arrowOrange)" markerEnd="url(#arrowOrange)" />
              <text x="40" y="86" fontSize="8" fontWeight="800" fill="#ea580c" textAnchor="end">120 mm</text>
              <text x="40" y="96" fontSize="7" fill="#64748b" textAnchor="end">(Caimento)</text>

              {/* Altura Livre Sob a Ponta */}
              <line x1="35" y1="92" x2="35" y2="260" stroke="#10b981" strokeWidth="1" markerStart="url(#arrowGreen)" markerEnd="url(#arrowGreen)" />
              <text x="30" y="180" fontSize="8.5" fontWeight="800" fill="#10b981" textAnchor="end">1980 mm</text>

              {/* Raio R */}
              <line x1="70" y1="245" x2="280" y2="245" stroke={dimColor} strokeWidth="1.1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
              <rect x="145" y="238" width="60" height="14" fill={paperBg} />
              <text x="175" y="249" fontSize="8.5" fontWeight="800" fill={dimColor} textAnchor="middle">R = {awningStats.extensionMm} mm</text>
            </g>

            {/* ────────────────────────────────────────────────────────
                4. PLANO DE CORTE DO TECIDO — 5 GOMOS RADIAIS (Inferior Centro)
               ──────────────────────────────────────────────────────── */}
            <g transform="translate(400, 360)">
              <text x="0" y="0" fontSize="12" fontWeight="800" fill={textColor}>
                4. PLANO DE CORTE DO TECIDO — 5 GOMOS RADIAIS (ESC. 1:20)
              </text>
              <text x="0" y="13" fontSize="8.5" fontWeight="600" fill="#64748b">
                Padrão industrial • 5 gomos em leque 270° • Costura francesa 30mm • Raio bruto {fabricCut.cutLengthMm}mm
              </text>

              {/* Reforço em Cunha / Vértice do Pivô em PVC Náutico 650g/m² */}
              <polygon points="125,35 105,70 145,70" fill="url(#cornerPvcHatch)" stroke="#ef4444" strokeWidth="1" />
              <text x="125" y="30" fontSize="7.5" fontWeight="800" fill="#ef4444" textAnchor="middle">Reforço PVC Pivô</text>

              {/* Molde do Gomo Triangular (Linhas Externas de Corte Bruto) */}
              <line x1="125" y1="35" x2="45" y2="185" stroke={textColor} strokeWidth="2" />
              <line x1="125" y1="35" x2="205" y2="185" stroke={textColor} strokeWidth="2" />
              <path d="M 45 185 Q 125 205, 205 185" stroke={textColor} strokeWidth="2" fill="url(#fabricHatch)" />

              {/* Linhas Tracejadas de Costura Francesa (30mm) e Bainha Dupla Externa (40mm) */}
              <line x1="125" y1="50" x2="57" y2="178" stroke="#f59e0b" strokeWidth="1.2" strokeDasharray="4,3" />
              <line x1="125" y1="50" x2="193" y2="178" stroke="#f59e0b" strokeWidth="1.2" strokeDasharray="4,3" />
              <path d="M 57 178 Q 125 194, 193 178" stroke="#ea580c" strokeWidth="1.2" strokeDasharray="3,2" fill="none" />

              {/* Cotas do Gomo */}
              <text x="45" y="115" fontSize="7.5" fontWeight="800" fill="#f59e0b" transform="rotate(-62 45 115)">
                Sobreposição 30mm
              </text>
              <text x="175" y="95" fontSize="7.5" fontWeight="800" fill="#f59e0b" transform="rotate(62 175 95)">
                Sobreposição 30mm
              </text>
              <text x="125" y="198" fontSize="7.5" fontWeight="800" fill="#ea580c" textAnchor="middle">
                Bainha Dupla 40mm (Arco: {fabricCut.cutWidthMm}mm)
              </text>

              {/* Ilhoses de Latão nos Cantos */}
              <circle cx="52" cy="180" r="4" fill="#fbbf24" stroke="#0f172a" strokeWidth="1" />
              <circle cx="198" cy="180" r="4" fill="#fbbf24" stroke="#0f172a" strokeWidth="1" />

              {/* Badge com Especificação do Gomo */}
              <rect x="75" y="110" width="100" height="24" rx="4" fill={paperBg} stroke={dimColor} strokeWidth="1.2" />
              <text x="125" y="122" fontSize="8.5" fontWeight="900" fill={dimColor} textAnchor="middle">
                × 5 GOMOS IGUAIS
              </text>
              <text x="125" y="131" fontSize="7.5" fontWeight="700" fill={textColor} textAnchor="middle">
                R={fabricCut.finishedLengthMm}mm (Bruto: {fabricCut.cutLengthMm}mm)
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
              <text x="18" y="233" fontSize="8.5" fontWeight="800" fill="#f59e0b">ESPECIFICAÇÕES DA LONA ASA 270°:</text>
              <text x="18" y="247" fontSize="8" fill={textColor}>• Tecido: {fabricCut.fabricType}</text>
              <text x="18" y="259" fontSize="8" fill={textColor}>• Fio: Poliamida nº 40 Bonderizada c/ Costura Francesa Dupla</text>
              <text x="18" y="271" fontSize="8" fill={textColor}>• Vértice: Reforço em leque PVC Náutico 650g/m² no pivô</text>
              <text x="18" y="283" fontSize="#10b981">• Área Útil Sombreada: {fabricCut.netAreaM2} m² (Área Bruta: {fabricCut.grossAreaM2} m²)</text>
            </g>

            {/* ────────────────────────────────────────────────────────
                5. CARIMBO OFICIAL DE ENGENHARIA (Inferior Direito)
               ──────────────────────────────────────────────────────── */}
            <g transform="translate(710, 475)">
              <rect x="0" y="0" width="330" height="215" fill={isWhite ? '#f8fafc' : '#0f172a'} stroke={mainStroke} strokeWidth="2" />
              <line x1="0" y1="38" x2="330" y2="38" stroke={mainStroke} strokeWidth="1.5" />
              <line x1="0" y1="74" x2="330" y2="74" stroke={mainStroke} strokeWidth="1.5" />
              <line x1="0" y1="110" x2="330" y2="110" stroke={mainStroke} strokeWidth="1.5" />
              <line x1="0" y1="150" x2="330" y2="150" stroke={mainStroke} strokeWidth="1.5" />
              <line x1="0" y1="182" x2="330" y2="182" stroke={mainStroke} strokeWidth="1.5" />
              <line x1="175" y1="74" x2="175" y2="182" stroke={mainStroke} strokeWidth="1.5" />

              {/* Linha 1: Título Principal */}
              <text x="12" y="24" fontSize="11" fontWeight="900" fill={textColor}>
                DOBLÒ OVERLAND — TOLDO ASA DE MORCEGO 270°
              </text>

              {/* Linha 2: Mecanismo de Abertura */}
              <text x="12" y="52" fontSize="8.5" fontWeight="800" fill="#f59e0b">MECANISMO CINEMÁTICO:</text>
              <text x="12" y="66" fontSize="9.5" fontWeight="900" fill="#f59e0b">
                Pivô Central CNC 270° com Eixo Inox Ø16mm + 5 Braços
              </text>

              {/* Linha 3: Dimensões de Corte vs Acabado */}
              <text x="12" y="88" fontSize="8" fontWeight="700" fill="#64748b">CORTE DO GOMO (BRUTO):</text>
              <text x="12" y="102" fontSize="9.5" fontWeight="800" fill={textColor}>
                5× Gomos R={fabricCut.cutLengthMm} mm
              </text>

              <text x="185" y="88" fontSize="8" fontWeight="700" fill="#64748b">MEDIDA NOMINAL ACABADA:</text>
              <text x="185" y="102" fontSize="9.5" fontWeight="800" fill={dimColor}>
                Raio R={fabricCut.finishedLengthMm} mm (270°)
              </text>

              {/* Linha 4: Perfis e Peso */}
              <text x="12" y="125" fontSize="8" fontWeight="700" fill="#64748b">ESTRUTURA METÁLICA:</text>
              <text x="12" y="139" fontSize="9" fontWeight="800" fill={textColor}>
                Alumínio 6063-T6 + Inox 304 + Teflon
              </text>

              <text x="185" y="125" fontSize="8" fontWeight="700" fill="#64748b">PESO TOTAL TOLDO:</text>
              <text x="185" y="139" fontSize="9.5" fontWeight="800" fill="#10b981">
                {awningStats.totalAwningWeightKg} kg ({fabricCut.netAreaM2} m² sombra)
              </text>

              {/* Linha 5: Ilhoses e Norma */}
              <text x="12" y="165" fontSize="8" fontWeight="700" fill="#64748b">FIXAÇÃO / ANCORAGEM:</text>
              <text x="12" y="176" fontSize="8.5" fontWeight="800" fill={textColor}>
                {fabricCut.eyeletsQty}× Ilhoses Latão Ø12mm + 3 Postes
              </text>

              <text x="185" y="165" fontSize="8" fontWeight="700" fill="#64748b">FOLHA / NORMA:</text>
              <text x="185" y="176" fontSize="9" fontWeight="800" fill={textColor}>
                02 / 02 • NBR 10067 / ISO 128
              </text>
              {/* Símbolo do 1º Diedro */}
              <g transform="translate(285, 154)">
                <line x1="-4" y1="11" x2="34" y2="11" stroke={centerLineColor} strokeWidth="0.75" strokeDasharray="4,2" />
                <polygon points="0,6 12,3 12,19 0,16" fill="none" stroke={textColor} strokeWidth="1" />
                <circle cx="23" cy="11" r="3.5" fill="none" stroke={textColor} strokeWidth="1" />
                <circle cx="23" cy="11" r="7" fill="none" stroke={textColor} strokeWidth="1" />
              </g>

              {/* Linha 6: Rodapé Status */}
              <text x="12" y="200" fontSize="8" fontWeight="600" fill="#64748b">FIAT DOBLÒ • OVERLAND EXPEDITION</text>
              <text x="185" y="200" fontSize="8" fontWeight="800" fill={dimColor}>
                REV. 2.5 — APROVADO
              </text>
            </g>
          </g>
        ) : (
          <g id="folha-02-toldo-reto">`;

// Substitui a abertura de folha-02-toldo
const oldStart = `      {/* ════════════════════════════════════════════════════════════════\n          FOLHA 02 / 02: TOLDO RETRÁTIL OVERLAND & PLANO DE CORTE DE TECIDO\n         ════════════════════════════════════════════════════════════════ */}\n      {activeSheet === 'awning' && (\n        <g id="folha-02-toldo">`;

const newStart = `      {/* ════════════════════════════════════════════════════════════════\n          FOLHA 02 / 02: TOLDO RETRÁTIL OVERLAND & PLANO DE CORTE DE TECIDO\n         ════════════════════════════════════════════════════════════════ */}\n      {activeSheet === 'awning' && (\n` + batwingBlock;

if (!code.includes(oldStart)) {
  console.error("oldStart not found in code!");
  process.exit(1);
}

code = code.replace(oldStart, newStart);

// Substitui o fechamento de folha-02-toldo
const oldEnd = `            {/* Linha 6: Rodapé Status */}\n            <text x="12" y="200" fontSize="8" fontWeight="600" fill="#64748b">FIAT DOBLÒ • ALFAIATARIA INDUSTRIAL</text>\n            <text x="185" y="200" fontSize="8" fontWeight="800" fill={dimColor}>\n              REV. 2.5 — APROVADO\n            </text>\n          </g>\n        </g>\n      )}`;

const newEnd = `            {/* Linha 6: Rodapé Status */}\n            <text x="12" y="200" fontSize="8" fontWeight="600" fill="#64748b">FIAT DOBLÒ • ALFAIATARIA INDUSTRIAL</text>\n            <text x="185" y="200" fontSize="8" fontWeight="800" fill={dimColor}>\n              REV. 2.5 — APROVADO\n            </text>\n          </g>\n        </g>\n        )\n      )}`;

if (!code.includes(oldEnd)) {
  console.error("oldEnd not found in code!");
  process.exit(1);
}

code = code.replace(oldEnd, newEnd);

fs.writeFileSync(filePath, code, 'utf8');
console.log("Successfully updated TechnicalDrawingModal.tsx with Batwing 270 drawing!");
