const fs = require('fs');

const path = 'src/components/modals/TechnicalDrawingModal.tsx';
let content = fs.readFileSync(path, 'utf8');

// 1. Update Folha 1 Carimbo and View positions
// Ensure View 2 in Folha 1 is at translate(680, 45)
content = content.replace(
  '<g transform="translate(660, 45)">',
  '<g transform="translate(680, 45)">'
);

// Ensure View 4 in Folha 1 is at translate(680, 260)
content = content.replace(
  '<g transform="translate(540, 248)">',
  '<g transform="translate(680, 260)">'
);

// Replace Folha 1 Carimbo with clean 510x275 block at translate(800, 490)
const folha1CarimboOld = `{/* ════════════════════════════════════════════════════════════════
              5. CARIMBO OFICIAL DE ENGENHARIA (Title Block ABNT / ISO - Inferior Direito)
             ════════════════════════════════════════════════════════════════ */}
          <g transform="translate(540, 475)">
            {/* Caixa do Carimbo */}
            <rect x="0" y="0" width="500" height="215" fill={isWhite ? '#f8fafc' : '#0f172a'} stroke={mainStroke} strokeWidth="2" />
            <line x1="0" y1="38" x2="540" y2="38" stroke={mainStroke} strokeWidth="1.5" />
            <line x1="0" y1="74" x2="540" y2="74" stroke={mainStroke} strokeWidth="1.5" />
            <line x1="0" y1="110" x2="540" y2="110" stroke={mainStroke} strokeWidth="1.5" />
            <line x1="0" y1="150" x2="540" y2="150" stroke={mainStroke} strokeWidth="1.5" />
            <line x1="0" y1="182" x2="540" y2="182" stroke={mainStroke} strokeWidth="1.5" />
            <line x1="270" y1="74" x2="270" y2="182" stroke={mainStroke} strokeWidth="1.5" />

            {/* Linha 1: Título Principal */}
            <text x="14" y="24" fontSize="12" fontWeight="900" fill={textColor}>
              DOBLÒ SOLAR EXPANDER — RACK DE TETO & GAVETA CORREDIÇA
            </text>

            {/* Linha 2: Especificação do Sistema de Corrediça */}
            <text x="14" y="52" fontSize="9" fontWeight="800" fill={slideAccentColor}>SISTEMA DESLIZANTE / CORREDIÇA:</text>
            <text x="14" y="66" fontSize="10.5" fontWeight="900" fill={slideAccentColor}>
              Par Telescópico Heavy Duty 53mm | Extração 100% | Curso {slideStrokeMm}mm | Carga 150kg
            </text>

            {/* Linha 3: Material e Placas */}
            <text x="14" y="88" fontSize="8.5" fontWeight="700" fill="#64748b">PAINEL SOLAR ATIVO:</text>
            <text x="14" y="102" fontSize="10" fontWeight="800" fill={dimColor}>
              {panelWatts}W Monocristalino
            </text>

            <text x="282" y="88" fontSize="8.5" fontWeight="700" fill="#64748b">ESTRUTURA / PERFIL:</text>
            <text x="282" y="102" fontSize="10" fontWeight="800" fill={textColor}>
              Alumínio 40×40 Modular + Inox 304
            </text>

            {/* Linha 4: Dimensões e Peso */}
            <text x="14" y="125" fontSize="8.5" fontWeight="700" fill="#64748b">ENVELOPE TÉCNICO (C×L×A):</text>
            <text x="14" y="140" fontSize="10.5" fontWeight="800" fill={textColor}>
              {rackLengthMm} × {rackWidthMm} × {totalHeightMm} mm
            </text>

            <text x="282" y="125" fontSize="8.5" fontWeight="700" fill="#64748b">PESO RACK + PAINÉIS:</text>
            <text x="282" y="140" fontSize="10.5" fontWeight="800" fill="#10b981">
              {totalWeightKg} kg (Sapatas: 4× M8 Inox)
            </text>

            {/* Linha 5: Detalhe das Corrediças e Projeção 1º Diedro */}
            <text x="14" y="165" fontSize="8.5" fontWeight="700" fill="#64748b">TRAVAMENTO / SEGURANÇA:</text>
            <text x="14" y="176" fontSize="9.5" fontWeight="800" fill={textColor}>
              Trava Push-Lock Dupla Fim de Curso
            </text>

            <text x="282" y="165" fontSize="8.5" fontWeight="700" fill="#64748b">NORMA / PROJEÇÃO:</text>
            <text x="282" y="176" fontSize="9.5" fontWeight="800" fill={textColor}>
              NBR 10067 / 1º Diedro ISO 128
            </text>
            {/* Símbolo do 1º Diedro */}
            <g transform="translate(422, 154)">
              <line x1="-4" y1="11" x2="34" y2="11" stroke={centerLineColor} strokeWidth="0.75" strokeDasharray="4,2" />
              <polygon points="0,6 12,3 12,19 0,16" fill="none" stroke={textColor} strokeWidth="1" />
              <circle cx="23" cy="11" r="3.5" fill="none" stroke={textColor} strokeWidth="1" />
              <circle cx="23" cy="11" r="7" fill="none" stroke={textColor} strokeWidth="1" />
            </g>

            {/* Linha 6: Rodapé Status */}
            <text x="14" y="200" fontSize="8.5" fontWeight="600" fill="#64748b">APLICAÇÃO: FIAT DOBLÒ (CALHAS 1360mm)</text>
            <text x="282" y="200" fontSize="8.5" fontWeight="800" fill={dimColor}>
              REV. 2.4 — APROVADO
            </text>
          </g>`;

