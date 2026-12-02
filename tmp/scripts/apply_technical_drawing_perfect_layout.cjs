const fs = require('fs');

const filePath = 'src/components/modals/TechnicalDrawingModal.tsx';
let content = fs.readFileSync(filePath, 'utf8');

// ─────────────────────────────────────────────────────────────
// 1. BATWING 270° VIEW 1 (translate 45, 45)
// ─────────────────────────────────────────────────────────────
content = content.replace(
  `1. PERSPECTIVA ISOMÉTRICA 3D — TOLDO ASA DE MORCEGO 270° (ESC. 1:25)\n              </text>\n              <text x="0" y="14" fontSize="8.5" fontWeight="600" fill="#64748b">\n                Montado na quina traseira da Fiat Doblò • Leque 270° cobrindo lateral e traseira • 5 braços radiais`,
  `1. PERSPECTIVA ISOMÉTRICA 3D — TOLDO ASA DE MORCEGO 270° (ESC. 1:25)\n              </text>\n              <text x="0" y="14" fontSize="8" fontWeight="600" fill="#64748b">\n                Quina traseira da Fiat Doblò • Leque 270° cobrindo lateral e traseira • 5 braços radiais`
);

// ─────────────────────────────────────────────────────────────
// 2. BATWING 270° VIEW 2 (translate 680, 45)
// ─────────────────────────────────────────────────────────────
content = content.replace(
  `2. PLANTA BAIXA COTADA — LEQUE 270° & COBERTURA EXPEDIÇÃO (ESC. 1:25)\n              </text>\n              <text x="0" y="14" fontSize="8.5" fontWeight="600" fill="#64748b">\n                Pivô central CNC na quina traseira • 5 Braços radiais articulados • Cobertura: {fabricCut.netAreaM2} m²`,
  `2. PLANTA BAIXA COTADA — LEQUE 270° & COBERTURA (ESC. 1:25)\n              </text>\n              <text x="0" y="14" fontSize="8" fontWeight="600" fill="#64748b">\n                Pivô central CNC na quina • 5 Braços radiais articulados • Cobertura: {fabricCut.netAreaM2} m²`
);

// ─────────────────────────────────────────────────────────────
// 3. BATWING 270° VIEW 3 (translate 45, 420)
// ─────────────────────────────────────────────────────────────
content = content.replace(
  `<g transform="translate(45, 430)">\n              <text x="0" y="0" fontSize="11" fontWeight="800" fill={textColor}>\n                3. ELEVAÇÃO LATERAL & POSTES DE SUSTENTAÇÃO (ESCALA 1:25)\n              </text>\n              <text x="0" y="14" fontSize="8.5" fontWeight="600" fill="#64748b">\n                Pivô central no rack (2,10m) • 3 Postes telescópicos verticais • Caimento de 120mm`,
  `<g transform="translate(45, 420)">\n              <text x="0" y="0" fontSize="10.5" fontWeight="800" fill={textColor}>\n                3. ELEVAÇÃO LATERAL & POSTES (ESC. 1:25)\n              </text>\n              <text x="0" y="14" fontSize="8" fontWeight="600" fill="#64748b">\n                Pivô no rack (2,10m) • 3 Postes telescópicos verticais • Caimento 120mm`
);

// ─────────────────────────────────────────────────────────────
// 4. BATWING 270° VIEW 4 (translate 460, 420)
// ─────────────────────────────────────────────────────────────
content = content.replace(
  `<g transform="translate(480, 430)">\n              <text x="0" y="0" fontSize="11" fontWeight="800" fill={textColor}>\n                4. PLANO DE CORTE DO TECIDO — 5 GOMOS RADIAIS (ESC. 1:20)\n              </text>\n              <text x="0" y="14" fontSize="8.5" fontWeight="600" fill="#64748b">\n                Padrão industrial • 5 gomos em leque 270° • Costura francesa 10mm • Raio bruto 1780mm`,
  `<g transform="translate(460, 420)">\n              <text x="0" y="0" fontSize="10.5" fontWeight="800" fill={textColor}>\n                4. CORTE DO TECIDO — 5 GOMOS RADIAIS (ESC. 1:20)\n              </text>\n              <text x="0" y="14" fontSize="8" fontWeight="600" fill="#64748b">\n                5 gomos em leque 270° • Costura francesa 10mm • Raio bruto {fabricCut.cutLengthMm}mm`
);

