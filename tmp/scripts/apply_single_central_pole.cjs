const fs = require('fs');

// ─────────────────────────────────────────────────────────────
// 1. AwningSystem.ts (Manter apenas o poste central: idx === 2)
// ─────────────────────────────────────────────────────────────
const awningSysPath = 'src/three/AwningSystem.ts';
let awningSysContent = fs.readFileSync(awningSysPath, 'utf8');

awningSysContent = awningSysContent.replace(
  `// Postes verticais telescópicos de apoio ao solo (nos braços 1, 3 e 5):\n        // Conforme especificado, colocados apenas no final da abertura (progress >= 95%), fincados ao solo!\n        if (progress >= 0.95 && (idx === 0 || idx === 2 || idx === 4)) {`,
  `// Poste vertical telescópico central de apoio ao solo (apenas no braço do meio #3 / idx === 2):\n        // As pontas são auto-portantes / cantilever, mantendo apenas a sustentação central fincada ao solo.\n        if (progress >= 0.95 && idx === 2) {`
);

fs.writeFileSync(awningSysPath, awningSysContent, 'utf8');
console.log('AwningSystem.ts atualizado: apenas 1 poste central no braço do meio!');

// ─────────────────────────────────────────────────────────────
// 2. awningHardwareUtils.ts (Quantidade de postes reduzida para 1)
// ─────────────────────────────────────────────────────────────
const utilsPath = 'src/utils/awningHardwareUtils.ts';
let utilsContent = fs.readFileSync(utilsPath, 'utf8');

utilsContent = utilsContent.replace(
  `    // 1.3 Postes Telescópicos de Apoio ao Solo (3 conjuntos: Braços 1, 3 e 5)\n    // Estágio Superior (Tubo redondo externo Ø28mm x 1.5mm)\n    const upperPoleLengthMm = 1150;\n    const polesQty = 3;\n    profileItems.push({\n      key: 'awning_poles_upper',\n      label: 'Postes de Solo — Estágio Superior Externo',`,
  `    // 1.3 Poste Telescópico Central de Apoio ao Solo (Apenas no braço do meio #3)\n    // Estágio Superior (Tubo redondo externo Ø28mm x 1.5mm)\n    const upperPoleLengthMm = 1150;\n    const polesQty = 1;\n    profileItems.push({\n      key: 'awning_poles_upper',\n      label: 'Poste Central de Solo — Estágio Superior Externo',`
);

utilsContent = utilsContent.replace(
  `      key: 'awning_poles_lower',\n      label: 'Postes de Solo — Estágio Inferior Deslizante',`,
  `      key: 'awning_poles_lower',\n      label: 'Poste Central de Solo — Estágio Inferior Deslizante',`
);

utilsContent = utilsContent.replace(
  `purpose: 'Corpo telescópico superior articulado na ponta dos braços radiais com trava twist-lock',`,
  `purpose: 'Corpo telescópico superior articulado na ponta do braço central (#3) com trava twist-lock',`
);

// Trava rápida twist-lock: qty = 1
utilsContent = utilsContent.replace(
  `        key: 'awning_pole_twist_locks',\n        label: 'Travas Rápidas de Ajuste Telescópico (Twist-Lock / Manípulo)',\n        spec: 'Anel Expansor de Poliacetal c/ Rosca ou Abraçadeira Rápida M6',\n        qty: 3,`,
  `        key: 'awning_pole_twist_locks',\n        label: 'Trava Rápida de Ajuste Telescópico Central (Twist-Lock)',\n        spec: 'Anel Expansor de Poliacetal c/ Rosca ou Abraçadeira Rápida M6',\n        qty: 1,`
);

