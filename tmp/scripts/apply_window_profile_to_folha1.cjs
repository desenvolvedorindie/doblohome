const fs = require('fs');

const filePath = 'src/components/modals/TechnicalDrawingModal.tsx';
let content = fs.readFileSync(filePath, 'utf8');

// ─────────────────────────────────────────────────────────────
// 1. HEADER & MODAL TITLES
// ─────────────────────────────────────────────────────────────
content = content.replace(
  `Rack de Teto & Gaveta Corrediça (ISO 128 / ABNT NBR 10067)`,
  `Rack de Teto & Bandeja Deslizante (ISO 128 / ABNT NBR 10067)`
);
content = content.replace(
  `• Vista Lateral • Planta Baixa • Gaveta Telescópica`,
  `• Vista Lateral • Planta Baixa • Trilhos de Janela de Correr`
);
content = content.replace(
  `title="Folha 01: Rack de Teto & Gaveta Corrediça"`,
  `title="Folha 01: Rack de Teto & Bandeja Deslizante"`
);
content = content.replace(
  `🏢 Folha 01: Rack & Gaveta`,
  `🏢 Folha 01: Rack & Bandeja`
);
content = content.replace(
  `{/* Alternador do Estado da Gaveta (Somente na Folha 1) */}`,
  `{/* Alternador do Estado da Bandeja Deslizante (Somente na Folha 1) */}`
);
content = content.replace(
  `🔓 Deslizada ({slideStrokeMm}mm)`,
  `🔓 Deslizada ({slideStrokeMm}mm)`
);
content = content.replace(
  `FOLHA 01 / 02: RACK DE TETO & GAVETA CORREDIÇA`,
  `FOLHA 01 / 02: RACK DE TETO & BANDEJA DESLIZANTE`
);

// ─────────────────────────────────────────────────────────────
// 2. VISTA 1: CORTE FRONTAL A-A (Trilhos de Janela + Roldanas de Nylon Inox)
// ─────────────────────────────────────────────────────────────
const oldVista1Rail = `{/* 1.4 PAR DE CORREDIÇAS TELESCÓPICAS HEAVY DUTY (Fixadas no interior dos pilares/longarinas) */}
            {/* Corrediça Esquerda */}
            <g transform="translate(60, 80)">
              {/* Perfil C externo fixo na estrutura */}
              <path d="M 0 0 L 8 0 L 8 26 L 0 26" fill="none" stroke={slideAccentColor} strokeWidth="1.5" />
              {/* Perfil intermediário e esferas de aço */}
              <circle cx="4" cy="7" r="2" fill={slideAccentColor} />
              <circle cx="4" cy="19" r="2" fill={slideAccentColor} />
              {/* Trilho interno móvel fixado na gaveta */}
              <rect x="6" y="4" width="5" height="18" fill={slideFillColor} stroke={slideAccentColor} strokeWidth="1" />
            </g>
            {/* Corrediça Direita */}
            <g transform="translate(379, 80)">
              {/* Perfil C externo */}
              <path d="M 11 0 L 3 0 L 3 26 L 11 26" fill="none" stroke={slideAccentColor} strokeWidth="1.5" />
              {/* Esferas de aço */}
              <circle cx="7" cy="7" r="2" fill={slideAccentColor} />
              <circle cx="7" cy="19" r="2" fill={slideAccentColor} />
              {/* Trilho interno móvel */}
              <rect x="0" y="4" width="5" height="18" fill={slideFillColor} stroke={slideAccentColor} strokeWidth="1" />
            </g>`;