// Batwing specs box text alignment
content = content.replace(
  `<rect\n                x="10"\n                y="218"\n                width="300"\n                height="74"\n                rx="4"\n                fill={isWhite ? '#f8fafc' : '#0f172a'}\n                stroke={mainStroke}\n                strokeWidth="1"\n              />\n              <text x="18" y="232" fontSize="8.5" fontWeight="800" fill="#f59e0b">ESPECIFICAÇÕES DA LONA ASA 270°:</text>\n              <text x="18" y="245" fontSize="7.5" fill={textColor}>• Tecido: {fabricCut.fabricType}</text>\n              <text x="18" y="257" fontSize="7.5" fill={textColor}>• Fio: Poliamida nº 40 Bonderizada c/ costura francesa</text>\n              <text x="18" y="269" fontSize="7.5" fill={textColor}>• Vértice: Reforço em leque PVC Náutico 650g/m²</text>\n              <text x="18" y="282" fontSize="8" fontWeight="800" fill="#10b981">• Área Útil: {fabricCut.netAreaM2} m² (Área Bruta: {fabricCut.grossAreaM2} m²)</text>`,
  `<rect\n                x="10"\n                y="210"\n                width="310"\n                height="76"\n                rx="4"\n                fill={isWhite ? '#f8fafc' : '#0f172a'}\n                stroke={mainStroke}\n                strokeWidth="1"\n              />\n              <text x="18" y="225" fontSize="8" fontWeight="800" fill="#f59e0b">ESPECIFICAÇÕES DA LONA ASA 270°:</text>\n              <text x="18" y="238" fontSize="7.2" fill={textColor}>• Tecido: {fabricCut.fabricType}</text>\n              <text x="18" y="250" fontSize="7.2" fill={textColor}>• Fio: Poliamida nº 40 Bonderizada c/ costura francesa</text>\n              <text x="18" y="262" fontSize="7.2" fill={textColor}>• Vértice: Reforço em leque PVC Náutico 650g/m²</text>\n              <text x="18" y="275" fontSize="7.5" fontWeight="800" fill="#10b981">• Área Útil: {fabricCut.netAreaM2} m² (Área Bruta: {fabricCut.grossAreaM2} m²)</text>`
);

// ─────────────────────────────────────────────────────────────
// 5. TOLDO RETO VIEW 1 (translate 45, 45)
// ─────────────────────────────────────────────────────────────
content = content.replace(
  `1. PERSPECTIVA ISOMÉTRICA 3D — TOLDO DESDOBRADO (ISO 5456-3 / ESC. 1:20)\n            </text>\n            <text x="0" y="14" fontSize="8.5" fontWeight="600" fill="#64748b">\n              Montado na Fiat Doblò • 2 Pivôs abertos a 90° • Barra posterior travada • Postes de solo fincados`,
  `1. PERSPECTIVA ISOMÉTRICA 3D — TOLDO RETRÁTIL (ESC. 1:20)\n            </text>\n            <text x="0" y="14" fontSize="8" fontWeight="600" fill="#64748b">\n              Montado na Fiat Doblò • 2 Pivôs abertos a 90° • Barra posterior travada`
);

// ─────────────────────────────────────────────────────────────
// 6. TOLDO RETO VIEW 2 (translate 680, 45)
// ─────────────────────────────────────────────────────────────
content = content.replace(
  `2. PLANTA BAIXA COTADA — CINEMÁTICA & COBERTURA (ESCALA 1:20)\n            </text>\n            <text x="0" y="14" fontSize="8.5" fontWeight="600" fill="#64748b">\n              2 Pivôs independentes nas extremidades • Abertura sequencial sem colisão • Esquadro 90°`,
  `2. PLANTA BAIXA COTADA — CINEMÁTICA & COBERTURA (ESC. 1:20)\n            </text>\n            <text x="0" y="14" fontSize="8" fontWeight="600" fill="#64748b">\n              2 Pivôs independentes nas pontas • Abertura sequencial 90° • Área: {fabricCut.netAreaM2} m²`
);