// Sapata articulada: qty = 1
utilsContent = utilsContent.replace(
  `        key: 'awning_ground_feet',\n        label: 'Sapatas Articuladas de Apoio ao Solo com Furo para Estaca',\n        spec: 'Base Circular Ø60mm Alumínio Fundido com Pino Articulado Ø8mm',\n        qty: 3,`,
  `        key: 'awning_ground_feet',\n        label: 'Sapata Articulada de Apoio ao Solo com Furo para Estaca',\n        spec: 'Base Circular Ø60mm Alumínio Fundido com Pino Articulado Ø8mm',\n        qty: 1,`
);

// Estacas e cordas kit
utilsContent = utilsContent.replace(
  `spec: '6× Estacas de Aço Ø6x200mm + 6× Cordas Paracord 3.5m c/ Tensor Alumínio',`,
  `spec: '2× Estacas de Aço Ø6x200mm + 2× Cordas Paracord 3.5m c/ Tensor Alumínio',`
);

fs.writeFileSync(utilsPath, utilsContent, 'utf8');
console.log('awningHardwareUtils.ts atualizado: BOM agora com 1 poste central!');

// ─────────────────────────────────────────────────────────────
// 3. TechnicalDrawingModal.tsx (Remover postes das pontas nas vistas 1 e 3)
// ─────────────────────────────────────────────────────────────
const modalPath = 'src/components/modals/TechnicalDrawingModal.tsx';
let modalContent = fs.readFileSync(modalPath, 'utf8');

// Vista 1: Manter apenas o poste do braço 3 (110, 225)
const oldV1Poles = `{/* 3 Postes Telescópicos de Apoio ao Solo (Braços 1, 3 e 5) */}
                <line x1="165" y1="105" x2="165" y2="290" stroke="#10b981" strokeWidth="2.5" />
                <rect x="162" y="225" width="6" height="5" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />
                <ellipse cx="165" cy="290" rx="6" ry="2" fill="#64748b" stroke={mainStroke} strokeWidth="1" />
                <line x1="165" y1="105" x2="135" y2="305" stroke="#f97316" strokeWidth="1" strokeDasharray="3,2" />

                <line x1="110" y1="225" x2="110" y2="305" stroke="#10b981" strokeWidth="2.5" />
                <rect x="107" y="260" width="6" height="5" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />
                <ellipse cx="110" cy="305" rx="6" ry="2" fill="#64748b" stroke={mainStroke} strokeWidth="1" />
                <line x1="110" y1="225" x2="75" y2="318" stroke="#f97316" strokeWidth="1" strokeDasharray="3,2" />

                <line x1="365" y1="230" x2="365" y2="305" stroke="#10b981" strokeWidth="2.5" />
                <rect x="362" y="260" width="6" height="5" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />
                <ellipse cx="365" cy="305" rx="6" ry="2" fill="#64748b" stroke={mainStroke} strokeWidth="1" />
                <line x1="365" y1="230" x2="400" y2="318" stroke="#f97316" strokeWidth="1" strokeDasharray="3,2" />`;

const newV1Poles = `{/* 1 Poste Telescópico Central de Apoio ao Solo (Apenas no Braço Central #3) */}
                <line x1="110" y1="225" x2="110" y2="305" stroke="#10b981" strokeWidth="2.8" />
                <rect x="107" y="260" width="6" height="5" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />
                <ellipse cx="110" cy="305" rx="7" ry="2.5" fill="#64748b" stroke={mainStroke} strokeWidth="1" />
                <line x1="110" y1="225" x2="75" y2="318" stroke="#f97316" strokeWidth="1" strokeDasharray="3,2" />`;

modalContent = modalContent.replace(oldV1Poles, newV1Poles);

// Vista 3: Remover poste da ponta (x=67-70) e manter apenas o poste central (x=172-175)
const oldV3Poles = `{/* Poste Telescópico de Solo (Braço 1) */}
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
              <line x1="175" y1="259" x2="163" y2="280" stroke="#dc2626" strokeWidth="1.5" />`;

