const fs = require('fs');

const filePath = 'src/components/modals/TechnicalDrawingModal.tsx';
let content = fs.readFileSync(filePath, 'utf8');

// 1. Fix the critical fontSize="#10b981" bug across the whole file
content = content.replace(/fontSize="#10b981"/g, 'fontSize="8" fill="#10b981"');

// 2. Fix Batwing View 1 (Perspectiva 3D) text collisions:
// Add backing pill for "270° de Cobertura Overland" so it doesn't collide with fabric arms
content = content.replace(
  `<text x="235" y="245" fontSize="9" fontWeight="900" fill="#f59e0b" textAnchor="middle">\n                270° de Cobertura Overland\n              </text>`,
  `<rect x="150" y="234" width="170" height="18" rx="4" fill={paperBg} stroke="#f59e0b" strokeWidth="1" />\n              <text x="235" y="246" fontSize="8.5" fontWeight="900" fill="#f59e0b" textAnchor="middle">\n                270° de Cobertura Overland\n              </text>`
);

// 3. Fix Batwing View 2 (Planta Baixa) collisions:
// Add backing pill for "Varredura: 270° Contínuo" so it doesn't collide with radial lines and arc
content = content.replace(
  `<text x="180" y="195" fontSize="8.5" fontWeight="800" fill="#ea580c">Varredura: 270° Contínuo</text>`,
  `<rect x="160" y="184" width="140" height="16" rx="3" fill={paperBg} stroke="#ea580c" strokeWidth="0.8" />\n              <text x="230" y="195" fontSize="8" fontWeight="800" fill="#ea580c" textAnchor="middle">Varredura: 270° Contínuo</text>`
);

// Move Cota R = 1700 mm away from Braço 5 so it doesn't collide
content = content.replace(
  `<line x1="231" y1="210" x2="376" y2="210" stroke={dimColor} strokeWidth="1.1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />\n              <rect x="275" y="202" width="60" height="14" fill={paperBg} />\n              <text x="305" y="213" fontSize="8.5" fontWeight="800" fill={dimColor} textAnchor="middle">R = {awningStats.extensionMm} mm</text>`,
  `<line x1="231" y1="262" x2="376" y2="262" stroke={dimColor} strokeWidth="1.1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />\n              <rect x="275" y="254" width="60" height="14" fill={paperBg} />\n              <text x="305" y="265" fontSize="8.5" fontWeight="800" fill={dimColor} textAnchor="middle">R = {awningStats.extensionMm} mm</text>`
);

// 4. Fix Batwing View 4 (Plano de corte do tecido 5 gomos):
// Triangle badge inside the wedge
content = content.replace(
  `<rect x="75" y="110" width="100" height="24" rx="4" fill={paperBg} stroke={dimColor} strokeWidth="1.2" />\n              <text x="125" y="122" fontSize="8.5" fontWeight="900" fill={dimColor} textAnchor="middle">\n                × 5 GOMOS IGUAIS\n              </text>\n              <text x="125" y="131" fontSize="7.5" fontWeight="700" fill={textColor} textAnchor="middle">\n                R={fabricCut.finishedLengthMm}mm (Bruto: {fabricCut.cutLengthMm}mm)\n              </text>`,
  `<rect x="60" y="106" width="130" height="28" rx="4" fill={paperBg} stroke={dimColor} strokeWidth="1.2" />\n              <text x="125" y="118" fontSize="8.5" fontWeight="900" fill={dimColor} textAnchor="middle">\n                × 5 GOMOS IGUAIS\n              </text>\n              <text x="125" y="129" fontSize="7.5" fontWeight="700" fill={textColor} textAnchor="middle">\n                R={fabricCut.finishedLengthMm}mm (Bruto: {fabricCut.cutLengthMm}mm)\n              </text>`
);

// Arc cota at bottom: add backing rect and shift y slightly
content = content.replace(
  `<text x="125" y="198" fontSize="7.5" fontWeight="800" fill="#ea580c" textAnchor="middle">\n                Bainha Dupla 40mm (Arco: {fabricCut.cutWidthMm}mm)\n              </text>`,
  `<rect x="30" y="196" width="190" height="14" rx="2" fill={paperBg} />\n              <text x="125" y="206" fontSize="7.5" fontWeight="800" fill="#ea580c" textAnchor="middle">\n                Bainha Dupla 40mm (Arco: {fabricCut.cutWidthMm}mm)\n              </text>`
);