const folha1CarimboNew = `{/* ════════════════════════════════════════════════════════════════
              5. CARIMBO OFICIAL DE ENGENHARIA (Title Block ABNT / ISO - Inferior Direito)
             ════════════════════════════════════════════════════════════════ */}
          <g transform="translate(800, 490)">
            {/* Caixa do Carimbo */}
            <rect x="0" y="0" width="510" height="275" fill={isWhite ? '#f8fafc' : '#0f172a'} stroke={mainStroke} strokeWidth="2" />
            <line x1="0" y1="42" x2="510" y2="42" stroke={mainStroke} strokeWidth="1.5" />
            <line x1="0" y1="86" x2="510" y2="86" stroke={mainStroke} strokeWidth="1.5" />
            <line x1="0" y1="134" x2="510" y2="134" stroke={mainStroke} strokeWidth="1.5" />
            <line x1="0" y1="182" x2="510" y2="182" stroke={mainStroke} strokeWidth="1.5" />
            <line x1="0" y1="230" x2="510" y2="230" stroke={mainStroke} strokeWidth="1.5" />
            <line x1="255" y1="86" x2="255" y2="230" stroke={mainStroke} strokeWidth="1.5" />

            {/* Linha 1: Título Principal */}
            <text x="14" y="26" fontSize="11.5" fontWeight="900" fill={textColor}>
              DOBLÒ SOLAR EXPANDER — RACK DE TETO & GAVETA CORREDIÇA
            </text>

            {/* Linha 2: Especificação do Sistema de Corrediça */}
            <text x="14" y="58" fontSize="8.5" fontWeight="800" fill={slideAccentColor}>SISTEMA DESLIZANTE / CORREDIÇA:</text>
            <text x="14" y="74" fontSize="9.5" fontWeight="900" fill={slideAccentColor}>
              Par Telescópico Heavy Duty 53mm | Extração 100% | Curso {slideStrokeMm}mm | Carga 150kg
            </text>

            {/* Linha 3: Material e Placas */}
            <text x="14" y="103" fontSize="8" fontWeight="700" fill="#64748b">PAINEL SOLAR ATIVO:</text>
            <text x="14" y="119" fontSize="9.5" fontWeight="800" fill={dimColor}>
              {panelWatts}W Monocristalino
            </text>

            <text x="268" y="103" fontSize="8" fontWeight="700" fill="#64748b">ESTRUTURA / PERFIL:</text>
            <text x="268" y="119" fontSize="9.5" fontWeight="800" fill={textColor}>
              Alumínio 40×40 Modular + Inox 304
            </text>

            {/* Linha 4: Dimensões e Peso */}
            <text x="14" y="151" fontSize="8" fontWeight="700" fill="#64748b">ENVELOPE TÉCNICO (C×L×A):</text>
            <text x="14" y="167" fontSize="9.5" fontWeight="800" fill={textColor}>
              {rackLengthMm} × {rackWidthMm} × {totalHeightMm} mm
            </text>

            <text x="268" y="151" fontSize="8" fontWeight="700" fill="#64748b">PESO RACK + PAINÉIS:</text>
            <text x="268" y="167" fontSize="9.5" fontWeight="800" fill="#10b981">
              {totalWeightKg} kg (Sapatas: 4× M8 Inox)
            </text>

            {/* Linha 5: Detalhe das Corrediças e Projeção 1º Diedro */}
            <text x="14" y="199" fontSize="8" fontWeight="700" fill="#64748b">TRAVAMENTO / SEGURANÇA:</text>
            <text x="14" y="214" fontSize="8.5" fontWeight="800" fill={textColor}>
              Trava Push-Lock Dupla Fim de Curso
            </text>

            <text x="268" y="199" fontSize="8" fontWeight="700" fill="#64748b">NORMA / PROJEÇÃO:</text>
            <text x="268" y="214" fontSize="8.5" fontWeight="800" fill={textColor}>
              NBR 10067 / 1º Diedro ISO 128
            </text>
            {/* Símbolo do 1º Diedro */}
            <g transform="translate(440, 192)">
              <line x1="-4" y1="11" x2="34" y2="11" stroke={centerLineColor} strokeWidth="0.75" strokeDasharray="4,2" />
              <polygon points="0,6 12,3 12,19 0,16" fill="none" stroke={textColor} strokeWidth="1" />
              <circle cx="23" cy="11" r="3.5" fill="none" stroke={textColor} strokeWidth="1" />
              <circle cx="23" cy="11" r="7" fill="none" stroke={textColor} strokeWidth="1" />
            </g>

            {/* Linha 6: Rodapé Status */}
            <text x="14" y="256" fontSize="8" fontWeight="600" fill="#64748b">APLICAÇÃO: FIAT DOBLÒ (CALHAS 1360mm)</text>
            <text x="268" y="256" fontSize="8" fontWeight="800" fill={dimColor}>
              REV. 2.4 — APROVADO
            </text>
          </g>`;

if (content.includes(folha1CarimboOld)) {
  content = content.replace(folha1CarimboOld, folha1CarimboNew);
  console.log('Folha 1 Carimbo replaced successfully.');
} else {
  console.log('Folha 1 Carimbo NOT found, skipping exact replace.');
}

fs.writeFileSync(path, content, 'utf8');
console.log('Step 1 complete.');