// ─────────────────────────────────────────────────────────────
// 7. TOLDO RETO VIEW 3 (translate 45, 420)
// ─────────────────────────────────────────────────────────────
content = content.replace(
  `<g transform="translate(45, 430)">\n            <text x="0" y="0" fontSize="11" fontWeight="800" fill={textColor}>\n              3. ELEVAÇÃO POSTERIOR & CAIMENTO PLUVIAL (ESCALA 1:25)\n            </text>\n            <text x="0" y="14" fontSize="8.5" fontWeight="600" fill="#64748b">\n              Declive de 120mm para escoamento de chuva • Postes telescópicos ajustáveis (1,20m a 2,15m)`,
  `<g transform="translate(45, 420)">\n            <text x="0" y="0" fontSize="10.5" fontWeight="800" fill={textColor}>\n              3. ELEVAÇÃO POSTERIOR & CAIMENTO (ESC. 1:25)\n            </text>\n            <text x="0" y="14" fontSize="8" fontWeight="600" fill="#64748b">\n              Declive 120mm p/ escoamento de chuva • Postes telescópicos (1,20m a 2,15m)`
);

// ─────────────────────────────────────────────────────────────
// 8. TOLDO RETO VIEW 4 (translate 460, 420)
// ─────────────────────────────────────────────────────────────
content = content.replace(
  `<g transform="translate(480, 430)">\n            <text x="0" y="0" fontSize="11" fontWeight="800" fill={textColor}>\n              4. PLANO DE CORTE DO TECIDO — ALFAIATARIA 2D (ESC. 1:15)\n            </text>\n            <text x="0" y="14" fontSize="8.5" fontWeight="600" fill="#64748b">\n              Molde industrial • Bainha dupla perimetral (+80mm total) • Reforços nos cantos`,
  `<g transform="translate(460, 420)">\n            <text x="0" y="0" fontSize="10.5" fontWeight="800" fill={textColor}>\n              4. CORTE DO TECIDO — ALFAIATARIA (ESC. 1:15)\n            </text>\n            <text x="0" y="14" fontSize="8" fontWeight="600" fill="#64748b">\n              Molde industrial • Bainha dupla perimetral (+80mm) • Reforços nos cantos`
);

// Toldo Reto specs box text alignment
content = content.replace(
  `<rect\n              x="10"\n              y="218"\n              width="300"\n              height="74"\n              rx="4"\n              fill={isWhite ? '#f8fafc' : '#0f172a'}\n              stroke={mainStroke}\n              strokeWidth="1"\n            />\n            <text x="18" y="232" fontSize="8.5" fontWeight="800" fill="#f59e0b">ESPECIFICAÇÕES TÉCNICAS DA LONA:</text>\n            <text x="18" y="245" fontSize="7.5" fill={textColor}>• Tecido: {fabricCut.fabricType}</text>\n            <text x="18" y="257" fontSize="7.5" fill={textColor}>• Fio: Poliamida nº 40 Bonderizada c/ pesponto duplo</text>\n            <text x="18" y="269" fontSize="7.5" fill={textColor}>• Reforços: PVC Náutico 650g/m² nos 4 vértices</text>\n            <text x="18" y="282" fontSize="8" fontWeight="800" fill="#10b981">• Área Útil: {fabricCut.netAreaM2} m² (Área Bruta: {fabricCut.grossAreaM2} m²)</text>`,
  `<rect\n              x="10"\n              y="210"\n              width="310"\n              height="76"\n              rx="4"\n              fill={isWhite ? '#f8fafc' : '#0f172a'}\n              stroke={mainStroke}\n              strokeWidth="1"\n            />\n            <text x="18" y="225" fontSize="8" fontWeight="800" fill="#f59e0b">ESPECIFICAÇÕES TÉCNICAS DA LONA:</text>\n            <text x="18" y="238" fontSize="7.2" fill={textColor}>• Tecido: {fabricCut.fabricType}</text>\n            <text x="18" y="250" fontSize="7.2" fill={textColor}>• Fio: Poliamida nº 40 Bonderizada c/ pesponto duplo</text>\n            <text x="18" y="262" fontSize="7.2" fill={textColor}>• Reforços: PVC Náutico 650g/m² nos 4 vértices</text>\n            <text x="18" y="275" fontSize="7.5" fontWeight="800" fill="#10b981">• Área Útil: {fabricCut.netAreaM2} m² (Área Bruta: {fabricCut.grossAreaM2} m²)</text>`
);

fs.writeFileSync(filePath, content, 'utf8');
console.log('Applied perfect layout adjustments to TechnicalDrawingModal.tsx');