const newV3Poles = `{/* 1 Poste Telescópico Central de Sustentação (Braço Intermediário #3) */}
              <rect x="172" y="85" width="7" height="90" fill="#10b981" stroke={mainStroke} strokeWidth="0.8" />
              <rect x="170" y="172" width="11" height="8" rx="1" fill="#fbbf24" stroke={mainStroke} strokeWidth="0.8" />
              <rect x="173" y="180" width="5" height="79" fill="#14b8a6" stroke={mainStroke} strokeWidth="0.8" />
              <ellipse cx="175" cy="259" rx="8" ry="3" fill="#64748b" stroke={mainStroke} strokeWidth="1" />
              <line x1="175" y1="259" x2="163" y2="280" stroke="#dc2626" strokeWidth="1.5" />`;

modalContent = modalContent.replace(oldV3Poles, newV3Poles);

// Vista 3 subtitle
modalContent = modalContent.replace(
  `Pivô no rack (2,10m) • 3 Postes telescópicos verticais • Caimento 120mm`,
  `Pivô no rack (2,10m) • 1 Poste telescópico central (braço #3) • Caimento 120mm`
);

// Carimbo
modalContent = modalContent.replace(
  `{awningSideLabel} • 8× Ilhoses Latão Ø12mm`,
  `{awningSideLabel} • 1× Poste Central • 8× Ilhoses Latão`
);

fs.writeFileSync(modalPath, modalContent, 'utf8');
console.log('TechnicalDrawingModal.tsx atualizado: apenas 1 poste central nas vistas 1 e 3!');

// ─────────────────────────────────────────────────────────────
// 4. tests/awningCutting.test.ts (Atualizar asserções de quantidade de postes)
// ─────────────────────────────────────────────────────────────
const testPath = 'tests/awningCutting.test.ts';
let testContent = fs.readFileSync(testPath, 'utf8');

testContent = testContent.replace(
  `    // 3 postes superiores de 1150mm\n    const upperPoles = stats.profileItems.find((p) => p.key === 'awning_poles_upper');\n    expect(upperPoles).toBeDefined();\n    expect(upperPoles!.lengthMm).toBe(1150);\n    expect(upperPoles!.qty).toBe(3);`,
  `    // 1 poste central superior de 1150mm\n    const upperPoles = stats.profileItems.find((p) => p.key === 'awning_poles_upper');\n    expect(upperPoles).toBeDefined();\n    expect(upperPoles!.lengthMm).toBe(1150);\n    expect(upperPoles!.qty).toBe(1);`
);

testContent = testContent.replace(
  `    // 3 postes inferiores de 1100mm\n    const lowerPoles = stats.profileItems.find((p) => p.key === 'awning_poles_lower');\n    expect(lowerPoles).toBeDefined();\n    expect(lowerPoles!.lengthMm).toBe(1100);\n    expect(lowerPoles!.qty).toBe(3);`,
  `    // 1 poste central inferior de 1100mm\n    const lowerPoles = stats.profileItems.find((p) => p.key === 'awning_poles_lower');\n    expect(lowerPoles).toBeDefined();\n    expect(lowerPoles!.lengthMm).toBe(1100);\n    expect(lowerPoles!.qty).toBe(1);`
);

// Metragem linear: 2.0 (backbone) + 11.0 (5 braços) + 1.15 (1 poste sup) + 1.10 (1 poste inf) = 15.25m
testContent = testContent.replace(
  `expect(stats.totalLinearMeters).toBeCloseTo(19.75, 2);`,
  `expect(stats.totalLinearMeters).toBeCloseTo(15.25, 2);`
);

testContent = testContent.replace(
  `expect(polesFull.length).toBe(3); // 3 postes colocados no solo a 100%`,
  `expect(polesFull.length).toBe(1); // 1 poste central colocado no solo a 100%`
);

fs.writeFileSync(testPath, testContent, 'utf8');
console.log('tests/awningCutting.test.ts atualizado com sucesso!');