// Specs box: widen to 300 and format strings cleanly so they never overflow
content = content.replace(
  `<rect\n                x="10"\n                y="218"\n                width="285"\n                height="72"\n                rx="4"\n                fill={isWhite ? '#f8fafc' : '#0f172a'}\n                stroke={mainStroke}\n                strokeWidth="1"\n              />\n              <text x="18" y="233" fontSize="8.5" fontWeight="800" fill="#f59e0b">ESPECIFICAÇÕES DA LONA ASA 270°:</text>\n              <text x="18" y="247" fontSize="8" fill={textColor}>• Tecido: {fabricCut.fabricType}</text>\n              <text x="18" y="259" fontSize="8" fill={textColor}>• Fio: Poliamida nº 40 Bonderizada c/ Costura Francesa Dupla</text>\n              <text x="18" y="271" fontSize="8" fill={textColor}>• Vértice: Reforço em leque PVC Náutico 650g/m² no pivô</text>\n              <text x="18" y="283" fontSize="8" fill="#10b981">• Área Útil Sombreada: {fabricCut.netAreaM2} m² (Área Bruta: {fabricCut.grossAreaM2} m²)</text>`,
  `<rect\n                x="10"\n                y="218"\n                width="300"\n                height="74"\n                rx="4"\n                fill={isWhite ? '#f8fafc' : '#0f172a'}\n                stroke={mainStroke}\n                strokeWidth="1"\n              />\n              <text x="18" y="232" fontSize="8.5" fontWeight="800" fill="#f59e0b">ESPECIFICAÇÕES DA LONA ASA 270°:</text>\n              <text x="18" y="245" fontSize="7.5" fill={textColor}>• Tecido: {fabricCut.fabricType}</text>\n              <text x="18" y="257" fontSize="7.5" fill={textColor}>• Fio: Poliamida nº 40 Bonderizada c/ costura francesa</text>\n              <text x="18" y="269" fontSize="7.5" fill={textColor}>• Vértice: Reforço em leque PVC Náutico 650g/m²</text>\n              <text x="18" y="282" fontSize="8" fontWeight="800" fill="#10b981">• Área Útil: {fabricCut.netAreaM2} m² (Área Bruta: {fabricCut.grossAreaM2} m²)</text>`
);

// 5. Fix Toldo Reto View 2 (Planta Baixa):
// Add backing pill for rotation stages
content = content.replace(
  `<text x="42" y="115" fontSize="8" fontWeight="700" fill="#f59e0b">Estágio 1: 0° a 90°</text>`,
  `<rect x="36" y="106" width="100" height="13" fill={paperBg} rx="2" />\n            <text x="40" y="115" fontSize="7.5" fontWeight="700" fill="#f59e0b">Estágio 1: 0° a 90°</text>`
);
content = content.replace(
  `<text x="210" y="115" fontSize="8" fontWeight="700" fill="#f59e0b">Estágio 2: 0° a 90°</text>`,
  `<rect x="204" y="106" width="100" height="13" fill={paperBg} rx="2" />\n            <text x="208" y="115" fontSize="7.5" fontWeight="700" fill="#f59e0b">Estágio 2: 0° a 90°</text>`
);

// 6. Fix Toldo Reto Specs Box
content = content.replace(
  `<rect\n              x="10"\n              y="218"\n              width="285"\n              height="72"\n              rx="4"\n              fill={isWhite ? '#f8fafc' : '#0f172a'}\n              stroke={mainStroke}\n              strokeWidth="1"\n            />\n            <text x="18" y="233" fontSize="8.5" fontWeight="800" fill="#f59e0b">ESPECIFICAÇÕES TÉCNICAS DA LONA:</text>\n            <text x="18" y="247" fontSize="8" fill={textColor}>• Tecido: {fabricCut.fabricType}</text>\n            <text x="18" y="259" fontSize="8" fill={textColor}>• Fio: Poliamida nº 40 Bonderizada c/ pesponto duplo</text>\n            <text x="18" y="271" fontSize="8" fill={textColor}>• Reforços: PVC Náutico 650g/m² nos 4 vértices dos pivôs</text>\n            <text x="18" y="283" fontSize="8" fill="#10b981">• Área Útil Sombreada: {fabricCut.netAreaM2} m² (Área Bruta: {fabricCut.grossAreaM2} m²)</text>`,
  `<rect\n              x="10"\n              y="218"\n              width="300"\n              height="74"\n              rx="4"\n              fill={isWhite ? '#f8fafc' : '#0f172a'}\n              stroke={mainStroke}\n              strokeWidth="1"\n            />\n            <text x="18" y="232" fontSize="8.5" fontWeight="800" fill="#f59e0b">ESPECIFICAÇÕES TÉCNICAS DA LONA:</text>\n            <text x="18" y="245" fontSize="7.5" fill={textColor}>• Tecido: {fabricCut.fabricType}</text>\n            <text x="18" y="257" fontSize="7.5" fill={textColor}>• Fio: Poliamida nº 40 Bonderizada c/ pesponto duplo</text>\n            <text x="18" y="269" fontSize="7.5" fill={textColor}>• Reforços: PVC Náutico 650g/m² nos 4 vértices</text>\n            <text x="18" y="282" fontSize="8" fontWeight="800" fill="#10b981">• Área Útil: {fabricCut.netAreaM2} m² (Área Bruta: {fabricCut.grossAreaM2} m²)</text>`
);

fs.writeFileSync(filePath, content, 'utf8');
console.log('Fixed all text overlaps successfully!');