const newVista1Rail = `{/* 1.4 PAR DE TRILHOS DE ALUMÍNIO DE JANELA DE CORRER COM ROLDANAS DE NYLON INOX */}
            {/* Trilho de Janela Esquerdo (Perfil Guia de Alumínio com Canal e Pista Central) */}
            <g transform="translate(56, 78)">
              {/* Perfil Guia de Alumínio de Janela (Corte U com canal interno) */}
              <path d="M 0 0 L 12 0 L 12 4 L 4 4 L 4 24 L 12 24 L 12 28 L 0 28 Z" fill={isWhite ? '#cbd5e1' : '#334155'} stroke={slideAccentColor} strokeWidth="1.2" />
              {/* Pista Central do Trilho de Janela */}
              <rect x="4" y="12" width="2" height="4" fill={slideAccentColor} />
              {/* Roldana de Nylon da Janela com Rolamento Blindado Inox */}
              <circle cx="10" cy="14" r="5.5" fill="#f8fafc" stroke={slideAccentColor} strokeWidth="1.2" />
              <circle cx="10" cy="14" r="2" fill="#0284c7" stroke="#0f172a" strokeWidth="0.8" />
              {/* Suporte de Fixação da Bandeja Móvel */}
              <rect x="12" y="7" width="4" height="14" fill={slideFillColor} stroke={slideAccentColor} strokeWidth="1" />
            </g>
            {/* Trilho de Janela Direito */}
            <g transform="translate(382, 78)">
              {/* Perfil Guia de Alumínio de Janela */}
              <path d="M 12 0 L 0 0 L 0 4 L 8 4 L 8 24 L 0 24 L 0 28 L 12 28 Z" fill={isWhite ? '#cbd5e1' : '#334155'} stroke={slideAccentColor} strokeWidth="1.2" />
              {/* Pista Central */}
              <rect x="6" y="12" width="2" height="4" fill={slideAccentColor} />
              {/* Roldana de Nylon com Rolamento Inox */}
              <circle cx="2" cy="14" r="5.5" fill="#f8fafc" stroke={slideAccentColor} strokeWidth="1.2" />
              <circle cx="2" cy="14" r="2" fill="#0284c7" stroke="#0f172a" strokeWidth="0.8" />
              {/* Suporte de Fixação da Bandeja */}
              <rect x="-4" y="7" width="4" height="14" fill={slideFillColor} stroke={slideAccentColor} strokeWidth="1" />
            </g>`;

content = content.replace(oldVista1Rail, newVista1Rail);

// Vista 1 Cotas: Trocar "19mm (Folga)" por "Perfil Janela 20mm" e "Gaveta L1" por "Bandeja L1"
content = content.replace(
  `<text x="46" y="60" fontSize="8.5" fontWeight="800" fill={slideAccentColor}>19mm (Folga)</text>`,
  `<text x="40" y="60" fontSize="8" fontWeight="800" fill={slideAccentColor}>Guia Janela: 20mm</text>`
);
content = content.replace(
  `<text x="225" y="123" fontSize="9" fontWeight="800" fill={slideAccentColor} textAnchor="middle">Gaveta L1: {trayWidthMm} mm</text>`,
  `<text x="225" y="123" fontSize="9" fontWeight="800" fill={slideAccentColor} textAnchor="middle">Bandeja Solar L1: {trayWidthMm} mm</text>`
);

// ─────────────────────────────────────────────────────────────
// 3. VISTA 2: TÍTULO E DETALHE TÉCNICO (DETALHE: TRILHO DE JANELA)
// ─────────────────────────────────────────────────────────────
content = content.replace(
  `2. PERSPECTIVA ISOMÉTRICA (3D) COTADA — RACK & GAVETA CORREDIÇA`,
  `2. PERSPECTIVA ISOMÉTRICA (3D) COTADA — RACK & BANDEJA DESLIZANTE`
);

const oldDetailBox = `{/* 2.2 Especificação Técnica & Detalhe da Corrediça (Lado Direito do Bloco) */}
            <g transform="translate(305, 24)">
              {/* Moldura da Mini-Ficha Técnica da Corrediça */}
              <rect x="0" y="0" width="185" height="156" fill={isWhite ? '#fff7ed' : '#1c1917'} stroke={slideAccentColor} strokeWidth="1.2" rx="4" />
              
              <text x="8" y="16" fontSize="9.5" fontWeight="900" fill={slideAccentColor}>
                DETALHE: CORREDIÇA HEAVY DUTY
              </text>
              <line x1="8" y1="21" x2="177" y2="21" stroke={slideAccentColor} strokeWidth="0.75" />

              {/* Miniatura do Perfil 3 Estágios com Cotas */}
              <g transform="translate(10, 28)">
                {/* Trilho Externo Fixo */}
                <path d="M 0 0 L 10 0 L 10 4 L 4 4 L 4 42 L 10 42 L 10 46 L 0 46 Z" fill={isWhite ? '#cbd5e1' : '#334155'} stroke={mainStroke} strokeWidth="1" />
                {/* Trilho Intermediário */}
                <path d="M 5 7 L 14 7 L 14 11 L 8 11 L 8 35 L 14 35 L 14 39 L 5 39 Z" fill={slideFillColor} stroke={slideAccentColor} strokeWidth="1" />
                {/* Trilho Móvel da Gaveta */}
                <rect x="10" y="13" width="7" height="20" fill={slideAccentColor} stroke={mainStroke} strokeWidth="1" />
                {/* Esferas de aço */}
                <circle cx="4.5" cy="9" r="1.8" fill="#ffffff" stroke={slideAccentColor} strokeWidth="0.5" />
                <circle cx="4.5" cy="37" r="1.8" fill="#ffffff" stroke={slideAccentColor} strokeWidth="0.5" />

                {/* Cota da Seção: 53x19,1mm */}
                <text x="20" y="22" fontSize="7.5" fontWeight="800" fill={dimColor}>53 mm</text>
                <text x="20" y="34" fontSize="7.5" fontWeight="800" fill={slideAccentColor}>19,1 mm</text>
              </g>

              {/* Dados Técnicos Sintéticos */}
              <g transform="translate(68, 28)">
                <text x="0" y="10" fontSize="8" fontWeight="800" fill={textColor}>• Extração Total (100%)</text>
                <text x="0" y="22" fontSize="8" fontWeight="700" fill={textColor}>• Carga: 150 kg dinâmico</text>
                <text x="0" y="34" fontSize="8" fontWeight="700" fill={textColor}>• Curso: {slideStrokeMm} mm</text>
                <text x="0" y="46" fontSize="8" fontWeight="700" fill={textColor}>• Folga: 19,1 mm/lado</text>
                <text x="0" y="58" fontSize="8" fontWeight="700" fill={textColor}>• Travamento: Duplo</text>
                <text x="0" y="70" fontSize="7.5" fontWeight="700" fill={slideAccentColor}>  (Lock-in / Lock-out)</text>
                <text x="0" y="82" fontSize="7.5" fontWeight="700" fill={slideAccentColor}>• Roldanas: Esferas Inox</text>
                <text x="0" y="94" fontSize="7.5" fontWeight="600" fill="#64748b">• Batente de borracha</text>
              </g>

              {/* Aviso de Aplicação */}
              <rect x="6" y="130" width="173" height="20" fill={isWhite ? '#fed7aa' : '#431407'} rx="3" />
              <text x="92" y="143" fontSize="7.5" fontWeight="800" fill={slideAccentColor} textAnchor="middle">
                Fixação c/ parafusos M6 Aço Inox
              </text>
            </g>`;

