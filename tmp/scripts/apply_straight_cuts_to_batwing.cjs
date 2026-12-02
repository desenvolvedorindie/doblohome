const fs = require('fs');

const filePath = 'src/components/modals/TechnicalDrawingModal.tsx';
let content = fs.readFileSync(filePath, 'utf8');

// ─────────────────────────────────────────────────────────────
// 1. VISTA 1: Perspectiva Isométrica 3D (Substituir borda curva por polígono reto)
// ─────────────────────────────────────────────────────────────
const oldVista1Path = `<path
                d="M 285 156 L 165 105 Q 120 120, 95 145 Q 95 185, 110 225 Q 150 255, 200 270 Q 285 260, 365 230 Z"
                fill="url(#fabricHatch)"
                stroke="#0284c7"
                strokeWidth="1.5"
                fillOpacity="0.8"
              />`;

const newVista1Path = `<polygon
                points="285,156 165,105 95,145 110,225 200,270 365,230"
                fill="url(#fabricHatch)"
                stroke="#0284c7"
                strokeWidth="1.8"
                fillOpacity="0.85"
              />
              {/* Perímetro Externo com Cortes Retos Tensionados entre os Braços */}
              <line x1="165" y1="105" x2="95" y2="145" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" />
              <line x1="95" y1="145" x2="110" y2="225" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" />
              <line x1="110" y1="225" x2="200" y2="270" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" />
              <line x1="200" y1="270" x2="365" y2="230" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" />`;

if (content.includes('Q 120 120, 95 145')) {
  content = content.replace(oldVista1Path, newVista1Path);
  console.log('Vista 1: Polígono reto aplicado na Perspectiva 3D.');
} else {
  console.log('Vista 1: Já atualizada ou padrão diferente.');
}

// ─────────────────────────────────────────────────────────────
// 2. VISTA 2: Planta Baixa (Substituir arco de círculo por polígono reto com 4 cordas)
// ─────────────────────────────────────────────────────────────
const oldVista2Path = `<path
                d="M 231 225 L 231 80 A 145 145 0 0 0 128 327 A 145 145 0 0 0 376 225 Z"
                fill="url(#fabricHatch)"
                stroke="#0284c7"
                strokeWidth="1.5"
              />`;

const newVista2Path = `{/* Superfície da Lona Aberta (Leque Multifacetado 270° com Cortes 100% Retos) */}
              <polygon
                points="231,225 231,80 97,169 128,327 286,359 376,225"
                fill="url(#fabricHatch)"
                stroke="#0284c7"
                strokeWidth="2"
              />
              {/* Costuras Radiais entre os 5 Braços */}
              <line x1="231" y1="225" x2="97" y2="169" stroke="#0284c7" strokeWidth="1" strokeDasharray="4,3" />
              <line x1="231" y1="225" x2="128" y2="327" stroke="#0284c7" strokeWidth="1" strokeDasharray="4,3" />
              <line x1="231" y1="225" x2="286" y2="359" stroke="#0284c7" strokeWidth="1" strokeDasharray="4,3" />
              {/* Perímetro Externo Retilíneo entre os Terminais dos Braços */}
              <line x1="231" y1="80" x2="97" y2="169" stroke="#0284c7" strokeWidth="2" />
              <line x1="97" y1="169" x2="128" y2="327" stroke="#0284c7" strokeWidth="2" />
              <line x1="128" y1="327" x2="286" y2="359" stroke="#0284c7" strokeWidth="2" />
              <line x1="286" y1="359" x2="376" y2="225" stroke="#0284c7" strokeWidth="2" />`;

if (content.includes('A 145 145 0 0 0 128 327')) {
  content = content.replace(oldVista2Path, newVista2Path);
  console.log('Vista 2: Polígono de cortes retos aplicado na Planta Baixa.');
} else {
  console.log('Vista 2: Já atualizada ou padrão diferente.');
}

// ─────────────────────────────────────────────────────────────
// 3. VISTA 4: Plano de Corte do Tecido (Substituir curva da base por corte reto retilíneo)
// ─────────────────────────────────────────────────────────────
const oldVista4Fabric = `{/* Molde do Gomo Triangular (Linhas Externas de Corte Bruto) */}
              <line x1="125" y1="35" x2="45" y2="185" stroke={textColor} strokeWidth="2" />
              <line x1="125" y1="35" x2="205" y2="185" stroke={textColor} strokeWidth="2" />
              <path d="M 45 185 Q 125 205, 205 185" stroke={textColor} strokeWidth="2" fill="url(#fabricHatch)" />

              {/* Linhas Tracejadas de Costura Francesa (30mm) e Bainha Dupla Externa (40mm) */}
              <line x1="125" y1="50" x2="57" y2="178" stroke="#f59e0b" strokeWidth="1.2" strokeDasharray="4,3" />
              <line x1="125" y1="50" x2="193" y2="178" stroke="#f59e0b" strokeWidth="1.2" strokeDasharray="4,3" />
              <path d="M 57 178 Q 125 194, 193 178" stroke="#ea580c" strokeWidth="1.2" strokeDasharray="3,2" fill="none" />`;

const newVista4Fabric = `{/* Molde do Gomo com Cortes 100% Retos (Alfaiataria Industrial Retilínea) */}
              <polygon
                points="125,35 45,185 205,185"
                stroke={textColor}
                strokeWidth="2"
                fill="url(#fabricHatch)"
              />
              {/* Linhas Tracejadas de Costura Francesa (30mm) e Bainha Dupla Reta (40mm) */}
              <line x1="125" y1="50" x2="57" y2="178" stroke="#f59e0b" strokeWidth="1.2" strokeDasharray="4,3" />
              <line x1="125" y1="50" x2="193" y2="178" stroke="#f59e0b" strokeWidth="1.2" strokeDasharray="4,3" />
              <line x1="57" y1="178" x2="193" y2="178" stroke="#ea580c" strokeWidth="1.2" strokeDasharray="3,2" />`;

if (content.includes('Q 125 205, 205 185')) {
  content = content.replace(oldVista4Fabric, newVista4Fabric);
  console.log('Vista 4: Base reta aplicada no molde do gomo.');
} else {
  console.log('Vista 4: Já atualizada ou padrão diferente.');
}

// Atualizar texto de "Arco" para "Corte Reto"
content = content.replace(
  'Bainha Dupla 40mm (Arco: {fabricCut.cutWidthMm}mm)',
  'Bainha Dupla 40mm (Corte Reto: {fabricCut.cutWidthMm}mm)'
);

// Atualizar subtítulo da Vista 4
content = content.replace(
  'Padrão industrial • 5 gomos em leque 270° • Costura francesa 30mm • Raio bruto {fabricCut.cutLengthMm}mm',
  'Molde industrial retilíneo • 5 gomos trapezoidais • Cortes retos • Base: {fabricCut.cutWidthMm}mm'
);
content = content.replace(
  '5 gomos em leque 270° • Costura francesa 10mm • Raio bruto {fabricCut.cutLengthMm}mm',
  'Molde industrial retilíneo • 5 gomos trapezoidais • Cortes retos • Base: {fabricCut.cutWidthMm}mm'
);

fs.writeFileSync(filePath, content, 'utf8');
console.log('Sucesso: Cortes do toldo na prancha atualizados para 100% RETOS!');