const newDetailBox = `{/* 2.2 Especificação Técnica & Detalhe do Trilho de Janela de Correr */}
            <g transform="translate(305, 24)">
              {/* Moldura da Mini-Ficha Técnica do Trilho de Janela */}
              <rect x="0" y="0" width="185" height="156" fill={isWhite ? '#fff7ed' : '#1c1917'} stroke={slideAccentColor} strokeWidth="1.2" rx="4" />
              
              <text x="8" y="16" fontSize="9" fontWeight="900" fill={slideAccentColor}>
                DETALHE: TRILHO DE JANELA
              </text>
              <line x1="8" y1="21" x2="177" y2="21" stroke={slideAccentColor} strokeWidth="0.75" />

              {/* Corte Técnico do Perfil de Alumínio de Janela com Roldana */}
              <g transform="translate(10, 28)">
                {/* Perfil Guia U Extrudado de Esquadria de Janela */}
                <path d="M 0 0 L 14 0 L 14 5 L 4 5 L 4 41 L 14 41 L 14 46 L 0 46 Z" fill={isWhite ? '#cbd5e1' : '#334155'} stroke={mainStroke} strokeWidth="1" />
                {/* Pista Central / Crista de Rolagem */}
                <rect x="4" y="21" width="3" height="4" fill={slideAccentColor} stroke={mainStroke} strokeWidth="0.5" />
                
                {/* Roldana de Nylon com Rolamento Inox */}
                <circle cx="11" cy="23" r="8" fill="#f8fafc" stroke={slideAccentColor} strokeWidth="1.2" />
                <circle cx="11" cy="23" r="3" fill="#0284c7" stroke="#0f172a" strokeWidth="0.8" />
                {/* Eixo de Fixação na Bandeja */}
                <circle cx="11" cy="23" r="1.2" fill="#ffffff" />

                {/* Cotas da Seção do Perfil de Janela: 24x20mm */}
                <text x="21" y="18" fontSize="7.5" fontWeight="800" fill={dimColor}>24 mm</text>
                <text x="21" y="32" fontSize="7.5" fontWeight="800" fill={slideAccentColor}>20 mm</text>
                <text x="6" y="55" fontSize="6.8" fontWeight="700" fill={textColor}>Linha 25/20</text>
              </g>

              {/* Dados Técnicos do Sistema de Janela de Correr */}
              <g transform="translate(68, 28)">
                <text x="0" y="10" fontSize="8" fontWeight="800" fill={textColor}>• Perfil Guia de Janela</text>
                <text x="0" y="21" fontSize="7.8" fontWeight="700" fill={textColor}>• Alumínio Esquadria</text>
                <text x="0" y="32" fontSize="7.8" fontWeight="700" fill={textColor}>• Roldana Nylon Inox</text>
                <text x="0" y="43" fontSize="7.8" fontWeight="700" fill={textColor}>• Curso: {slideStrokeMm} mm</text>
                <text x="0" y="54" fontSize="7.8" fontWeight="700" fill={slideAccentColor}>• Imune a Chuva e Barro</text>
                <text x="0" y="65" fontSize="7.8" fontWeight="700" fill={slideAccentColor}>• Não Trava c/ Poeira</text>
                <text x="0" y="76" fontSize="7.5" fontWeight="700" fill={textColor}>• Pinos Trava-Trilho</text>
                <text x="0" y="87" fontSize="7.5" fontWeight="600" fill="#64748b">• Fim de curso borracha</text>
              </g>

              {/* Aviso de Aplicação */}
              <rect x="6" y="130" width="173" height="20" fill={isWhite ? '#fed7aa' : '#431407'} rx="3" />
              <text x="92" y="143" fontSize="7.5" fontWeight="800" fill={slideAccentColor} textAnchor="middle">
                Fixação direta nas longarinas
              </text>
            </g>`;

content = content.replace(oldDetailBox, newDetailBox);

// ─────────────────────────────────────────────────────────────
// 4. VISTA 3: PLANTA BAIXA DO RACK
// ─────────────────────────────────────────────────────────────
content = content.replace(
  `3. VISTA SUPERIOR / PLANTA DO RACK & GAVETA CORREDIÇA (Top View - Inferior Esquerda)`,
  `3. VISTA SUPERIOR / PLANTA DO RACK & BANDEJA DESLIZANTE (Top View - Inferior Esquerda)`
);
content = content.replace(
  `3. VISTA SUPERIOR / PLANTA COM PERCURSO DA CORREDIÇA (Top View)`,
  `3. VISTA SUPERIOR / PLANTA COM PERCURSO DOS TRILHOS (Top View)`
);
content = content.replace(
  `{/* 3.2 Trilhos das Corrediças Telescópicas Montados nas Longarinas */}`,
  `{/* 3.2 Trilhos de Alumínio de Janela Montados nas Longarinas */}`
);
content = content.replace(
  `GAVETA N1 DESLIZADA ({panelWatts}W EXPANDIDO)`,
  `BANDEJA N1 DESLIZADA ({panelWatts}W EXPANDIDO)`
);
content = content.replace(
  `GAVETA L1 (RECOLHIDA SOB NÍVEL 2)`,
  `BANDEJA L1 (RECOLHIDA SOB NÍVEL 2)`
);

// ─────────────────────────────────────────────────────────────
// 5. VISTA 4: VISTA LATERAL
// ─────────────────────────────────────────────────────────────
content = content.replace(
  `4. VISTA LATERAL COM CURSO DA CORREDIÇA (Side View)`,
  `4. VISTA LATERAL COM CURSO DA BANDEJA SOLAR (Side View)`
);
content = content.replace(
  `{/* 4.5 TRILHO TELESCÓPICO DA CORREDIÇA (Fixado na longarina base) */}`,
  `{/* 4.5 TRILHO DE ALUMÍNIO DE JANELA DE CORRER (Fixado na longarina base) */}`
);

// ─────────────────────────────────────────────────────────────
// 6. CARIMBO OFICIAL DE ENGENHARIA (FOLHA 1)
// ─────────────────────────────────────────────────────────────
content = content.replace(
  `DOBLÒ SOLAR EXPANDER — RACK DE TETO & GAVETA CORREDIÇA`,
  `DOBLÒ SOLAR EXPANDER — RACK DE TETO & BANDEJA DESLIZANTE`
);
content = content.replace(
  `<text x="14" y="58" fontSize="8.5" fontWeight="800" fill={slideAccentColor}>SISTEMA DESLIZANTE / CORREDIÇA:</text>\n            <text x="14" y="74" fontSize="9.5" fontWeight="900" fill={slideAccentColor}>\n              Par Telescópico Heavy Duty 53mm | Extração 100% | Curso {slideStrokeMm}mm | Carga 150kg\n            </text>`,
  `<text x="14" y="58" fontSize="8.5" fontWeight="800" fill={slideAccentColor}>SISTEMA DESLIZANTE / TRILHOS:</text>\n            <text x="14" y="74" fontSize="9.5" fontWeight="900" fill={slideAccentColor}>\n              Trilhos de Janela de Correr (Alumínio) + Roldanas Nylon Inox | Curso {slideStrokeMm}mm\n            </text>`
);
content = content.replace(
  `Pinos Push-Lock Lock-in / Lock-out`,
  `Pinos Trava-Trilho Lock-in / Lock-out`
);

fs.writeFileSync(filePath, content, 'utf8');
console.log('Folha 01 atualizada com sucesso para Perfil de Janela de Correr!');
